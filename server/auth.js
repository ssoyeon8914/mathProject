// 로그인과 요청마다의 계정 확인 (html-docs · duoringo 로그인 방식을 바탕으로 함)
// 계정이 어디에 있고 누가 관리하는지는 accounts.js
import { hashOf, isAdmin, noteLogin } from "./accounts.js";
import { loginPage } from "./pages.js";
import { HANGUL, fingerprint, makeCookie, readCookie, redirect, safeNext, sameOrigin, text, verifyPassword } from "./util.js";

/** 로그인에 실패하면 잠시 늦춰서 연속 대입을 어렵게 한다(DB가 없어 잠금 대신) */
const FAIL_DELAY_MS = 600;

/**
 * 요청마다: 쿠키 → 계정이 아직 있는지 → 비밀번호가 그대로인지(지문 비교).
 * 계정을 지우거나 비밀번호를 바꾸면 그 사람의 로그인은 끊긴다(KV 계정은 1분쯤 걸릴 수 있다).
 */
export async function currentAccount(request, env) {
  const c = await readCookie(request, env.SESSION_SECRET);
  if (!c) return null;
  const hash = await hashOf(env, c.id);
  if (!hash || fingerprint(hash) !== c.ver) return null;
  return { id: c.id, exp: c.exp, hash, admin: isAdmin(env, c.id) };
}

/** 로그인 쿠키를 만든다(같은 사람이 같은 비밀번호로 쓰는 동안만 유효) */
export function sessionCookie(env, id, hash) {
  return makeCookie(id, fingerprint(hash), env.SESSION_SECRET);
}

export async function handleLogin(request, env) {
  if (!sameOrigin(request)) return text(403, "허용되지 않은 요청");
  const form = await request.formData().catch(() => null);
  if (!form) return text(400, "잘못된 요청");
  const id = String(form.get("id") || "").trim().toLowerCase();
  const pw = String(form.get("pw") || "");
  const next = safeNext(String(form.get("next") || "/"));
  const hash = await hashOf(env, id);

  if (!(await verifyPassword(pw, hash))) {
    console.log(JSON.stringify({ loginFailed: id.slice(0, 32), pwLength: pw.length, hangul: HANGUL.test(id + pw) }));
    const delay = env.LOGIN_FAIL_DELAY_MS === undefined ? FAIL_DELAY_MS : Number(env.LOGIN_FAIL_DELAY_MS);
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    const error = HANGUL.test(id + pw) ? "한글이 입력됐어요. 한/영 전환 상태를 확인하고 다시 입력하세요." : "아이디 또는 비밀번호가 맞지 않아요.";
    return loginPage({ next, error });
  }
  console.log(JSON.stringify({ login: id }));
  await noteLogin(env, id).catch(() => undefined); // 기록에 실패해도 로그인은 된다
  return redirect(next, { "Set-Cookie": await sessionCookie(env, id, hash) });
}
