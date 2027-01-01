import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ensureCurrentUser, loginWithName } from "@/lib/auth";
import {
  addWrongNotesFromAttempts,
  getLearnerGrade,
  getPracticePrefs,
  getWrongNotes,
  markWrongNoteResolved,
  savePracticePrefs,
  saveScoreRecord,
} from "@/lib/storage";
import {
  clearQuizRun,
  loadQuizProgress,
  saveQuizProblems,
  saveQuizProgress,
} from "@/lib/quiz-state";
import type { Attempt, Problem, QuizSession } from "@/types/problem";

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

  it("ignores progress that does not match the saved problems", () => {
    const attempts = [{ problemId: "other" } as Attempt];
    saveQuizProblems([{ id: "p1" } as Problem]);
    saveQuizProgress({ session: { ...session, attempts }, streak: 1, secondsLeft: null });
    expect(loadQuizProgress()).toBeNull();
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

  it("drops solved notes first when the note list is full", () => {
    addWrongNotesFromAttempts(Array.from({ length: 100 }, (_, i) => wrong(`${i} + 1 = ?`, i + 1)));
    const before = getWrongNotes();
    const last = before[before.length - 1].prompt; // 목록 맨 끝 = 가장 먼저 밀려날 자리
    markWrongNoteResolved(before[0].id);
    addWrongNotesFromAttempts([wrong("new", 1000)]);
    const notes = getWrongNotes();
    expect(notes).toHaveLength(100);
    expect(notes.some((n) => n.prompt === last)).toBe(true);
  });
});

describe("practice prefs", () => {
  it("uses the last chosen grade, else the latest score's grade", () => {
    expect(getLearnerGrade()).toBeNull();
    saveScoreRecord({ id: "r", topicId: "addition", grade: 3, difficulty: "easy", correct: 1, total: 1, percent: 100, finishedAt: 1 });
    expect(getLearnerGrade()).toBe(3);
    savePracticePrefs({ grade: 5, topicId: "ratio", difficulty: "hard", problemCount: 15, timed: true });
    expect(getLearnerGrade()).toBe(5);
    expect(getPracticePrefs()).toMatchObject({ topicId: "ratio", problemCount: 15 });
  });

  it("keeps prefs per profile", () => {
    savePracticePrefs({ grade: 4, topicId: "angle", difficulty: "easy", problemCount: 10, timed: false });
    loginWithName("민수");
    expect(getPracticePrefs()).toBeNull();
  });
});
