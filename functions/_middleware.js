// 사이트 전체 로그인 (Cloudflare Pages Functions) — 정해 둔 5명 이내만 쓴다.
// 정적 파일(out/)보다 먼저 모든 요청이 여기를 거친다. 단, public/_routes.json에서 뺀 빌드 파일·아이콘·서비스 워커는
// 여기를 거치지 않는다(공개 저장소의 코드와 같은 내용이라 숨길 것이 없고, 무료 요청 한도를 아낀다).
//
// Cloudflare Secret (운영 환경, node scripts/users.mjs admin push 로 넣는다)
//   USERS           {"아이디":"pbkdf2_sha256$..."} 관리자(비상) 계정. 일반 계정은 앱의 사용자 관리에서 KV에 만든다
//   SESSION_SECRET  세션 쿠키 서명값. 바꾸면 모두 다시 로그인
// KV 바인딩 (Cloudflare 화면 Settings → Bindings)
//   PROGRESS        계정마다 아이 프로필·학습 기록(server/progress.js)과 일반 계정(server/accounts.js). 없으면 관리자 계정만 로그인되고 동기화는 꺼진다
import { handleApi } from "../server/api.js";
import { currentAccount, handleLogin, sessionCookie } from "../server/auth.js";
import { loginPage, notConfiguredPage } from "../server/pages.js";
import { SESSION_DAYS, clearCookie, now, redirect, text } from "../server/util.js";

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  if (!env.SESSION_SECRET || !env.USERS) return notConfiguredPage();

  // 로그인 없이 쓰는 경로
  if (path === "/_auth/logout") return redirect("/_auth/login?out=1", { "Set-Cookie": clearCookie });
  if (path === "/_auth/login") {
    if (request.method === "POST") return handleLogin(request, env);
    return loginPage({ notice: url.searchParams.has("out") ? "로그아웃했어요." : "", status: 200 });
  }

  const account = await currentAccount(request, env);
  const wantsPage = ["GET", "HEAD"].includes(request.method) && (request.headers.get("Accept") || "").includes("text/html");
  if (!account) return wantsPage ? loginPage({ next: path + url.search }) : text(401, "로그인이 필요해요.");

  let res;
  if (path.startsWith("/_api/")) res = await handleApi(request, account, env);
  else {
    const upstream = await context.next();
    res = new Response(upstream.body, upstream);
    // 로그인한 사람에게만 보이는 화면이므로 공유 캐시에 남기지 않는다
    if ((res.headers.get("Content-Type") || "").includes("text/html")) res.headers.set("Cache-Control", "private, no-store");
  }
  // 로그인 기간이 절반 넘게 지났으면 늘려 준다(자주 쓰는 사람은 다시 로그인할 일이 없게)
  if (account.exp - now() < (SESSION_DAYS / 2) * 86400) res.headers.append("Set-Cookie", await sessionCookie(env, account.id, account.hash));
  return res;
}
