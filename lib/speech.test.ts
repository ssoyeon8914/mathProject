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
    expect(toSpeechText("13 + 11 = □ + 22 — □에 알맞은 수는?")).toBe("13 더하기 11 는 네모 더하기 22, 네모 에 알맞은 수는?");
  });

  it("keeps story prompts readable", () => {
    expect(toSpeechText("사과가 12개 있어요. 5개를 먹었어요.")).toBe("사과가 12개 있어요. 5개를 먹었어요.");
  });
});
