import { describe, expect, it } from "vitest";
import { buildScoreFromSession, getSessionTotal } from "@/lib/storage";
import type { Attempt, QuizSession } from "@/types/problem";

function attempt(isCorrect: boolean): Attempt {
  return {
    problemId: "p",
    topicId: "addition",
    prompt: "1 + 1 = ?",
    userAnswer: "2",
    correctAnswer: "2",
    displayAnswer: "2",
    isCorrect,
    explanation: "",
    answeredAt: 0,
    inputType: "number",
  };
}

function session(problemCount: number, attempts: Attempt[]): QuizSession {
  return {
    id: "s",
    topicId: "addition",
    grade: 1,
    difficulty: "easy",
    problemCount,
    attempts,
    startedAt: 0,
    finishedAt: 1,
    timed: true,
    timeLimitSeconds: 300,
  };
}

describe("score total", () => {
  it("counts unanswered problems when time runs out", () => {
    const s = session(10, [attempt(true)]);
    expect(getSessionTotal(s)).toBe(10);
    const score = buildScoreFromSession(s);
    expect(score.correct).toBe(1);
    expect(score.total).toBe(10);
    expect(score.percent).toBe(10);
  });

  it("uses attempts when every problem was answered", () => {
    const score = buildScoreFromSession(session(2, [attempt(true), attempt(false)]));
    expect(score.total).toBe(2);
    expect(score.percent).toBe(50);
  });
});
