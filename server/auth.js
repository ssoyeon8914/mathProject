// 로그인과 요청마다의 계정 확인 — 계정은 Cloudflare Secret USERS 하나에 둔다(DB 없음, 5명 이내)
// (html-docs · duoringo 로그인 방식을 바탕으로 함. 계정 추가·삭제·비밀번호 변경은 scripts/users.mjs)
import { loginPage } from "./pages.js";
import { HANGUL, fingerprint, makeCookie, readCookie, redirect, safeNext, sameOrigin, text, verifyPassword } from "./util.js";

/** 로그인에 실패하면 잠시 늦춰서 연속 대입을 어렵게 한다(DB가 없어 잠금 대신) */
const FAIL_DELAY_MS = 600;

/** Secret USERS: {"아이디":"pbkdf2_sha256$..."} */
export function users(env) {
  try {
    const u = JSON.parse(env.USERS || "{}");
    return u && typeof u === "object" && !Array.isArray(u) ? u : {};
  } catch {
    return {};
  }
}
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/**
 * 요청마다: 쿠키 → USERS에 아직 있는지 → 비밀번호가 그대로인지(지문 비교).
 * USERS에서 빼거나 비밀번호를 바꾸면 그 사람의 로그인은 바로 끊긴다.
 */
export async function currentAccount(request, env) {
  const c = await readCookie(request, env.SESSION_SECRET);
  if (!c) return null;
  const list = users(env);
  if (!has(list, c.id) || fingerprint(list[c.id]) !== c.ver) return null;
  return { id: c.id, exp: c.exp };
}

/** 로그인 쿠키를 만든다(같은 사람이 같은 비밀번호로 쓰는 동안만 유효) */
export function sessionCookie(env, id) {
  return makeCookie(id, fingerprint(users(env)[id]), env.SESSION_SECRET);
}

export async function handleLogin(request, env) {
  if (!sameOrigin(request)) return text(403, "허용되지 않은 요청");
  const form = await request.formData().catch(() => null);
  if (!form) return text(400, "잘못된 요청");
  const id = String(form.get("id") || "").trim().toLowerCase();
  const pw = String(form.get("pw") || "");
  const next = safeNext(String(form.get("next") || "/"));
  const list = users(env);

  if (!(await verifyPassword(pw, has(list, id) ? list[id] : undefined))) {
    console.log(JSON.stringify({ loginFailed: id.slice(0, 32), pwLength: pw.length, hangul: HANGUL.test(id + pw) }));
    const delay = env.LOGIN_FAIL_DELAY_MS === undefined ? FAIL_DELAY_MS : Number(env.LOGIN_FAIL_DELAY_MS);
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    const error = HANGUL.test(id + pw) ? "한글이 입력됐어요. 한/영 전환 상태를 확인하고 다시 입력하세요." : "아이디 또는 비밀번호가 맞지 않아요.";
    return loginPage({ next, error });
  }
  console.log(JSON.stringify({ login: id }));
  return redirect(next, { "Set-Cookie": await sessionCookie(env, id) });
}
