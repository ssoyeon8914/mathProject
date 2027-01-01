// 학습 기록 합치기 — 앱(lib/sync.ts)과 서버(server/progress.js)가 같이 쓴다. 바꾸면 양쪽에 그대로 적용된다.
// Cloudflare Functions와 로컬 개발 서버(Node)가 그대로 읽도록 JS로 둔다.
//
// 문서 하나 = 로그인 계정 하나: { version, children: [아이], deleted: {아이 id: 지운 시각}, records: {아이 id: 기록} }
// 어느 쪽 순서로, 몇 번을 합쳐도 기록이 사라지거나 두 배가 되지 않게 한다.
//  - 성적: id로 합집합(최근 50세트) · 오답 노트: id로 합집합, 한쪽에서 해결했으면 해결
//  - 간식: 기기마다 번 만큼 따로 세어(by) 더한다. 두 기기에서 따로 풀어도 둘 다 남는다
//  - 아이 이름·학년, 콩이 꾸미기: 나중에 바꾼 쪽 · 지운 아이: 어느 기기에서도 되살아나지 않는다
export const VERSION = 1;
export const MAX_SCORES = 50;
export const MAX_NOTES = 100;

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const num = (v) => (Number.isFinite(v) ? v : 0);
const withId = (list) => (Array.isArray(list) ? list.filter((x) => isObject(x) && typeof x.id === "string" && x.id) : []);
const byTime = (key) => (x, y) => num(y[key]) - num(x[key]) || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);

/** 속성 순서와 상관없이 같은 내용이면 같은 글자가 되는 JSON (달라졌는지 비교용) */
export function stable(value) {
  return JSON.stringify(value, (_, v) => (isObject(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
}

/** 형식이 맞는 기록 문서인지 */
export function isState(s) {
  return isObject(s) && s.version === VERSION && Array.isArray(s.children) && isObject(s.records) && isObject(s.deleted);
}

/** 같은 문제인지 가리는 열쇠. 시계처럼 글은 같고 그림만 다른 문제가 있어 그림까지 본다 */
export function problemKey(p) {
  return p.visual ? `${p.prompt}\n${stable(p.visual)}` : p.prompt;
}

function unionById(a, b, pick) {
  const map = new Map(withId(a).map((x) => [x.id, x]));
  for (const x of withId(b)) map.set(x.id, map.has(x.id) ? pick(map.get(x.id), x) : x);
  return [...map.values()];
}

function mergeNotes(a, b) {
  const all = unionById(a, b, (x, y) => (y.resolved && !x.resolved ? { ...x, resolved: true } : x));
  // 같은 문제를 나중에 또 틀렸으면 그 전의 안 푼 노트는 버린다(lib/storage.ts의 규칙과 같다)
  const newest = new Map();
  for (const n of all) newest.set(problemKey(n), Math.max(newest.get(problemKey(n)) ?? 0, num(n.savedAt)));
  const open = all.filter((n) => !n.resolved && num(n.savedAt) >= newest.get(problemKey(n)));
  const done = all.filter((n) => n.resolved);
  return [...open.sort(byTime("savedAt")), ...done.sort(byTime("savedAt"))].slice(0, MAX_NOTES);
}

/** YYYY-MM-DD → 날 번호 (시간대와 상관없음) */
const dayNumber = (day) => Date.parse(`${day}T00:00:00Z`) / 86_400_000;

/** 연속 출석: 나중에 푼 쪽 기준. 두 기기에서 번갈아 풀어 날짜가 이어지면 이어서 센다 */
function mergeStreak(a, b) {
  const [n, o] = (a.lastDay ?? "") >= (b.lastDay ?? "") ? [a, b] : [b, a];
  if (!n.lastDay || !o.lastDay) return { lastDay: n.lastDay ?? null, streak: num(n.streak) };
  const nEnd = dayNumber(n.lastDay);
  const oEnd = dayNumber(o.lastDay);
  const nStart = nEnd - num(n.streak) + 1;
  const start = oEnd >= nStart - 1 ? Math.min(nStart, oEnd - num(o.streak) + 1) : nStart;
  return { lastDay: n.lastDay, streak: num(nEnd - start + 1) };
}

function mergeGrowth(a, b) {
  if (!isObject(a) && !isObject(b)) return null;
  a = isObject(a) ? a : b;
  b = isObject(b) ? b : a;
  const [x, y] = [a, b].map((g) => (isObject(g.by) ? g.by : { old: num(g.snacks) }));
  const by = { ...x };
  for (const [device, n] of Object.entries(y)) by[device] = Math.max(has(by, device) ? num(by[device]) : 0, num(n));
  const look = num(b.equippedAt) > num(a.equippedAt) ? b : a;
  return {
    snacks: Object.values(by).reduce((sum, n) => sum + num(n), 0),
    ...mergeStreak(a, b),
    equipped: look.equipped ?? null,
    equippedAt: num(look.equippedAt),
    by,
  };
}

function mergeRecord(a, b) {
  return {
    scores: unionById(a?.scores, b?.scores, (x) => x).sort(byTime("finishedAt")).slice(0, MAX_SCORES),
    notes: mergeNotes(a?.notes, b?.notes),
    growth: mergeGrowth(a?.growth, b?.growth),
  };
}

/** 두 기록 문서를 합친다. 아이 순서는 a(서버 기록)를 따른다 */
export function mergeState(a, b) {
  const deleted = Object.create(null);
  for (const s of [a, b]) for (const [id, at] of Object.entries(s?.deleted ?? {})) deleted[id] = Math.max(num(deleted[id]), num(at));
  const children = unionById(a?.children, b?.children, (x, y) => (num(y.updatedAt) > num(x.updatedAt) ? y : x)).filter((c) => !(c.id in deleted));
  const records = Object.create(null);
  const recordOf = (s, id) => (s && has(s.records, id) ? s.records[id] : null);
  for (const { id } of children) records[id] = mergeRecord(recordOf(a, id), recordOf(b, id));
  return { version: VERSION, children, deleted, records };
}
