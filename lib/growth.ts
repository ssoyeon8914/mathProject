/**
 * 성장 장치(5단계): 문제를 맞힐 때마다 간식을 받고, 간식이 쌓이면 수학 친구 "콩이"의 레벨이 오른다.
 * - 성적 기록(최근 50세트만 남김)에서 계산하지 않고 따로 저장한다. 오래된 기록이 지워져도 레벨이 줄지 않게.
 * - 보상은 두 가지만: 별(유형 숙련도, lib/adventure.ts)과 간식(노력). 연속으로 푼 날은 간식 보너스로만 준다.
 */
import { getCurrentUser, ensureCurrentUser } from "@/lib/auth";
import { deviceId, markChanged } from "@/lib/changes";
import type { Item, Reward } from "@/types/growth";

export type { Item, Reward };

export type Growth = {
  /** 지금까지 받은 간식 (줄지 않는다) */
  snacks: number;
  /** 마지막으로 세트를 끝낸 날 (YYYY-MM-DD, 기기 시간 기준) */
  lastDay: string | null;
  /** 연속으로 푼 날 수 */
  streak: number;
  /** 콩이에게 입힌 아이템 id */
  equipped: string | null;
  /** 아이템을 마지막으로 바꾼 시각 (기기 간 합치기용) */
  equippedAt?: number;
  /** 기기마다 번 간식. 합이 snacks다 (기기 간 합치기용) */
  by?: Record<string, number>;
};

/** 레벨마다 하나씩 열리는 꾸미기 아이템 */
export const ITEMS: Item[] = [
  { id: "ribbon", name: "리본", emoji: "🎀", level: 2 },
  { id: "cap", name: "모자", emoji: "🧢", level: 3 },
  { id: "glasses", name: "안경", emoji: "👓", level: 4 },
  { id: "crown", name: "왕관", emoji: "👑", level: 5 },
  { id: "flower", name: "꽃", emoji: "🌸", level: 6 },
  { id: "tophat", name: "신사 모자", emoji: "🎩", level: 7 },
  { id: "star", name: "별", emoji: "⭐", level: 8 },
  { id: "rocket", name: "로켓", emoji: "🚀", level: 10 },
];

/** 연속 출석 보너스 최대치 (5일째부터는 매일 +5) */
const MAX_STREAK_BONUS = 5;

const EMPTY: Growth = { snacks: 0, lastDay: null, streak: 0, equipped: null };

/** 레벨 n이 되려면 필요한 누적 간식: 0, 10, 30, 60, 100, 150… (레벨이 오를수록 조금씩 더) */
export function snacksForLevel(level: number): number {
  return 5 * level * (level - 1);
}

export function levelOf(snacks: number): number {
  let level = 1;
  while (snacksForLevel(level + 1) <= snacks) level++;
  return level;
}

/** 다음 레벨까지 남은 간식과 진행률(0~1) */
export function levelProgress(snacks: number): { level: number; toNext: number; ratio: number } {
  const level = levelOf(snacks);
  const start = snacksForLevel(level);
  const end = snacksForLevel(level + 1);
  return { level, toNext: end - snacks, ratio: (snacks - start) / (end - start) };
}

export function unlockedItems(level: number): Item[] {
  return ITEMS.filter((item) => item.level <= level);
}

/** 기기 시간 기준 날짜 YYYY-MM-DD */
export function dayKey(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function previousDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1).getTime());
}

/**
 * 세트 하나를 끝냈을 때의 보상을 계산한다 (저장은 하지 않음).
 * - 맞힌 문제 하나당 간식 1개
 * - 오늘 처음 끝낸 세트면 연속 출석 보너스(연속 일수, 최대 5)
 */
export function applySet(growth: Growth, correct: number, finishedAt: number): { growth: Growth; reward: Reward } {
  const today = dayKey(finishedAt);
  const firstToday = growth.lastDay !== today;
  const streak = !firstToday
    ? growth.streak
    : growth.lastDay && previousDay(today) === growth.lastDay
      ? growth.streak + 1
      : 1;
  const bonus = firstToday ? Math.min(streak, MAX_STREAK_BONUS) : 0;
  const earned = Math.max(0, correct);
  const snacks = growth.snacks + earned + bonus;
  const levelBefore = levelOf(growth.snacks);
  const levelAfter = levelOf(snacks);
  return {
    growth: { ...growth, snacks, lastDay: today, streak },
    reward: {
      earned,
      bonus,
      streak,
      levelBefore,
      levelAfter,
      newItems: ITEMS.filter((item) => item.level > levelBefore && item.level <= levelAfter),
    },
  };
}

// ── 저장 (프로필별 localStorage) ───────────────────────────────

function growthKey(): string {
  const user = getCurrentUser() ?? ensureCurrentUser();
  return `math-kids:${user.id}:growth`;
}

export function getGrowth(): Growth {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(growthKey());
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Growth>) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function saveGrowth(growth: Growth): void {
  try {
    localStorage.setItem(growthKey(), JSON.stringify(growth));
    markChanged();
  } catch {
    // 저장이 막혀도 풀이는 계속된다
  }
}

/** 세트를 끝내고 간식을 받는다. 받은 보상을 돌려준다. */
export function awardSet(correct: number, finishedAt: number): Reward {
  const before = getGrowth();
  const { growth, reward } = applySet(before, correct, finishedAt);
  const device = deviceId();
  const by = before.by ?? { [device]: before.snacks };
  saveGrowth({ ...growth, by: { ...by, [device]: (by[device] ?? 0) + growth.snacks - before.snacks } });
  return reward;
}

/** 열린 아이템만 입힐 수 있다. null이면 벗긴다. */
export function equipItem(itemId: string | null): boolean {
  const growth = getGrowth();
  if (itemId !== null && !unlockedItems(levelOf(growth.snacks)).some((i) => i.id === itemId)) return false;
  saveGrowth({ ...growth, equipped: itemId, equippedAt: Date.now() });
  return true;
}
