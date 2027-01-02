import { describe, expect, it } from "vitest";
import { TOPICS } from "@/lib/curriculum/topics";
import { checkAnswer } from "@/lib/problems/checker";
import { NINTH_GENERATORS } from "@/lib/problems/generators-ninth";
import { toSpeechText } from "@/lib/speech";
import type { Difficulty, Problem } from "@/types/problem";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const nums = (s: string) => (s.replace(/−/g, "-").match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

/** √·제곱·삼각비·문자 x, a가 있는 식을 계산한다 */
function evaluate(expression: string, x = 0, a = 0): number {
  const js = expression
    .replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/±/g, "+")
    .replace(/(sin|cos|tan) (\d+)°/g, "Math.$1($2*Math.PI/180)")
    .replace(/√(\d+)/g, "Math.sqrt($1)").replace(/√\(/g, "Math.sqrt(")
    .replace(/x/g, `(${x})`).replace(/\ba(?=[(+\s]|$)/g, `(${a})`)
    .replace(/²/g, "**2")
    .replace(/(\d|\))(?=\(|Math)/g, "$1*")
    .replace(/-(?=\()/g, "-1*"); // JS는 −(3)**2를 받지 않는다
  return Number(new Function(`return ${js}`)());
}
const same = (left: number, right: number) => Math.abs(left - right) <= 1e-8 * Math.max(1, Math.abs(left));
const SAMPLES = [-2.3, 0.7, 3.1];

/** 유형마다 난이도별 400문제 */
function each(id: string, check: (p: Problem) => void) {
  for (const d of DIFFS) for (let i = 0; i < 400; i++) check(NINTH_GENERATORS[id](9, d));
}
function expectValue(p: Problem, value: number) {
  const got = p.inputType === "fraction" ? evaluate(p.answer) : Number(p.answer);
  if (!same(got, value)) throw new Error(`${p.prompt} ${JSON.stringify(p.visual ?? "")} → ${p.answer}, 검산 ${value}`);
}
/** "A = B — □에 …"의 □에 답을 넣으면 모든 x에서 같다. 처리했으면 true */
function checkBlank(p: Problem): boolean {
  const m = p.prompt.match(/^(.+?) = (.+) — □에/);
  if (!m) return false;
  const [left, right] = [m[1], m[2]].map((s) => s.replace("□", `(${p.answer})`));
  for (const x of SAMPLES) if (!same(evaluate(left, x), evaluate(right, x))) throw new Error(`${p.prompt} → ${p.answer}`);
  return true;
}
/** 보기 중에서 식의 값이 같은 것이 정답 하나뿐이다 */
function checkOnlyChoice(p: Problem, expression: string) {
  const ok = p.choices!.filter((c) => SAMPLES.every((x) => same(evaluate(c, x), evaluate(expression, x))));
  expect(ok, p.prompt).toEqual([p.answer]);
}

describe("중3 유형 공통", () => {
  it("12개 유형이 모두 단원 목록의 중3에 있다", () => {
    expect(TOPICS.filter((t) => t.grades.includes(9)).map((t) => t.id).sort()).toEqual(Object.keys(NINTH_GENERATORS).sort());
  });

  it("보기에는 정답이 하나 있고, 답은 자판으로 입력할 수 있으며, 글에 잘못된 값이 없다", () => {
    for (const id of Object.keys(NINTH_GENERATORS)) {
      each(id, (p) => {
        const must = (ok: boolean, what: string) => {
          if (!ok) throw new Error(`${what}: ${p.prompt} → ${p.displayAnswer}`);
        };
        must(p.topicId === id, "유형이 다르다");
        must(checkAnswer(p.answer, p.answer, p.inputType), "정답이 채점되지 않는다");
        must(!/NaN|undefined|Infinity|\d\.\d{4,}|\+ −|− −/.test(`${p.prompt} ${p.explanation} ${p.displayAnswer}`.replace(/[()]/g, "")) || /\+ \(−/.test(p.explanation), "글에 잘못된 값이 있다");
        if (p.choices) {
          must(new Set(p.choices).size === p.choices.length && p.choices.includes(p.answer), "보기가 잘못됐다");
        } else if (p.inputType === "number") {
          must(!p.answer.startsWith("-") || p.allowNegativeInput === true, "− 키가 없다");
          must(!p.answer.includes(".") || p.allowDecimalInput === true, "소수점 키가 없다");
        }
        must(p.steps!.length >= 2, "풀이가 한 단계뿐이다");
        must(!/[+−×÷=□○²√±∠]|sin|cos|tan/.test(toSpeechText(p.prompt)), "소리로 읽을 수 없는 기호가 있다");
      });
    }
  });
});

describe("중3 정답 검산", () => {
  it("제곱근과 실수", () => {
    each("square-root", (p) => {
      const plain = p.prompt.match(/^(.+) = \?$/);
      const compare = p.prompt.match(/^(.+) ○ (.+) —/);
      if (plain) return expectValue(p, evaluate(plain[1]));
      if (compare) return expect(p.answer, p.prompt).toBe(evaluate(compare[1]) > evaluate(compare[2]) ? ">" : "<");
      if (p.prompt.includes("무리수")) {
        // 유리수 보기는 분모 1000 이하의 분수로 정확히 나타난다
        const rational = (v: number) => Array.from({ length: 1000 }, (_, i) => i + 1).some((d) => Math.abs(v * d - Math.round(v * d)) < 1e-9);
        return expect(p.choices!.filter((c) => !rational(evaluate(c))), p.prompt).toEqual([p.answer]);
      }
      const [a, b] = nums(p.prompt);
      if (p.prompt.includes("제곱근은")) return expectValue(p, Math.sqrt(a) * (p.prompt.includes("양의") ? 1 : -1));
      if (p.prompt.includes("사이")) return expectValue(p, Array.from({ length: 30 }, (_, n) => n).filter((n) => n * n > a && n * n < b).length);
      expect(p.prompt).toContain("가장 작은 자연수 n");
      let n = 1;
      while (!Number.isInteger(Math.sqrt(a * n))) n++;
      expectValue(p, n);
    });
  });

  it("근호의 계산", () => {
    each("radical", (p) => {
      if (checkBlank(p)) return;
      const plain = p.prompt.match(/^(.+) = \?$/);
      if (plain) return expectValue(p, evaluate(plain[1]));
      const m = p.prompt.match(/^(\d+)\/√(\d+)의 분모를 유리화하면 □√(\d+)/)!;
      expectValue(p, Number(m[1]) / Math.sqrt(Number(m[2])) / Math.sqrt(Number(m[3])));
    });
  });

  it("곱셈 공식과 인수분해", () => {
    each("expansion", (p) => {
      if (checkBlank(p)) return;
      if (p.inputType === "choice") return checkOnlyChoice(p, p.prompt.match(/^(.+[)²])[을를] 전개/)![1]);
      if (p.prompt.startsWith("곱셈")) return expectValue(p, nums(p.prompt)[0] * nums(p.prompt)[1]);
      const expression = p.prompt.match(/^(.+)의 전개식/)![1];
      const f = (x: number) => evaluate(expression, x);
      expectValue(p, p.prompt.includes("상수항") ? f(0) : (f(1) - f(-1)) / 2);
    });
    each("factoring", (p) => {
      if (checkBlank(p)) return;
      if (p.inputType === "choice") return checkOnlyChoice(p, p.prompt.split("의 인수분해")[0]);
      const [b] = nums(p.prompt.replace("x²", "").replace(/([−+]) /, "$1").replace("+", ""));
      expectValue(p, (b / 2) ** 2);
    });
  });

  it("이차방정식: 답을 넣으면 등식이 성립하고, 큰 근·작은 근이 맞다", () => {
    each("quadratic-equation", (p) => {
      const answer = Number(p.answer);
      if (p.prompt.startsWith("연속")) {
        const gap = p.prompt.includes("자연수의") ? 1 : 2;
        if (gap === 2) expect(answer % 2 !== 0, p.prompt).toBe(p.prompt.includes("홀수"));
        return expect(answer * (answer + gap), p.prompt).toBe(nums(p.prompt)[0]);
      }
      const [, left, right] = p.prompt.match(/^이차방정식 (.+?) = (\d+)/)!;
      const f = (x: number, a = 0) => evaluate(left.replace("+ k", ""), x, a) - Number(right);
      if (p.prompt.includes("중근")) {
        const b = (f(1) - f(-1)) / 2;
        return expectValue(p, (b * b) / 4);
      }
      if (p.prompt.includes("√□")) {
        const center = nums(p.prompt.split("x = ")[1])[0];
        for (const sign of [1, -1]) expect(Math.abs(f(center + sign * Math.sqrt(answer))), p.prompt).toBeLessThan(1e-8);
        return;
      }
      if (p.prompt.includes("한 근이")) return expect(f(nums(p.prompt.split("한 근이")[1])[0], answer), p.prompt).toBeCloseTo(0, 8);
      const roots = Array.from({ length: 81 }, (_, i) => i - 40).filter((x) => Math.abs(f(x)) < 1e-9);
      expect(roots, p.prompt).toHaveLength(2);
      expectValue(p, p.prompt.includes("큰") ? roots[1] : roots[0]);
    });
  });

  it("이차함수", () => {
    each("quadratic-function", (p) => {
      const pick = (x: number, y: number) => expectValue(p, p.prompt.includes("x좌표") ? x : y);
      if (p.visual?.kind === "parabola") {
        const { a, h, k, mark } = p.visual;
        if (!mark) return pick(h, k);
        expect(mark.y, p.prompt).toBe(a * (mark.x - h) ** 2 + k);
        expect(Math.abs(mark.y)).toBeLessThanOrEqual(6);
        const right = p.prompt.match(/y = (.+)일 때/)![1];
        return expect(evaluate(right, mark.x, Number(p.answer)), p.prompt).toBeCloseTo(mark.y, 8);
      }
      if (p.prompt.includes("y = ax²")) {
        const [x, y] = nums(p.prompt.split("점 (")[1]);
        return expectValue(p, y / (x * x));
      }
      const right = p.prompt.match(/y = (.+?)(의 그래프|에서)/)![1];
      const f = (x: number) => evaluate(right, x);
      const a = (f(1) + f(-1)) / 2 - f(0);
      if (p.inputType === "choice") return expect(p.answer, p.prompt).toBe(a > 0 ? "아래로 볼록" : "위로 볼록");
      if (p.prompt.includes("y의 값")) return expectValue(p, f(nums(p.prompt.split("x = ")[1])[0]));
      if (p.prompt.includes("평행이동")) {
        const [dx, dy] = nums(p.prompt.split("방향으로").slice(1).join(" "));
        return pick(dx, dy);
      }
      const h = -(f(1) - f(-1)) / 2 / (2 * a);
      pick(h, f(h));
    });
  });

  it("삼각비: 세 변은 직각삼각형이고 비의 값과 길이가 맞다", () => {
    each("trig-ratio", (p) => {
      const plain = p.prompt.match(/^(.+) = \?$/);
      if (plain) return expectValue(p, evaluate(plain[1]));
      if (p.visual?.kind !== "rightTriangle") throw new Error("그림이 없다");
      const ratioOf: Record<string, [string, string]> = { sin: ["BC", "AC"], cos: ["AB", "AC"], tan: ["BC", "AB"] };
      const given = Object.fromEntries([...p.prompt.matchAll(/(AB|BC|AC) = (\d+)/g)].map((m) => [m[1], Number(m[2])]));
      const ask = p.prompt.match(/, (sin|cos|tan) A의 값은/);
      if (ask) {
        expect(given.AB ** 2 + given.BC ** 2, p.prompt).toBe(given.AC ** 2);
        expect([p.visual.width, p.visual.height]).toEqual([given.AB, given.BC]);
        const [top, bottom] = ratioOf[ask[1]];
        return expectValue(p, given[top] / given[bottom]);
      }
      const angle = p.prompt.match(/∠A = (\d+)°/);
      const ratio = p.prompt.match(/(sin|cos) A = (\d+)\/(\d+)/);
      const A = angle ? (Number(angle[1]) * Math.PI) / 180 : Math[ratio![1] === "sin" ? "asin" : "acos"](Number(ratio![2]) / Number(ratio![3]));
      // 그림의 각도 글과 같다
      expect(Math.atan2(p.visual.height, p.visual.width), p.prompt).toBeCloseTo(A, 8);
      const ac = given.AC ?? given.AB / Math.cos(A);
      const length: Record<string, number> = { AC: ac, AB: ac * Math.cos(A), BC: ac * Math.sin(A) };
      const asked = p.prompt.match(/(AB|BC|AC) = □√(\d)/);
      if (asked) return expectValue(p, length[asked[1]] / Math.sqrt(Number(asked[2])));
      expectValue(p, length[p.prompt.match(/(AB|BC|AC)는 몇/)![1]]);
    });
  });

  it("원과 직선, 원주각", () => {
    each("circle-line", (p) => {
      const [a, b, c] = nums(p.prompt);
      if (p.visual?.kind === "chord") expect(Math.hypot(p.visual.half, p.visual.gap), p.prompt).toBe(a);
      const expected = p.prompt.includes("현 AB의 길이는") ? 2 * Math.sqrt(a * a - b * b)
        : p.prompt.includes("현 AB까지의 거리는") ? Math.sqrt(a * a - (b / 2) ** 2)
        : p.prompt.includes("PA는 몇") ? Math.sqrt(b * b - a * a)
        : p.prompt.includes("둘레") ? 2 * (a + b)
        : p.prompt.includes("∠AOB는") ? 180 - a
        : a + c - b;
      expectValue(p, expected);
      expect(Number(p.answer)).toBeGreaterThan(0);
    });
    each("inscribed-angle", (p) => {
      const [a, b] = nums(p.prompt);
      const expected = p.prompt.includes("원주각 ∠APB는") ? a / 2
        : p.prompt.includes("중심각 ∠AOB는") ? a * 2
        : p.prompt.includes("내접") ? 180 - a
        : p.prompt.includes("배예요") ? a * b
        : 90 - a;
      expectValue(p, expected);
      expect(Number(p.answer)).toBeGreaterThan(0);
      expect(Number(p.answer)).toBeLessThan(180);
      if (p.visual?.kind === "inscribed") {
        expect([p.visual.angle, p.visual.angle * 2]).toContain(a);
      }
    });
  });

  it("분산과 표준편차, 상자그림", () => {
    each("dispersion", (p) => {
      if (p.inputType === "choice") {
        const [s1, , s2] = nums(p.prompt).slice(-3); // "1반이 1.2점, 2반이 1.8점"
        const lower = s1 < s2 ? "1반" : "2반";
        const higher = s1 < s2 ? "2반" : "1반";
        expect(s1).not.toBe(s2);
        return expect(p.answer, p.prompt).toBe(p.prompt.includes("고른") ? lower : higher);
      }
      if (p.prompt.startsWith("평균이")) return expectValue(p, nums(p.prompt)[0] + nums(p.prompt)[1]);
      if (p.prompt.includes("편차가")) return expectValue(p, -sum(nums(p.prompt).slice(1)));
      const data = nums(p.prompt);
      const mean = sum(data) / data.length;
      const variance = sum(data.map((v) => (v - mean) ** 2)) / data.length;
      expectValue(p, p.prompt.includes("표준편차") ? Math.sqrt(variance) : variance);
    });
    const middle = (xs: number[]) => (xs.length % 2 ? xs[(xs.length - 1) / 2] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2);
    each("box-plot", (p) => {
      let box: { min: number; q1: number; median: number; q3: number; max: number };
      if (p.visual?.kind === "boxPlot") {
        box = p.visual;
        expect([box.min, box.q1, box.median, box.q3, box.max]).toEqual([box.min, box.q1, box.median, box.q3, box.max].sort((a, b) => a - b));
      } else {
        const data = nums(p.prompt.split("의 ")[0]).sort((a, b) => a - b);
        const cut = data.length / 2;
        box = { min: data[0], q1: middle(data.slice(0, Math.floor(cut))), median: middle(data), q3: middle(data.slice(Math.ceil(cut))), max: data[data.length - 1] };
      }
      expectValue(p, p.prompt.includes("제1") ? box.q1 : p.prompt.includes("제3") ? box.q3 : p.prompt.includes("사분위범위") ? box.q3 - box.q1 : p.prompt.includes("범위") ? box.max - box.min : box.median);
    });
  });

  it("산점도: 점을 세어 본 값과 같고, 상관관계는 뚜렷하다", () => {
    each("scatter", (p) => {
      if (p.visual?.kind !== "scatter") throw new Error("산점도가 없다");
      const { dots } = p.visual;
      expect(new Set(dots.map((q) => `${q.x},${q.y}`)).size).toBe(dots.length);
      if (p.inputType === "choice") {
        // 순위가 아니라 두 점씩 견주어(켄달) 경향을 본다
        let trend = 0;
        for (const a of dots) for (const b of dots) trend += Math.sign((a.x - b.x) * (a.y - b.y));
        const tau = trend / (dots.length * (dots.length - 1));
        if (p.answer === "양의 상관관계") expect(tau).toBeGreaterThan(0.2);
        else if (p.answer === "음의 상관관계") expect(tau).toBeLessThan(-0.2);
        else expect(Math.abs(tau)).toBeLessThan(0.4);
        return;
      }
      const cut = nums(p.prompt).slice(-1)[0];
      const korean = /국어 점수가/.test(p.prompt);
      const test = p.prompt.includes("모두") ? (q: { x: number; y: number }) => Math.min(q.x, q.y) >= cut
        : p.prompt.includes("합이") ? (q: { x: number; y: number }) => q.x + q.y >= cut
        : p.prompt.includes("같은") ? (q: { x: number; y: number }) => q.x === q.y
        : p.prompt.includes("보다 높은") ? (q: { x: number; y: number }) => (korean ? q.x > q.y : q.y > q.x)
        : (q: { x: number; y: number }) => (korean ? q.x : q.y) >= cut;
      const hits = dots.filter(test).length;
      if (p.prompt.includes("%")) expect(dots).toHaveLength(20);
      expectValue(p, p.prompt.includes("%") ? (hits / dots.length) * 100 : hits);
    });
  });
});
