// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { importLegacy, legacyProfiles, loadMe, profileIdOf, removeChild } from "@/lib/account";

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const ME = { ok: true, account: { id: "mom", name: "엄마", role: "parent" }, children: [{ id: "c1", name: "민수", grade: 3, created_at: 1 }] };

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("계정 불러오기", () => {
  it("서버가 있으면 계정·아이 목록을 받고, 인터넷이 끊기면 마지막으로 받은 것으로 쓴다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(200, ME)));
    expect(await loadMe()).toEqual({ mode: "server", account: ME.account, children: [{ id: "c1", name: "민수", grade: 3 }] });

    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    expect(await loadMe()).toMatchObject({ mode: "offline", children: [{ name: "민수" }] });
  });

  it("로그인이 필요하면 로그인 화면으로, 초기 비밀번호면 변경 화면으로 보낸다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("로그인이 필요해요.", { status: 401 })));
    expect(await loadMe()).toEqual({ redirect: expect.stringContaining("/_auth/login?next=") });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("비밀번호를 먼저 바꿔야 해요.", { status: 403 })));
    expect(await loadMe()).toEqual({ redirect: "/_auth/password" });
  });

  it("서버(Functions)가 없는 곳은 기기 저장 모드이고, 예전 현재 사용자를 같은 id의 아이 프로필로 옮긴다", async () => {
    localStorage.setItem("math-kids:current-user", JSON.stringify({ id: "named-abc", displayName: "지우", mode: "named", createdAt: 0, lastSeenAt: 0 }));
    localStorage.setItem("math-kids:named-abc:practice-prefs", JSON.stringify({ grade: 5 }));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>404</html>", { status: 404, headers: { "Content-Type": "text/html" } })));
    const me = await loadMe();
    expect(me).toEqual({ mode: "local", account: null, children: [{ id: "named-abc", name: "지우", grade: 5 }] });
    // 기기 모드 아이의 기록 키는 예전 id 그대로라 기록이 이어진다
    expect(profileIdOf({ id: "named-abc", name: "지우", grade: 5 }, "local")).toBe("named-abc");
    expect(profileIdOf({ id: "c1", name: "민수", grade: 3 }, "server")).toBe("child-c1");
  });
});

describe("예전 기록 · 지우기", () => {
  it("예전 프로필의 기록을 아이에게 합치고, 목록에서 뺀다", () => {
    localStorage.setItem("math-kids:users", JSON.stringify([{ id: "guest-old1", displayName: "게스트", mode: "guest" }]));
    localStorage.setItem("math-kids:guest-old1:scores", JSON.stringify([{ id: "a" }]));
    localStorage.setItem("math-kids:child-c1:scores", JSON.stringify([{ id: "b" }]));
    expect(legacyProfiles(["child-c1"])).toEqual([{ id: "guest-old1", label: "게스트 old1", sets: 1 }]);
    importLegacy("guest-old1", "child-c1");
    expect(JSON.parse(localStorage.getItem("math-kids:child-c1:scores")!)).toEqual([{ id: "b" }, { id: "a" }]);
    expect(legacyProfiles(["child-c1"])).toEqual([]);
  });

  it("아이를 지우면 이 기기의 그 아이 기록도 지운다(다른 아이 기록은 남긴다)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(200, { ok: true })));
    localStorage.setItem("math-kids:child-c1:scores", "[1]");
    localStorage.setItem("math-kids:child-c1:growth", "{}");
    localStorage.setItem("math-kids:child-c2:scores", "[2]");
    expect(await removeChild("server", { id: "c1", name: "민수", grade: 3 })).toEqual({ ok: true });
    expect(localStorage.getItem("math-kids:child-c1:scores")).toBeNull();
    expect(localStorage.getItem("math-kids:child-c1:growth")).toBeNull();
    expect(localStorage.getItem("math-kids:child-c2:scores")).toBe("[2]");
  });

  it("인터넷이 없으면 바꾸지 않고 알려 준다", async () => {
    expect(await removeChild("offline", { id: "c1", name: "민수", grade: 3 })).toEqual({ ok: false, error: expect.stringContaining("인터넷") });
  });
});
