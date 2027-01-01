// 사용자 계정 — 관리자가 앱 안 "사용자 관리"(/admin)이나 터미널(scripts/users.mjs)에서
// 추가·비밀번호 재발급·삭제한다. 두 곳 모두 아래 changeUser를 쓰므로 규칙과 목록이 같다 (duoringo 방식)
//   관리자(비상) 계정: Cloudflare Secret USERS. 터미널(users.mjs admin …)로만 바꾼다. KV가 망가져도 로그인된다
//   일반 계정:        KV(PROGRESS) account:아이디 = {id, hash, note, createdAt, resetAt?}  (metadata에는 hash를 뺀 값)
//                     login:아이디 = 마지막 로그인 시각(metadata). 계정과 따로 두어, 로그인 기록이 방금 재발급한 비밀번호를 덮지 않게 한다
import { ID_RULE, MAX_USERS, RESERVED_IDS, hashPassword, json, sameOrigin, tempPassword } from "./util.js";

const NOTE_MAX = 30;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** Secret USERS: {"아이디":"pbkdf2_sha256$..."} */
function secretUsers(env) {
  try {
    const u = JSON.parse(env.USERS || "{}");
    return u && typeof u === "object" && !Array.isArray(u) ? u : {};
  } catch {
    return {};
  }
}

/** Secret에 있는 계정이 관리자다. 저장소가 공개라 관리자 아이디를 코드에 적지 않는다 */
export const isAdmin = (env, id) => has(secretUsers(env), id);

/** 로그인할 수 있는 계정의 비밀번호 해시. 없으면 undefined. KV는 30초까지 예전 값일 수 있다 */
export async function hashOf(env, id) {
  const secret = secretUsers(env);
  if (has(secret, id)) return secret[id];
  if (!env.PROGRESS || !ID_RULE.test(id)) return undefined;
  const account = await env.PROGRESS.get(`account:${id}`, { type: "json", cacheTtl: 30 });
  return account?.hash;
}

/** 마지막 로그인 시각을 남긴다(사용자 관리 목록용) */
export async function noteLogin(env, id) {
  if (!env.PROGRESS || isAdmin(env, id)) return;
  await env.PROGRESS.put(`login:${id}`, "1", { metadata: { id, at: new Date().toISOString() } });
}

async function listMeta(env, prefix) {
  return (await env.PROGRESS.list({ prefix })).keys.map((k) => k.metadata).filter(Boolean);
}

/** 관리자와 일반 계정 목록(해시 제외) */
export async function listUsers(env) {
  const [accounts, logins] = await Promise.all([listMeta(env, "account:"), listMeta(env, "login:")]);
  const lastLogin = new Map(logins.map((l) => [l.id, l.at]));
  const admins = Object.keys(secretUsers(env));
  return [
    ...admins.map((id) => ({ id, admin: true })),
    ...accounts
      .filter((a) => !admins.includes(a.id))
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((a) => ({ ...a, note: decodeURIComponent(a.note || ""), admin: false, lastLogin: lastLogin.get(a.id) ?? null })),
  ];
}

function save(env, account) {
  const { id, note, createdAt } = account;
  // metadata는 영문만 안전하므로 메모는 바꿔 넣는다
  return env.PROGRESS.put(`account:${id}`, JSON.stringify(account), { metadata: { id, note: encodeURIComponent(note), createdAt } });
}

const fail = (status, error) => json(status, { ok: false, error });

/** /_api/users — 관리자만. GET 목록, POST {action: add|reset|remove, id, note?} */
export async function handleUsers(request, me, env) {
  if (!isAdmin(env, me.id)) return fail(403, "관리자만 쓸 수 있어요.");
  if (!env.PROGRESS) return fail(503, "저장소(PROGRESS)가 아직 없어요. Cloudflare에서 KV를 연결해 주세요.");
  if (request.method === "GET") return json(200, { ok: true, max: MAX_USERS, users: await listUsers(env) });
  if (request.method !== "POST") return fail(405, "쓸 수 없는 방식이에요.");
  if (!sameOrigin(request)) return fail(403, "허용되지 않은 요청");
  return changeUser(env, await request.json().catch(() => null), me.id);
}

/** 일반 계정을 바꾼다. 권한은 부르는 쪽이 먼저 확인한다 */
export async function changeUser(env, body, by) {
  const id = String(body?.id ?? "").trim().toLowerCase();
  if (!ID_RULE.test(id)) return fail(400, "아이디는 영문 소문자·숫자·._- 3~32자로 정해 주세요.");
  if (isAdmin(env, id)) return fail(403, "관리자 계정은 여기서 바꿀 수 없어요. 터미널(node scripts/users.mjs admin …)로 바꿔 주세요.");
  const current = await env.PROGRESS.get(`account:${id}`, { type: "json", cacheTtl: 30 });
  const log = (event) => console.log(JSON.stringify({ [event]: id, by }));

  if (body.action === "add") {
    if (RESERVED_IDS.has(id)) return fail(400, "쓸 수 없는 아이디예요.");
    if (current) return fail(409, "이미 있는 아이디예요. 비밀번호를 새로 주려면 재발급을 누르세요.");
    if ((await listUsers(env)).length >= MAX_USERS) return fail(409, `계정은 관리자를 포함해 ${MAX_USERS}명까지예요.`);
    const password = tempPassword();
    const note = Array.from(String(body.note ?? "").toWellFormed().trim()).slice(0, NOTE_MAX).join("");
    const user = { id, note, createdAt: new Date().toISOString() };
    await save(env, { ...user, hash: await hashPassword(password) });
    log("accountAdded");
    return json(200, { ok: true, password, user: { ...user, admin: false, lastLogin: null } });
  }
  if (!current) return fail(404, "없는 아이디예요.");
  if (body.action === "reset") {
    const password = tempPassword();
    // 해시가 바뀌면 그 계정의 기존 로그인은 모두 풀린다
    await save(env, { ...current, hash: await hashPassword(password), resetAt: new Date().toISOString() });
    log("accountReset");
    return json(200, { ok: true, id, password });
  }
  if (body.action === "remove") {
    // 학습 기록(progress:아이디)은 남긴다. 같은 아이디로 다시 추가하면 이어진다
    await Promise.all([env.PROGRESS.delete(`account:${id}`), env.PROGRESS.delete(`login:${id}`)]);
    log("accountRemoved");
    return json(200, { ok: true, id });
  }
  return fail(400, "알 수 없는 요청이에요.");
}
