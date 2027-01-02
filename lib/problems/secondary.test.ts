import { describe, expect, it } from "vitest";
import { generateProblem } from "@/lib/problems/generators";
import { expressionsEquivalent } from "@/lib/problems/expression";
import { checkAnswer } from "@/lib/problems/checker";
import { GRADES, gradeLabel, isSecondary } from "@/lib/curriculum/topics";
import { areasForGrade, buildAdventurePath, lockChecker } from "@/lib/adventure";
import type { Difficulty, ScoreRecord } from "@/types/problem";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
const ascii = (s: string) => s.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");

function each(topicId: string, grade: 7 | 8, fn: (p: ReturnType<typeof generateProblem>) => void) {
  for (const d of DIFFS) for (let i = 0; i < 150; i++) fn(generateProblem(topicId, grade, d));
}

describe("middle-school generators", () => {
  it("integer operations compute correctly with at least one negative", () => {
    each("integer-ops", 7, (p) => {
      const expr = ascii(p.prompt.replace(" = ?", ""));
      expect(expressionsEquivalent(expr, p.answer), p.prompt).toBe(true);
      expect(p.prompt).toContain("(−");
      expect(Number.isInteger(Number(p.answer))).toBe(true);
    });
  });

  it("simplified expressions equal the original", () => {
    each("algebra-simplify", 7, (p) => {
      const original = ascii(p.prompt.split("\n")[1]);
      expect(expressionsEquivalent(original, p.answer), p.prompt).toBe(true);
      expect(checkAnswer(p.displayAnswer, p.answer, "expression")).toBe(true);
    });
  });

  it("linear equation answers satisfy the equation", () => {
    each("linear-equation", 7, (p) => {
      const [left, right] = ascii(p.prompt.replace(" 일 때, x의 값은?", "")).split(" = ");
      expect(expressionsEquivalent(left.replace(/x/g, `(${p.answer})`), right), p.prompt).toBe(true);
      if (p.visual?.kind === "balance") {
        expect(p.visual.xCount * Number(p.answer) + p.visual.ones).toBe(p.visual.right);
      }
    });
  });

  it("simultaneous equation answers satisfy both equations", () => {
    each("simultaneous", 8, (p) => {
      const m = ascii(p.prompt).match(/(\d*)x \+ y = (-?\d+), x - y = (-?\d+) 에서 ([xy])/)!;
      const k = Number(m[1] || 1);
      const s = Number(m[2]);
      const d = Number(m[3]);
      const x = (s + d) / (k + 1);
      const y = x - d;
      expect(Number(p.answer), p.prompt).toBe(m[4] === "x" ? x : y);
    });
  });

  it("linear function problems are consistent", () => {
    each("linear-function", 8, (p) => {
      const t = ascii(p.prompt);
      if (p.inputType === "expression") {
        const m = t.match(/기울기가 (-?\d+).*y절편이 (-?\d+)/)!;
        expect(expressionsEquivalent(p.answer, `${m[1]}*x+(${m[2]})`), p.prompt).toBe(true);
      } else if (t.startsWith("두 점")) {
        // 조사는 마지막 수의 소리에 맞춘다: (2, 4)를 / (1, 3)을
        const last = t.match(/, (-?\d+)\)(을|를) 지나는/)!;
        expect(last[2], p.prompt).toBe(/[136780]$/.test(last[1]) ? "을" : "를");
        const [x1, y1, x2, y2] = [...t.matchAll(/-?\d+/g)].slice(0, 4).map((v) => Number(v[0]));
        expect(Number(p.answer), p.prompt).toBe((y2 - y1) / (x2 - x1));
      } else {
        const m = t.match(/y = (.+) 에서 x = (-?\d+)/)!;
        expect(expressionsEquivalent(m[1].replace(/x/g, `(${m[2]})`), p.answer), p.prompt).toBe(true);
      }
    });
  });
});

describe("secondary grades", () => {
  it("labels grades and lists only grades that have topics", () => {
    expect([1, 6, 7, 9, 10, 12].map((g) => gradeLabel(g as never))).toEqual(["1학년", "6학년", "중1", "중3", "고1", "고3"]);
    expect(GRADES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(isSecondary(7)).toBe(true);
    expect(isSecondary(6)).toBe(false);
    expect(areasForGrade(7)).toEqual(["number", "relation", "geometry", "data"]);
    expect(areasForGrade(8)).toEqual(["number", "relation", "geometry", "data"]);
  });

  it("locks tree stops until the middle-school prerequisite has two stars", () => {
    const needsEquation = ["inequality", "simultaneous", "linear-function"];
    const locked = buildAdventurePath(8, "relation", [], []).filter((n) => needsEquation.includes(n.topic.id));
    expect(locked).toHaveLength(3);
    for (const n of locked) expect(n.lockedBy.map((t) => t.id)).toEqual(["linear-equation"]);

    const score = (correct: number): ScoreRecord => ({
      id: `s${Math.random()}`, topicId: "linear-equation", grade: 7, difficulty: "medium",
      correct, total: 10, percent: correct * 10, finishedAt: 1,
    });
    const open = buildAdventurePath(8, "relation", [score(9)], []);
    expect(open.filter((n) => needsEquation.includes(n.topic.id)).every((n) => !n.locked)).toBe(true);
  });

  it("leaves something to start with in every area of 중2~고3, and in 중1 once integers are done", () => {
    for (const grade of [8, 9, 10, 11, 12] as const) {
      // 고2에는 자료와 가능성, 고3에는 수와 연산 단원이 없다
      expect(areasForGrade(grade)).toEqual(["number", "relation", "geometry", "data"].filter((a) => !(grade === 11 && a === "data") && !(grade === 12 && a === "number")));
      for (const area of areasForGrade(grade)) {
        expect(buildAdventurePath(grade, area, [], []).some((n) => !n.locked), `${grade} ${area}`).toBe(true);
      }
    }
    expect(buildAdventurePath(7, "relation", [], [])[0].lockedBy.map((t) => t.id)).toEqual(["integer-ops"]);
  });

  it("shares one lock rule between the tree and the dashboard", () => {
    const isLocked = lockChecker([], []);
    expect(isLocked("simultaneous", 8).map((t) => t.id)).toEqual(["linear-equation"]);
    expect(isLocked("integer-ops", 7)).toEqual([]);
    expect(isLocked("division", 4)).toEqual([]); // 초등은 잠그지 않음
  });

  it("never locks elementary stops", () => {
    expect(buildAdventurePath(5, "number", [], []).some((n) => n.locked)).toBe(false);
  });
});
