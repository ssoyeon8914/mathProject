import { afterEach, describe, expect, it, vi } from "vitest";
import {
  continueAsGuest,
  createLocalToken,
  createUserId,
  getRecentProfiles,
  loginWithName,
  profileLabel,
  validateDisplayName,
  shortUserId,
} from "@/lib/auth";

describe("auth helpers", () => {
  it("creates local tokens of requested length", () => {
    expect(createLocalToken(8)).toHaveLength(8);
    expect(createLocalToken(6)).toMatch(/^[a-z0-9]+$/);
  });

  it("builds mode-prefixed user ids", () => {
    expect(createUserId("guest")).toMatch(/^guest-[a-z0-9]{8}$/);
    expect(createUserId("named")).toMatch(/^named-[a-z0-9]{8}$/);
  });

  it("validates display names", () => {
    expect(validateDisplayName("  ").ok).toBe(false);
    expect(validateDisplayName("민수").ok).toBe(true);
    expect(validateDisplayName("민수").value).toBe("민수");
    expect(validateDisplayName("아주아주아주아주긴이름이에요").ok).toBe(false);
  });

  it("shortens user ids for display", () => {
    expect(shortUserId("guest-abcdef12")).toBe("abcdef");
  });
});

describe("recent profiles", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists earlier guests so their records stay reachable", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
    const firstGuest = continueAsGuest();
    data.set(`math-kids:${firstGuest.id}:scores`, JSON.stringify([{ id: "r" }])); // 기록이 있는 게스트
    loginWithName("민수");
    continueAsGuest();
    const ids = getRecentProfiles().map((p) => p.id);
    expect(ids).toContain(firstGuest.id);
    expect(getRecentProfiles()).toHaveLength(3);
  });

  it("reuses an empty guest instead of piling up new ones", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
    const guest = continueAsGuest();
    expect(continueAsGuest().id).toBe(guest.id);
    loginWithName("민수");
    expect(continueAsGuest().id).toBe(guest.id);
    // 기록이 생기면 다음에는 새 게스트를 만든다
    data.set(`math-kids:${guest.id}:wrong-notes`, JSON.stringify([{ id: "n" }]));
    expect(continueAsGuest().id).not.toBe(guest.id);
  });

  it("hides empty guests other than the current one", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
    // 이전 버전에서 쌓인 빈 게스트들
    const old = Array.from({ length: 5 }, (_, i) => ({
      id: `guest-old${i}`, displayName: "게스트", mode: "guest", createdAt: i, lastSeenAt: 100 + i,
    }));
    data.set("math-kids:users", JSON.stringify(old));
    loginWithName("민수");
    expect(getRecentProfiles().map((p) => p.displayName)).toEqual(["민수"]);
  });

  it("labels guests with a short id", () => {
    const guest = { id: "guest-abcdef12", displayName: "게스트", mode: "guest" as const, createdAt: 0, lastSeenAt: 0 };
    expect(profileLabel(guest)).toBe("게스트 abcdef");
    expect(profileLabel({ ...guest, id: "named-x", displayName: "민수", mode: "named" })).toBe("민수");
  });
});
