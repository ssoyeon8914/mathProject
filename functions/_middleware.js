// 사이트 전체 로그인 (Cloudflare Pages Functions)
// 정적 파일(out/)보다 먼저 모든 요청이 여기를 거친다. 단, public/_routes.json에서 뺀 빌드 파일·아이콘·서비스 워커는
// 여기를 거치지 않는다(공개 저장소의 코드와 같은 내용이라 숨길 것이 없고, 무료 요청 한도를 아낀다).
//
// Cloudflare 설정(Settings → Variables and secrets / Bindings), 운영·미리보기 환경 각각
//   SESSION_SECRET  Secret. 세션 쿠키 서명값(바꾸면 모두 다시 로그인) ← node scripts/auth-admin.mjs secret
//   USERS           Secret. 최고관리자 비상 계정 {"아이디":"pbkdf2_sha256$..."} ← node scripts/auth-admin.mjs users 아이디
//   DB              D1 바인딩. 보호자 계정·아이 프로필·관리 기록 (migrations/0001_init.sql)
//
// 흐름: 관리자가 계정 발급(초기 비밀번호, 7일) → 첫 로그인 때 비밀번호 변경 강제 → 다시 로그인 → 아이 프로필 추가
import { handleApi } from "../server/api.js";
import { currentAccount, handleLogin, handlePassword } from "../server/auth.js";
import { loginPage, notConfiguredPage } from "../server/pages.js";
import { clearCookie, redirect, text } from "../server/util.js";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  if (!env.SESSION_SECRET || (!env.USERS && !env.DB)) return notConfiguredPage();

  // 로그인 없이 쓰는 경로
  if (path === "/_auth/logout") return redirect("/_auth/login", { "Set-Cookie": clearCookie });
  if (path === "/_auth/login") {
    if (request.method === "POST") return handleLogin(request, env);
    const notice = url.searchParams.has("changed") ? "비밀번호를 바꿨어요. 새 비밀번호로 다시 로그인하세요." : "";
    return loginPage({ notice, status: 200 });
  }

  const account = await currentAccount(request, env);
  const wantsPage = ["GET", "HEAD"].includes(request.method) && (request.headers.get("Accept") || "").includes("text/html");
  if (!account) return wantsPage ? loginPage({ next: path + url.search }) : text(401, "로그인이 필요해요.");

  // 초기 비밀번호로 들어온 계정은 변경 화면만
  if (path === "/_auth/password") return handlePassword(request, env, account);
  if (account.must_change) return wantsPage ? redirect("/_auth/password") : text(403, "비밀번호를 먼저 바꿔야 해요.");

  if (path.startsWith("/_api/")) return handleApi(request, env, account);

  // 관리 화면은 관리자만 (화면을 막아도 실제 권한은 /_api/admin/*에서 다시 확인한다)
  if ((path === "/admin" || path.startsWith("/admin/")) && account.role !== "admin") {
    return wantsPage ? redirect("/") : text(403, "관리자만 쓸 수 있어요.");
  }

  const upstream = await context.next();
  const res = new Response(upstream.body, upstream);
  // 로그인한 사람에게만 보이는 화면이므로 공유 캐시에 남기지 않는다
  if ((res.headers.get("Content-Type") || "").includes("text/html")) res.headers.set("Cache-Control", "private, no-store");
  return res;
}
