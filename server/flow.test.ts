/**
 * 로그인·계정·아이 프로필 흐름 시험 (Cloudflare Pages Functions를 Node에서 직접 부른다. D1은 node:sqlite로 흉내)
 */
import { beforeEach, describe, expect, it } from "vitest";
import { onRequest } from "@/functions/_middleware.js";
import { hashPassword } from "@/server/util.js";
import { createD1 } from "@/scripts/d1mock.mjs";

const O = "https://math.test";
const ADMIN_PW = "Admin-Test-123";
type Env = Record<string, unknown>;
let env: Env;

beforeEach(async () => {
  env = {
    DB: createD1(":memory:", "migrations/0001_init.sql"),
    SESSION_SECRET: "test-secret",
    USERS: JSON.stringify({ boss: await hashPassword(ADMIN_PW) }),
  };
});

type CallOptions = { method?: string; cookie?: string; form?: Record<string, string>; body?: unknown; accept?: string; origin?: string | null };

async function call(path: string, { method = "GET", cookie = "", form, body, accept = "text/html", origin = O }: CallOptions = {}) {
  const headers: Record<string, string> = { Accept: accept };
  if (cookie) headers.Cookie = cookie;
  if (origin) headers.Origin = origin;
  let reqBody: BodyInit | undefined;
  if (form) {
    reqBody = new URLSearchParams(form);
    headers["Content-Type"] = "application/x-www-form-urlencoded";
  }
  if (body !== undefined) {
    reqBody = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }
  const res: Response = await onRequest({
    request: new Request(O + path, { method, headers, body: reqBody }),
    env,
    next: async () => new Response("<html>APP " + path + "</html>", { headers: { "Content-Type": "text/html" } }),
  });
  const setCookie = res.headers.get("Set-Cookie") || "";
  return { res, status: res.status, text: await res.text(), location: res.headers.get("Location"), cookie: setCookie.split(";")[0] };
}

/** JSON API 호출. 로그인 전 401·변경 강제 403은 글자로 오므로 그때는 빈 객체 */
const api = (path: string, cookie: string, method = "GET", body?: unknown) =>
  call(path, { method, cookie, body, accept: "application/json" }).then((r) => {
    let json: Record<string, any> = {}; // eslint-disable-line @typescript-eslint/no-explicit-any
    try {
      json = JSON.parse(r.text || "{}");
    } catch {
      // 글자 응답
    }
    return { ...r, json };
  });

async function login(id: string, pw: string) {
  return call("/_auth/login", { method: "POST", form: { id, pw, next: "/" } });
}

/** 관리자가 보호자 계정을 만들고, 그 계정이 초기 비밀번호를 바꿔 다시 로그인한 쿠키를 돌려준다 */
async function parentSession(id = "mom", newPw = "Parent-Pass-9") {
  const admin = (await login("boss", ADMIN_PW)).cookie;
  const created = await api("/_api/admin/accounts", admin, "POST", { id, name: "엄마" });
  const first = await login(id, created.json.tempPassword);
  expect(first.location).toBe("/_auth/password");
  await call("/_auth/password", { method: "POST", cookie: first.cookie, form: { current: created.json.tempPassword, pw1: newPw, pw2: newPw } });
  return { admin, cookie: (await login(id, newPw)).cookie };
}

describe("로그인 막기", () => {
  it("설정이 없으면 503, 로그인 안 하면 화면은 로그인 페이지(401)·API는 401", async () => {
    const saved = env;
    env = {};
    expect((await call("/")).status).toBe(503);
    env = saved;
    const page = await call("/quiz");
    expect(page.status).toBe(401);
    expect(page.text).toContain('name="next" value="/quiz"');
    expect((await call("/_api/me", { accept: "application/json" })).status).toBe(401);
  });

  it("비상 관리자는 USERS 비밀번호로 로그인하고, 틀리면 실패한다", async () => {
    expect((await login("boss", "wrong-pass")).text).toContain("아이디 또는 비밀번호가 맞지 않아요");
    const ok = await login("boss", ADMIN_PW);
    expect(ok.status).toBe(303);
    expect(ok.cookie).toMatch(/^mk_session=/);
    expect((await call("/", { cookie: ok.cookie })).text).toContain("APP /");
  });

  it("다른 사이트에서 보낸 로그인·변경 요청은 막는다", async () => {
    const r = await call("/_auth/login", { method: "POST", form: { id: "boss", pw: ADMIN_PW }, origin: "https://evil.test" });
    expect(r.status).toBe(403);
  });
});

describe("보호자 계정", () => {
  it("관리자가 발급 → 첫 로그인은 비밀번호 변경만 → 바꾸면 예전 로그인이 끊기고 새 비밀번호로 들어온다", async () => {
    const admin = (await login("boss", ADMIN_PW)).cookie;
    const created = await api("/_api/admin/accounts", admin, "POST", { id: "dad", name: "아빠" });
    expect(created.status).toBe(201);
    expect(created.json.tempPassword).toHaveLength(12);

    const first = await login("dad", created.json.tempPassword);
    expect((await call("/", { cookie: first.cookie })).location).toBe("/_auth/password"); // 앱은 못 쓰고 변경 화면으로
    expect((await api("/_api/me", first.cookie)).status).toBe(403);

    const weak = await call("/_auth/password", { method: "POST", cookie: first.cookie, form: { current: created.json.tempPassword, pw1: "short", pw2: "short" } });
    expect(weak.text).toContain("10자 이상");
    const changed = await call("/_auth/password", { method: "POST", cookie: first.cookie, form: { current: created.json.tempPassword, pw1: "New-Pass-123", pw2: "New-Pass-123" } });
    expect(changed.location).toBe("/_auth/login?changed=1");
    expect((await call("/", { cookie: first.cookie })).status).toBe(401); // 예전 쿠키는 끊김

    const again = await login("dad", "New-Pass-123");
    expect((await call("/", { cookie: again.cookie })).text).toContain("APP /");
  });

  it("비밀번호를 5번 틀리면 잠시 잠긴다", async () => {
    await parentSession("kim");
    for (let i = 0; i < 5; i++) await login("kim", "Wrong-Pass-000");
    expect((await login("kim", "Parent-Pass-9")).text).toContain("잠시 잠겼어요");
  });

  it("정지하면 바로 끊기고, 재발급하면 예전 비밀번호로는 못 들어온다", async () => {
    const { admin, cookie } = await parentSession("lee");
    await api("/_api/admin/accounts/lee/status", admin, "POST", { status: "suspended" });
    expect((await api("/_api/me", cookie)).status).toBe(401);
    expect((await login("lee", "Parent-Pass-9")).text).toContain("사용이 멈춘 계정");
    await api("/_api/admin/accounts/lee/status", admin, "POST", { status: "active" });
    const reset = await api("/_api/admin/accounts/lee/reset", admin, "POST");
    expect((await login("lee", "Parent-Pass-9")).status).toBe(401);
    expect((await login("lee", reset.json.tempPassword)).location).toBe("/_auth/password");
  });

  it("보호자 계정은 관리 기능·관리 화면을 못 쓴다", async () => {
    const { cookie } = await parentSession("park");
    expect((await api("/_api/admin/accounts", cookie)).status).toBe(403);
    expect((await call("/admin", { cookie })).location).toBe("/");
  });

  it("쓸 수 없는·겹치는 아이디는 발급하지 않는다", async () => {
    const admin = (await login("boss", ADMIN_PW)).cookie;
    expect((await api("/_api/admin/accounts", admin, "POST", { id: "admin", name: "x" })).json.error).toContain("쓸 수 없는");
    expect((await api("/_api/admin/accounts", admin, "POST", { id: "boss", name: "x" })).json.error).toContain("쓸 수 없는");
    expect((await api("/_api/admin/accounts", admin, "POST", { id: "한글", name: "x" })).json.error).toContain("영문 소문자");
    await api("/_api/admin/accounts", admin, "POST", { id: "choi", name: "x" });
    expect((await api("/_api/admin/accounts", admin, "POST", { id: "choi", name: "y" })).json.error).toContain("이미 있는");
  });
});

describe("아이 프로필", () => {
  it("추가·이름과 기본 학년 바꾸기·지우기, 내 계정의 아이만 다룰 수 있다", async () => {
    const { admin, cookie } = await parentSession("jung");
    const added = await api("/_api/children", cookie, "POST", { name: "  민수 ", grade: 3 });
    expect(added.status).toBe(201);
    expect(added.json.child).toMatchObject({ name: "민수", grade: 3 });
    await api("/_api/children", cookie, "POST", { name: "지우", grade: 7 });

    const me = await api("/_api/me", cookie);
    expect(me.json.account).toMatchObject({ id: "jung", name: "엄마", role: "parent" });
    expect(me.json.children.map((c: { name: string }) => c.name)).toEqual(["민수", "지우"]);

    const id = added.json.child.id;
    expect((await api(`/_api/children/${id}`, cookie, "PATCH", { grade: 4 })).json.child.grade).toBe(4);
    expect((await api(`/_api/children/${id}`, cookie, "PATCH", { grade: 13 })).json.error).toContain("학년");
    expect((await api("/_api/children", cookie, "POST", { name: "", grade: 2 })).json.error).toContain("이름");

    // 다른 계정(관리자)은 이 아이를 바꾸거나 지울 수 없다
    expect((await api(`/_api/children/${id}`, admin, "PATCH", { name: "해커" })).status).toBe(404);
    expect((await api(`/_api/children/${id}`, admin, "DELETE")).status).toBe(404);

    expect((await api(`/_api/children/${id}`, cookie, "DELETE")).status).toBe(200);
    expect((await api("/_api/me", cookie)).json.children).toHaveLength(1);
  });

  it("계정을 지우면 그 계정의 아이 프로필도 함께 지운다", async () => {
    const { admin, cookie } = await parentSession("han");
    await api("/_api/children", cookie, "POST", { name: "하나", grade: 1 });
    await api("/_api/admin/accounts/han", admin, "DELETE");
    const db = env.DB as { raw: { prepare: (q: string) => { get: () => { c: number } } } };
    expect(db.raw.prepare("SELECT COUNT(*) AS c FROM children").get().c).toBe(0);
    expect((await api("/_api/me", cookie)).status).toBe(401);
  });

  it("관리 기록이 남는다", async () => {
    const { admin, cookie } = await parentSession("yoon");
    await api("/_api/children", cookie, "POST", { name: "윤아", grade: 2 });
    const log = await api("/_api/admin/audit", admin);
    const actions = log.json.log.map((l: { action: string }) => l.action);
    expect(actions).toEqual(expect.arrayContaining(["create_account", "change_pw", "add_child"]));
  });
});
