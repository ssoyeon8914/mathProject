import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ensureCurrentUser } from "@/lib/auth";
import { addWrongNotesFromAttempts, getWrongNotes } from "@/lib/storage";
import {
  clearQuizRun,
  loadQuizProgress,
  saveQuizProblems,
  saveQuizProgress,
} from "@/lib/quiz-state";
import type { Attempt, QuizSession } from "@/types/problem";

function memoryStorage(): Storage & { writes: number } {
  const data = new Map<string, string>();
  return {
    writes: 0,
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem(k, v) {
      this.writes++;
      data.set(k, v);
    },
  };
}

const session: QuizSession = {
  id: "s",
  topicId: "addition",
  grade: 1,
  difficulty: "easy",
  problemCount: 3,
  attempts: [],
  startedAt: 0,
};

beforeEach(() => {
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("localStorage", memoryStorage());
  vi.stubGlobal("sessionStorage", memoryStorage());
});

afterEach(() => {
  clearQuizRun();
  vi.unstubAllGlobals();
});

describe("quiz progress", () => {
  it("restores saved progress", () => {
    saveQuizProgress({ session, streak: 2, secondsLeft: 40 });
    expect(loadQuizProgress()).toMatchObject({ streak: 2, secondsLeft: 40 });
  });

  it("drops progress when a new problem set starts", () => {
    saveQuizProgress({ session, streak: 1, secondsLeft: null });
    saveQuizProblems([]);
    expect(loadQuizProgress()).toBeNull();
  });

  it("drops progress when the quiz finishes", () => {
    saveQuizProgress({ session, streak: 1, secondsLeft: null });
    clearQuizRun();
    expect(loadQuizProgress()).toBeNull();
  });
});

describe("ensureCurrentUser", () => {
  it("does not write to storage once a user exists", () => {
    const first = ensureCurrentUser();
    const storage = localStorage as unknown as { writes: number };
    const writes = storage.writes;
    expect(ensureCurrentUser().id).toBe(first.id);
    expect(storage.writes).toBe(writes);
  });
});

describe("wrong notes", () => {
  function wrong(prompt: string, answeredAt: number): Attempt {
    return {
      problemId: `p-${answeredAt}`,
      topicId: "addition",
      prompt,
      userAnswer: "1",
      correctAnswer: "2",
      displayAnswer: "2",
      isCorrect: false,
      explanation: "",
      answeredAt,
      inputType: "number",
    };
  }

  it("keeps one note per problem when the same problem is missed again", () => {
    addWrongNotesFromAttempts([wrong("1 + 1 = ?", 1), wrong("2 + 2 = ?", 2)]);
    addWrongNotesFromAttempts([wrong("1 + 1 = ?", 3), wrong("1 + 1 = ?", 4)]);
    const notes = getWrongNotes();
    expect(notes.map((n) => n.prompt).sort()).toEqual(["1 + 1 = ?", "2 + 2 = ?"]);
    expect(notes.find((n) => n.prompt === "1 + 1 = ?")?.savedAt).toBe(4);
  });
});
