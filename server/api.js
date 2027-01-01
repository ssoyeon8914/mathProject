// 앱이 부르는 JSON API
//   /_api/me  GET  로그인한 계정(아이 프로필·기록은 지금은 기기에 저장한다)
// 나중에 DB(KV·D1)로 기록을 옮길 때 이 파일에 API를 더하면 된다.
import { json } from "./util.js";

export async function handleApi(request, account) {
  const path = new URL(request.url).pathname;
  if (path === "/_api/me" && request.method === "GET") {
    return json(200, { ok: true, account: { id: account.id, name: account.id } });
  }
  return json(404, { ok: false, error: "없는 주소예요." });
}
