import { describe, expect, it } from "vitest";
import { TOPICS } from "@/lib/curriculum/topics";
import { mergeState, problemKey } from "@/lib/merge";
import { checkAnswer } from "@/lib/problems/checker";
import { expressionsEquivalent } from "@/lib/problems/expression";
import { generateProblem } from "@/lib/problems/generators";
import { EARLY_GENERATORS } from "@/lib/problems/generators-early";
import { MIDDLE_GENERATORS } from "@/lib/problems/generators-middle";
import { toSpeechText } from "@/lib/speech";
import type { Difficulty, Grade, Problem } from "@/types/problem";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
const ascii = (s: string) => s.replace(/−/g, "-");
const nums = (s: string) => (ascii(s).match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** 난이도마다 300문제씩. 정답은 문제 글·그림에서 따로 계산해 맞춰 본다 */
function each(topicId: string, grade: Grade, check: (p: Problem) => void) {
  for (const d of DIFFS) for (let i = 0; i < 300; i++) check(generateProblem(topicId, grade, d));
}
function expectNumber(p: Problem, value: number) {
  expect(Number(p.answer), `${p.prompt} ${JSON.stringify(p.visual ?? "")}`).toBeCloseTo(value, 9);
}

describe("새 유형 공통", () => {
  const ids = [...Object.keys(EARLY_GENERATORS), ...Object.keys(MIDDLE_GENERATORS), "pattern"];

  it("모든 생성기가 단원 목록에 있다", () => {
    for (const id of ids) expect(TOPICS.some((t) => t.id === id), id).toBe(true);
  });

  it("보기에는 정답이 한 번 들어 있고, 정답은 자판으로 입력할 수 있다", () => {
    for (const id of ids) {
      for (const grade of TOPICS.find((t) => t.id === id)!.grades) {
        each(id, grade, (p) => {
          if (p.choices) {
            expect(new Set(p.choices).size, p.prompt).toBe(p.choices.length);
            expect(p.choices.filter((c) => checkAnswer(c, p.answer, p.inputType)), p.prompt).toHaveLength(1);
          } else if (p.inputType === "number") {
            if (p.answer.startsWith("-")) expect(p.allowNegativeInput, p.prompt).toBe(true);
            if (p.answer.includes(".")) expect(p.allowDecimalInput, p.prompt).toBe(true);
          }
          expect(`${p.prompt} ${p.explanation} ${p.displayAnswer}`).not.toMatch(/NaN|undefined|Infinity/);
        });
      }
    }
  });
});

describe("초1·2 새 유형", () => {
  it("수 모형은 정답과 같은 수를 나타낸다", () => {
    for (const grade of [1, 2] as const) {
      each("number-sense", grade, (p) => {
        if (p.visual?.kind === "blocks") expectNumber(p, p.visual.hundreds * 100 + p.visual.tens * 10 + p.visual.ones);
        if (p.prompt.includes("중에서")) expectNumber(p, (p.prompt.includes("큰") ? Math.max : Math.min)(...nums(p.prompt)));
      });
    }
  });

  it("모으기와 가르기의 □가 맞다", () => {
    each("make-ten", 1, (p) => {
      const [a, b] = nums(p.prompt);
      expectNumber(p, p.prompt.includes("모으면") ? a + b : Math.abs(a - b));
    });
  });

  it("시계 그림과 정답 시각이 같다", () => {
    for (const grade of [1, 2] as const) {
      each("clock", grade, (p) => {
        if (p.visual?.kind !== "clock") throw new Error("시계 그림이 없다");
        const { hour, minute } = p.visual;
        const shown = p.prompt.includes("1시간 뒤") ? (hour % 12) + 1 : hour;
        expect(p.answer).toBe(`${shown}시${minute ? ` ${minute}분` : ""}`);
        expect(p.choices).toHaveLength(3);
        if (grade === 1) expect([0, 30]).toContain(minute);
      });
    }
  });

  it("띠·자·○ 그래프를 읽은 값이 정답이다", () => {
    for (const grade of [1, 2] as const) {
      each("length", grade, (p) => {
        if (p.visual?.kind === "ruler") {
          expectNumber(p, p.visual.to - p.visual.from);
          expect(p.visual.to).toBeLessThanOrEqual(15);
        }
        if (p.visual?.kind === "lengths") {
          const value = (label: string) => (p.visual as { items: { label: string; value: number }[] }).items.find((i) => i.label === label)!.value;
          const m = p.prompt.match(/^(.) 띠는 (.) 띠보다/);
          if (m) expectNumber(p, value(m[1]) - value(m[2]));
        }
      });
    }
    each("classify-graph", 2, (p) => {
      if (p.visual?.kind !== "chart") throw new Error("그래프가 없다");
      const values = p.visual.items.map((i) => i.value);
      if (p.prompt.includes("모두")) expectNumber(p, sum(values));
      if (p.inputType === "choice") {
        const target = (p.prompt.includes("많은") ? Math.max : Math.min)(...values);
        expect(p.visual.items.filter((i) => i.value === target).map((i) => i.label)).toEqual([p.answer]);
      }
    });
  });

  it("1학년 규칙: 답은 되풀이되거나 똑같이 뛰어 세고, 0보다 크다", () => {
    each("pattern", 1, (p) => {
      if (p.inputType === "choice") {
        const shown = p.prompt.split(" ?")[0].split(" ");
        const all = [...shown, p.answer];
        // 두 번 넘게 보여 준 되풀이 단위로 정답이 정해진다
        const period = [2, 3, 4].find((n) => shown.length >= n * 2 && shown.every((s, i) => s === shown[i % n]))!;
        expect(all.every((s, i) => s === shown[i % period])).toBe(true);
      } else {
        const seq = nums(p.prompt);
        expectNumber(p, seq[3] + (seq[1] - seq[0]));
        expect(Number(p.answer)).toBeGreaterThan(0);
      }
    });
  });
});

describe("중1 새 유형", () => {
  it("소인수분해", () => {
    each("prime-factor", 7, (p) => {
      const [a, b] = nums(p.prompt);
      const divisors = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0);
      const common = (x: number, y: number) => Math.max(...divisors(x).filter((d) => y % d === 0));
      if (p.prompt.includes("지수")) {
        let exp = 0;
        for (let n = a; n % b === 0; n /= b) exp++;
        expectNumber(p, exp);
      } else if (p.prompt.includes("몇 개")) expectNumber(p, divisors(a).length);
      else expectNumber(p, p.prompt.includes("최대") ? common(a, b) : (a * b) / common(a, b));
    });
  });

  it("좌표평면과 비례", () => {
    each("coordinate", 7, (p) => {
      if (p.visual?.kind === "plane") expectNumber(p, p.prompt.includes("x좌표") ? p.visual.x : p.visual.y);
      else if (p.inputType === "choice") {
        const [x, y] = nums(p.prompt);
        expect(p.answer).toBe(`제${y > 0 ? (x > 0 ? 1 : 2) : x < 0 ? 3 : 4}사분면`);
      } else {
        const [x, y] = nums(p.prompt);
        const askX = p.prompt.includes("x좌표");
        const flips = p.prompt.includes("원점") || p.prompt.includes(askX ? "y축" : "x축");
        expectNumber(p, (askX ? x : y) * (flips ? -1 : 1));
      }
    });
    each("proportional", 7, (p) => {
      if (p.visual?.kind === "plane") {
        expectNumber(p, p.visual.y / p.visual.x);
        expect(Math.abs(p.visual.y)).toBeLessThanOrEqual(6);
        return;
      }
      const [x1, y1, x2] = nums(p.prompt);
      if (p.inputType === "expression") expect(expressionsEquivalent(p.answer, `${y1}/${x1}*x`), p.prompt).toBe(true);
      else expectNumber(p, p.prompt.includes("반비례") ? (x1 * y1) / x2 : (y1 / x1) * x2);
    });
  });

  it("각·다각형·입체", () => {
    each("parallel-angles", 7, (p) => {
      const v = p.visual;
      if (v?.kind === "zigzag") expectNumber(p, v.a + v.b);
      else if (v?.kind === "parallel") expectNumber(p, v.x === "interior" ? 180 - v.given : v.given);
      else throw new Error("그림이 없다");
    });
    each("polygon-sector", 7, (p) => {
      if (p.prompt.includes("부채꼴")) {
        const [r, angle] = nums(p.prompt);
        expectNumber(p, p.prompt.includes("호의") ? (r * angle) / 180 : (r * r * angle) / 360);
      }
    });
    each("solid-measure", 7, (p) => {
      const [r, h] = nums(p.prompt);
      const volume = p.prompt.includes("부피");
      if (p.prompt.includes("원기둥")) expectNumber(p, volume ? r * r * h : 2 * r * (r + h));
      else if (p.prompt.includes("원뿔")) expectNumber(p, volume ? (r * r * h) / 3 : r * (r + h));
      else expectNumber(p, volume ? (4 / 3) * r ** 3 : 4 * r * r);
    });
  });

  it("대푯값과 도수분포", () => {
    each("representative", 7, (p) => {
      const values = nums(p.prompt.split("\n")[1]).sort((a, b) => a - b);
      const mid = Math.floor(values.length / 2);
      if (p.prompt.includes("평균")) expectNumber(p, sum(values) / values.length);
      else if (p.prompt.includes("중앙값")) expectNumber(p, values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2);
      else {
        const count = (v: number) => values.filter((x) => x === v).length;
        expect(values.filter((v) => v !== Number(p.answer)).every((v) => count(v) < count(Number(p.answer)))).toBe(true);
      }
    });
    each("frequency", 7, (p) => {
      if (p.visual?.kind !== "chart") {
        const [total, given] = nums(p.prompt);
        expectNumber(p, p.prompt.includes("도수는 몇") ? total * given : given / total);
        return;
      }
      const items = p.visual.items;
      const [from] = nums(p.prompt);
      const picked = p.prompt.includes("전체")
        ? items
        : items.filter((i) => (p.prompt.includes("미만") ? Number(i.label) === from : Number(i.label) >= from));
      expectNumber(p, sum(picked.map((i) => i.value)));
    });
  });
});

describe("중2 새 유형", () => {
  it("순환소수: 분수 값이 소수와 같고, 유한소수 판정이 맞다", () => {
    each("repeating-decimal", 8, (p) => {
      if (p.inputType === "fraction") {
        const [n, d] = p.answer.split("/").map(Number);
        const shown = p.prompt.match(/[\d.]+(?=…)/)![0];
        expect((n / d).toFixed(12).startsWith(shown), `${p.prompt} ${p.answer}`).toBe(true);
      } else {
        const [n, d] = nums(p.prompt);
        // 분모가 60 이하라 유한소수면 소수 여섯째 자리 안에서 끝난다
        expect(p.answer, p.prompt).toBe((n * 10 ** 6) % d === 0 ? "유한소수" : "순환소수");
      }
    });
  });

  it("지수법칙·다항식은 원래 식과 같은 식이다", () => {
    const plain = (s: string) =>
      ascii(s).replace(/÷/g, "/").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)).join("")}`);
    each("exponent-laws", 8, (p) => {
      const expression = plain(p.prompt.split("\n")[1]).replace(/[xya]/g, "x");
      expect(expressionsEquivalent(expression, `x^${p.answer}`), p.prompt).toBe(true);
    });
    each("polynomial", 8, (p) => {
      expect(expressionsEquivalent(plain(p.prompt.split("\n")[1]), p.answer), p.prompt).toBe(true);
      expect(checkAnswer(p.displayAnswer, p.answer, "expression")).toBe(true);
    });
  });

  it("일차부등식: 해를 넣으면 참, 해가 아니면 거짓", () => {
    const holds = (text: string, x: number) => {
      const m = ascii(text).match(/(-?\d*)x ([+-]) (\d+) ([<>≤≥]) (-?\d+)/)!;
      const a = m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]);
      const left = a * x + Number(m[2] + m[3]);
      const right = Number(m[5]);
      return { ">": left > right, "<": left < right, "≥": left >= right, "≤": left <= right }[m[4]];
    };
    each("inequality", 8, (p) => {
      if (p.inputType === "choice") {
        const k = nums(p.answer)[0];
        const greater = /[>≥]/.test(p.answer);
        expect(holds(p.prompt, k + 0.5), p.prompt).toBe(greater);
        expect(holds(p.prompt, k - 0.5), p.prompt).toBe(!greater);
        expect(holds(p.prompt, k), p.prompt).toBe(/[≥≤]/.test(p.answer));
      } else {
        const x = Number(p.answer);
        expect(holds(p.prompt, x), p.prompt).toBe(true);
        expect(holds(p.prompt, p.prompt.includes("작은") ? x - 1 : x + 1), p.prompt).toBe(false);
      }
    });
  });

  it("삼각형·닮음·피타고라스", () => {
    each("triangle-quad", 8, (p) => {
      const [a] = nums(p.prompt);
      const expected = p.prompt.includes("외심") ? a * 2
        : p.prompt.includes("내심") ? 90 + a / 2
        : p.prompt.includes("평행사변형") ? (p.prompt.includes("∠B는") ? 180 - a : a)
        : p.prompt.includes("∠A는") ? 180 - 2 * a : (180 - a) / 2;
      expectNumber(p, expected);
      expect(Number(p.answer)).toBeGreaterThan(0);
    });
    each("similarity", 8, (p) => {
      const [m, n, given] = nums(p.prompt);
      const power = p.prompt.includes("넓이") ? 2 : p.prompt.includes("부피") ? 3 : 1;
      const askLarge = /DE는|나의 (넓이|부피)는/.test(p.prompt);
      expectNumber(p, given * (askLarge ? n / m : m / n) ** power);
    });
    each("pythagoras", 8, (p) => {
      const [a, b] = nums(p.prompt);
      expectNumber(p, p.prompt.includes("정사각형") ? a + b : p.prompt.startsWith("빗변이") ? Math.sqrt(a * a - b * b) : Math.hypot(a, b));
    });
  });

  it("경우의 수와 확률", () => {
    each("counting", 8, (p) => {
      const [a, b, c] = nums(p.prompt);
      const arrange = (n: number, k: number) => Array.from({ length: k }, (_, i) => n - i).reduce((x, y) => x * y, 1);
      const expected = p.prompt.includes("빵") ? a + b
        : p.prompt.includes("티셔츠") ? a * b
        : p.prompt.includes("회장") ? a * (a - 1)
        : p.prompt.includes("대표") ? (a * (a - 1)) / 2
        : p.prompt.includes("카드") ? arrange(b, nums(p.prompt)[3] ?? c)
        : arrange(a, p.prompt.includes("뽑아") ? b : a);
      expectNumber(p, expected);
    });
    each("probability", 8, (p) => {
      const [n, d] = p.answer.split("/").map(Number);
      const v = nums(p.prompt);
      let expected: number;
      if (p.prompt.includes("주사위")) {
        const rolls = Array.from({ length: 36 }, (_, i) => Math.floor(i / 6) + (i % 6) + 2);
        expected = rolls.filter((r) => r === v[0]).length / 36;
      } else if (p.prompt.includes("카드")) {
        expected = Array.from({ length: v[1] }, (_, i) => i + 1).filter((x) => x % v[2] !== 0).length / v[1];
      } else {
        expected = (v[0] / (v[0] + v[1])) ** (p.prompt.includes("두 번") ? 2 : 1);
      }
      expect(n / d, p.prompt).toBeCloseTo(expected, 9);
    });
  });
});

describe("글은 같고 그림만 다른 문제", () => {
  const note = (id: string, hour: number, savedAt: number) => ({
    id, prompt: "시계가 가리키는 시각은?", visual: { kind: "clock", hour, minute: 0 }, savedAt, resolved: false,
  });
  const state = (notes: unknown[]) => ({
    version: 1, children: [{ id: "k", name: "아이", updatedAt: 1 }], deleted: {}, records: { k: { scores: [], notes, growth: null } },
  });

  it("기기끼리 합쳐도 서로 다른 시계 오답이 둘 다 남고, 같은 시계는 최신 것만 남는다", () => {
    const merged = mergeState(state([note("a", 3, 1), note("c", 5, 1)]), state([note("b", 7, 2), note("d", 5, 3)]));
    expect(merged.records.k.notes.map((n: { id: string }) => n.id).sort()).toEqual(["a", "b", "d"]);
  });

  it("그림 속성의 순서가 달라도 같은 문제로 본다", () => {
    expect(problemKey({ prompt: "q", visual: { kind: "clock", hour: 1, minute: 0 } })).toBe(
      problemKey({ prompt: "q", visual: { minute: 0, hour: 1, kind: "clock" } }),
    );
  });
});

describe("새 기호 읽기", () => {
  it("지수·파이·각·부등호를 낱말로 읽는다", () => {
    expect(toSpeechText("(x²)³ × x⁴")).toBe("(x의 2제곱)의 3제곱 곱하기 x의 4제곱");
    expect(toSpeechText("넓이는 □π cm²예요")).toBe("넓이는 네모파이 제곱센티미터예요");
    expect(toSpeechText("∠x는 몇 도일까요?")).toBe("각 x는 몇 도일까요?");
    expect(toSpeechText("2x + 1 > −5 의 해는?")).toBe("2x 더하기 1 크다 마이너스 5 의 해는?");
  });
});
