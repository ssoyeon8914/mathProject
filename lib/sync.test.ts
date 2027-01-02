// @vitest-environment jsdom
/** 기기 간 동기화: 실제 서버 코드(functions)에 기기 두 대를 붙여 본다. 기기는 localStorage 내용을 바꿔 끼워 흉내 낸다 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onRequest } from "@/functions/_middleware.js";
import { sessionCookie } from "@/server/auth.js";
import { addChild, loadChildren, removeChild, setCurrentChildId, getCurrentChildId, toProfile, updateChild, type Child } from "@/lib/account";
import { setCurrentUser } from "@/lib/auth";
import { awardSet, equipItem, getGrowth } from "@/lib/growth";
import { mergeState, stable } from "@/lib/merge";
import { addWrongNotesFromAttempts, getScoreHistory, getWrongNotes, markWrongNoteResolved, removeWrongNote, saveScoreRecord } from "@/lib/storage";
import { hasSynced, snapshot, startSync, syncNow } from "@/lib/sync";
import type { Attempt, ScoreRecord } from "@/types/problem";

const O = "https://math.test";
const MOM = { id: "mom", name: "mom" };
const DAY1 = new Date(2027, 0, 1, 10).getTime();
const DAY = 86_400_000;

let kv: Map<string, string>;
let puts: number;
let online: boolean;
let login: string;
let env: Record<string, unknown>;

async function server(path: string, init: RequestInit = {}) {
  if (!online) throw new TypeError("offline");
  const cookie = (await sessionCookie(env, login, JSON.parse(env.USERS as string)[login])).split(";")[0];
  // jsdom의 Request는 Cookie 헤더를 막으므로 서버가 쓰는 부분만 흉내 낸다
  const headers = new Map(Object.entries({ cookie, origin: O, accept: "application/json" }));
  const request = { url: O + path, method: init.method ?? "GET", headers: { get: (k: string) => headers.get(k.toLowerCase()) ?? null }, text: async () => String(init.body) };
  return onRequest({ request, env, next: async () => new Response("") });
}

const disks: Record<string, Record<string, string>> = {};
let device = "";
/** 다른 기기로 바꿔 앉는다 */
function sitAt(name: string) {
  if (device) disks[device] = { ...localStorage };
  localStorage.clear();
  for (const [k, v] of Object.entries(disks[name] ?? {})) localStorage.setItem(k, v);
  device = name;
}
function pick(child: Child) {
  setCurrentChildId(child.id);
  setCurrentUser(toProfile(child));
}
const kids = () => loadChildren(MOM);
const sync = () => syncNow("mom");
const score = (id: string, finishedAt = DAY1) =>
  ({ id, topicId: "add", grade: 2, difficulty: "easy", correct: 8, total: 10, percent: 80, finishedAt }) as ScoreRecord;
const wrong = (problemId: string, prompt: string, answeredAt: number) =>
  ({ problemId, topicId: "add", prompt, userAnswer: "1", correctAnswer: "2", displayAnswer: "2", isCorrect: false, explanation: "", answeredAt, inputType: "number" }) as Attempt;

/** 휴대폰에서 지우를 만들어 올리고, 태블릿이 받은 상태 */
async function twoDevices() {
  sitAt("phone");
  const [me] = kids();
  updateChild(MOM, me.id, { name: "지우", grade: 3 });
  pick(kids()[0]);
  await sync();
  sitAt("tablet");
  kids();
  await sync();
  pick(kids()[0]);
}

beforeEach(() => {
  localStorage.clear();
  for (const k of Object.keys(disks)) delete disks[k];
  device = "";
  kv = new Map();
  puts = 0;
  online = true;
  login = "mom";
  env = {
    SESSION_SECRET: "test",
    USERS: JSON.stringify({ mom: "pbkdf2_sha256$1$a$b", dad: "pbkdf2_sha256$1$c$d" }),
    PROGRESS: {
      get: async (k: string) => (kv.has(k) ? JSON.parse(kv.get(k)!) : null),
      put: async (k: string, v: string) => { puts++; kv.set(k, v); },
    },
  };
  vi.stubGlobal("fetch", vi.fn(server));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("기기 두 대", () => {
  it("새 기기는 빈 '나' 프로필 대신 서버의 아이와 기록을 받는다", async () => {
    sitAt("phone");
    const [me] = kids();
    updateChild(MOM, me.id, { name: "지우", grade: 3 });
    pick(kids()[0]);
    saveScoreRecord(score("s1"));
    awardSet(8, DAY1);
    await sync();

    sitAt("tablet");
    expect(kids()[0].name).toBe("나");
    expect(await sync()).toBe(true);
    expect(kids()).toMatchObject([{ id: me.id, name: "지우", grade: 3 }]);
    pick(kids()[0]);
    expect(getScoreHistory().map((s) => s.id)).toEqual(["s1"]);
    expect(getGrowth()).toMatchObject({ snacks: 9, streak: 1 });
  });

  it("둘 다 오프라인으로 풀어도 성적은 모두 남고 간식은 더해지며, 여러 번 맞춰도 그대로다", async () => {
    await twoDevices();
    online = false;
    saveScoreRecord(score("t1", DAY1 + DAY));
    awardSet(5, DAY1 + DAY); // 5 + 첫날 보너스 1
    expect(await sync()).toBe(true);
    sitAt("phone");
    saveScoreRecord(score("p1", DAY1));
    awardSet(7, DAY1); // 7 + 1
    online = true;
    await sync();
    sitAt("tablet");
    await sync();
    await sync();
    sitAt("phone");
    await sync();
    expect(getScoreHistory().map((s) => s.id)).toEqual(["t1", "p1"]);
    expect(getGrowth()).toMatchObject({ snacks: 14, streak: 2 });
    const before = puts;
    expect(await sync()).toBe(false);
    expect(puts).toBe(before); // 바뀐 것이 없으면 쓰지 않는다
  });

  it("한 기기에서 해결하거나 지운 오답은 다른 기기에서 되살아나지 않는다", async () => {
    await twoDevices();
    addWrongNotesFromAttempts([wrong("a", "1+1", 1), wrong("b", "2+2", 2), wrong("c", "3+3", 3)]);
    await sync();
    sitAt("phone");
    await sync();
    expect(getWrongNotes()).toHaveLength(3);
    markWrongNoteResolved("wn-a-1");
    removeWrongNote("wn-b-2");
    await sync();
    sitAt("tablet");
    addWrongNotesFromAttempts([wrong("d", "3+3", 9)]); // 같은 문제를 또 틀림 → 최신 것만
    await sync();
    expect(getWrongNotes().map((n) => n.id)).toEqual(["wn-d-9"]);
  });

  it("지운 아이는 다른 기기에서도 사라지고, 이름·학년은 나중에 바꾼 쪽이 남는다", async () => {
    await twoDevices();
    addChild(MOM, "민수", 1);
    await sync();
    sitAt("phone");
    await sync();
    const [jiu, minsu] = kids();
    setCurrentUser(toProfile(minsu));
    saveScoreRecord(score("m1"));
    removeChild(MOM, minsu);
    await new Promise((r) => setTimeout(r, 2));
    updateChild(MOM, jiu.id, { grade: 4 });
    await sync();
    sitAt("tablet");
    localStorage.setItem(`math-kids:${minsu.id}:scores`, "[]");
    await sync();
    expect(kids()).toMatchObject([{ name: "지우", grade: 4 }]);
    expect(localStorage.getItem(`math-kids:${minsu.id}:scores`)).toBeNull();
  });

  it("콩이 꾸미기는 나중에 바꾼 쪽이 남는다", async () => {
    await twoDevices();
    awardSet(40, DAY1);
    equipItem("ribbon");
    await sync();
    sitAt("phone");
    await sync();
    await new Promise((r) => setTimeout(r, 2));
    equipItem(null);
    await sync();
    sitAt("tablet");
    await sync();
    expect(getGrowth().equipped).toBeNull();
  });
});

describe("첫 동기화", () => {
  it("동기화 전에 두 기기에서 따로 만든 같은 이름의 아이는 하나로 잇고 기록을 합친다", async () => {
    for (const [name, id, snacks] of [["phone", "p1", 10], ["tablet", "t1", 20]] as const) {
      sitAt(name);
      addChild(MOM, "지우", 3);
      const jiu = kids().find((c) => c.name === "지우")!;
      pick(jiu);
      saveScoreRecord(score(id));
      localStorage.setItem(`math-kids:${jiu.id}:growth`, JSON.stringify({ snacks, lastDay: "2027-01-01", streak: 1, equipped: null }));
      await sync();
    }
    const jiu = kids().filter((c) => c.name === "지우");
    expect(jiu).toHaveLength(1);
    expect(getCurrentChildId()).toBe(jiu[0].id);
    pick(jiu[0]);
    expect(getScoreHistory().map((s) => s.id).sort()).toEqual(["p1", "t1"]);
    expect(getGrowth().snacks).toBe(30);
  });

  /** 두 기기가 서로의 저장을 보기 전에 서버를 확인한 상황: 첫 확인(GET)에는 둘 다 빈 서버를 본다 */
  async function bothStartEmpty() {
    const seenEmpty = new Set<string>();
    vi.stubGlobal("fetch", vi.fn(async (path: string, init: RequestInit = {}) => {
      if ((init.method ?? "GET") !== "GET" || seenEmpty.has(device)) return server(path, init);
      seenEmpty.add(device);
      const now = kv;
      kv = new Map();
      try {
        return await server(path, init);
      } finally {
        kv = now;
      }
    }));
    for (const name of ["phone", "tablet"]) {
      sitAt(name);
      pick(kids()[0]);
      await sync();
    }
  }
  const settle = async () => {
    for (const name of ["phone", "tablet", "phone", "tablet"]) {
      sitAt(name);
      await sync();
    }
  };

  it("두 기기에서 동시에 처음 로그인해도 '나'는 하나다", async () => {
    await bothStartEmpty();
    await settle();
    expect(kids()).toHaveLength(1);
    expect(puts).toBe(0); // 아직 아무것도 안 한 '나'는 올리지 않는다
    sitAt("phone");
    saveScoreRecord(score("p1"));
    await sync();
    const [me] = kids();
    await settle();
    expect(kids()).toEqual([me]);
    expect(getCurrentChildId()).toBe(me.id);
    pick(kids()[0]);
    expect(getScoreHistory().map((s) => s.id)).toEqual(["p1"]);
  });

  it("동시에 처음 로그인한 뒤 두 기기에서 모두 풀어도 '나' 하나에 기록이 모인다", async () => {
    await bothStartEmpty();
    for (const [name, id] of [["phone", "p1"], ["tablet", "t1"]] as const) {
      sitAt(name);
      pick(kids()[0]);
      saveScoreRecord(score(id));
      await sync();
    }
    await settle();
    for (const name of ["phone", "tablet"]) {
      sitAt(name);
      expect(kids()).toHaveLength(1);
      pick(kids()[0]);
      expect(getScoreHistory().map((s) => s.id).sort()).toEqual(["p1", "t1"]);
    }
  });

  it("한쪽에서 이름을 정하면 다른 기기의 빈 '나'는 그 아이로 바뀐다", async () => {
    await bothStartEmpty();
    sitAt("phone");
    updateChild(MOM, kids()[0].id, { name: "지우", grade: 3 });
    await sync();
    await settle();
    expect(kids().map((c) => c.name)).toEqual(["지우"]);
  });

  it("'나'로 첫 세트를 푸는 중이면 다른 아이를 받아도 풀던 세트가 사라지지 않는다", async () => {
    await bothStartEmpty();
    const [mine] = kids();
    localStorage.setItem(`math-kids:${mine.id}:quiz-problems`, "[{}]");
    sitAt("phone");
    updateChild(MOM, kids()[0].id, { name: "지우", grade: 3 });
    await sync();
    sitAt("tablet");
    await sync();
    await sync();
    expect(kids().map((c) => c.name).sort()).toEqual(["나", "지우"]);
    expect(localStorage.getItem(`math-kids:${mine.id}:quiz-problems`)).toBe("[{}]");
    // 그만두고 세트가 지워지면 빈 '나'도 정리된다
    localStorage.removeItem(`math-kids:${mine.id}:quiz-problems`);
    await sync();
    await settle();
    expect(kids().map((c) => c.name)).toEqual(["지우"]);
  });

  it("아이를 더 만든 기기의 '나'는 그대로 두고 함께 올린다", async () => {
    sitAt("phone");
    kids();
    addChild(MOM, "지우", 3);
    await sync();
    await sync();
    expect(kids().map((c) => c.name)).toEqual(["나", "지우"]);
    sitAt("tablet");
    kids();
    await sync();
    expect(kids().map((c) => c.name)).toEqual(["나", "지우"]);
  });

  it("한 기기에 다른 계정으로 로그인해도 앞 계정의 아이가 넘어가지 않는다", async () => {
    await twoDevices();
    const dad = loadChildren({ id: "dad", name: "dad" });
    expect(dad).toMatchObject([{ name: "나" }]);
    expect(dad[0].id).not.toBe(kids()[0].id);
  });
});

describe("안 될 때", () => {
  it("계정이 바뀌었거나 저장소가 없으면 이 기기 기록을 건드리지 않는다", async () => {
    sitAt("phone");
    kids();
    const before = stable(snapshot("mom"));
    login = "dad"; // 다른 탭에서 아빠로 로그인
    await sync();
    expect(kv.size).toBe(0);
    login = "mom";
    delete env.PROGRESS;
    await sync();
    expect(stable(snapshot("mom"))).toBe(before);
    expect(hasSynced("mom")).toBe(false);
  });

  it("서버는 다른 계정·잘못된 형식·다른 사이트의 저장을 거절한다", async () => {
    const put = (body: string) => server("/_api/progress", { method: "PUT", body }).then((r: Response) => r.status);
    const state = { version: 1, children: [], deleted: {}, records: {} };
    expect(await put("{")).toBe(400);
    expect(await put(JSON.stringify({ account: "dad", state }))).toBe(409);
    expect(await put(JSON.stringify({ account: "mom", state: { version: 1 } }))).toBe(400);
    expect(await put(JSON.stringify({ account: "mom", state }))).toBe(200);
  });

  it("합치기는 이상한 값이 섞여도 멈추지 않는다", () => {
    const odd = { version: 1, children: [null, { id: "__proto__" }, { id: "constructor" }], deleted: {}, records: { constructor: { scores: "x", notes: [1], growth: 3 } } };
    expect(() => mergeState(odd, odd)).not.toThrow();
    expect(({} as Record<string, unknown>).scores).toBeUndefined();
  });
});

it("자동 동기화: 기록이 바뀌면 3초 모아 올리고, 숨겨지면 바로 올린다", async () => {
  await twoDevices();
  vi.useFakeTimers();
  const stop = startSync("mom", () => undefined);
  await vi.advanceTimersByTimeAsync(100);
  const before = puts;
  saveScoreRecord(score("a1"));
  awardSet(3, DAY1);
  await vi.advanceTimersByTimeAsync(2900);
  expect(puts).toBe(before);
  await vi.advanceTimersByTimeAsync(200);
  await vi.waitFor(() => expect(puts).toBe(before + 1));

  saveScoreRecord(score("a2"));
  const spy = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  document.dispatchEvent(new Event("visibilitychange"));
  await vi.waitFor(() => expect(puts).toBe(before + 2), { timeout: 1000 });
  spy.mockRestore();
  stop();
});
