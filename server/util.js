// 공용 도우미: 응답, 인코딩, 비밀번호 해시, 세션 쿠키
// (html-docs 자료 열람 사이트의 로그인 코드를 바탕으로 수학탐험에 맞춤. 비밀값은 코드가 아니라 Cloudflare에만 둔다)
export const enc = new TextEncoder();
export const now = () => Math.floor(Date.now() / 1000);

export const ID_RULE = /^[a-z0-9._-]{3,32}$/;
export const RESERVED_IDS = new Set(["admin", "root", "system", "visitor", "superadmin", "local"]);
export const HANGUL = /[ㄱ-ㆎ가-힣]/;
/** 계정 수 상한(관리자 포함) */
export const MAX_USERS = 5;
const PBKDF2_ITER = 20000; // 무료 플랜 CPU 한도(요청당 10ms) 안
const DUMMY_HASH = "pbkdf2_sha256$20000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

// --- 응답 -------------------------------------------------------------
export function text(status, body, headers = {}) {
  return new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}
export function json(status, data, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}
export function redirect(location, headers = {}) {
  return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store", ...headers } });
}
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
export function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}

// --- base64 -----------------------------------------------------------
export function b64ToBytes(s) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function bytesToB64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
export function b64url(bytes) {
  return bytesToB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  return b64ToBytes(s + "=".repeat((4 - (s.length % 4)) % 4));
}
export function equal(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

// --- 비밀번호 ---------------------------------------------------------
async function pbkdf2(pw, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
}
export async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2_sha256$${PBKDF2_ITER}$${bytesToB64(salt)}$${bytesToB64(await pbkdf2(pw, salt, PBKDF2_ITER))}`;
}
// stored가 없으면(없는 아이디) 가짜 해시로 같은 계산을 해서 응답 시간 차이를 없앤다
export async function verifyPassword(pw, stored) {
  const [algo, iterStr, saltB64, hashB64] = String(stored || DUMMY_HASH).split("$");
  const iterations = Number(iterStr);
  if (algo !== "pbkdf2_sha256" || !iterations || !saltB64 || !hashB64) return false;
  const ok = equal(await pbkdf2(pw, b64ToBytes(saltB64), iterations), b64ToBytes(hashB64));
  return Boolean(stored) && ok;
}
export function passwordProblem(pw) {
  if (pw.length < 10) return "비밀번호는 10자 이상이어야 합니다.";
  if (pw.length > 128) return "비밀번호가 너무 깁니다.";
  if (HANGUL.test(pw)) return "한글이 입력됐습니다. 한/영 전환 상태를 확인하세요.";
  if (!/^[\x21-\x7e]+$/.test(pw)) return "영문·숫자·기호만 쓸 수 있습니다(공백 제외).";
  return "";
}
// 헷갈리는 글자(0 O 1 l I)를 뺀 12자 초기 비밀번호
export function tempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/**
 * 비밀번호 해시의 짧은 지문(32비트 수). 세션 쿠키의 "세션 버전" 자리에 넣어서,
 * 비밀번호를 바꾸면(USERS의 해시가 바뀌면) 예전 로그인이 바로 끊기게 한다.
 */
export function fingerprint(stored) {
  let h = 0x811c9dc5;
  for (const ch of String(stored || "")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

// --- 세션 쿠키: 아이디.세션버전.만료.서명 --------------------------------
export const COOKIE = "mk_session";
// 아이들이 쓰는 기기라 자주 다시 로그인하지 않게 길게 둔다(비밀번호를 바꾸거나 관리자가 재발급·정지하면 바로 끊긴다)
export const SESSION_DAYS = 60;
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}
export async function makeCookie(id, ver, secret) {
  const exp = now() + SESSION_DAYS * 86400;
  const payload = `${b64url(enc.encode(id))}.${ver}.${exp}`;
  return `${COOKIE}=${payload}.${await hmac(secret, payload)}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
export const clearCookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
export async function readCookie(request, secret) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return null;
  const parts = m[1].split(".");
  if (parts.length !== 4) return null;
  const [idB64, verStr, expStr, sig] = parts;
  if (Number(expStr) < now()) return null;
  if (!equal(enc.encode(sig), enc.encode(await hmac(secret, `${idB64}.${verStr}.${expStr}`)))) return null;
  try {
    return { id: new TextDecoder().decode(b64urlToBytes(idB64)), ver: Number(verStr), exp: Number(expStr) };
  } catch {
    return null;
  }
}

// --- 로그인 후 이동할 주소 ---------------------------------------------
export function safeNext(p) {
  if (!p || !p.startsWith("/") || p.startsWith("//") || p.startsWith("/\\") || p.startsWith("/_auth/")) return "/";
  try {
    return encodeURI(decodeURI(p)); // 한글 등은 %로 바꿔야 Location 헤더에 넣을 수 있다
  } catch {
    return "/";
  }
}
