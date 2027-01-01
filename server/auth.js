// 로그인·비밀번호 변경과 요청마다의 계정 확인
// (html-docs 로그인 코드를 바탕으로 함. 사용 신청 화면·Turnstile은 빼고 관리자가 직접 발급한다)
import { loginPage, passwordPage } from "./pages.js";
import {
  HANGUL, ID_RULE, clearCookie, hashPassword, makeCookie, now, passwordProblem,
  readCookie, redirect, safeNext, sameOrigin, text, verifyPassword,
} from "./util.js";

const LOCK_AFTER = 5;
const LOCK_SECONDS = 15 * 60;

// Secret USERS의 계정 = 최고관리자 비상 계정(D1과 무관하게 항상 로그인 가능)
export function emergencyUsers(env) {
  try {
    const u = JSON.parse(env.USERS || "{}");
    return u && typeof u === "object" ? u : {};
  } catch {
    return {};
  }
}
export const isEmergency = (env, id) => Object.prototype.hasOwnProperty.call(emergencyUsers(env), id);

function emergencyIdentity(id) {
  return { id, name: id, role: "admin", status: "active", session_ver: 0, must_change: 0, emergency: true };
}

async function loadAccount(env, id) {
  if (isEmergency(env, id)) return emergencyIdentity(id);
  if (!env.DB) return null;
  const row = await env.DB.prepare("SELECT * FROM accounts WHERE id = ?").bind(id).first();
  return row ? { ...row, emergency: false } : null;
}

// 요청마다: 쿠키 → 계정 → 상태·세션 버전 확인
export async function currentAccount(request, env) {
  const c = await readCookie(request, env.SESSION_SECRET);
  if (!c) return null;
  const a = await loadAccount(env, c.id);
  if (!a || a.status !== "active" || Number(a.session_ver) !== c.ver) return null;
  return a;
}

export function audit(env, actor, action, target, detail = "") {
  return env.DB.prepare("INSERT INTO audit_log (at, actor, action, target, detail) VALUES (?, ?, ?, ?, ?)")
    .bind(now(), actor, action, target ?? null, String(detail).slice(0, 300));
}

// --- 로그인 -----------------------------------------------------------
export async function handleLogin(request, env) {
  if (!sameOrigin(request)) return text(403, "허용되지 않은 요청");
  const form = await request.formData().catch(() => null);
  if (!form) return text(400, "잘못된 요청");
  const id = String(form.get("id") || "").trim().toLowerCase();
  const pw = String(form.get("pw") || "");
  const next = safeNext(String(form.get("next") || "/"));
  const fail = (error) => loginPage({ next, error });

  if (isEmergency(env, id)) {
    if (!(await verifyPassword(pw, emergencyUsers(env)[id]))) return fail(failMessage(id, pw));
    console.log(JSON.stringify({ login: id, emergency: true }));
    return redirect(next, { "Set-Cookie": await makeCookie(id, 0, env.SESSION_SECRET) });
  }

  const row = env.DB && ID_RULE.test(id) ? await env.DB.prepare("SELECT * FROM accounts WHERE id = ?").bind(id).first() : null;
  const t = now();
  if (row && row.locked_until && row.locked_until > t) {
    return fail(`로그인 실패가 많아 잠시 잠겼어요. ${Math.ceil((row.locked_until - t) / 60)}분 뒤에 다시 해 보세요.`);
  }
  const ok = await verifyPassword(pw, row && row.pw_hash);
  if (!ok || row.status !== "active") {
    if (row && !ok) {
      const count = row.fail_count + 1;
      await env.DB.prepare("UPDATE accounts SET fail_count = ?, locked_until = ? WHERE id = ?")
        .bind(count >= LOCK_AFTER ? 0 : count, count >= LOCK_AFTER ? t + LOCK_SECONDS : null, id).run();
    }
    console.log(JSON.stringify({ loginFailed: id.slice(0, 32), pwLength: pw.length, hangul: HANGUL.test(id + pw) }));
    return fail(row && ok && row.status !== "active" ? "사용이 멈춘 계정이에요. 관리자에게 문의하세요." : failMessage(id, pw));
  }
  if (row.must_change && row.temp_expires && row.temp_expires < t) {
    return fail("초기 비밀번호가 만료됐어요. 관리자에게 재발급을 요청하세요.");
  }
  await env.DB.prepare("UPDATE accounts SET fail_count = 0, locked_until = NULL, last_login_at = ? WHERE id = ?").bind(t, id).run();
  console.log(JSON.stringify({ login: id }));
  const cookie = await makeCookie(id, row.session_ver, env.SESSION_SECRET);
  return redirect(row.must_change ? "/_auth/password" : next, { "Set-Cookie": cookie });
}
function failMessage(id, pw) {
  return HANGUL.test(id + pw) ? "한글이 입력됐어요. 한/영 전환 상태를 확인하고 다시 입력하세요." : "아이디 또는 비밀번호가 맞지 않아요.";
}

// --- 비밀번호 변경 -----------------------------------------------------
export async function handlePassword(request, env, account) {
  if (account.emergency) return passwordPage({ emergency: true });
  const forced = Boolean(account.must_change);
  if (request.method !== "POST") return passwordPage({ forced });
  if (!sameOrigin(request)) return text(403, "허용되지 않은 요청");
  const form = await request.formData().catch(() => null);
  if (!form) return text(400, "잘못된 요청");
  const current = String(form.get("current") || "");
  const pw1 = String(form.get("pw1") || "");
  const pw2 = String(form.get("pw2") || "");
  const again = (error) => passwordPage({ forced, error, status: 400 });
  if (!(await verifyPassword(current, account.pw_hash))) return again(forced ? "초기 비밀번호가 맞지 않아요." : "현재 비밀번호가 맞지 않아요.");
  if (pw1 !== pw2) return again("새 비밀번호 두 개가 달라요.");
  const problem = passwordProblem(pw1);
  if (problem) return again(problem);
  if (pw1 === current) return again("이전 비밀번호와 다르게 정하세요.");
  await env.DB.batch([
    env.DB.prepare("UPDATE accounts SET pw_hash = ?, must_change = 0, temp_expires = NULL, session_ver = session_ver + 1 WHERE id = ?")
      .bind(await hashPassword(pw1), account.id),
    audit(env, account.id, "change_pw", account.id, forced ? "초기 비밀번호 변경" : ""),
  ]);
  // 기존 로그인은 모두 끊겼으므로 쿠키를 지우고 다시 로그인하게 한다
  return redirect("/_auth/login?changed=1", { "Set-Cookie": clearCookie });
}
