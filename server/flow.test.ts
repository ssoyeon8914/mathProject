/**
 * 로그인 흐름 시험 (Cloudflare Pages Functions를 Node에서 직접 부른다). 관리자 계정은 Secret USERS, 일반 계정은 KV.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { onRequest } from "@/functions/_middleware.js";
import { hashPassword } from "@/server/util.js";

const O = "https://math.test";
const PW = "Parent-Pass-9";
type Env = Record<string, unknown>;
let env: Env;

async function usersJson(entries: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const [id, pw] of Object.entries(entries)) out[id] = await hashPassword(pw);
  return JSON.stringify(out);
}

beforeEach(async () => {
  env = { SESSION_SECRET: "test-secret", USERS: await usersJson({ mom: PW, dad: "Dad-Pass-1234" }), LOGIN_FAIL_DELAY_MS: 0 };
});

type CallOptions = { method?: string; cookie?: string; form?: Record<string, string>; json?: unknown; accept?: string; origin?: string | null };

async function call(path: string, { method = "GET", cookie = "", form, json, accept = "text/html", origin = O }: CallOptions = {}) {
  const headers: Record<string, string> = { Accept: accept };
  if (cookie) headers.Cookie = cookie;
  if (origin) headers.Origin = origin;
  const body = form ? new URLSearchParams(form) : json ? JSON.stringify(json) : undefined;
  if (form) headers["Content-Type"] = "application/x-www-form-urlencoded";
  const res: Response = await onRequest({
    request: new Request(O + path, { method, headers, body }),
    env,
    next: async () => new Response("<html>APP " + path + "</html>", { headers: { "Content-Type": "text/html" } }),
  });
  return { status: res.status, text: await res.text(), location: res.headers.get("Location"), cookie: (res.headers.get("Set-Cookie") || "").split(";")[0] };
}

const login = (id: string, pw: string) => call("/_auth/login", { method: "POST", form: { id, pw, next: "/quiz" } });

describe("로그인", () => {
  it("설정(USERS·SESSION_SECRET)이 없으면 모든 화면이 503", async () => {
    env = { SESSION_SECRET: "x" };
    expect((await call("/")).status).toBe(503);
    env = { USERS: "{}" };
    expect((await call("/")).status).toBe(503);
  });

  it("로그인 전: 화면은 로그인 페이지(401, 돌아갈 주소 포함), API는 401", async () => {
    const page = await call("/notes");
    expect(page.status).toBe(401);
    expect(page.text).toContain('name="next" value="/notes"');
    expect((await call("/_api/me", { accept: "application/json" })).status).toBe(401);
  });

  it("맞는 비밀번호면 돌아갈 주소로 보내고 쿠키를 준다, 틀리거나 없는 계정은 실패", async () => {
    expect((await login("mom", "wrong-password")).text).toContain("아이디 또는 비밀번호가 맞지 않아요");
    expect((await login("nobody", PW)).text).toContain("아이디 또는 비밀번호가 맞지 않아요");
    expect((await login("mom", "한글비밀번호")).text).toContain("한글이 입력됐어요");
    const ok = await login("MOM", PW); // 아이디는 소문자로 맞춘다
    expect(ok.status).toBe(303);
    expect(ok.location).toBe("/quiz");
    expect(ok.cookie).toMatch(/^mk_session=/);
    expect((await call("/", { cookie: ok.cookie })).text).toContain("APP /");
    const me = await call("/_api/me", { cookie: ok.cookie, accept: "application/json" });
    expect(JSON.parse(me.text)).toEqual({ ok: true, account: { id: "mom", name: "mom", admin: true } });
  });

  it("다른 사이트에서 보낸 로그인 요청은 막는다", async () => {
    const r = await call("/_auth/login", { method: "POST", form: { id: "mom", pw: PW }, origin: "https://evil.test" });
    expect(r.status).toBe(403);
  });

  it("로그인 후 돌아갈 주소로 바깥 사이트는 받지 않는다", async () => {
    const r = await call("/_auth/login", { method: "POST", form: { id: "mom", pw: PW, next: "//evil.test" } });
    expect(r.location).toBe("/");
  });

  it("로그아웃하면 쿠키를 지우고 로그인 화면으로", async () => {
    const out = await call("/_auth/logout");
    expect(out.location).toBe("/_auth/login?out=1");
    expect(out.cookie).toBe("mk_session=");
    expect((await call("/_auth/login?out=1")).text).toContain("로그아웃했어요");
  });
});

describe("계정 관리(USERS)에 따라 바로 끊기", () => {
  it("USERS에서 빼면 그 사람의 로그인은 바로 끊긴다", async () => {
    const { cookie } = await login("dad", "Dad-Pass-1234");
    expect((await call("/", { cookie })).status).toBe(200);
    env.USERS = await usersJson({ mom: PW });
    expect((await call("/", { cookie })).status).toBe(401);
  });

  it("비밀번호를 바꾸면(해시가 바뀌면) 예전 로그인이 끊기고 새 비밀번호로 들어온다", async () => {
    const { cookie } = await login("mom", PW);
    env.USERS = await usersJson({ mom: "New-Pass-1234", dad: "Dad-Pass-1234" });
    expect((await call("/", { cookie })).status).toBe(401);
    expect((await login("mom", PW)).status).toBe(401);
    expect((await login("mom", "New-Pass-1234")).status).toBe(303);
  });

  it("SESSION_SECRET을 바꾸면 모두 다시 로그인", async () => {
    const { cookie } = await login("mom", PW);
    env.SESSION_SECRET = "rotated";
    expect((await call("/", { cookie })).status).toBe(401);
  });

  it("USERS 값이 깨져 있으면 아무도 로그인하지 못한다(열어 두지 않음)", async () => {
    env.USERS = "not json";
    expect((await login("mom", PW)).status).toBe(401);
  });
});

/** Cloudflare KV 흉내(쓰는 기능만) */
function fakeKv() {
  const data = new Map<string, { value: string; metadata?: unknown }>();
  return {
    data,
    get: async (key: string) => (data.has(key) ? JSON.parse(data.get(key)!.value) : null),
    put: async (key: string, value: string, options?: { metadata?: unknown }) => void data.set(key, { value, metadata: options?.metadata }),
    delete: async (key: string) => void data.delete(key),
    list: async ({ prefix }: { prefix: string }) => ({
      keys: [...data].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.metadata })),
    }),
  };
}

describe("사용자 관리(/_api/users)", () => {
  let kv: ReturnType<typeof fakeKv>;
  let admin: string;
  beforeEach(async () => {
    kv = fakeKv();
    env.PROGRESS = kv;
    admin = (await login("mom", PW)).cookie;
  });
  async function users(cookie: string, json?: unknown, origin?: string) {
    const r = await call("/_api/users", { method: json ? "POST" : "GET", cookie, json, accept: "application/json", ...(origin ? { origin } : {}) });
    return { status: r.status, body: JSON.parse(r.text.startsWith("{") ? r.text : "{}") };
  }

  it("추가한 사람은 배포 없이 바로 로그인하고, 목록에 메모·최근 로그인이 보이며 해시는 나가지 않는다", async () => {
    const added = await users(admin, { action: "add", id: " Minsu ", note: "민수네" });
    expect(added.body).toMatchObject({ ok: true, user: { id: "minsu", note: "민수네", admin: false, lastLogin: null } });
    const ok = await login("minsu", added.body.password);
    expect(ok.status).toBe(303);
    expect(JSON.parse((await call("/_api/me", { cookie: ok.cookie })).text).account).toEqual({ id: "minsu", name: "minsu", admin: false });
    const list = await users(admin);
    expect(list.body.users.map((u: { id: string; admin: boolean }) => [u.id, u.admin])).toEqual([["mom", true], ["dad", true], ["minsu", false]]);
    expect(list.body.users[2]).toMatchObject({ note: "민수네", lastLogin: expect.any(String) });
    expect(JSON.stringify(list.body)).not.toContain("pbkdf2");
    expect([...kv.data.values()].some((v) => v.value.includes(added.body.password))).toBe(false);
  });

  it("일반 계정·로그인 전·다른 사이트의 요청은 막는다", async () => {
    const { password } = (await users(admin, { action: "add", id: "minsu" })).body;
    const { cookie } = await login("minsu", password);
    expect((await users(cookie)).status).toBe(403);
    expect((await users(cookie, { action: "add", id: "friend" })).status).toBe(403);
    expect((await users("")).status).toBe(401);
    expect((await users(admin, { action: "add", id: "friend" }, "https://evil.test")).status).toBe(403);
    expect(kv.data.has("account:friend")).toBe(false);
  });

  it("재발급하면 예전 로그인·비밀번호가 끊기고, 삭제하면 못 들어오지만 학습 기록은 남는다", async () => {
    const first = (await users(admin, { action: "add", id: "minsu" })).body.password;
    const old = (await login("minsu", first)).cookie;
    await kv.put("progress:minsu", "{}");
    const second = (await users(admin, { action: "reset", id: "minsu" })).body.password;
    expect((await call("/", { cookie: old })).status).toBe(401);
    expect((await login("minsu", first)).status).toBe(401);
    const now = await login("minsu", second);
    expect((await call("/", { cookie: now.cookie })).status).toBe(200);
    expect((await users(admin, { action: "remove", id: "minsu" })).status).toBe(200);
    expect((await call("/", { cookie: now.cookie })).status).toBe(401);
    expect([...kv.data.keys()]).toEqual(["progress:minsu"]);
  });

  it("잘못된 아이디·중복·관리자 계정 바꾸기·정원 초과를 거절한다", async () => {
    const add = async (id: string) => (await users(admin, { action: "add", id })).status;
    expect(await add("가나다")).toBe(400);
    expect(await add("admin")).toBe(400);
    expect(await add("dad")).toBe(403);
    expect((await users(admin, { action: "reset", id: "dad" })).status).toBe(403);
    expect((await users(admin, { action: "reset", id: "nobody" })).status).toBe(404);
    expect([await add("kid1"), await add("kid1"), await add("kid2"), await add("kid3"), await add("kid4")]).toEqual([200, 409, 200, 200, 409]);
  });

  it("KV가 없어도 관리자는 로그인되고, 사용자 관리는 503", async () => {
    delete env.PROGRESS;
    const { cookie } = await login("mom", PW);
    expect((await call("/", { cookie })).status).toBe(200);
    expect((await users(cookie)).status).toBe(503);
  });
});
