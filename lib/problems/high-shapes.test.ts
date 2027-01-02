import { describe, expect, it } from "vitest";
import { TOPICS } from "@/lib/curriculum/topics";
import { formula, integrate, valueOf } from "@/lib/problems/formula-reader";
import { generateProblem } from "@/lib/problems/generators";
import { fitsLevel, HIGH_SHAPES } from "@/lib/problems/generators-high-shapes";
import { checkText } from "@/lib/problems/text-check";
import type { Difficulty, Problem } from "@/types/problem";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];
const SAMPLES = [-2.3, 0.7, 3.1];
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
const near = (a: number, b: number, tolerance = 1e-5) => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b));
const slopeAt = (f: (x: number) => number, x: number, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h);
/** 정규식이 잡은 부분. 맞지 않으면 오류 */
const take = (t: string, pattern: RegExp): string[] => {
  const m = t.match(pattern);
  if (!m) throw new Error(`검산하지 못한 문제: ${t}`);
  return m.slice(1);
};
/** 잡은 부분을 모두 수로 */
const read = (t: string, pattern: RegExp) => take(t, pattern).map((v) => valueOf(v));
/** 이름 뒤의 좌표: "A(1, −2)" */
const spot = (t: string, name: string) => take(t, new RegExp(`${name}\\(([^)]+)\\)`))[0].split(", ").map((v) => valueOf(v));
const counts = new Map<string, number>();
/** 오래 걸리는 세기는 한 번만 한다 */
const once = (key: string, count: () => number) => counts.get(key) ?? (counts.set(key, count()), counts.get(key)!);
/** 서로 다른 것에서 r개를 차례로(ordered) 또는 순서 없이 고른 모든 경우 */
function picks<T>(items: T[], r: number, ordered = false): T[][] {
  if (r === 0) return [[]];
  return items.flatMap((x, i) => picks(ordered ? items.filter((_, j) => j !== i) : items.slice(i + 1), r - 1, ordered).map((rest) => [x, ...rest]));
}
const C = (n: number, r: number) => once(`C${n},${r}`, () => picks(range(1, n), r).length);
const SUPS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const SUBS = "₀₁₂₃₄₅₆₇₈₉";
const small = (s: string, from = SUPS) => Number([...s].map((ch) => from.indexOf(ch)).join(""));
const nums = (s: string) => (s.replace(/−/g, "-").match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
/** 부등식 "a < b ≤ c"에 수를 넣어 본다 */
const holds = (condition: string, x: number) => {
  const parts = condition.split(/ ([<>≤≥=≠]) /);
  return range(0, (parts.length - 3) / 2).every((i) => {
    const [a, b] = [valueOf(parts[2 * i], { x }), valueOf(parts[2 * i + 2], { x })];
    return { "<": a < b - 1e-9, ">": a > b + 1e-9, "≤": a <= b, "≥": a >= b, "=": a === b, "≠": a !== b }[parts[2 * i + 1]];
  });
};
const center = (left: string) => {
  const at = (v: Record<string, number>) => valueOf(left, { x: 0, y: 0, z: 0, ...v });
  return ["x", "y", ...(left.includes("z") ? ["z"] : [])].map((v) => -(at({ [v]: 1 }) - at({ [v]: -1 })) / 4);
};
/** 답이 맞는지(ok)만 아는 경우 */
const if_ = (ok: boolean, p: Problem) => (ok ? valueOf(p.answer.replace(/-/g, "−")) : NaN);
/** 식으로 적은 답 */
const typed = (p: Problem) => (x: number) => valueOf(p.answer.replace(/-/g, "−"), { x });

/** 답의 값, 보기 글, 또는 식으로 답할 때 맞는지 */
type Solve = (t: string, p: Problem, got: number) => number | string | boolean;

/** HIGH_SHAPES와 같은 차례. 문제 글만 보고 생성기와 다른 방법으로 답을 구한다 */
const SOLVERS: Record<string, Solve[]> = {
  "poly-remainder": [
    (t) => {
      const [divisor, quotient, rest, k] = take(t, /^다항식 f\(x\)를 (.+?)(?:으로|로) 나누었을 때의 몫이 (.+), 나머지가 (.+)일 때, f\((.+)\)/);
      return valueOf(`(${divisor})(${quotient}) + (${rest})`, { x: valueOf(k) });
    },
    (t) => {
      const one = t.match(/^x \+ 1\/x = (\d+)일 때, (.+)의 값/);
      if (one) return valueOf(one[2], { x: (Number(one[1]) + Math.sqrt(Number(one[1]) ** 2 - 4)) / 2 });
      const [s, q] = read(t, /x − y = (.+), xy = (.+)일 때, x² \+ y²/);
      return s * s + 2 * q;
    },
    (t, p) => {
      const [f, r, g, s, whole] = take(t, /f\(x\)를 (.+?)(?:으로|로) 나눈 나머지가 (.+), (.+?)(?:으로|로) 나눈 나머지가 (.+?)(?:이에요|예요)\. f\(x\)를 (.+?)(?:으로|로) 나눈/);
      const [a, b] = [f, g].map((v) => -valueOf(v, { x: 0 }));
      return near(typed(p)(a), valueOf(r)) && near(typed(p)(b), valueOf(s)) && near(valueOf(whole, { x: a }), 0) && near(valueOf(whole, { x: b }), 0) && near(typed(p)(2) - typed(p)(1), typed(p)(1) - typed(p)(0));
    },
  ],
  complex: [
    (t) => 2 * valueOf(take(t, /z = (.+)와 그/)[0], { i: 0 }),
    (t) => {
      const [a, b] = read(t, /^√\(−(\d+)\) × √\(−(\d+)\)/);
      return -Math.sqrt(a * b);
    },
    (t) => {
      const [top, bottom, part] = take(t, /^\((.+)\)\/\((.+)\)의 (실수|허수)부분/);
      const [a, b, c, d] = [top, bottom].flatMap((v) => [valueOf(v, { i: 0 }), valueOf(v, { i: 1 }) - valueOf(v, { i: 0 })]);
      const turn = Math.atan2(b, a) - Math.atan2(d, c); // 극형식으로 나눈다
      return (Math.hypot(a, b) / Math.hypot(c, d)) * (part === "실수" ? Math.cos(turn) : Math.sin(turn));
    },
    (t) => {
      let [re, im, x, y] = [0, 0, 1, 0];
      for (let k = 0; k < small(take(t, /… \+ i([⁰¹²³⁴⁵⁶⁷⁸⁹]+)의/)[0]); k++) {
        [x, y] = [-y, x];
        [re, im] = [re + x, im + y];
      }
      return re ? (im ? "−1 + i" : "−1") : im ? "i" : "0";
    },
  ],
  "quadratic-roots": [
    (t) => {
      const [left, r] = take(t, /이차방정식 (.+) \+ k = 0의 한 근이 (.+)일 때/);
      const at = (x: number) => valueOf(left, { x });
      return range(-9, 9).find((x) => x !== valueOf(r) && near(at(x), at(valueOf(r)))) ?? valueOf(r);
    },
    (t) => {
      const [left, asked] = take(t, /이차방정식 (.+) = 0의 .+라 할 때, (.+)의 값/);
      const at = (x: number) => valueOf(left, { x });
      if (asked === "(α − β)²") return (at(1) - at(-1)) ** 2 / 4 - 4 * at(0);
      return at(-valueOf(asked.slice(1, asked.indexOf(")")).replace("α", "x"), { x: 0 })); // (α + k)(β + k) = f(−k)
    },
    (t, p, got) => {
      const [root, name] = take(t, /한 근이 (.+)일 때, ([ab])의/);
      const [re, im] = [valueOf(root, { i: 0 }), valueOf(root, { i: 1 }) - valueOf(root, { i: 0 })];
      // 허수부분 2·re·im + a·im = 0, 실수부분 re² − im² + a·re + b = 0
      return name === "a" ? if_(2 * re * im + got * im === 0, p) : if_(re * re - im * im - 2 * re * re + got === 0, p);
    },
  ],
  "quadratic-inequality": [
    (t) => range(-40, 40).filter((x) => holds(take(t, /이차부등식 (.+?)[을를] 만족/)[0], x)).length,
    (t) => {
      const [height, low] = take(t, /높이가 \((.+)\)m예요. 공의 높이가 (\d+)m/);
      const inside = range(0, 2000).filter((i) => valueOf(height, { t: i / 100 }) >= Number(low) - 1e-9);
      return (inside[inside.length - 1] - inside[0]) / 100;
    },
    (t, p, got) => {
      const [u, v] = read(t, /해가 (.+) < x < (.+)일 때/);
      return t.includes("상수 a") ? if_(near(u * u + got * u, v * v + got * v), p) : if_(near((u * u + got) / u, (v * v + got) / v), p);
    },
    (t) => {
      const [first, second] = take(t, /연립부등식 (.+), (.+)을 만족/);
      return range(-40, 40).filter((x) => holds(first, x) && holds(second, x)).length;
    },
  ],
  permutation: [
    (t) => nums(t).reduce((a, b) => a * b, 1),
    (t) => C(nums(t)[0], t.includes("악수") ? 2 : 3),
    (t) => {
      const value = Number(take(t, /수가 (\d+)가지/)[0]);
      return range(2, 30).find((n) => picks(range(1, n), 2, t.includes("나열")).length === value)!;
    },
    (t) => once(t, () => {
      const [, top, , r] = nums(t);
      return picks(range(0, top), r, true).filter((v) => v[0] !== 0).length;
    }),
    (t) => once(t, () => {
      const [, a, , b, r] = nums(t);
      return picks(range(1, a + b), r).filter((v) => v.some((x) => x <= a)).length;
    }),
  ],
  matrix: [
    (t) => {
      const [body, i, j] = take(t, /성분이 (.+)일 때, A의 \((\d), (\d)\)/);
      return valueOf(body, { i: Number(i), j: Number(j) });
    },
    (t, p, got) => {
      const [A, B] = tables(p);
      const [k, i, j] = take(t, /대하여 (\d?)A \+ X = B일 때, 행렬 X의 \((\d), (\d)\)/).map(Number);
      return if_((k || 1) * A[i - 1][j - 1] + got === B[i - 1][j - 1], p);
    },
    (_t, p) => {
      const [A, B] = tables(p);
      return sum([0, 1].map((k) => (A[0][k] + A[1][k]) * (B[k][0] + B[k][1]))); // 열의 합 × 행의 합
    },
    (t, p) => {
      const [A, B] = tables(p);
      const [i, j] = take(t, /의 \((\d), (\d)\)/).map((v) => Number(v) - 1);
      return sum([0, 1].map((k) => A[i][k] * B[k][j] - B[i][k] * A[k][j]));
    },
  ],
  "line-equation": [
    (t, p) => ["A", "B"].every((name) => near(typed(p)(spot(t, name)[0]), spot(t, name)[1])),
    (t, p) => {
      const [line, dx, dy] = take(t, /^직선 y = (.+?)[을를] x축의 방향으로 (.+)만큼, y축의 방향으로 (.+)만큼/);
      return SAMPLES.every((x) => near(typed(p)(x + valueOf(dx)), valueOf(line, { x }) + valueOf(dy)));
    },
    (t, p, got) => {
      const [A, B, x] = [spot(t, "A"), spot(t, "B"), read(t, /C\((.+), k\)/)[0]];
      return if_(near((B[0] - A[0]) * (got - A[1]), (x - A[0]) * (B[1] - A[1])), p);
    },
    (t) => {
      const [f, g] = take(t, /두 직선 (.+) = 0과 (.+) = 0 사이/);
      const at = (s: string, x: number, y: number) => valueOf(s, { x, y });
      const y = -at(f, 0, 0) / (at(f, 0, 1) - at(f, 0, 0)); // 첫 직선 위의 점 (0, y)
      return Math.abs(at(g, 0, y)) / Math.hypot(at(g, 1, 0) - at(g, 0, 0), at(g, 0, 1) - at(g, 0, 0));
    },
  ],
  "circle-equation": [
    (t) => {
      const [A, B] = [spot(t, "A"), spot(t, "B")];
      return t.includes("반지름") ? Math.hypot(A[0] - B[0], A[1] - B[1]) / 2 : sum([A, B].map((v) => v[t.includes("x좌표") ? 0 : 1])) / 2;
    },
    (t) => {
      const [left, right] = take(t, /원 (.+) = (\d+) 위의/);
      const [P, O] = [spot(t, "P"), center(left)];
      const all = range(0, 36000).map((i) => (i * Math.PI) / 18000).map((a) => Math.hypot(O[0] + Math.sqrt(Number(right)) * Math.cos(a) - P[0], O[1] + Math.sqrt(Number(right)) * Math.sin(a) - P[1]));
      return all.reduce((a, b) => (t.includes("최댓값") ? Math.max(a, b) : Math.min(a, b)));
    },
    (t) => {
      const [left, right] = take(t, /원 (.+) = (\d+)에 그은/);
      const [x, y] = spot(t, "P");
      return Math.sqrt(valueOf(left, { x, y }) - Number(right)); // 방멱
    },
    (t) => {
      const [rr, m, n, k] = take(t, /= (\d+)[과와] 직선 (\d+)x \+ (\d+)y = (\d+)/).map(Number);
      // 직선의 식을 원의 식에 넣은 x의 이차방정식
      const [a, b, c] = [1 + (m / n) ** 2, (-2 * m * k) / n ** 2, (k / n) ** 2 - rr];
      return (Math.sqrt(b * b - 4 * a * c) / a) * Math.hypot(1, m / n);
    },
  ],
  "set-logic": [
    (t) => {
      const n = nums(t);
      return t.startsWith("전체집합") ? n[0] - n[1] : range(1, n[1]).filter((v) => v % n[2] === 0 || v % n[3] === 0).length;
    },
    (t, p) => {
      const [left, right, asked] = take(t, /"(.+)이면 (.+)이다"의 (대우|역)/);
      const fits = p.choices!.filter((c) => {
        const [a, b] = take(c, /^(.+)이면 (.+)이다$/);
        return range(-90, 90).every((x) => (asked === "역" ? holds(a, x) === holds(right, x) && holds(b, x) === holds(left, x) : holds(a, x) !== holds(right, x) && holds(b, x) !== holds(left, x)));
      });
      return fits.length >= 1 && fits.includes(p.answer) ? p.answer : "정답이 없다";
    },
    (t) => {
      const items = nums(take(t, /\{(.+)\}/)[0]);
      return range(0, 2 ** items.length - 1).filter((mask) => items.some((v, i) => v % 2 === 0 && mask & (1 << i))).length;
    },
    (t) => Math.min(...range(1, 8000).map((i) => valueOf(take(t, /일 때, (.+)의 최솟값/)[0], { x: i / 1000 }))),
  ],
  "function-compose": [
    (t, p, got) => {
      const [body, x, y] = take(t, /f\(x\) = (.+)에 대하여 f\((.+)\) = (.+)일 때/);
      return if_(near(valueOf(body, { x: valueOf(x), a: got }), valueOf(y)), p);
    },
    (t) => {
      const [body, composed, x] = take(t, /f\(x\) = (.+)에 대하여 \((.+)\)\((.+)\)의 값/);
      return composed.split("∘").reduce((v) => valueOf(body, { x: v }), valueOf(x));
    },
    (t, p) => SAMPLES.every((x) => near(typed(p)(valueOf(take(t, /f\(x\) = (.+)의 역함수/)[0], { x })), x)),
    (t) => once(t, () => {
      const [m, n] = nums(t);
      const all = range(1, m).reduce<number[][]>((maps) => maps.flatMap((f) => range(1, n).map((y) => [...f, y])), [[]]);
      return t.includes("일대일") ? all.filter((f) => new Set(f).size === m).length : all.length;
    }),
  ],
  "rational-function": [
    (t, p, got) => {
      const [body, n] = take(t, /y = (√.+)의 그래프와 직선 y = (\d)/);
      return if_(near(valueOf(body, { x: got }), Number(n)), p);
    },
    (t) => {
      const [body, dx, dy, x] = take(t, /y = (.+)의 그래프를 x축의 방향으로 (.+)만큼, y축의 방향으로 (.+)만큼 .+점 \((.+), k\)/);
      return valueOf(body, { x: valueOf(x) - valueOf(dx) }) + valueOf(dy);
    },
    (t, p, got) => {
      const [body, x, y] = take(t, /y = (√.+)의 그래프가 점 \((.+), (\d)\)/);
      return if_(near(valueOf(body, { x: valueOf(x), a: got }), Number(y)), p);
    },
    (t, p, got) => {
      const [body, y] = take(t, /f\(x\) = (.+)에 대하여 f⁻¹\((.+)\)의/);
      return if_(near(valueOf(body, { x: got }), valueOf(y)), p);
    },
  ],
  "exponent-root": [
    (t) => valueOf(take(t, /^(.+)의 값/)[0]),
    (t) => {
      const [root, a, n] = take(t, /^\((.)√(\d+)\)(.+)의 값/);
      return (Number(a) ** (1 / small(root))) ** small(n);
    },
    (t) => {
      const [a, k, body] = take(t, /^(\d)ˣ = (\d)일 때, (.+)의 값/);
      return valueOf(body, { x: Math.log(Number(k)) / Math.log(Number(a)) });
    },
    (t) => {
      const k = nums(t.slice(t.indexOf("√a =") > 0 ? t.indexOf("√a =") : 0))[0];
      const a = ((k + Math.sqrt(k * k - 4)) / 2) ** 2;
      return a + 1 / a;
    },
  ],
  logarithm: [
    (t) => {
      const [base, n] = take(t, /^log([₀-₉]+) x = (\d)/);
      return range(1, Number(n)).reduce((v) => v * small(base, SUBS), 1);
    },
    (t) => {
      let n = Number(take(t, /log₁₀ (\d+)의 값/)[0]);
      let total = 0;
      for (const [base, size] of [[2, 0.301], [3, 0.477]]) for (; n % base === 0; n /= base) total += size;
      return n === 1 ? total : NaN;
    },
    (t) => {
      const [base, n] = take(t, /^(\d)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)은 몇/);
      return String(range(1, small(n)).reduce((v) => v * BigInt(base), BigInt(1))).length;
    },
  ],
  "exp-log-equation": [
    (t) => {
      const [, times, start, goal] = nums(t);
      let hours = 0;
      for (let now = start; now < goal; now *= times) hours++;
      return hours;
    },
    (t, p, got) => {
      const [body, axis] = take(t, /^함수 y = (.+)의 그래프의 점근선은 ([xy])/);
      return axis === "y" ? valueOf(body, { x: -60 }) : if_(valueOf(body, { x: got + 1e-12 }) < -5 && Number.isNaN(valueOf(body, { x: got - 1e-9 })), p);
    },
    (t) => {
      const [condition, body, asked] = take(t, /^(.+)에서 함수 y = (.+)의 (최[댓솟])값/);
      return Math[asked === "최댓" ? "max" : "min"](...range(-5, 9).filter((x) => holds(condition, x)).map((x) => valueOf(body, { x })));
    },
    (t) => Math.max(...range(-25, 25).filter((x) => {
      const [left, right] = take(t, /^부등식 (.+) > (.+?)[을를] 만족/);
      return valueOf(left, { x }) > valueOf(right) * (1 + 1e-9);
    })),
  ],
  "trig-function": [
    (t) => {
      const a = (nums(t)[0] * Math.PI) / 180;
      return Math.sin(a) > 0 ? (Math.cos(a) > 0 ? 1 : 2) : Math.cos(a) < 0 ? 3 : 4;
    },
    (t, p) => p.choices!.filter((c) => near(valueOf(c), Math.tan((nums(t)[0] * Math.PI) / 180))).join(),
    (t) => {
      const [body, value, asked] = take(t, /방정식 (.+) = (.+)의 해 중에서 가장 (작은|큰)/);
      const found = range(0, 359).filter((x) => near(valueOf(body, { x: (x * Math.PI) / 180 }), valueOf(value)));
      return asked === "작은" ? found[0] : found[found.length - 1];
    },
    (t) => {
      const [s] = read(t, /cos θ = (.+)일 때/);
      const a = Math.asin(s / Math.SQRT2) - Math.PI / 4; // sin θ + cos θ = √2 sin(θ + 45°)
      return Math.sin(a) * Math.cos(a);
    },
  ],
  "sine-cosine-law": [
    (t) => {
      const [R, A] = take(t, /반지름이 (\d+)cm이고 A = (\d+)°/).map(Number);
      return Math.hypot(R - R * Math.cos((A * Math.PI) / 90), R * Math.sin((A * Math.PI) / 90)); // 중심각 2A인 현의 길이
    },
    (t) => {
      const [x, y, A] = nums(t);
      return x * y * Math.sin((A * Math.PI) / 180);
    },
    (t) => {
      const [a, b, c, round, which] = take(t, /= (\d) : (\d) : (\d)이고 둘레가 (\d+)cm일 때, ([abc])는/);
      return (Number(round) * Number({ a, b, c }[which as "a"])) / (Number(a) + Number(b) + Number(c));
    },
    (t) => {
      const [x, y, z] = nums(t);
      const along = (x * x + y * y - z * z) / (2 * x); // 밑변 위의 수선의 발
      return (x * Math.sqrt(y * y - along * along)) / 2;
    },
  ],
  sequence: [
    (t) => {
      const [first, gap, value] = read(t, /첫째항이 (.+), 공차가 (.+)인 등차수열에서 (.+?)[은는] 제n항/);
      return range(1, 100).find((n) => first + gap * (n - 1) === value)!;
    },
    (t, p, got) => {
      const [a, b] = read(t, /세 양수 (\d+), x, (\d+)/);
      return if_(got > 0 && near(got / a, b / got), p);
    },
    (t) => {
      const [first, gap] = read(t, /첫째항이 (.+), 공차가 (.+)인/);
      return range(1, 100).find((n) => first + gap * (n - 1) < 0)!;
    },
    (t) => {
      const [total, k] = take(t, /합이 (.+)인 수열의 제(\d+)항/);
      return valueOf(total, { n: Number(k) }) - valueOf(total, { n: Number(k) - 1 });
    },
  ],
  sigma: [
    (t) => {
      const [power, last] = take(t, /^1([²³]?) \+ .+ \+ … \+ (\d+)/);
      return sum(range(1, Number(last)).map((k) => k ** (power ? small(power) : 1)));
    },
    (t) => {
      const [S, body, n] = take(t, /∑ aₖ = (.+)일 때, ∑ \((.+)\)의 값은\? \(모두 k = 1부터 (\d+)까지/);
      // 모든 항이 같은 수열로 놓고 더한다
      return Number(n) * valueOf(body.replace("ₖ", ""), { a: valueOf(S) / Number(n) });
    },
    (t) => {
      const [first, rule, last] = take(t, /a₁ = (.+), aₙ₊₁ = (.+)으로 정의된 수열에서 a([₀-₉]+)/);
      return range(1, small(last, SUBS) - 1).reduce((a, n) => valueOf(rule.replace("aₙ", "a"), { a, n }), valueOf(first));
    },
    (t) => {
      const [body, n] = take(t, /^∑ (.+)의 값은\? \(k = 1부터 (\d+)까지/);
      return sum(range(1, Number(n)).map((k) => valueOf(body, { k })));
    },
  ],
  "function-limit": [
    (t) => {
      const [f, g, asked] = take(t, /f\(x\)의 극한값은 (.+), g\(x\)의 극한값은 (.+?)(?:이에요|예요)\. 이때 (.+)의 극한값/);
      return valueOf(asked.replace("f(x)", "a").replace("g(x)", "b"), { a: valueOf(f), b: valueOf(g) });
    },
    (t) => {
      const [x, left, , right, side] = take(t, /x < (.+)일 때 (.+), x ≥ (.+)일 때 (.+?)(?:이에요|예요)\. .+보다 (작은|큰) 쪽/);
      return valueOf(side === "작은" ? left : right, { x: valueOf(x) + (side === "작은" ? -1e-8 : 1e-8) });
    },
    (t, p, got) => {
      const [at, left, , right] = take(t, /x < (.+)일 때 (.+), x ≥ (.+)일 때 (.+)예요\. f/);
      return if_(near(valueOf(left, { x: valueOf(at) - 1e-8 }), valueOf(right, { x: valueOf(at), k: got })), p);
    },
    (t) => {
      const [at, body] = take(t, /^x가 (.+)에 한없이 가까워질 때, (.+)의 극한값/);
      return (valueOf(body, { x: valueOf(at) + 1e-4 }) + valueOf(body, { x: valueOf(at) - 1e-4 })) / 2;
    },
  ],
  derivative: [
    (t, p, got) => {
      const [body, x, slope] = take(t, /f\(x\) = (.+)에 대하여 f′\((.+)\) = (.+)일 때/);
      return if_(near(slopeAt((v) => valueOf(body, { x: v, a: got }), valueOf(x)), valueOf(slope)), p);
    },
    (t, p, got) => {
      const [body, slope] = take(t, /곡선 y = (.+)에 접하고 기울기가 (.+)인/);
      return if_(near(slopeAt((x) => valueOf(body, { x }), got), valueOf(slope)), p);
    },
    (t) => {
      const [body, to, from] = take(t, /f\(x\) = (.+)에 대하여 h가 .+ \(f\((.+)\) − f\((.+)\)\)\/h/);
      return slopeAt((h) => valueOf(body, { x: valueOf(to, { h }) }) - valueOf(body, { x: valueOf(from) }), 0);
    },
  ],
  "derivative-use": [
    (t, p, got) => {
      const [body] = take(t, /위치가 x = (.+?)(?:이에요|예요)\./);
      const speed = (v: number) => slopeAt((time) => valueOf(body, { t: time }), v);
      return if_(speed(got - 0.1) * speed(got + 0.1) < 0 && near(speed(got), 0), p);
    },
    (t, p, got) => {
      const [u, v] = read(t, /x = (.+), x = (.+)에서 극값/);
      // f′(x) = 3x² + 2ax + b가 두 곳에서 모두 0
      return t.includes("상수 a") ? if_(near(3 * u * u + 2 * got * u, 3 * v * v + 2 * got * v), p) : if_(near((3 * u * u + got) * v, (3 * v * v + got) * u), p);
    },
    (t) => {
      const side = nums(t)[0];
      const volume = (x: number) => x * (side - 2 * x) ** 2;
      const best = range(1, (side / 2) * 100 - 1).map((i) => i / 100).reduce((a, b) => (volume(b) > volume(a) ? b : a));
      return t.includes("부피의 최댓값") ? volume(best) : best;
    },
    (t, p, got) => {
      const [body] = take(t, /f\(x\) = (.+)[이가] 실수 전체/);
      const grows = (k: number) => range(-200, 200).every((i) => slopeAt((x) => valueOf(body, { x, k }), i / 20) > -1e-6);
      return if_(grows(got) && !grows(got - 0.1), p);
    },
  ],
  integral: [
    (t) => {
      const [m, a, , n, b, k, , to] = take(t, /x = 0부터 (\d)까지는 (.+), x = (\d)부터 (\d)까지는 (.+?)(?:이에요|예요)\. 정적분 ∫ (\d)f\(x\) dx의 값은\? \(x = (\d)부터 (\d)까지/);
      return n === to && Number(m) < Number(n) ? Number(k) * (valueOf(a) + valueOf(b)) : NaN;
    },
    (t) => {
      const [body, at, from] = take(t, /g\(x\) = ∫ \((.+)\) dt에 대하여 g′\((.+)\)의 값은\? \(t = (\d)부터/);
      return slopeAt((x) => integrate((v) => valueOf(body, { t: v }), Number(from), x, 10), valueOf(at));
    },
    (t) => {
      const [body, from, to] = take(t, /∫ \((.+)\) dx의 값은\? \(x = (.+)부터 (.+)까지/);
      return integrate((x) => valueOf(body, { x }), valueOf(from), valueOf(to), 20);
    },
    (t) => {
      const [curve, line] = take(t, /곡선 y = (.+?)[과와] 직선 y = (.+?)(?:으로|로) 둘러/);
      const gap = (x: number) => valueOf(line, { x }) - valueOf(curve, { x });
      const meets = range(-10, 15).filter((x) => near(gap(x), 0));
      return meets.length === 2 ? integrate(gap, meets[0], meets[1], 10) : NaN;
    },
  ],
  "repeated-permutation": [
    (t) => range(1, nums(t)[0]).reduce((v) => v * nums(t)[1], 1),
    (t) => {
      const [a, b, c, e] = nums(t);
      // 길을 한 칸씩 더해 가며 센다
      const walk = (x: number, y: number): number => (x === 0 || y === 0 ? 1 : walk(x - 1, y) + walk(x, y - 1));
      return walk(a, b) * walk(c, e);
    },
    (t) => once(t, () => {
      const [names, r] = take(t, /^방정식 (.+) = (\d+)/);
      const split = (kinds: number, total: number): number => (kinds === 1 ? (total >= 1 ? 1 : 0) : sum(range(1, total).map((v) => split(kinds - 1, total - v))));
      return split(names.split(" + ").length, Number(r));
    }),
  ],
  "binomial-theorem": [
    (t) => sum([...t.matchAll(/([₀-₉]+)C([₀-₉]+)/g)].map((m) => C(small(m[1], SUBS), small(m[2], SUBS)))),
    (t, p, got) => {
      const [n, k, value] = take(t, /^\(x \+ a\)(.)의 전개식에서 x(.?)의 계수가 (\d+)일/);
      const row = range(1, small(n)).reduce((c) => range(0, c.length).map((i) => (c[i] ?? 0) * got + (c[i - 1] ?? 0)), [1]);
      return if_(row[k ? small(k) : 1] === Number(value), p);
    },
    (t) => {
      const [n, a] = take(t, /^(.)C₀ \+ (\d) ×/);
      return sum(range(0, small(n, SUBS)).map((r) => Number(a) ** r * C(small(n, SUBS), r)));
    },
    (t) => {
      const [base, n] = take(t, /^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)을 100/);
      return range(1, small(n)).reduce((v) => (v * Number(base)) % 100, 1);
    },
  ],
  "conditional-probability": [
    (t) => {
      const [a, b, both] = read(t, /P\(A\) = (.+), P\(B\) = (.+), P\(A∩B\) = (.+)일/);
      return a - both + (b - both) + both;
    },
    (t) => {
      const [w, b] = nums(t);
      const all = picks(range(1, w + b), 2);
      const white = (v: number[]) => v.filter((x) => x <= w).length;
      return all.filter((v) => (t.includes("적어도") ? white(v) >= 1 : white(v) === 1)).length / all.length;
    },
    (t) => {
      const [a, b, c, e] = nums(t);
      const [A, B] = [a / (a + b), c / (c + e)];
      return t.includes("A에서 나왔을") ? A / (A + B) : (A + B) / 2;
    },
  ],
  "random-variable": [
    (t) => 1 - sum([...t.matchAll(/P\(X = \d\) = ([\d/]+)/g)].map((m) => valueOf(m[1]))),
    (t) => {
      const [mean, square] = read(t, /E\(X\) = (.+), E\(X²\) = (\d+)일/);
      return square - mean * mean;
    },
    (t) => {
      const n = Number(take(t, /주사위를 (\d+)번/)[0]);
      const q = range(1, 6).filter((v) => (t.includes("짝수") ? v % 2 === 0 : t.includes("3의 배수") ? v % 3 === 0 : v === 6)).length / 6;
      let states = [1];
      for (let i = 0; i < n; i++) states = range(0, states.length).map((k) => (states[k] ?? 0) * (1 - q) + (states[k - 1] ?? 0) * q);
      const mean = sum(states.map((v, k) => v * k));
      return t.includes("분산") ? sum(states.map((v, k) => v * (k - mean) ** 2)) : mean;
    },
  ],
  "normal-distribution": [
    (t) => [...t.matchAll(/(국어|수학|영어)[은는] 평균 (\d+)점, 표준편차 (\d+)점에 내 점수 (\d+)점/g)].map((m) => ({ name: m[1], z: (Number(m[4]) - Number(m[2])) / Number(m[3]) })).sort((a, b) => b.z - a.z)[0].name,
    (t) => sum(read(t, /신뢰구간이 (\d+) ≤ m ≤ (\d+)/)) / 2,
    (t) => {
      const [total, m, s, x, side] = take(t, /학생 (\d+)명의 점수가 평균 (\d+)점, 표준편차 (\d+)점인 .+점수가 (\d+)점 (이상|이하)/);
      const z = (Number(x) - Number(m)) / Number(s);
      return z > 0 === (side === "이상") ? Number(total) * { 1: 0.16, 2: 0.02 }[Math.abs(z)]! : NaN;
    },
    (t, p, got) => {
      const [big, sd] = read(t, /모표준편차가 (\d+)인 .+표준편차가 (\d+)(?:이에요|예요)/);
      return if_(near(big / Math.sqrt(got), sd), p);
    },
  ],
  "sequence-limit": [
    (t) => {
      const [a, b, asked] = take(t, /aₙ의 극한값은 (.+), 수열 bₙ의 극한값은 (.+?)(?:이에요|예요)\. 이때 (.+)의 극한값/);
      return valueOf(asked.replace(/ₙ/g, ""), { a: valueOf(a), b: valueOf(b) });
    },
    (t) => {
      const [body, asked] = take(t, /∑ \((.+)\)[이가] 수렴할 때, (.+)의 극한값/);
      return valueOf(asked.replace("ₙ", ""), { a: -valueOf(body.replace("ₙ", ""), { a: 0 }) });
    },
    (t) => {
      let [side, total] = [nums(t)[0], 0];
      for (let i = 0; i < 80; i++, side /= Math.SQRT2) total += side * side;
      return total;
    },
    (t) => range(-40, 40).filter((x) => Math.abs(valueOf(take(t, /공비가 (.+)인 등비급수/)[0], { x })) < 1).length,
  ],
  "transcendental-derivative": [
    (t, p) => {
      const [curve, y] = take(t, /곡선 y = (.+) 위의 점 \(0, (.+)\)에서/);
      const f = (x: number) => valueOf(curve, { x });
      return near(f(0), valueOf(y)) && near(typed(p)(0), f(0)) && SAMPLES.every((x) => near(typed(p)(x), f(0) + slopeAt(f, 0) * x));
    },
    (t) => {
      const [x, y, at] = take(t, /곡선 x = (.+), y = (.+)에서 t = (\d)일/);
      const speed = (body: string) => slopeAt((v) => valueOf(body, { t: v }), Number(at));
      return speed(y) / speed(x);
    },
    (t) => {
      const [x, y] = spot(t, "점 ");
      const r = Math.sqrt(Number(take(t, /= (\d+) 위/)[0]));
      return near(Math.hypot(x, y), r) ? slopeAt((v) => Math.sign(y) * Math.sqrt(r * r - v * v), x, 1e-5) : NaN;
    },
    (t) => {
      const [body, at] = take(t, /f\(x\) = (.+)의 역함수를 .+g′\((.+)\)의/);
      const f = formula(body);
      const inverse = (y: number) => {
        let [low, high] = [-20, 20];
        for (let i = 0; i < 80; i++) {
          const middle = (low + high) / 2;
          if (f({ x: middle }) < y) low = middle;
          else high = middle;
        }
        return low;
      };
      return slopeAt(inverse, valueOf(at));
    },
  ],
  "integration-technique": [
    (t) => definite(t, (x) => x * x, (x) => 2 * x, Math.sqrt), // x = s²로 바꿔 0에서의 기울기를 없앤다
    (t) => definite(t),
    (t) => definite(t),
    (t) => {
      const [to, side] = take(t, /^0 ≤ x ≤ (\d)인 .+길이가 (.+)인 정사각형인/);
      return integrate((x) => valueOf(side, { x }) ** 2, 0, Number(to), 20);
    },
  ],
  conic: [
    (t, p, got) => {
      const [f, line] = read(t, /F\((.+), 0\)이고 준선이 x = (.+)인/);
      // 곡선 위의 점 (y²/k, y)에서 초점과 준선까지의 거리가 같아야 한다
      return if_(SAMPLES.every((y) => near(Math.hypot((y * y) / got - f, y), Math.abs((y * y) / got - line))), p);
    },
    (t) => {
      const [a, b] = read(t, /x²\/(\d+) \+ y²\/(\d+)/).map((v) => 2 * Math.sqrt(v));
      return t.includes("장축") ? Math.max(a, b) : Math.min(a, b);
    },
    (t) => {
      const [left, right] = take(t, /^포물선 (.+) = (.+)의 초점의/);
      const k = -(valueOf(left, { y: 1 }) - valueOf(left, { y: -1 })) / 4;
      const c = valueOf(right, { x: 1 }) - valueOf(right, { x: 0 });
      return t.includes("x좌표") ? -valueOf(right, { x: 0 }) / c + c / 4 : k;
    },
    (t, p, got) => {
      if (t.startsWith("타원")) {
        const [a, b] = read(t, /x²\/(\d+) \+ y²\/(\d+)/);
        const c = Math.sqrt(a - b);
        const P = [Math.sqrt(a) * Math.cos(0.8), Math.sqrt(b) * Math.sin(0.8)];
        return Math.hypot(P[0] - c, P[1]) + Math.hypot(P[0] + c, P[1]) + 2 * c;
      }
      const [c, total] = read(t, /F\((\d+), 0\).+합이 (\d+)인/);
      return if_(near(2 * Math.hypot(c, Math.sqrt(got)), total), p); // 꼭짓점 (0, √k)에서 잰 거리의 합
    },
  ],
  vector: [
    (t) => {
      const i = t.includes("x성분") ? 0 : 1;
      return spot(t, "B")[i] - spot(t, "A")[i];
    },
    (t, p, got) => {
      const [A, u, [x]] = [spot(t, "A"), spot(t, "u = "), read(t, /직선이 점 \((.+), k\)/)];
      return if_((x - A[0]) * u[1] === (got - A[1]) * u[0], p);
    },
    (t) => {
      const [a, b] = [spot(t, "a = "), spot(t, "b = ")];
      const turn = Math.abs(Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])) * (180 / Math.PI);
      return Math.min(turn, 360 - turn);
    },
    (t) => {
      const [m, n, s] = read(t, /^\|a\| = (\d+), \|b\| = (\d+), \|a \+ b\| = (\d+)일/);
      // a를 x축에 놓고 b의 방향을 찾는다
      let [low, high] = [0, Math.PI];
      for (let i = 0; i < 80; i++) {
        const middle = (low + high) / 2;
        if (Math.hypot(m + n * Math.cos(middle), n * Math.sin(middle)) > s) low = middle;
        else high = middle;
      }
      return m * n * Math.cos(low);
    },
  ],
  "space-coordinate": [
    (t) => Math.hypot(...nums(t).slice(0, 3)),
    (t) => Math.hypot(...spot(t, "P").filter((_, i) => i !== "xyz".indexOf(take(t, /([xyz])축 사이/)[0]))),
    (t) => Number(take(t, /[이가] (\d+)cm²?인/)[0]) * Math.cos(Math.PI / 3),
    (t) => {
      const [left, right, plane] = take(t, /^구 (.+) = (\d+)[과와] ([xyz]{2})평면/);
      const away = center(left)[[0, 1, 2].find((i) => !plane.includes("xyz"[i]))!];
      return Math.sqrt(Number(right) - away * away);
    },
  ],
};

function tables(p: Problem): number[][][] {
  if (p.visual?.kind !== "matrix") throw new Error(`행렬 그림이 없다: ${p.prompt}`);
  return p.visual.items.map((v) => v.rows);
}
/** 정적분 글을 읽어 수치로 적분한다. x = swap(s)로 바꿔 적분할 수도 있다 */
function definite(t: string, swap = (s: number) => s, rate: (s: number) => number = () => 1, back = (x: number) => x): number {
  const [body, from, to] = take(t, /∫ (.+) dx의 값은\? \(x = (.+)부터 (.+)까지\)/);
  return once(t, () => integrate((s) => valueOf(body, { x: swap(s) }) * rate(s), back(valueOf(from)), back(valueOf(to)), 1000));
}

describe("고등 추가 문제 모양", () => {
  it("모든 고등 유형에 모양이 3개 이상 있고, 난이도마다 하나 이상 나온다", () => {
    expect(Object.keys(HIGH_SHAPES).sort()).toEqual(TOPICS.filter((t) => t.grades.some((g) => g >= 10)).map((t) => t.id).sort());
    for (const [id, shapes] of Object.entries(HIGH_SHAPES)) {
      expect(shapes.length, id).toBeGreaterThanOrEqual(3);
      expect(SOLVERS[id], id).toHaveLength(shapes.length);
      for (const d of DIFFS) expect(shapes.some((s) => fitsLevel(s, d)), `${id} ${d}`).toBe(true);
    }
  });

  for (const [id, shapes] of Object.entries(HIGH_SHAPES)) {
    it(`${id}: 정답·글·조사·소리 읽기`, () => {
      shapes.forEach((shape, i) => {
        for (const d of DIFFS.filter((v) => fitsLevel(shape, v))) for (let n = 0; n < 200; n++) {
          const p = shape.make(id, d);
          expect(p.topicId).toBe(id);
          checkText(p);
          const choice = p.inputType === "choice";
          const got = choice || p.inputType === "expression" ? NaN : valueOf(p.answer.replace(/-/g, "−"));
          const value = SOLVERS[id][i](p.prompt, p, got);
          const ok = typeof value === "number" ? near(got, value) : typeof value === "string" ? value === p.answer : value;
          if (!ok) throw new Error(`${p.prompt} → ${p.answer}, 검산 ${value}`);
        }
      });
    }, 20000);
  }

  it("실제 문제 내기에서 기본 모양과 섞여 나온다", () => {
    const prompts = Array.from({ length: 300 }, () => generateProblem("matrix", 10, "hard").prompt);
    const added = prompts.filter((t) => /AB − BA|모든 성분의 합/.test(t)).length;
    expect(added).toBeGreaterThan(60);
    expect(added).toBeLessThan(180);
  });
});
