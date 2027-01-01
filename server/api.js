// 앱이 부르는 JSON API
//   /_api/me                       GET    내 계정과 아이 프로필 목록
//   /_api/children                 POST   아이 추가 {name, grade}
//   /_api/children/:id             PATCH  이름·기본 학년 바꾸기 / DELETE 지우기
//   /_api/admin/accounts           GET    계정 목록 / POST 계정 발급 {id, name, role}
//   /_api/admin/accounts/:id       DELETE 계정 삭제(아이 프로필 포함)
//   /_api/admin/accounts/:id/reset POST   초기 비밀번호 재발급
//   /_api/admin/accounts/:id/status POST  {status: active|suspended}
//   /_api/admin/audit              GET    최근 관리 기록
import { audit, isEmergency } from "./auth.js";
import { ID_RULE, RESERVED_IDS, hashPassword, json, now, sameOrigin, tempPassword } from "./util.js";

const MAX_CHILDREN = 8;
const NAME_MAX = 12;
const TEMP_DAYS = 7;
const MIN_GRADE = 1;
const MAX_GRADE = 12;

const bad = (message, status = 400) => json(status, { ok: false, error: message });

function childId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return "c" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 아이 이름: 앞뒤 공백 정리, 1~12자 */
function cleanName(raw) {
  const name = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!name) return { error: "이름을 입력해 주세요." };
  if (name.length > NAME_MAX) return { error: `이름은 ${NAME_MAX}자까지 쓸 수 있어요.` };
  return { name };
}

function cleanGrade(raw) {
  const grade = Number(raw);
  if (!Number.isInteger(grade) || grade < MIN_GRADE || grade > MAX_GRADE) return { error: "학년을 골라 주세요." };
  return { grade };
}

async function body(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function listChildren(env, accountId) {
  const r = await env.DB.prepare("SELECT id, name, grade, created_at FROM children WHERE account_id = ? ORDER BY created_at, rowid")
    .bind(accountId)
    .all();
  return r.results || [];
}

export async function handleApi(request, env, account) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  // 값을 바꾸는 요청은 같은 사이트에서 온 것만 받는다
  if (method !== "GET" && !sameOrigin(request)) return bad("허용되지 않은 요청", 403);
  if (!env.DB) return bad("데이터베이스(DB) 설정이 아직 없어요.", 503);

  if (path === "/_api/me" && method === "GET") {
    return json(200, {
      ok: true,
      account: { id: account.id, name: account.name, role: account.role, emergency: Boolean(account.emergency) },
      children: await listChildren(env, account.id),
    });
  }

  if (path === "/_api/children" && method === "POST") {
    const data = await body(request);
    const n = cleanName(data?.name);
    const g = cleanGrade(data?.grade);
    if (n.error || g.error) return bad(n.error || g.error);
    const count = await env.DB.prepare("SELECT COUNT(*) AS c FROM children WHERE account_id = ?").bind(account.id).first();
    if (Number(count?.c) >= MAX_CHILDREN) return bad(`아이는 ${MAX_CHILDREN}명까지 추가할 수 있어요.`);
    const child = { id: childId(), name: n.name, grade: g.grade, created_at: now() };
    await env.DB.batch([
      env.DB.prepare("INSERT INTO children (id, account_id, name, grade, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(child.id, account.id, child.name, child.grade, child.created_at),
      audit(env, account.id, "add_child", child.id, `${child.name} ${child.grade}`),
    ]);
    return json(201, { ok: true, child });
  }

  const childMatch = path.match(/^\/_api\/children\/([a-z0-9]+)$/);
  if (childMatch) {
    const id = childMatch[1];
    // 내 계정의 아이만 바꿀 수 있다
    const child = await env.DB.prepare("SELECT id, name, grade, created_at FROM children WHERE id = ? AND account_id = ?")
      .bind(id, account.id)
      .first();
    if (!child) return bad("없는 프로필이에요.", 404);
    if (method === "PATCH") {
      const data = await body(request);
      const next = { ...child };
      if (data?.name !== undefined) {
        const n = cleanName(data.name);
        if (n.error) return bad(n.error);
        next.name = n.name;
      }
      if (data?.grade !== undefined) {
        const g = cleanGrade(data.grade);
        if (g.error) return bad(g.error);
        next.grade = g.grade;
      }
      await env.DB.batch([
        env.DB.prepare("UPDATE children SET name = ?, grade = ? WHERE id = ?").bind(next.name, next.grade, id),
        audit(env, account.id, "edit_child", id, `${next.name} ${next.grade}`),
      ]);
      return json(200, { ok: true, child: next });
    }
    if (method === "DELETE") {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM children WHERE id = ?").bind(id),
        audit(env, account.id, "delete_child", id, child.name),
      ]);
      return json(200, { ok: true });
    }
  }

  if (path.startsWith("/_api/admin/")) return handleAdmin(request, env, account, path, method);
  return bad("없는 주소예요.", 404);
}

// --- 관리자 -----------------------------------------------------------
async function handleAdmin(request, env, admin, path, method) {
  if (admin.role !== "admin") return bad("관리자만 쓸 수 있어요.", 403);

  if (path === "/_api/admin/accounts" && method === "GET") {
    const r = await env.DB.prepare(
      `SELECT a.id, a.name, a.role, a.status, a.must_change, a.temp_expires, a.created_at, a.last_login_at, a.locked_until,
              (SELECT COUNT(*) FROM children c WHERE c.account_id = a.id) AS children
         FROM accounts a ORDER BY a.created_at DESC`,
    ).all();
    return json(200, { ok: true, accounts: r.results || [] });
  }

  if (path === "/_api/admin/accounts" && method === "POST") {
    const data = await body(request);
    const id = String(data?.id ?? "").trim().toLowerCase();
    const name = String(data?.name ?? "").trim();
    const role = data?.role === "admin" ? "admin" : "parent";
    if (!ID_RULE.test(id)) return bad("아이디는 영문 소문자·숫자·._- 3~32자로 정하세요.");
    if (RESERVED_IDS.has(id) || isEmergency(env, id)) return bad("쓸 수 없는 아이디예요.");
    if (!name || name.length > 40) return bad("보호자 이름을 40자 이내로 입력하세요.");
    const exists = await env.DB.prepare("SELECT 1 FROM accounts WHERE id = ?").bind(id).first();
    if (exists) return bad("이미 있는 아이디예요.");
    const pw = tempPassword();
    const t = now();
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO accounts (id, name, role, status, pw_hash, must_change, temp_expires, session_ver, created_at, created_by)
         VALUES (?, ?, ?, 'active', ?, 1, ?, 1, ?, ?)`,
      ).bind(id, name, role, await hashPassword(pw), t + TEMP_DAYS * 86400, t, admin.id),
      audit(env, admin.id, "create_account", id, role),
    ]);
    return json(201, { ok: true, id, tempPassword: pw, expiresAt: t + TEMP_DAYS * 86400 });
  }

  const m = path.match(/^\/_api\/admin\/accounts\/([a-z0-9._-]+)(\/reset|\/status)?$/);
  if (m) {
    const id = m[1];
    const action = m[2];
    const target = await env.DB.prepare("SELECT id, status FROM accounts WHERE id = ?").bind(id).first();
    if (!target) return bad("없는 계정이에요.", 404);
    if (id === admin.id) return bad("자기 계정은 여기서 바꿀 수 없어요.");

    if (action === "/reset" && method === "POST") {
      const pw = tempPassword();
      const t = now();
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE accounts SET pw_hash = ?, must_change = 1, temp_expires = ?, session_ver = session_ver + 1, fail_count = 0, locked_until = NULL WHERE id = ?",
        ).bind(await hashPassword(pw), t + TEMP_DAYS * 86400, id),
        audit(env, admin.id, "reset_pw", id),
      ]);
      return json(200, { ok: true, id, tempPassword: pw, expiresAt: t + TEMP_DAYS * 86400 });
    }
    if (action === "/status" && method === "POST") {
      const data = await body(request);
      const status = data?.status === "suspended" ? "suspended" : "active";
      await env.DB.batch([
        // 정지하면 지금 로그인도 끊는다
        env.DB.prepare("UPDATE accounts SET status = ?, session_ver = session_ver + 1 WHERE id = ?").bind(status, id),
        audit(env, admin.id, status === "suspended" ? "suspend" : "activate", id),
      ]);
      return json(200, { ok: true, id, status });
    }
    if (!action && method === "DELETE") {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM children WHERE account_id = ?").bind(id),
        env.DB.prepare("DELETE FROM accounts WHERE id = ?").bind(id),
        audit(env, admin.id, "delete_account", id),
      ]);
      return json(200, { ok: true });
    }
  }

  if (path === "/_api/admin/audit" && method === "GET") {
    const r = await env.DB.prepare("SELECT at, actor, action, target, detail FROM audit_log ORDER BY no DESC LIMIT 50").all();
    return json(200, { ok: true, log: r.results || [] });
  }

  return bad("없는 주소예요.", 404);
}
