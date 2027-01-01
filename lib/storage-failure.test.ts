import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveScoreRecord } from "@/lib/storage";
import { clearQuizRun, loadQuizConfig, loadQuizSession, saveQuizConfig, saveQuizSession } from "@/lib/quiz-state";
import type { QuizSession, ScoreRecord } from "@/types/problem";

/** 저장 공간이 꽉 찬 브라우저: 읽기는 되지만 쓰기는 예외가 난다. */
function fullStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: () => {
      throw new DOMException("quota", "QuotaExceededError");
    },
  };
}

/** 저장이 막힌 브라우저: 접근만 해도 예외가 난다. */
function blockStorage(name: "localStorage" | "sessionStorage") {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    get() {
      throw new DOMException("blocked", "SecurityError");
    },
  });
}

const record: ScoreRecord = {
  id: "r",
  topicId: "addition",
  grade: 1,
  difficulty: "easy",
  correct: 1,
  total: 1,
  percent: 100,
  finishedAt: 1,
};

const session: QuizSession = {
  id: "s",
  topicId: "addition",
  grade: 1,
  difficulty: "easy",
  problemCount: 1,
  attempts: [],
  startedAt: 0,
  finishedAt: 1,
};

beforeEach(() => {
  vi.stubGlobal("window", globalThis);
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete (globalThis as Record<string, unknown>).localStorage;
  delete (globalThis as Record<string, unknown>).sessionStorage;
});

describe("storage write failures", () => {
  it("does not throw when localStorage is full", () => {
    vi.stubGlobal("localStorage", fullStorage());
    expect(() => saveScoreRecord(record)).not.toThrow();
  });

  it("does not throw when localStorage is blocked", () => {
    blockStorage("localStorage");
    expect(() => saveScoreRecord(record)).not.toThrow();
  });

  it("keeps the quiz session in memory when sessionStorage is full", () => {
    vi.stubGlobal("sessionStorage", fullStorage());
    saveQuizSession(session);
    expect(loadQuizSession()?.id).toBe("s");
  });

  it("keeps the quiz config in memory when localStorage is blocked", () => {
    blockStorage("localStorage");
    saveQuizConfig({ topicId: "addition", grade: 1, difficulty: "easy", problemCount: 5, timed: false });
    expect(loadQuizConfig()?.topicId).toBe("addition");
    clearQuizRun();
    expect(loadQuizConfig()).toBeNull();
  });

  it("does not read a stale stored config after a write fails", () => {
    const storage = fullStorage();
    vi.stubGlobal("localStorage", { ...storage, getItem: (k: string) => (k === "math-kids:guest:quiz-config" && !removed ? '{"topicId":"old"}' : null), removeItem: () => void (removed = true) });
    let removed = false;
    saveQuizConfig({ topicId: "addition", grade: 1, difficulty: "easy", problemCount: 5, timed: false });
    expect(loadQuizConfig()?.topicId).toBe("addition");
    clearQuizRun();
  });
});
