import { describe, expect, it } from "vitest";
import { toSpeechText } from "@/lib/speech";

describe("toSpeechText", () => {
  it("reads operators and fractions in Korean", () => {
    expect(toSpeechText("3 + 2 = ?")).toBe("3 더하기 2, 답은 얼마일까요");
    expect(toSpeechText("9 − 4 = ?")).toBe("9 빼기 4, 답은 얼마일까요");
    expect(toSpeechText("6 × 7 = ?")).toBe("6 곱하기 7, 답은 얼마일까요");
    expect(toSpeechText("35 ÷ 7 = ?")).toBe("35 나누기 7, 답은 얼마일까요");
    expect(toSpeechText("3/4 + 1/4 = ?")).toBe("4분의 3 더하기 4분의 1, 답은 얼마일까요");
    expect(toSpeechText("2와 1/2을 소수로 나타내면 얼마일까요?")).toBe("2와 2분의 1을 소수로 나타내면 얼마일까요?");
    expect(toSpeechText("13 + 11 = □ + 22 — □에 알맞은 수는?")).toBe("13 더하기 11은 네모 더하기 22, 네모에 알맞은 수는?");
  });

  it("reads negative signs as 마이너스 and subtraction as 빼기", () => {
    expect(toSpeechText("(−3) + 5 = ?")).toBe("(마이너스 3) 더하기 5, 답은 얼마일까요");
    expect(toSpeechText("(−4) − (−6) = ?")).toBe("(마이너스 4) 빼기 (마이너스 6), 답은 얼마일까요");
    expect(toSpeechText("−3x + 5 = −7 일 때, x의 값은?")).toBe("마이너스 3x 더하기 5는 마이너스 7 일 때, x의 값은?");
    expect(toSpeechText("연립방정식 x + y = 9, x − y = 1 에서 x의 값은?")).toBe(
      "연립방정식 x 더하기 y는 9, x 빼기 y는 1 에서 x의 값은?",
    );
    expect(toSpeechText("두 점 (−1, 3), (2, −3)을 지나는 직선의 기울기는?")).toBe(
      "두 점 (마이너스 1, 3), (2, 마이너스 3)을 지나는 직선의 기울기는?",
    );
  });

  it("reads the equals sign with the particle that fits the word before it", () => {
    expect(toSpeechText("12 + 3 = 3 + □ — □에 알맞은 수는?")).toBe("12 더하기 3은 3 더하기 네모, 네모에 알맞은 수는?");
    expect(toSpeechText("□ + 4 = 10")).toBe("네모 더하기 4는 10");
    expect(toSpeechText("일차함수 y = 2x − 1 에서")).toBe("일차함수 y는 2x 빼기 1 에서");
    expect(toSpeechText("7x − 4 = −46 일 때")).toBe("7x 빼기 4는 마이너스 46 일 때");
  });

  it("근호·삼각비·글 속의 음수를 읽는다", () => {
    expect(toSpeechText("2√3 + √12 = ?")).toBe("2 루트 3 더하기 루트 12, 답은 얼마일까요");
    expect(toSpeechText("6/√3의 분모")).toBe("루트 3분의 6의 분모");
    expect(toSpeechText("sin 30° × cos 60° = ?")).toBe("사인 30° 곱하기 코사인 60°, 답은 얼마일까요");
    expect(toSpeechText("한 근이 −7일 때")).toBe("한 근이 마이너스 7일 때");
  });

  it("keeps story prompts readable", () => {
    expect(toSpeechText("사과가 12개 있어요. 5개를 먹었어요.")).toBe("사과가 12개 있어요. 5개를 먹었어요.");
  });

  it("고등 기호(지수·로그·첨자·역함수·절댓값)를 읽는다", () => {
    expect(toSpeechText("방정식 3ˣ⁻⁴ = 81의 해는")).toBe("방정식 3의 (x 빼기 4)제곱은 81의 해는");
    expect(toSpeechText("5 × 2⁻³의 값은?")).toBe("5 곱하기 2의 마이너스 3제곱의 값은?");
    expect(toSpeechText("³√27의 값은?")).toBe("세제곱근 27의 값은?");
    expect(toSpeechText("log₂ 8의 값은?")).toBe("로그 2의 8의 값은?");
    expect(toSpeechText("₅P₂의 값은?")).toBe("5 P 2의 값은?");
    expect(toSpeechText("f⁻¹(24)의 값은?")).toBe("f의 역함수 (24)의 값은?");
    expect(toSpeechText("P(B|A)의 값은?")).toBe("P(B 바 A)의 값은?");
    expect(toSpeechText("|a + b|의 값은?")).toBe("(a 더하기 b)의 크기의 값은?");
  });
});
