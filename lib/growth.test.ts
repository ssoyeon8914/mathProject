import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applySet,
  awardSet,
  equipItem,
  getGrowth,
  levelOf,
  levelProgress,
  snacksForLevel,
  unlockedItems,
  type Growth,
} from "@/lib/growth";
import { loginWithName } from "@/lib/auth";
import { josa } from "@/lib/problems/utils";
import { ITEMS } from "@/lib/growth";

const EMPTY: Growth = { snacks: 0, lastDay: null, streak: 0, equipped: null };
const at = (y: number, m: number, d: number, h = 10) => new Date(y, m - 1, d, h).getTime();

describe("levels", () => {
  it("needs a little more snacks for each level", () => {
    expect([1, 2, 3, 4, 5].map(snacksForLevel)).toEqual([0, 10, 30, 60, 100]);
    expect(levelOf(0)).toBe(1);
    expect(levelOf(9)).toBe(1);
    expect(levelOf(10)).toBe(2);
    expect(levelOf(100)).toBe(5);
    expect(levelProgress(20)).toEqual({ level: 2, toNext: 10, ratio: 0.5 });
  });

  it("reads item names with the right particle (screen reader label)", () => {
    expect(ITEMS.map((i) => josa(i.name, "을/를"))).toEqual([
      "리본을", "모자를", "안경을", "왕관을", "꽃을", "신사 모자를", "별을", "로켓을",
    ]);
  });

  it("unlocks items by level", () => {
    expect(unlockedItems(1)).toEqual([]);
    expect(unlockedItems(3).map((i) => i.id)).toEqual(["ribbon", "cap"]);
  });
});

describe("daily streak bonus", () => {
  it("gives one snack per correct answer plus a bonus on the first set of the day", () => {
    const first = applySet(EMPTY, 7, at(2027, 1, 1));
    expect(first.reward).toMatchObject({ earned: 7, bonus: 1, streak: 1 });
    expect(first.growth.snacks).toBe(8);

    const again = applySet(first.growth, 5, at(2027, 1, 1, 18));
    expect(again.reward.bonus).toBe(0); // 같은 날 두 번째 세트는 보너스 없음
    expect(again.growth.snacks).toBe(13);
  });

  it("grows the streak on consecutive days (month boundary too) and resets after a gap", () => {
    let g = applySet(EMPTY, 0, at(2027, 1, 30)).growth;
    g = applySet(g, 0, at(2027, 1, 31)).growth;
    const feb = applySet(g, 0, at(2027, 2, 1));
    expect(feb.reward).toMatchObject({ streak: 3, bonus: 3 });
    const gap = applySet(feb.growth, 0, at(2027, 2, 3));
    expect(gap.reward).toMatchObject({ streak: 1, bonus: 1 });
  });

  it("caps the bonus at 5 and reports level-ups with new items", () => {
    const g: Growth = { snacks: 25, lastDay: "2027-01-09", streak: 9, equipped: null };
    const { reward } = applySet(g, 3, at(2027, 1, 10));
    expect(reward.bonus).toBe(5);
    expect(reward.levelBefore).toBe(2);
    expect(reward.levelAfter).toBe(3);
    expect(reward.newItems.map((i) => i.id)).toEqual(["cap"]);
  });
});

describe("storage", () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps snacks per profile and only equips unlocked items", () => {
    loginWithName("민수");
    awardSet(10, at(2027, 1, 1));
    expect(getGrowth().snacks).toBe(11);
    expect(equipItem("ribbon")).toBe(true); // Lv.2
    expect(equipItem("crown")).toBe(false); // Lv.5 필요
    expect(getGrowth().equipped).toBe("ribbon");

    loginWithName("지현");
    expect(getGrowth().snacks).toBe(0);
  });
});
