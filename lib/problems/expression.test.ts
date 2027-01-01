import { describe, expect, it } from "vitest";
import { expressionsEquivalent, parseExpression, prettyExpression } from "@/lib/problems/expression";
import { checkAnswer } from "@/lib/problems/checker";

describe("expression grading", () => {
  it("accepts equivalent forms", () => {
    expect(expressionsEquivalent("5x-4", "5x-4")).toBe(true);
    expect(expressionsEquivalent("-4+5x", "5x-4")).toBe(true);
    expect(expressionsEquivalent("x*5 − 4", "5x-4")).toBe(true);
    expect(expressionsEquivalent("y = 2x − 1", "2x-1")).toBe(true);
    expect(expressionsEquivalent("3(x+2)", "3x+6")).toBe(true);
    expect(expressionsEquivalent("(x+1)(x-1)", "x^2-1")).toBe(true);
    expect(expressionsEquivalent("x²-1", "x^2-1")).toBe(true);
    expect(expressionsEquivalent("−x+3", "3-x")).toBe(true);
    expect(expressionsEquivalent("x/2", "0.5x")).toBe(true);
  });

  it("rejects different or broken expressions", () => {
    expect(expressionsEquivalent("5x+4", "5x-4")).toBe(false);
    expect(expressionsEquivalent("5x", "5x-4")).toBe(false);
    expect(expressionsEquivalent("x+y", "x-y")).toBe(false);
    expect(expressionsEquivalent("2x+", "2x")).toBe(false);
    expect(expressionsEquivalent("(x+1", "x+1")).toBe(false);
    expect(expressionsEquivalent("abc", "x")).toBe(false);
    expect(parseExpression("")).toBeNull();
  });

  it("grades through checkAnswer and shows pretty symbols", () => {
    expect(checkAnswer("2x-1", "2x-1", "expression")).toBe(true);
    expect(checkAnswer("-1+2x", "2x-1", "expression")).toBe(true);
    expect(prettyExpression("5x-4")).toBe("5x − 4");
    expect(prettyExpression("-x+3")).toBe("−x + 3");
    expect(prettyExpression("x^2-1")).toBe("x² − 1");
    expect(prettyExpression("(-3)(x-2)")).toBe("(−3)(x − 2)");
    expect(prettyExpression("x+-3")).toBe("x + −3");
    expect(prettyExpression("x^2-2x+1")).toBe("x² − 2x + 1");
    expect(prettyExpression("3*x/2")).toBe("3 × x ÷ 2");
    expect(prettyExpression("2x*-1")).toBe("2x × −1");
  });
});
