import { describe, expect, it } from "vitest";
import { TOPICS } from "@/lib/curriculum/topics";
import { checkAnswer } from "@/lib/problems/checker";
import { formula, integrate, valueOf } from "@/lib/problems/formula-reader";
import { HIGH1_GENERATORS } from "@/lib/problems/generators-high";
import { HIGH2_GENERATORS } from "@/lib/problems/generators-high2";
import { HIGH3_GENERATORS } from "@/lib/problems/generators-high3";
import { josa } from "@/lib/problems/utils";
import { toSpeechText } from "@/lib/speech";
import type { Difficulty, Grade, Problem } from "@/types/problem";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
const BY_GRADE = [[10, HIGH1_GENERATORS], [11, HIGH2_GENERATORS], [12, HIGH3_GENERATORS]] as const;
const SAMPLES = [-2.3, 0.7, 3.1];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const nums = (s: string) => (s.replace(/−/g, "-").match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const range = (from: number, to: number, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const near = (a: number, b: number, tolerance = 1e-6) => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b));

/** 유형마다 난이도별 300문제 */
function each(id: string, check: (p: Problem) => void) {
  const [grade, generators] = BY_GRADE.find(([, g]) => id in g)!;
  for (const d of DIFFS) for (let i = 0; i < 300; i++) check(generators[id](grade as Grade, d));
}
/** 문제 글에서 구한 값과 답을 견준다 */
function verify(id: string, solve: (t: string, p: Problem) => number, tolerance = 1e-6) {
  each(id, (p) => {
    const value = solve(p.prompt, p);
    const got = valueOf(p.answer.replace(/-/g, "−"));
    if (!near(got, value, tolerance)) throw new Error(`${p.prompt} ${JSON.stringify(p.visual ?? "")} → ${p.answer}, 검산 ${value}`);
    if (p.choices && p.choices.filter((c) => near(valueOf(c), value, tolerance)).length !== 1) throw new Error(`정답 보기가 하나가 아니다: ${p.prompt}`);
  });
}
/** 글이 정규식에 맞으면 잡은 부분들 */
const take = (t: string, pattern: RegExp) => t.match(pattern)?.slice(1);
const unread = (t: string): never => {
  throw new Error(`검산하지 못한 문제: ${t}`);
};
/** 이름 뒤의 식: "f(x) = x² − 3에서" → "x² − 3" */
const after = (t: string, name: string) => t.slice(t.indexOf(name) + name.length).match(/^[^가-힣,?]+/)![0].trim();
/** 식을 x의 이차식으로 보고 계수를 구한다 */
function coefficients(text: string, v = "x", others: Record<string, number> = {}): [number, number, number] {
  const at = (x: number) => valueOf(text, { ...others, [v]: x });
  const c = at(0);
  return [(at(1) + at(-1)) / 2 - c, (at(1) - at(-1)) / 2, c];
}
const slopeAt = (f: (x: number) => number, x: number, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h);
const pascal = range(0, 20).reduce<number[][]>((rows, n) => [...rows, range(0, n).map((k) => (k === 0 || k === n ? 1 : rows[n - 1][k - 1] + rows[n - 1][k]))], []);
const pick = (n: number, r: number) => pascal[n][r] ?? 0;
const line = (n: number): number => (n < 2 ? 1 : n * line(n - 1));
const readSub = (s: string) => Number([...s].map((ch) => "₀₁₂₃₄₅₆₇₈₉".indexOf(ch)).join(""));
/** 세 점 좌표: "A(1, −2, 3)" */
const coordinates = (t: string, name: string) => nums(t.match(new RegExp(`${name}\\(([^)]+)\\)`))![1]);

describe("고등 유형 공통", () => {
  it("학년마다 11개 유형이 단원 목록에 있다", () => {
    for (const [grade, generators] of BY_GRADE) {
      expect(Object.keys(generators)).toHaveLength(11);
      expect(TOPICS.filter((t) => t.grades.includes(grade)).map((t) => t.id).sort()).toEqual(Object.keys(generators).sort());
    }
  });

  it("답을 자판으로 입력할 수 있고, 글과 조사가 바르며, 소리로 읽을 수 있다", () => {
    for (const [, generators] of BY_GRADE) for (const id of Object.keys(generators)) {
      each(id, (p) => {
        const must = (ok: boolean, what: string) => {
          if (!ok) throw new Error(`${what}: ${p.prompt} → ${p.displayAnswer} / ${p.explanation} / ${toSpeechText(p.prompt)}`);
        };
        const text = `${p.prompt} ${p.explanation}`;
        must(p.topicId === id, "유형이 다르다");
        must(checkAnswer(p.answer, p.answer, p.inputType), "정답이 채점되지 않는다");
        must(!/NaN|undefined|Infinity|\d\.\d{4,}|− −|\+ −|\(이\)|\(가\)|\(를\)/.test(`${text} ${p.displayAnswer}`), "글에 잘못된 값이 있다");
        if (p.choices) must(new Set(p.choices).size === p.choices.length && p.choices.includes(p.answer), "보기가 잘못됐다");
        else if (p.inputType === "number") {
          must(!p.answer.startsWith("-") || p.allowNegativeInput === true, "− 키가 없다");
          must(!p.answer.includes(".") || p.allowDecimalInput === true, "소수점 키가 없다");
        } else if (p.inputType === "fraction") must(!p.answer.startsWith("-"), "분수 답이 음수다");
        else must(/^[\dxy+\-()^.]+$/.test(p.answer) && !/\^[^2]/.test(p.answer), "자판에 없는 글자가 답에 있다");
        must(p.steps!.length >= 2, "풀이가 한 단계뿐이다");
        for (const m of text.matchAll(/(?<![\d/.])(\d+(?:\/\d+)?)(\)?)(을|를|과|와|으로|로|이|가|은|는)(?![가-힣])/g)) {
          const pair = ["을/를", "과/와", "으로/로", "이/가", "은/는"].find((v) => v.split("/").includes(m[3]))!;
          must(josa(m[1], pair as "을/를") === `${m[1]}${m[3]}`, `조사가 틀렸다(${m[0]})`);
        }
        must(!/[+−×÷=□○√±∠∑∫∘∩∪≠≤≥′″…αβθΠ|/⁰-⁹²³¹ˣⁿ⁺⁻₀-₉ₙₖ]|sin|cos|log|ln/.test(toSpeechText(p.prompt)), "소리로 읽을 수 없는 기호가 있다");
      });
    }
  }, 20000);
});

describe("고1 정답 검산", () => {
  it("복소수: i에 수를 넣어 얻은 계수에 i² = −1을 쓴다", () => {
    each("complex", (p) => {
      const t = p.prompt;
      const power = take(t, /^i의 (\d+)제곱/);
      if (power) {
        let [re, im] = [1, 0];
        for (let i = 0; i < Number(power[0]); i++) [re, im] = [-im, re];
        expect(p.answer, t).toBe(re === 1 ? "1" : re === -1 ? "−1" : im === 1 ? "i" : "−i");
        return;
      }
      const got = Number(p.answer);
      const equal = take(t, /대하여 (.+) = (.+)일 때, ([xy])의/);
      if (equal) {
        const gap = (i: number) => valueOf(equal[0], { x: 0, y: 0, [equal[2]]: got, i }) - valueOf(equal[1], { i });
        if (!near(equal[2] === "x" ? gap(0) : gap(1) - gap(0), 0)) throw new Error(t);
        return;
      }
      const conjugate = take(t, /z = (.+)와/);
      const [c2, c1, c0] = coefficients(conjugate ? conjugate[0] : t.match(/^(.+)의 [실허]수부분/)![1], "i");
      if (got !== (conjugate ? c0 ** 2 + c1 ** 2 : t.includes("실수부분은") ? c0 - c2 : c1)) throw new Error(`${t} → ${got}`);
    });
  });

  it("행렬", () => {
    verify("matrix", (t, p) => {
      if (p.visual?.kind !== "matrix") return unread(t);
      const [A, B] = [p.visual.items[0].rows, p.visual.items[1]?.rows];
      const [kind, row, column] = take(t, /대하여 (.+)의 \((\d), (\d)\) 성분은/)!;
      const [i, j] = [Number(row) - 1, Number(column) - 1];
      if (kind === "AB" || kind === "A²") return sum(A[i].map((v, k) => v * (kind === "AB" ? B : A)[k][j]));
      return valueOf(kind.replace("A", "a").replace("B", "b"), { a: A[i][j], b: B[i][j] });
    });
  });

  it("집합과 명제: 원소를 직접 세고, 조건은 수를 넣어 본다", () => {
    const test = (condition: string, x: number) => {
      const [left, sign, right] = take(condition, /^(.+) ([=<>]) (.+)$/)!;
      const [a, b] = [valueOf(left, { x }), valueOf(right)];
      return sign === "=" ? a === b : sign === "<" ? a < b : a > b;
    };
    each("set-logic", (p) => {
      const t = p.prompt;
      const logic = take(t, /p: (.+), q: (.+)일 때/);
      if (logic) {
        const xs = range(-30, 30);
        const enough = xs.every((x) => !test(logic[0], x) || test(logic[1], x));
        const needed = xs.every((x) => !test(logic[1], x) || test(logic[0], x));
        expect(p.answer, t).toBe(enough && needed ? "필요충분조건이다" : enough ? "충분조건이지만 필요조건은 아니다" : needed ? "필요조건이지만 충분조건은 아니다" : "아무 조건도 아니다");
        return;
      }
      const n = nums(t);
      const list = take(t, /\{(.+)\}/);
      let value: number;
      if (list) {
        const items = nums(list[0]);
        const fixed = nums(t.slice(t.indexOf("}")));
        value = range(0, 2 ** items.length - 1).filter((mask) => fixed.every((v) => mask & (1 << items.indexOf(v)))).length;
      } else value = t.startsWith("학생") ? n[0] - (n[1] + n[2] - n[3]) : n[0] + n[1] - n[2];
      if (Number(p.answer) !== value) throw new Error(`${t} → ${p.answer}, 검산 ${value}`);
    });
  });

  it("나머지정리", () => {
    verify("poly-remainder", (t, p) => {
      const powers = take(t, /^x \+ y = (.+), xy = (.+)일 때, x([²³])/);
      if (powers) {
        const [s, q] = [valueOf(powers[0]), valueOf(powers[1])];
        const second = s * s - 2 * q; // 거듭제곱의 합의 점화식
        return powers[2] === "²" ? second : s * second - q * s;
      }
      const identity = take(t, /^등식 (.+) = (.+)가 x에.+상수 ([ab])의/);
      if (identity) {
        const h = -valueOf(identity[1].match(/^\((.+?)\)/)![1], { x: 0 });
        const b = valueOf(identity[0], { x: h });
        const a = valueOf(identity[0], { x: h + 1 }) - 1 - b;
        for (const x of SAMPLES) if (!near(valueOf(identity[0], { x }), valueOf(identity[1], { x, a, b }))) throw new Error(t);
        return identity[2] === "a" ? a : b;
      }
      const [f, divisor] = take(t, /^다항식 (.+)[을를이가] (.+?)(?:으로|로) 나/)!;
      const x = -valueOf(divisor, { x: 0 });
      if (t.includes("나누어떨어질")) return near(valueOf(f, { x, a: Number(p.answer) }), 0) ? Number(p.answer) : NaN;
      return valueOf(f, { x });
    });
  });

  it("이차방정식의 근", () => {
    each("quadratic-roots", (p) => {
      const t = p.prompt;
      const left = take(t, /이차방정식 (.+) = 0/)![0];
      const got = Number(p.answer);
      const discriminant = (k: number) => {
        const [a, b, c] = coefficients(left, "x", { k });
        return b * b - 4 * a * c;
      };
      if (p.choices) return expect(p.answer, t).toBe(discriminant(0) > 0 ? "서로 다른 두 실근" : discriminant(0) < 0 ? "서로 다른 두 허근" : "중근");
      const roots = take(t, /두 근이 (.+), (.+)일 때, ([ab])의/);
      if (roots) {
        // 남은 계수는 첫 근이 식을 만족시키게 정한다
        const [r, s] = [valueOf(roots[0]), valueOf(roots[1])];
        const other = roots[2] === "a" ? { a: got, b: -(r * r + got * r) } : { a: -(r * r + got) / r, b: got };
        if (!near(valueOf(left, { x: s, ...other }), 0) || (r === s && !near(other.a, -2 * r))) throw new Error(`${t} → ${got}`);
        return;
      }
      if (t.includes("최댓값")) return expect([discriminant(got), discriminant(got + 1) < 0], t).toEqual([0, true]);
      const [, b, c] = coefficients(left);
      const value = t.includes("α²") ? b * b - 2 * c : t.includes("1/α") ? -b / c : t.includes("합은") ? -b : t.includes("곱은") ? c : unread(t);
      if (!near(got, value)) throw new Error(`${t} → ${got}, 검산 ${value}`);
    });
  });

  it("이차부등식: 수를 차례로 넣어 본다", () => {
    const holds = (condition: string, x: number, k = 0) => {
      const parts = condition.split(/ ([<>≤≥]) /);
      return range(0, (parts.length - 3) / 2).every((i) => {
        const [a, b] = [valueOf(parts[2 * i], { x, k }), valueOf(parts[2 * i + 2], { x, k })];
        return { "<": a < b, ">": a > b, "≤": a <= b, "≥": a >= b }[parts[2 * i + 1]];
      });
    };
    each("quadratic-inequality", (p) => {
      const t = p.prompt;
      if (p.choices) {
        const condition = take(t, /이차부등식 (.+)의 해는/)![0];
        const fits = p.choices.filter((c) => range(-15, 15, 0.5).every((x) => c.split(" 또는 ").some((part) => holds(part, x)) === holds(condition, x)));
        return expect(fits, t).toEqual([p.answer]);
      }
      const got = Number(p.answer);
      const counted = take(t, /부등식 (.+)[을를] 만족/);
      const bounded = take(t, /^(.+)에서 이차함수 y = (.+)의 (최[댓솟])값/);
      const always = take(t, /대하여 (.+)이 성립/);
      const value = counted ? range(-40, 40).filter((x) => holds(counted[0], x)).length
        : bounded ? Math[bounded[2] === "최댓" ? "max" : "min"](...range(-20, 20).filter((x) => holds(bounded[0], x)).map((x) => valueOf(bounded[1], { x })))
          : always && range(-30, 30).every((x) => holds(always[0], x, got)) && !range(-30, 30).every((x) => holds(always[0], x, got - 1)) ? got : unread(t);
      if (got !== value) throw new Error(`${t} → ${got}, 검산 ${value}`);
    });
  });

  it("순열과 조합", () => {
    verify("permutation", (t) => {
      const symbol = take(t, /^([₀-₉]+)([PC])([₀-₉]+)/);
      if (symbol) return pick(readSub(symbol[0]), readSub(symbol[2])) * (symbol[1] === "P" ? line(readSub(symbol[2])) : 1);
      const n = nums(t);
      if (t.includes("이웃")) return pick(n[0], 1) * line(n[0] - 1) - (n[0] - 2) * line(n[0] - 1); // 전체 − 이웃하지 않는 경우
      if (t.startsWith("1학년")) return pick(n[1], n[5]) * pick(n[3], n[7]);
      return pick(n[0], n[1]) * (t.includes("한 줄") ? line(n[1]) : 1);
    });
  });

  it("직선의 방정식", () => {
    each("line-equation", (p) => {
      const t = p.prompt;
      if (p.inputType === "expression") {
        const at = (x: number) => valueOf(p.answer.replace(/-/g, "−"), { x });
        const [x, y] = nums(take(t, /점 \((.+)\)[을를]/)![0]);
        const parallel = take(t, /직선 y = (.+)에 평행/);
        const slope = parallel ? valueOf(parallel[0], { x: 1 }) - valueOf(parallel[0], { x: 0 }) : -1 / valueOf(take(t, /기울기가 (.+)인 직선에 수직/)![0]);
        if (!near(at(x), y) || !near(at(1) - at(0), slope)) throw new Error(`${t} → ${p.answer}`);
        return;
      }
      const toLine = take(t, /^점 \((.+), (.+)\)[과와] 직선 (.+) = 0/);
      let value: number;
      if (toLine) {
        const at = (x: number, y: number) => valueOf(toLine[2], { x, y });
        value = Math.abs(at(valueOf(toLine[0]), valueOf(toLine[1]))) / Math.hypot(at(1, 0) - at(0, 0), at(0, 1) - at(0, 0));
      } else {
        const [A, B] = [coordinates(t, "A"), coordinates(t, "B")];
        const axis = t.includes("x좌표") ? 0 : 1;
        const [m, n] = (take(t, /(\d) : (\d)/) ?? ["1", "1"]).map(Number);
        value = t.includes("거리") ? Math.hypot(A[0] - B[0], A[1] - B[1]) : A[axis] + ((B[axis] - A[axis]) * m) / (m + n);
      }
      if (!near(Number(p.answer), value)) throw new Error(`${t} → ${p.answer}, 검산 ${value}`);
    });
  });

  it("원의 방정식", () => {
    each("circle-equation", (p) => {
      const t = p.prompt;
      const [left, right] = take(t, /^원 (.+?) = (\d+)/)!;
      const at = (x: number, y: number) => valueOf(left, { x, y });
      const h = -(at(1, 0) - at(-1, 0)) / 4;
      const k = -(at(0, 1) - at(0, -1)) / 4;
      const radius = Math.sqrt(Number(right) - at(h, k));
      const straight = take(t, /직선 (\d+)x \+ (\d+)y = (k|\d+)/);
      if (straight) {
        const size = Math.hypot(Number(straight[0]), Number(straight[1]));
        const distance = (straight[2] === "k" ? Number(p.answer) : Number(straight[2])) / size;
        if (straight[2] === "k") return expect(distance, t).toBeCloseTo(radius, 9);
        return expect(p.answer, t).toBe(near(distance, radius) ? "한 점에서 만난다" : distance < radius ? "두 점에서 만난다" : "만나지 않는다");
      }
      const moved = take(t, /방향으로 (.+)만큼, y축의 방향으로 (.+)만큼/)?.map((v) => valueOf(v)) ?? [0, 0];
      const value = t.includes("반지름") ? radius : t.includes("x좌표") ? h + moved[0] : k + moved[1];
      if (!near(Number(p.answer), value)) throw new Error(`${t} → ${p.answer}, 검산 ${value}`);
    });
  });

  it("합성함수와 역함수", () => {
    each("function-compose", (p) => {
      const t = p.prompt;
      const f = (x: number) => valueOf(after(t, "f(x) = "), { x });
      const g = (x: number) => valueOf(after(t, "g(x) = "), { x });
      if (p.inputType === "expression") {
        for (const x of SAMPLES) if (!near(valueOf(p.answer.replace(/-/g, "−"), { x }), g(f(x)))) throw new Error(t);
        return;
      }
      const got = Number(p.answer);
      const at = valueOf(take(t, /\(([^()]+)\)의 값은/)![0]);
      const ok = t.includes("f⁻¹∘g") ? near(f(got), g(at)) : t.includes("f⁻¹") ? near(f(got), at) : near(got, g(f(at)));
      if (!ok) throw new Error(`${t} → ${got}`);
    });
  });

  it("유리함수와 무리함수", () => {
    verify("rational-function", (t, p) => {
      const y = (x: number) => valueOf(after(t, "y = "), { x });
      const got = Number(p.answer);
      if (t.includes("점근선")) {
        if (t.includes("b의 값")) return Math.round(y(1e9) * 1e6) / 1e6;
        return Math.abs(y(got + 1e-9)) > 1e8 ? got : NaN;
      }
      if (t.includes("정의역")) return Number.isNaN(y(got - 0.01)) && !Number.isNaN(y(got)) ? got : NaN;
      const bounds = take(t, /^(.+) ≤ x ≤ (.+)에서/);
      if (bounds) return Math[t.includes("최댓값") ? "max" : "min"](...range(valueOf(bounds[0]), valueOf(bounds[1])).map(y));
      return y(valueOf(after(t, "에서 x = ")));
    });
  });
});

describe("고2 정답 검산", () => {
  it("지수와 거듭제곱근", () => {
    const ROOTS: Record<string, number> = { "√": 2, "³√": 3, "⁴√": 4, "⁵√": 5, "⁶√": 6 };
    const read = (s: string) => {
      const [, name, inside] = s.match(/^(.?√)(\d+)$/)!;
      return Number(inside) ** (1 / ROOTS[name]);
    };
    verify("exponent-root", (t) => {
      const two = take(t, /^(.?√\d+) × (.?√\d+)[을를] (\d+)의 k제곱/);
      if (two) return Math.log(read(two[0]) * read(two[1])) / Math.log(Number(two[2]));
      const root = take(t, /^(.?√\d+)의 값/);
      if (root) return read(root[0]);
      if (t.includes("⁻")) return valueOf(take(t, /^(.+)의 값/)![0]);
      return [...t.matchAll(/(\d+)의 ([\d/]+)제곱/g)].reduce((acc, m) => acc * Number(m[1]) ** valueOf(m[2]), 1);
    });
  });

  it("로그", () => verify("logarithm", (t) => valueOf(take(t, /^(.+)의 값은/)![0])));

  it("지수·로그 방정식과 부등식: 해를 넣어 본다", () => {
    verify("exp-log-equation", (t, p) => {
      const got = Number(p.answer);
      const inequality = take(t, /^부등식 (.+) ([<>]) (.+)[을를] 만족/);
      if (inequality) {
        const holds = (x: number) => {
          const [a, b] = [valueOf(inequality[0], { x }), valueOf(inequality[2])];
          return Number.isFinite(a) && (inequality[1] === "<" ? a < b - 1e-9 : a > b + 1e-9);
        };
        return t.includes("최솟값") ? range(-20, 20).find(holds)! : range(-5, 700).filter(holds).length;
      }
      const [left, right] = take(t, /^방정식 (.+) = (.+?)(?:의 해|의 두 근)/)!;
      const solved = (x: number) => near(valueOf(left, { x }), valueOf(right, { x }), 1e-9);
      return t.includes("두 근의 합") ? sum(range(-3, 8).filter(solved)) : solved(got) ? got : NaN;
    });
  });

  it("삼각함수", () => {
    verify("trig-function", (t) => {
      const radian = take(t, /^(\d+)°를 호도법/);
      if (radian) return Number(radian[0]) / 180;
      const degree = take(t, /호도법의 각 (.+)는 몇 도/);
      if (degree) return (valueOf(degree[0]) * 180) / Math.PI;
      const wave = take(t, /^함수 y = (.+)의 (주기|최댓값|최솟값)/);
      if (wave) {
        const y = formula(wave[0]);
        if (wave[1] !== "주기") return Math[wave[1] === "최댓값" ? "max" : "min"](...range(0, 3360).map((i) => y({ x: (i * Math.PI) / 1680 })));
        // 모든 x에서 되풀이되는 가장 짧은 간격
        return range(1, 8).map((b) => 2 / b).filter((q) => SAMPLES.every((x) => near(y({ x }), y({ x: x + q * Math.PI })))).pop()!;
      }
      const sector = take(t, /반지름이 (\d+)cm, 중심각이 (\d+)라디안인 부채꼴의 (호|넓이)/);
      if (sector) return (Number(sector[1]) / (2 * Math.PI)) * Math.PI * (sector[2] === "호" ? 2 * Number(sector[0]) : Number(sector[0]) ** 2);
      const identity = take(t, /제(\d)사분면의 각이고 (sin|cos) θ = (.+)일 때, (sin|cos) θ/);
      if (identity) {
        const q = Number(identity[0]);
        const turn = range((q - 1) * 90, q * 90, 0.0005).find((a) => Math.abs(valueOf(identity[2]) - Math[identity[1] as "sin"]((a * Math.PI) / 180)) < 1e-5)!;
        return Math[identity[3] as "sin"]((turn * Math.PI) / 180);
      }
      return valueOf(take(t, /^(.+)의 값은/)![0]);
    }, 1e-4);
  }, 20000);

  it("사인법칙과 코사인법칙", () => {
    verify("sine-cosine-law", (t) => {
      const given = Object.fromEntries([...t.matchAll(/([ABCabc]) = (\d+)(°|cm)/g)].map((m) => [m[1], m[3] === "°" ? (Number(m[2]) * Math.PI) / 180 : Number(m[2])]));
      const { A, B, a, b, c } = given;
      const root = t.includes("□√") ? Math.sqrt(Number(t.match(/□√(\d)/)![1])) : 1;
      if (t.includes("넓이")) return (b * c * Math.sin(A)) / 2 / root;
      if (t.includes("외접원")) return a / Math.sin(A) / 2;
      if (B) return (a * Math.sin(B)) / Math.sin(A) / root;
      if (t.includes("몇 도")) return (Math.acos((b * b + c * c - a * a) / (2 * b * c)) * 180) / Math.PI;
      return Math.hypot(b - c * Math.cos(A), c * Math.sin(A)); // 좌표로 놓고 잰 거리
    });
  });

  it("등차수열과 등비수열: 항을 차례로 적어 본다", () => {
    verify("sequence", (t, p) => {
      const made = take(t, /첫째항이 (.+), 공([차비])가 (.+)인 .+?제(\d+)항(까지의 합)?/);
      if (made) {
        const step = valueOf(made[2]);
        const terms = [valueOf(made[0])];
        while (terms.length < Number(made[3])) terms.push(made[1] === "차" ? terms[terms.length - 1] + step : terms[terms.length - 1] * step);
        return made[4] ? sum(terms) : terms[terms.length - 1];
      }
      const middle = take(t, /세 수 (.+), x, (.+?)[이가] 이/);
      if (middle) return Number(p.answer) - valueOf(middle[0]) === valueOf(middle[1]) - Number(p.answer) ? Number(p.answer) : NaN;
      const [i, x, j, y] = take(t, /a([₀-₉]+) = (.+), a([₀-₉]+) = (.+)일 때/)!;
      let value = valueOf(x);
      for (let n = readSub(i); n < readSub(j); n++) value = t.startsWith("등차") ? value + Number(p.answer) : value * Number(p.answer);
      return near(value, valueOf(y)) ? Number(p.answer) : NaN;
    });
  });

  it("수열의 합: 하나씩 더해 본다", () => {
    verify("sigma", (t) => {
      const added = take(t, /^∑ (.+)의 값은\? \(k = 1부터 (\d+)까지\)/);
      if (added) return sum(range(1, Number(added[1])).map((k) => valueOf(added[0], { k })));
      const both = take(t, /∑ aₖ = (\d+), ∑ bₖ = (\d+)일 때, ∑ (.+)의 값/);
      if (both) return valueOf(both[2].replace(/ₖ/g, ""), { a: Number(both[0]), b: Number(both[1]) });
      const [first, rule, last] = take(t, /a₁ = (\d+), aₙ₊₁ = (.+?)(?:으로|로) 정의된 수열에서 a([₀-₉]+)/)!;
      return range(2, readSub(last)).reduce((a) => valueOf(rule.replace("ₙ", ""), { a }), Number(first));
    });
  });

  it("함수의 극한과 연속: 가까운 값을 넣어 본다", () => {
    verify("function-limit", (t, p) => {
      const around = (body: string, x: number, k = 0) => (valueOf(body, { x: x + 1e-5, k }) + valueOf(body, { x: x - 1e-5, k })) / 2;
      const far = take(t, /^x가 한없이 커질 때, (.+)의 극한값/);
      if (far) return valueOf(far[0], { x: 1e8 });
      const joined = take(t, /x ≠ (.+)일 때 (.+), x = /);
      if (joined) return around(joined[1], valueOf(joined[0]));
      const [at, body] = take(t, /^x가 (.+)에 한없이 가까워질 때, (.+)의 극한값/)!;
      if (!t.includes("상수 k")) return around(body, valueOf(at));
      // 좌우에서 모두 커지지 않아야 극한값이 있다
      return Math.abs(valueOf(body, { x: valueOf(at) + 1e-7, k: Number(p.answer) })) < 100 ? Number(p.answer) : NaN;
    }, 1e-4);
  });

  it("미분계수와 도함수: 아주 작은 구간의 평균변화율과 견준다", () => {
    each("derivative", (p) => {
      const t = p.prompt;
      const body = take(t, /(?:f\(x\)|곡선 y) = (.+?)(?:의 도함수|에 대하여|에서| 위의)/)![0];
      const f = (x: number) => valueOf(body, { x });
      const answer = (x = 0) => valueOf(p.answer.replace(/-/g, "−"), { x });
      const fail = () => {
        throw new Error(`${t} → ${p.answer}`);
      };
      if (t.includes("도함수")) return SAMPLES.forEach((x) => near(answer(x), slopeAt(f, x), 1e-5) || fail());
      const touch = take(t, /점 \((.+), (.+)\)에서의 접선/)?.map((v) => valueOf(v));
      if (touch) return near(f(touch[0]), touch[1]) && near(answer(touch[0]), touch[1]) && near(answer(1) - answer(0), slopeAt(f, touch[0]), 1e-5) ? undefined : fail();
      const average = take(t, /값이 (.+)에서 (.+)까지/)?.map((v) => valueOf(v));
      const at = take(t, /f′\((.+)\)의 값|x좌표가 (.+)인/)?.find(Boolean);
      if (!near(answer(), average ? (f(average[1]) - f(average[0])) / (average[1] - average[0]) : slopeAt(f, valueOf(at!)), 1e-5)) fail();
    });
  });

  it("도함수의 활용", () => {
    verify("derivative-use", (t, p) => {
      const got = Number(p.answer);
      const moving = take(t, /위치가 x = (.+)예요. 시각 t = (\d)에서 점 P의 (속도|가속도)/);
      if (moving) {
        const x = (time: number) => valueOf(moving[0], { t: time });
        const at = Number(moving[1]);
        return moving[2] === "속도" ? slopeAt(x, at) : (x(at + 0.01) - 2 * x(at) + x(at - 0.01)) / 1e-4;
      }
      const equation = take(t, /삼차방정식 (.+) = 0/);
      if (equation) {
        const at = (x: number) => valueOf(equation[0], { x });
        const e = at(0);
        const b = (at(1) + at(-1)) / 2 - e;
        const odd = (at(1) - at(-1)) / 2;
        const a = ((at(2) - at(-2)) / 2 - 2 * odd) / 6;
        const c = odd - a;
        const D = 18 * a * b * c * e - 4 * b ** 3 * e + b * b * c * c - 4 * a * c ** 3 - 27 * a * a * e * e;
        return D > 0 ? 3 : D === 0 ? 2 : 1;
      }
      const f = (x: number) => valueOf(after(t, "f(x) = "), { x });
      const grid = range(-8, 8, 0.25);
      const peaks = (sign: number) => grid.filter((x) => sign * f(x) > sign * f(x - 0.25) && sign * f(x) > sign * f(x + 0.25));
      const bounds = take(t, /^(.+) ≤ x ≤ (.+)에서 함수/)?.map((v) => valueOf(v));
      if (bounds) return Math[t.includes("최댓값") ? "max" : "min"](...grid.filter((x) => x >= bounds[0] && x <= bounds[1]).map(f));
      if (t.includes("구간")) {
        const sign = t.includes("감소하는") ? -1 : 1;
        const inside = grid.filter((x) => sign * slopeAt(f, x) > 1e-6);
        return t.includes("a의 값") ? inside[0] - 0.25 : inside[inside.length - 1] + 0.25;
      }
      const sign = /극대|극댓값/.test(t) ? 1 : -1;
      const found = peaks(sign);
      if (found.length !== 1) return NaN;
      return /가 극[대소]가|이 극[대소]가/.test(t) ? found[0] : f(found[0]) === got ? got : NaN;
    }, 1e-5);
  });

  it("적분: 수치로 적분한 값과 견준다", () => {
    each("integral", (p) => {
      const t = p.prompt;
      const given = take(t, /^f′\(x\) = (.+), f\(0\) = (.+)일 때/);
      const fail = (value: number) => {
        throw new Error(`${t} → ${p.answer}, 검산 ${value}`);
      };
      const answer = valueOf.bind(null, p.answer.replace(/-/g, "−"));
      if (given) {
        for (const to of SAMPLES) {
          const value = valueOf(given[1]) + integrate((x) => valueOf(given[0], { x }), 0, to, 10);
          if (!near(answer({ x: to }), value)) fail(value);
        }
        return;
      }
      const definite = take(t, /∫ \((.+)\) dx의 값(?:은\?|이 (.+)일 때.+) \(x = (.+)부터 (.+)까지\)/);
      const travel = take(t, /속도가 (.+?)(?:이에요|예요)\. t = 0부터 t = (\d)까지/);
      const area = take(t, /곡선 y = (.+)[과와] x축/);
      if (definite) {
        const value = integrate((x) => valueOf(definite[0], { x, a: definite[1] ? answer() : 0 }), valueOf(definite[2]), valueOf(definite[3]), 10);
        if (!near(definite[1] ? valueOf(definite[1]) : answer(), value)) fail(value);
      } else if (travel) {
        const value = integrate((time) => Math.abs(valueOf(travel[0], { t: time })), 0, Number(travel[1]), 10);
        if (!near(answer(), value)) fail(value);
      } else if (area) {
        const roots = range(-10, 12).filter((x) => near(valueOf(area[0], { x }), 0));
        const value = Math.abs(integrate((x) => valueOf(area[0], { x }), roots[0], roots[1], 10));
        if (!near(answer(), value)) fail(value);
      } else unread(t);
    });
  });
});

describe("고3 정답 검산", () => {
  it("여러 가지 순열: 직접 세어 본다", () => {
    const counted = new Map<string, number>();
    /** 첫 사람을 고정한 자리 배치를 모두 적고, 0번과 1번이 이웃하는 것을 센다 */
    const seats = (n: number, together: boolean) => {
      let count = 0;
      const place = (order: number[]) => {
        if (order.length === n) return void (count += !together || order[1] === 1 || order[n - 1] === 1 ? 1 : 0);
        for (let i = 1; i < n; i++) if (!order.includes(i)) place([...order, i]);
      };
      place([0]);
      return count;
    };
    const split = (kinds: number, total: number): number => (kinds === 1 ? 1 : sum(range(0, total).map((v) => split(kinds - 1, total - v))));
    const count = (t: string): number => {
      const n = nums(t);
      const symbol = take(t, /([₀-₉]+)Π([₀-₉]+)/);
      if (symbol) return range(1, readSub(symbol[1])).reduce((acc) => acc * readSub(symbol[0]), 1);
      if (t.includes("둘러앉")) return seats(n[0], t.includes("이웃"));
      if (t.includes("모두 일렬로")) {
        const letters = take(t, /문자 (.+)를 모두/)![0].split(", ");
        let left = letters.length;
        return ["A", "B", "C"].reduce((acc, ch) => {
          const size = letters.filter((v) => v === ch).length;
          left -= size;
          return acc * pick(left + size, size);
        }, 1);
      }
      if (t.includes("최단 거리")) return pick(n[0] + n[1], n[1]);
      if (t.includes("자리 자연수")) return range(10 ** (n[2] - 1), 10 ** n[2] - 1).filter((v) => [...String(v)].every((ch) => Number(ch) <= n[1])).length;
      if (t.startsWith("방정식")) return split(take(t, /방정식 (.+) = /)![0].split(" + ").length, n[0]);
      if (t.includes("종류")) return split(n[0], n[1]);
      return t.includes("중복을 허락하여") ? n[0] ** n[1] : unread(t);
    };
    verify("repeated-permutation", (t) => {
      if (!counted.has(t)) counted.set(t, count(t));
      return counted.get(t)!;
    });
  });

  it("이항정리: 실제로 전개하고 더해 본다", () => {
    const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    const readSup = (s: string) => Number([...s].map((ch) => SUPS.indexOf(ch)).join(""));
    const expand = (a: number, b: number, times: number) => range(1, times).reduce((c) => range(0, c.length).map((i) => (c[i] ?? 0) * b + (c[i - 1] ?? 0) * a), [1]);
    verify("binomial-theorem", (t) => {
      const constant = take(t, /^\(x ([+−]) (\d+)\/x\)([⁰-⁹²³¹]+)/);
      // (x + a/x)ⁿ = (x² + a)ⁿ ÷ xⁿ
      if (constant) return expand(1, Number(constant[1]) * (constant[0] === "+" ? 1 : -1), readSup(constant[2]))[readSup(constant[2]) / 2];
      const term = take(t, /^\((.+)\)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)의 전개식에서 x([⁰¹²³⁴⁵⁶⁷⁸⁹]*)의/);
      if (term) {
        const b = valueOf(term[0], { x: 0 });
        return expand(valueOf(term[0], { x: 1 }) - b, b, readSup(term[1]))[term[2] ? readSup(term[2]) : 1];
      }
      const [n, first, second, last] = take(t, /^([₀-₉]+)C([₀-₉]+) \+ [₀-₉]+C([₀-₉]+) \+ … \+ [₀-₉]+C([₀-₉]+)/)!.map(readSub);
      return sum(range(first, last, second - first).map((r) => pick(n, r)));
    });
  });

  it("조건부확률: 경우를 세어 본다", () => {
    verify("conditional-probability", (t) => {
      const P = Object.fromEntries([...t.matchAll(/P\((A∩B|A|B)\) = ([\d/]+)/g)].map((m) => [m[1], valueOf(m[2])]));
      if (t.includes("P(B|A)의 값")) return P["A∩B"] / P.A;
      if (t.includes("독립")) return t.includes("P(A∪B)") ? 1 - (1 - P.A) * (1 - P.B) : P.A * P.B;
      const n = nums(t);
      if (t.startsWith("1학년은")) return (t.includes("1학년일 확률") ? n[1] : n[4]) / (n[1] + n[4]);
      if (t.includes("주머니")) {
        const balls = range(1, n[0] + n[1]).map((i) => i <= n[0]);
        const pairs = balls.flatMap((x, i) => balls.filter((_, j) => i !== j).map((y) => [x, y]));
        const given = t.includes("두 번째 공이") ? pairs.filter(([, y]) => y) : pairs;
        return given.filter(([x, y]) => x && y).length / given.length;
      }
      const [times, hits] = take(t, /(\d)번 던질 때, .+ (\d)번 나올/)!.map(Number);
      const chance = t.includes("동전") ? 1 / 2 : t.includes("3의 배수가 아닌") ? 4 / 6 : 2 / 6;
      let states = [1];
      for (let i = 0; i < times; i++) states = range(0, states.length).map((k) => (states[k] ?? 0) * (1 - chance) + (states[k - 1] ?? 0) * chance);
      return states[hits];
    });
  });

  it("확률변수와 이항분포: 분포표를 만들어 계산한다", () => {
    const spread = (table: [number, number][]) => {
      const mean = sum(table.map(([x, q]) => x * q));
      return { mean, variance: sum(table.map(([x, q]) => (x - mean) ** 2 * q)) };
    };
    verify("random-variable", (t, p) => {
      const binomial = take(t, /B\((n|\d+), (\d+\/\d+)\)/);
      if (binomial) {
        const n = binomial[0] === "n" ? Number(p.answer) : Number(binomial[0]);
        const q = valueOf(binomial[1]);
        let chance = (1 - q) ** n;
        const table = range(0, n).map((k): [number, number] => {
          const now = chance;
          chance *= ((n - k) / (k + 1)) * (q / (1 - q));
          return [k, now];
        });
        const { mean, variance } = spread(table);
        if (binomial[0] === "n") return near(mean, Number(t.match(/평균이 (\d+)일/)![1])) ? n : NaN;
        return t.includes("분산") ? variance : mean;
      }
      const table = [...t.matchAll(/P\(X = (\d)\) = ([\d/]+)/g)].map((m): [number, number] => [Number(m[1]), valueOf(m[2])]);
      if (table.length) {
        if (!near(sum(table.map(([, q]) => q)), 1)) return NaN;
        return t.includes("분산") ? spread(table).variance : spread(table).mean;
      }
      // 값 둘로 된 분포에 직접 일차식을 씌워 본다
      const [what, size, body] = take(t, /X의 (평균|분산|표준편차)[이가] (\d+)일 때, 확률변수 (.+)의 (?:평균|분산|표준편차)/)!;
      const gap = what === "평균" ? 1 : what === "분산" ? Math.sqrt(Number(size)) : Number(size);
      const center = what === "평균" ? Number(size) : 3;
      const after = spread([center - gap, center + gap].map((x): [number, number] => [valueOf(body.replace("X", "x"), { x }), 0.5]));
      return what === "평균" ? after.mean : what === "분산" ? after.variance : Math.sqrt(after.variance);
    });
  });

  it("정규분포와 표본평균", () => {
    /** P(Z ≤ z), 문제에 준 표로 */
    const below = (z: number) => 0.5 + Math.sign(z) * { 0: 0, 1: 0.34, 2: 0.48 }[Math.abs(z)]!;
    verify("normal-distribution", (t) => {
      const same = take(t, /P\(X ≤ (\d+)\) = P\(X ≥ (\d+)\)/);
      if (same) return (Number(same[0]) + Number(same[1])) / 2;
      const [mean, deviation] = [t.match(/평균[이]? (\d+)/)![1], t.match(/표준편차[가]? (\d+)/)![1]].map(Number);
      const size = Number(t.match(/크기가 (\d+)인 표본/)?.[1] ?? 1);
      const sd = deviation / Math.sqrt(size);
      if (t.includes("신뢰구간")) return 2 * 2 * sd;
      if (t.includes("표본평균의 표준편차는")) return sd;
      const standard = take(t, /X = (\d+)[을를] 표준화/);
      if (standard) return (Number(standard[0]) - mean) / sd;
      const back = take(t, /Z = (.+)인 X의/);
      if (back) return mean + valueOf(back[0]) * sd;
      const question = t.slice(0, t.indexOf("확률은?"));
      const z = (v: string) => (Number(v) - mean) / sd;
      const between = take(question, /(\d+) 이상 (\d+) 이하일/);
      if (between) return below(z(between[1])) - below(z(between[0]));
      const over = take(question, /(\d+)보다 클/);
      return over ? 1 - below(z(over[0])) : below(z(take(question, /(\d+) 이하일/)![0]));
    });
  });

  it("수열의 극한: 큰 n을 넣고, 급수는 더해 본다", () => {
    verify("sequence-limit", (t) => {
      const far = take(t, /^n이 한없이 커질 때, (.+)의 극한값/);
      if (far) return valueOf(far[0], { n: far[0].includes("ⁿ") ? 250 : 1e6 });
      const series = take(t, /^급수 ∑ (.+)의 합은/);
      if (series) {
        const last = 4000;
        return sum(range(1, last).map((n) => valueOf(series[0], { n }))) + 1 / last; // 남은 부분은 1/n쯤
      }
      const ratio = take(t, /첫째항이 (\d+), 공비가 (.+)인/)?.map((v) => valueOf(v)) ?? (() => {
        const [a, b] = t.split(" + ").map((v) => (/^[\d/]+$/.test(v) ? valueOf(v) : NaN));
        return [a, b / a];
      })();
      return sum(range(0, 200).map((k) => ratio[0] * ratio[1] ** k));
    }, 2e-4);
  }, 20000);

  it("여러 가지 미분법", () => {
    verify("transcendental-derivative", (t) => {
      const limit = take(t, /가까워질 때, (.+)의 극한값/);
      if (limit) return valueOf(limit[0], { x: 1e-5 });
      const [body, order, at] = take(t, /f\(x\) = (.+)에 대하여 f([′″])\((.+)\)의 값/)!;
      const f = (x: number) => valueOf(body, { x });
      const x = valueOf(at);
      const h = 1e-3;
      return order === "′" ? slopeAt(f, x) : (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
    }, 2e-4);
  });

  it("여러 가지 적분법", () => {
    const seen = new Map<string, number>();
    verify("integration-technique", (t) => {
      if (!seen.has(t)) {
        const [body, from, to] = take(t, /∫ (.+) dx의 값은\? \(x = (.+)부터 (.+)까지\)/)!;
        seen.set(t, integrate((x) => valueOf(body, { x }), valueOf(from), valueOf(to)));
      }
      return seen.get(t)!;
    }, 1e-3);
  }, 20000);

  it("이차곡선: 곡선 위의 점에서 거리를 재어 본다", () => {
    verify("conic", (t, p) => {
      const got = Number(p.answer);
      const parabola = take(t, /포물선 ([xy])² = (.+?)([xy])(?:의| 위)/);
      if (parabola) {
        const c = valueOf(parabola[1]);
        const even = (focus: number) => SAMPLES.every((s) => near(Math.hypot(s, (s * s) / c - focus), Math.abs((s * s) / c + focus)));
        if (t.includes("초점의")) return even(got) ? got : NaN;
        if (t.includes("준선")) return even(-got) ? got : NaN;
        const at = take(t, /점 \((\d+), (.+)\)에서의 접선/)?.map((v) => valueOf(v));
        if (at) {
          const y = (x: number) => Math.sign(at[1]) * Math.sqrt(c * x);
          return near(y(at[0]), at[1]) ? at[0] - at[1] / slopeAt(y, at[0]) : NaN;
        }
        const x = Number(take(t, /x좌표가 (\d+)일/)![0]);
        return Math.hypot(x - c / 4, Math.sqrt(c * x));
      }
      const [A, sign, B] = take(t, /x²\/(\d+) ([+−]) y²\/(\d+) = 1/)!;
      const [a, b] = [Math.sqrt(Number(A)), Math.sqrt(Number(B))];
      if (t.includes("점근선")) return valueOf(`${b} × √(${1e12 / Number(A)} − 1) ÷ 1000000`);
      const upright = sign === "+" && b > a;
      const focus = Math.sqrt(sign === "+" ? Math.abs(a * a - b * b) : a * a + b * b);
      const point = sign === "+" ? [a * Math.cos(0.7), b * Math.sin(0.7)] : [a * Math.cosh(0.7), b * Math.sinh(0.7)];
      const [far, close] = [1, -1].map((s) => (upright ? Math.hypot(point[0], point[1] + s * focus) : Math.hypot(point[0] + s * focus, point[1])));
      return t.includes("초점 사이") ? 2 * focus : t.includes("합은") ? far + close : far - close;
    });
  });

  it("평면벡터", () => {
    verify("vector", (t, p) => {
      const got = Number(p.answer);
      const angle = take(t, /크기가 (\d+)°, \|a\| = (\d+), \|b\| = (\d+)/)?.map(Number);
      if (angle) return angle[1] * angle[2] * Math.cos((angle[0] * Math.PI) / 180);
      const sizes = take(t, /^\|a\| = (\d+), \|b\| = (\d+), a·b = (.+)일 때/)?.map((v) => valueOf(v));
      if (sizes) {
        // a를 x축에 놓고 b의 좌표를 구한다
        const along = sizes[2] / sizes[0];
        return (sizes[0] + along) ** 2 + (sizes[1] ** 2 - along ** 2);
      }
      const read = (name: string) => t.match(new RegExp(`${name} = \\(([^)]+)\\)`))![1].split(", ").map((v) => valueOf(v, { k: got }));
      const a = read("a");
      if (t.startsWith("벡터 a")) return Math.hypot(...a);
      const b = read("b");
      if (t.includes("내적")) return a[0] * b[0] + a[1] * b[1];
      if (t.includes("수직")) return a[0] * b[0] + a[1] * b[1] === 0 ? got : NaN;
      if (t.includes("평행")) return a[0] * b[1] - a[1] * b[0] === 0 ? got : NaN;
      if (t.includes("|a + b|")) return Math.hypot(a[0] + b[0], a[1] + b[1]);
      const [body, axis] = take(t, /대하여 (.+)의 ([xy])성분/)!;
      const i = axis === "x" ? 0 : 1;
      return valueOf(body, { a: a[i], b: b[i] });
    });
  });

  it("공간도형과 공간좌표", () => {
    verify("space-coordinate", (t) => {
      const axis = "xyz".indexOf(t.match(/([xyz])좌표는/)?.[1] ?? "");
      const ball = take(t, /^구 (.+) = (\d+)의/);
      if (ball) {
        if (t.includes("반지름")) return Math.sqrt(Number(ball[1]));
        const at = (v: number) => valueOf(ball[0], { x: 0, y: 0, z: 0, ["xyz"[axis]]: v });
        return -(at(1) - at(-1)) / 4;
      }
      if (t.startsWith("평면 α")) return Math.hypot(...nums(t).slice(0, 2));
      if (t.includes("원점 O")) return Math.hypot(...coordinates(t, "P"));
      const plane = take(t, /([xyz]{2})평면 사이/);
      if (plane) return Math.abs(coordinates(t, "P")[[0, 1, 2].find((i) => !plane[0].includes("xyz"[i]))!]);
      const mirror = take(t, /([xyz]+)(?:평면|축)에 대하여 대칭/);
      if (mirror) return sum(coordinates(t, "P").map((v, i) => (mirror[0].includes("xyz"[i]) ? v : -v)));
      const [A, B] = [coordinates(t, "A"), coordinates(t, "B")];
      if (t.includes("거리")) return Math.hypot(...A.map((v, i) => v - B[i]));
      if (t.includes("무게중심")) return (A[axis] + B[axis] + coordinates(t, "C")[axis]) / 3;
      const [m, n] = (take(t, /(\d) : (\d)/) ?? ["1", "1"]).map(Number);
      return A[axis] + ((B[axis] - A[axis]) * m) / (m + n);
    });
  });
});
