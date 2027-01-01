// 앱이 부르는 JSON API
//   /_api/me        GET      로그인한 계정
//   /_api/progress  GET·PUT  아이 프로필·학습 기록 동기화(progress.js)
//   /_api/users     GET·POST 사용자 관리, 관리자만(accounts.js)
import { handleUsers } from "./accounts.js";
import { handleProgress } from "./progress.js";
import { json } from "./util.js";

export async function handleApi(request, account, env) {
  const path = new URL(request.url).pathname;
  if (path === "/_api/me" && request.method === "GET") {
    return json(200, { ok: true, account: { id: account.id, name: account.id, admin: account.admin } });
  }
  if (path === "/_api/progress") return handleProgress(request, account, env);
  if (path === "/_api/users") return handleUsers(request, account, env);
  return json(404, { ok: false, error: "없는 주소예요." });
}
