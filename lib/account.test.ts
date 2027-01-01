// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addChild, importLegacy, legacyProfiles, loadMe, profileIdOf, removeChild, updateChild } from "@/lib/account";

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const MOM = { id: "mom", name: "mom" };

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("계정 불러오기", () => {
  it("로그인한 계정을 받고, 인터넷이 끊기면 마지막으로 받은 계정으로 쓴다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse(200, { ok: true, account: MOM })));
    expect(await loadMe()).toMatchObject({ mode: "server", account: MOM, children: [{ name: "나", grade: 2 }] });

    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    expect(await loadMe()).toMatchObject({ mode: "offline", account: MOM, children: [{ name: "나" }] });

    // 서버가 잠시 고장 나도(5xx) 기기 저장 모드의 다른 아이로 바뀌지 않는다
    vi.stubGlobal("fetch", vi.fn(async () => new Response("error", { status: 500 })));
    expect(await loadMe()).toMatchObject({ mode: "offline", account: MOM });
  });

  it("로그인이 필요하면 로그인 화면으로 보낸다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("로그인이 필요해요.", { status: 401 })));
    expect(await loadMe()).toEqual({ redirect: expect.stringContaining("/_auth/login?next=") });
  });

  it("서버(Functions)가 없는 곳은 기기 저장 모드이고, 예전 현재 사용자를 같은 id의 아이 프로필로 옮긴다", async () => {
    localStorage.setItem("math-kids:current-user", JSON.stringify({ id: "named-abc", displayName: "지우", mode: "named", createdAt: 0, lastSeenAt: 0 }));
    localStorage.setItem("math-kids:named-abc:practice-prefs", JSON.stringify({ grade: 5 }));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>404</html>", { status: 404, headers: { "Content-Type": "text/html" } })));
    expect(await loadMe()).toEqual({ mode: "local", account: null, children: [{ id: "named-abc", name: "지우", grade: 5 }] });
    // 기록 키는 예전 id 그대로라 기록이 이어진다
    expect(profileIdOf({ id: "named-abc", name: "지우", grade: 5 })).toBe("named-abc");
  });
});

describe("아이 프로필 (이 기기에 계정마다 따로)", () => {
  it("추가·이름/학년 바꾸기, 다른 계정의 목록과 섞이지 않는다", () => {
    const r = addChild(MOM, " 민수 ", 3);
    expect(r).toMatchObject({ ok: true, child: { name: "민수", grade: 3 } });
    expect(updateChild(MOM, r.child!.id, { grade: 7 })).toEqual({ ok: true });
    const mine = JSON.parse(localStorage.getItem("math-kids:account:mom:children")!);
    expect(mine.map((c: { name: string; grade: number }) => [c.name, c.grade])).toEqual([["나", 2], ["민수", 7]]);
    expect(addChild({ id: "dad", name: "dad" }, "하나", 1).ok).toBe(true);
    expect(JSON.parse(localStorage.getItem("math-kids:account:mom:children")!)).toHaveLength(2);
  });

  it("빈 이름·긴 이름은 받지 않는다", () => {
    expect(addChild(MOM, "  ", 2)).toMatchObject({ ok: false, error: expect.stringContaining("이름") });
    expect(addChild(MOM, "가".repeat(13), 2)).toMatchObject({ ok: false, error: expect.stringContaining("12자") });
  });
});

describe("예전 기록 · 지우기", () => {
  it("예전 프로필의 기록을 아이에게 합치고, 목록에서 뺀다", () => {
    localStorage.setItem("math-kids:users", JSON.stringify([{ id: "guest-old1", displayName: "게스트", mode: "guest" }]));
    localStorage.setItem("math-kids:guest-old1:scores", JSON.stringify([{ id: "a" }]));
    localStorage.setItem("math-kids:kid-c1:scores", JSON.stringify([{ id: "b" }]));
    expect(legacyProfiles(["kid-c1"])).toEqual([{ id: "guest-old1", label: "게스트 old1", sets: 1 }]);
    importLegacy("guest-old1", "kid-c1");
    expect(JSON.parse(localStorage.getItem("math-kids:kid-c1:scores")!)).toEqual([{ id: "b" }, { id: "a" }]);
    expect(legacyProfiles(["kid-c1"])).toEqual([]);
  });

  it("아이를 지우면 이 기기의 그 아이 기록도 지운다(다른 아이 기록은 남긴다)", () => {
    localStorage.setItem("math-kids:kid-c1:scores", "[1]");
    localStorage.setItem("math-kids:kid-c1:growth", "{}");
    localStorage.setItem("math-kids:kid-c2:scores", "[2]");
    expect(removeChild(MOM, { id: "kid-c1", name: "민수", grade: 3 })).toEqual({ ok: true });
    expect(localStorage.getItem("math-kids:kid-c1:scores")).toBeNull();
    expect(localStorage.getItem("math-kids:kid-c1:growth")).toBeNull();
    expect(localStorage.getItem("math-kids:kid-c2:scores")).toBe("[2]");
  });
});
