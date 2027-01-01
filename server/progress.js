// 학습 기록 API — 계정마다 JSON 하나를 Cloudflare KV에 둔다 (duoringo 방식)
//   GET /_api/progress                     → { ok, account, state }  (아직 없으면 state는 null)
//   PUT /_api/progress {account, state}    → 저장된 기록과 합쳐 저장하고, 합친 결과를 돌려준다
// KV 바인딩 PROGRESS, 키 progress:아이디. 나중에 D1로 바꿀 때는 load·save만 바꾼다.
import { isState, mergeState, stable } from "../lib/merge.js";
import { json, sameOrigin } from "./util.js";

const MAX_BODY = 3_000_000; // 아이 8명 × (성적 50 + 오답 100)보다 넉넉하게

async function load(env, id) {
  const doc = await env.PROGRESS.get(`progress:${id}`, { type: "json", cacheTtl: 30 });
  return isState(doc?.state) ? doc.state : null;
}
const save = (env, id, state) => env.PROGRESS.put(`progress:${id}`, JSON.stringify({ savedAt: new Date().toISOString(), state }));

export async function handleProgress(request, account, env) {
  const fail = (status, error) => json(status, { ok: false, error });
  if (!env.PROGRESS) return fail(503, "기록 저장소(PROGRESS)가 아직 없어요.");
  const reply = (state) => json(200, { ok: true, account: account.id, state });
  if (request.method === "GET") return reply(await load(env, account.id));
  if (request.method !== "PUT") return fail(405, "쓸 수 없는 방식이에요.");
  if (!sameOrigin(request)) return fail(403, "허용되지 않은 요청");
  if (Number(request.headers.get("Content-Length")) > MAX_BODY) return fail(413, "기록이 너무 커요.");
  const text = await request.text();
  if (text.length > MAX_BODY) return fail(413, "기록이 너무 커요.");
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, "JSON 오류");
  }
  // 다른 탭에서 계정을 바꿔 로그인했으면 남의 계정에 기록이 섞이지 않게 막는다
  if (body?.account !== account.id) return fail(409, "로그인한 계정이 바뀌었어요.");
  if (!isState(body.state)) return fail(400, "기록 형식 오류");
  const saved = await load(env, account.id);
  const merged = mergeState(saved, body.state);
  if (!saved || stable(saved) !== stable(merged)) await save(env, account.id, merged);
  return reply(merged);
}
