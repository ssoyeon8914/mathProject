/** 고1 문제: 공통수학1(다항식·복소수·방정식과 부등식·경우의 수·행렬), 공통수학2(도형의 방정식·집합과 명제·함수) */
import type { Graph } from "@/lib/graph";
import type { Problem } from "@/types/problem";
import { josa, makeStory, pickFrom, randomInt, shuffle } from "./utils";
import { coef, joinTerm, linearAnswer, linearDisplay, nonZero, num, p, paren } from "./generators-secondary";
import { ask, choose, factor, type Generator, level, quadratic, SIGNED, TRIPLES, vertexForm } from "./generators-ninth";

/** 그래프 그림을 문제에 붙인다 */
export const graph = (g: Graph) => ({ visual: { kind: "graph" as const, ...g } });

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const SUB = "₀₁₂₃₄₅₆₇₈₉";
export const sup = (n: number) => [...String(n)].map((d) => SUP[Number(d)]).join("");
export const sub = (n: number) => [...String(n)].map((d) => SUB[Number(d)]).join("");

/** 높은 차수부터 적은 계수로 다항식 글을 만든다: [1, 0, −3, 2] → x³ − 3x + 2 */
export function poly(coefficients: number[], v = "x"): string {
  const terms = coefficients
    .map((c, i) => ({ c, degree: coefficients.length - 1 - i }))
    .filter((t) => t.c !== 0)
    .map(({ c, degree }) => ({ c, body: degree === 0 ? "" : degree === 1 ? v : `${v}${sup(degree)}` }));
  if (terms.length === 0) return "0";
  return terms.map(({ c, body }, i) => (i ? joinTerm(c, body) : body ? coef(c, body) : num(c))).join("");
}
export const valueAt = (coefficients: number[], x: number) => coefficients.reduce((acc, c) => acc * x + c, 0);
/** 다항식으로 답하는 문제 (자판에 있는 x, x²까지만) */
export function askPoly(topicId: string, prompt: string, coefficients: number[], lead: string, steps: string[], extra: Partial<Problem> = {}) {
  const text = poly(coefficients);
  return makeStory(topicId, { prompt, answer: text.replace(/−/g, "-").replace(/²/g, "^2").replace(/\s/g, ""), displayAnswer: `${lead}${text}`, inputType: "expression", steps, ...extra });
}

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
export const permutations = (n: number, r: number) => factorial(n) / factorial(n - r);
export const combinations = (n: number, r: number) => permutations(n, r) / factorial(r);
/** n부터 하나씩 줄여 r개를 곱하는 글: 5 × 4 × 3 */
export const falling = (n: number, r: number) => Array.from({ length: r }, (_, i) => n - i).join(" × ");

/** 점 (a, b). 뒤에 붙는 조사는 마지막 수에 맞춘다 */
export const point = (...xs: number[]) => `(${xs.map(num).join(", ")})`;

// ═══ 공통수학1 ═══════════════════════════════════════════════

const polyRemainder: Generator = (_g, d) => {
  const id = "poly-remainder";
  const kind = pickFrom(level(d, ["remainder", "squares"], ["remainder", "divisible", "identity", "squares"], ["divisible", "identity", "cubes"]));
  if (kind === "squares" || kind === "cubes") {
    const [s, t] = [nonZero(-level(d, 1, 6, 6), 8), nonZero(-8, 8)];
    const given = `x + y = ${num(s)}, xy = ${num(t)}일 때,`;
    if (kind === "squares") return ask(id, `${given} x² + y²의 값은?`, s * s - 2 * t, "", ["x² + y² = (x + y)² − 2xy", `${paren(s)}² − 2 × ${paren(t)} = ${num(s * s - 2 * t)}`], SIGNED);
    const value = s ** 3 - 3 * s * t;
    return ask(id, `${given} x³ + y³의 값은?`, value, "", ["x³ + y³ = (x + y)³ − 3xy(x + y)", `${paren(s)}³ − 3 × ${paren(t)} × ${paren(s)} = ${num(value)}`], SIGNED);
  }
  if (kind === "identity") {
    const [h, a, b] = [nonZero(-3, 3), nonZero(-7, 7), nonZero(-9, 9)];
    const text = quadratic(1, a - 2 * h, h * h - a * h + b);
    const askA = Math.random() < 0.5;
    const square = vertexForm(1, h, 0);
    return ask(id, `등식 ${text} = ${square} + a${factor(1, -h)} + b가 x에 대한 항등식일 때, 상수 ${askA ? "a" : "b"}의 값은?`, askA ? a : b, "", askA
      ? [`오른쪽에서 x의 계수는 ${num(-2 * h)} + a예요.`, `${num(-2 * h)} + a = ${num(a - 2 * h)}이므로 a = ${num(a)}`]
      : [`양쪽에 x = ${num(h)}${p(h, "을/를")} 넣으면 오른쪽에는 b만 남아요.`, `b = ${num(b)}`], SIGNED);
  }
  const [a, b, k] = [nonZero(-4, 5), nonZero(-6, 6), nonZero(-level(d, 2, 3, 3), 3)];
  if (kind === "divisible") {
    const c = -(k ** 3 + b * k * k + a * k);
    if (c !== 0) {
      return ask(id, `다항식 x³${joinTerm(b, "x²")} + ax${joinTerm(c)}${p(c, "이/가")} ${factor(1, -k).slice(1, -1)}${p(k, "으로/로")} 나누어떨어질 때, 상수 a의 값은?`, a, "", [
        `x = ${num(k)}${p(k, "을/를")} 넣은 값이 0이어야 해요.`,
        `${num(k ** 3)}${joinTerm(b * k * k)} + ${paren(k)}a${joinTerm(c)} = 0이므로 a = ${num(a)}`,
      ], SIGNED);
    }
  }
  const all = [1, a, b, randomInt(-9, 9)];
  return ask(id, `다항식 ${poly(all)}${all[3] ? p(all[3], "을/를") : "를"} ${factor(1, -k).slice(1, -1)}${p(k, "으로/로")} 나누었을 때의 나머지는?`, valueAt(all, k), "", [
    `나머지정리: x = ${num(k)}${p(k, "을/를")} 넣은 값이 나머지예요.`,
    `${[`${paren(k)}³`, `${paren(a)} × ${paren(k)}²`, `${paren(b)} × ${paren(k)}`, ...(all[3] ? [paren(all[3])] : [])].join(" + ")} = ${num(valueAt(all, k))}`,
  ], SIGNED);
};

/** a + bi */
function complexText(a: number, b: number): string {
  if (b === 0) return num(a);
  return a === 0 ? coef(b, "i") : `${num(a)}${joinTerm(b, "i")}`;
}

const complex: Generator = (_g, d) => {
  const id = "complex";
  const kind = pickFrom(level(d, ["add", "power", "product"], ["product", "power", "conjugate", "equal"], ["product", "square", "conjugate", "power"]));
  const [a, b, c, e] = Array.from({ length: 4 }, () => nonZero(-level(d, 5, 7, 9), level(d, 5, 7, 9)));
  const real = Math.random() < 0.5;
  const part = real ? "실수부분" : "허수부분";
  if (kind === "power") {
    const n = randomInt(5, level(d, 30, 99, 300));
    const values = ["1", "i", "−1", "−i"];
    return choose(id, `i의 ${n}제곱과 같은 것은?`, values[n % 4], values, ["i, −1, −i, 1이 네 번마다 되풀이돼요.", `${n} = 4 × ${Math.floor(n / 4)} + ${n % 4}이므로 답은 ${values[n % 4]}`]);
  }
  if (kind === "conjugate") {
    return ask(id, `복소수 z = ${complexText(a, b)}와 그 켤레복소수의 곱은?`, a * a + b * b, "", [`켤레복소수는 ${complexText(a, -b)}`, `(a + bi)(a − bi) = a² + b² = ${a * a} + ${b * b} = ${a * a + b * b}`], SIGNED);
  }
  if (kind === "equal") {
    // (x + a) + (y + b)i = c + ei
    const askX = Math.random() < 0.5;
    return ask(id, `실수 x, y에 대하여 (x${joinTerm(a)}) + (y${joinTerm(b)})i = ${complexText(c, e)}일 때, ${askX ? "x" : "y"}의 값은?`, askX ? c - a : e - b, "", ["실수부분끼리, 허수부분끼리 같아야 해요.", askX ? `x${joinTerm(a)} = ${num(c)}이므로 x = ${num(c - a)}` : `y${joinTerm(b)} = ${num(e)}이므로 y = ${num(e - b)}`], SIGNED);
  }
  if (kind === "add") {
    const plus = Math.random() < 0.5;
    const [x, y] = plus ? [a + c, b + e] : [a - c, b - e];
    return ask(id, `(${complexText(a, b)}) ${plus ? "+" : "−"} (${complexText(c, e)})의 ${part}은?`, real ? x : y, "", ["실수부분끼리, 허수부분끼리 계산해요.", `계산하면 실수부분은 ${num(x)}, 허수부분은 ${num(y)}`], SIGNED);
  }
  const [m, n] = kind === "square" ? [a, b] : [c, e];
  const [x, y] = [a * m - b * n, a * n + b * m];
  const text = kind === "square" ? `(${complexText(a, b)})²` : `(${complexText(a, b)})(${complexText(c, e)})`;
  return ask(id, `${text}의 ${part}은?`, real ? x : y, "", ["전개한 다음 i² = −1로 바꿔요.", real ? `실수부분은 ${num(a * m)} − ${paren(b * n)} = ${num(x)}` : `허수부분은 ${num(a * n)} + ${paren(b * m)} = ${num(y)}`], SIGNED);
};

const ROOT_KINDS = ["서로 다른 두 실근", "중근", "서로 다른 두 허근"];

const quadraticRoots: Generator = (_g, d) => {
  const id = "quadratic-roots";
  const kind = pickFrom(level(d, ["sumProduct", "nature"], ["sumProduct", "nature", "squares", "missing"], ["squares", "missing", "reciprocal", "condition"]));
  const [b, c] = [nonZero(-9, 9), nonZero(-9, 9)];
  const text = quadratic(1, b, c);
  const sumStep = `근과 계수의 관계에서 α + β = ${num(-b)}, αβ = ${num(c)}`;
  if (kind === "nature") {
    const a = randomInt(1, 3);
    const type = randomInt(0, 2);
    let [m, n] = [0, 0];
    if (type === 1) {
      const h = nonZero(-5, 5);
      [m, n] = [2 * a * h, a * h * h];
    } else {
      do [m, n] = [nonZero(-9, 9), nonZero(-9, 12)];
      while (type === 0 ? m * m - 4 * a * n <= 0 : m * m - 4 * a * n >= 0);
    }
    const D = m * m - 4 * a * n;
    return choose(id, `이차방정식 ${quadratic(a, m, n)} = 0의 근은?`, ROOT_KINDS[type], ROOT_KINDS, [`판별식 D = ${paren(m)}² − 4 × ${a} × ${paren(n)} = ${num(D)}`, `D가 ${D > 0 ? "0보다 크므로" : D < 0 ? "0보다 작으므로" : "0이므로"} ${ROOT_KINDS[type]}`]);
  }
  if (kind === "condition") {
    // x² + 2hx + k = 0이 실근을 가질 k의 최댓값
    const h = nonZero(-9, 9);
    return ask(id, `이차방정식 x²${joinTerm(2 * h, "x")} + k = 0이 실근을 가질 때, 실수 k의 최댓값은?`, h * h, "", ["실근을 가지려면 판별식이 0 이상이어야 해요.", `${paren(2 * h)}² − 4k ≥ 0이므로 k ≤ ${h * h}`], SIGNED);
  }
  if (kind === "squares") return ask(id, `이차방정식 ${text} = 0의 두 근을 α, β라 할 때, α² + β²의 값은?`, b * b - 2 * c, "", [sumStep, `α² + β² = (α + β)² − 2αβ = ${b * b} − 2 × ${paren(c)} = ${num(b * b - 2 * c)}`], SIGNED);
  if (kind === "reciprocal") {
    // 1/α + 1/β가 정수가 되게: b = −qc
    const product = nonZero(-6, 6);
    const q = nonZero(-4, 4);
    return ask(id, `이차방정식 ${quadratic(1, -q * product, product)} = 0의 두 근을 α, β라 할 때, 1/α + 1/β의 값은?`, q, "", [`α + β = ${num(q * product)}, αβ = ${num(product)}`, `(α + β) ÷ αβ = ${num(q * product)} ÷ ${paren(product)} = ${num(q)}`], SIGNED);
  }
  if (kind === "missing") {
    const [r, s] = [nonZero(-6, 6), nonZero(-6, 6)];
    const askB = Math.random() < 0.5;
    return ask(id, `이차방정식 x² + ax + b = 0의 두 근이 ${num(r)}, ${num(s)}일 때, ${askB ? "b" : "a"}의 값은?`, askB ? r * s : -(r + s), "", ["두 근의 합은 −a, 곱은 b예요.", askB ? `b = ${paren(r)} × ${paren(s)} = ${num(r * s)}` : `a = −(${num(r)}${joinTerm(s)}) = ${num(-(r + s))}`], SIGNED);
  }
  const askSum = Math.random() < 0.5;
  return ask(id, `이차방정식 ${text} = 0의 두 근의 ${askSum ? "합은" : "곱은"}?`, askSum ? -b : c, "", [sumStep, `두 근의 ${askSum ? "합은" : "곱은"} ${josa(num(askSum ? -b : c), "이에요/예요")}.`], SIGNED);
};

const quadraticInequality: Generator = (_g, d) => {
  const id = "quadratic-inequality";
  const kind = pickFrom(level(d, ["solve", "absolute"], ["solve", "count", "absolute", "extreme"], ["count", "extreme", "always"]));
  if (kind === "absolute") {
    const [m, r] = [nonZero(-9, 9), randomInt(1, 9)];
    const strict = Math.random() < 0.5;
    const count = 2 * r + (strict ? -1 : 1);
    return ask(id, `부등식 |x${joinTerm(-m)}| ${strict ? "<" : "≤"} ${josa(r, "을/를")} 만족시키는 정수 x는 모두 몇 개일까요?`, count, "개", [`${num(-r)} ${strict ? "<" : "≤"} x${joinTerm(-m)} ${strict ? "<" : "≤"} ${r}`, `${num(m - r)} ${strict ? "<" : "≤"} x ${strict ? "<" : "≤"} ${num(m + r)}이므로 ${count}개`]);
  }
  if (kind === "extreme") {
    const [h, k, a] = [randomInt(-3, 3), randomInt(-9, 9), pickFrom([-2, -1, 1, 2])];
    const left = h - randomInt(0, 3);
    const right = h + randomInt(1, 4);
    const isMax = Math.random() < 0.5;
    const ends = [left, right].map((x) => a * (x - h) ** 2 + k);
    const value = isMax ? Math.max(...ends, k) : Math.min(...ends, k);
    return ask(id, `${num(left)} ≤ x ≤ ${num(right)}에서 이차함수 y = ${quadratic(a, -2 * a * h, a * h * h + k)}의 ${isMax ? "최댓값" : "최솟값"}은?`, value, "", [`y = ${vertexForm(a, h, k)}이므로 꼭짓점의 y좌표는 ${num(k)}`, `양 끝의 값은 ${num(ends[0])}, ${num(ends[1])}이므로 ${isMax ? "최댓값" : "최솟값"}은 ${josa(num(value), "이에요/예요")}.`], { ...SIGNED, ...graph({ curve: { type: "poly", c: [a, -2 * a * h, a * h * h + k] }, x: [left - 1, right + 1], guides: [{ x: left }, { x: right }] }) });
  }
  if (kind === "always") {
    const h = randomInt(2, 12);
    return ask(id, `모든 실수 x에 대하여 x² + ${2 * h}x + k > 0이 성립하도록 하는 정수 k의 최솟값은?`, h * h + 1, "", ["항상 양수이려면 판별식이 0보다 작아야 해요.", `${2 * h}² − 4k < 0이므로 k > ${h * h}, 가장 작은 정수는 ${h * h + 1}`], SIGNED);
  }
  const a = randomInt(-7, 5);
  const b = a + randomInt(2, 8);
  const text = quadratic(1, -(a + b), a * b);
  const picture = graph({ curve: { type: "poly", c: [1, -(a + b), a * b] }, x: [a - (b - a) * 0.35, b + (b - a) * 0.35] });
  if (kind === "count") {
    const strict = Math.random() < 0.5;
    const count = b - a + (strict ? -1 : 1);
    return ask(id, `이차부등식 ${text} ${strict ? "<" : "≤"} 0을 만족시키는 정수 x는 모두 몇 개일까요?`, count, "개", [`인수분해하면 해는 ${num(a)} ${strict ? "<" : "≤"} x ${strict ? "<" : "≤"} ${num(b)}`, `정수는 ${count}개`], picture);
  }
  const inside = Math.random() < 0.5;
  const between = (x: number, y: number) => `${num(x)} < x < ${num(y)}`;
  const outside = (x: number, y: number) => `x < ${num(x)} 또는 x > ${num(y)}`;
  // 부호를 거꾸로 읽은 보기. 해가 원점 대칭이면 겹치므로 한 칸 옮긴다
  const [fa, fb] = a + b === 0 ? [a - 1, b - 1] : [-b, -a];
  const answer = inside ? between(a, b) : outside(a, b);
  return choose(id, `이차부등식 ${text} ${inside ? "<" : ">"} 0의 해는?`, answer, shuffle([between(a, b), outside(a, b), between(fa, fb), outside(fa, fb)]), [`x = ${num(a)}, x = ${num(b)}에서 0이 돼요.`, `그래프가 x축보다 ${inside ? "아래" : "위"}에 있는 범위는 ${answer}`], picture);
};

const permutation: Generator = (_g, d) => {
  const id = "permutation";
  const kind = pickFrom(level(d, ["P", "C", "arrange"], ["P", "C", "committee", "two"], ["committee", "two", "adjacent", "divided"]));
  const n = randomInt(4, level(d, 8, 9, 10));
  const r = randomInt(2, Math.min(4, n - 1));
  if (kind === "P") return ask(id, `${sub(n)}P${sub(r)}의 값은?`, permutations(n, r), "", [`${n}부터 1씩 줄여 ${r}개를 곱해요.`, `${falling(n, r)} = ${permutations(n, r)}`]);
  if (kind === "C") return ask(id, `${sub(n)}C${sub(r)}의 값은?`, combinations(n, r), "", ["순열의 수를 고른 것끼리 바꾸는 수로 나눠요.", `(${falling(n, r)}) ÷ (${falling(r, r)}) = ${combinations(n, r)}`]);
  if (kind === "arrange") return ask(id, `학생 ${n}명 중에서 ${r}명을 뽑아 한 줄로 세우는 경우의 수는?`, permutations(n, r), "가지", ["순서가 있으므로 순열이에요.", `${falling(n, r)} = ${permutations(n, r)}가지`]);
  if (kind === "committee") return ask(id, `학생 ${n}명 중에서 청소 당번 ${r}명을 뽑는 경우의 수는?`, combinations(n, r), "가지", ["순서가 없으므로 조합이에요.", `(${falling(n, r)}) ÷ (${falling(r, r)}) = ${combinations(n, r)}가지`]);
  if (kind === "adjacent") {
    const m = randomInt(4, 7);
    const value = 2 * factorial(m - 1);
    return ask(id, `서로 다른 책 ${m}권을 한 줄로 꽂을 때, 특정한 두 권이 이웃하는 경우의 수는?`, value, "가지", ["이웃하는 두 권을 한 묶음으로 봐요.", `묶음을 포함한 ${m - 1}개를 세우고 묶음 안에서 바꾸면 ${factorial(m - 1)} × 2 = ${value}가지`]);
  }
  const [boys, girls] = [randomInt(3, 7), randomInt(3, 7)];
  const [x, y] = [randomInt(1, 2), randomInt(1, kind === "divided" ? 3 : 2)];
  const value = combinations(boys, x) * combinations(girls, y);
  return ask(id, `1학년 ${boys}명과 2학년 ${girls}명 중에서 1학년 ${x}명, 2학년 ${y}명을 뽑는 경우의 수는?`, value, "가지", [`1학년을 뽑는 경우는 ${combinations(boys, x)}가지, 2학년을 뽑는 경우는 ${combinations(girls, y)}가지`, `${combinations(boys, x)} × ${combinations(girls, y)} = ${value}가지`]);
};

const matrix: Generator = (_g, d) => {
  const id = "matrix";
  const draw = () => [0, 1].map(() => [0, 1].map(() => randomInt(-level(d, 3, 4, 6), level(d, 6, 6, 7))));
  const [A, B] = [draw(), draw()];
  const [i, j] = [randomInt(0, 1), randomInt(0, 1)];
  const where = `(${i + 1}, ${j + 1}) 성분은`;
  const visual = { kind: "matrix" as const, items: [{ name: "A", rows: A }, { name: "B", rows: B }] };
  const kind = pickFrom(level(d, ["add", "scale"], ["scale", "product"], ["product", "square", "product"]));
  if (kind === "add") {
    const plus = Math.random() < 0.5;
    const value = plus ? A[i][j] + B[i][j] : A[i][j] - B[i][j];
    return ask(id, `두 행렬 A, B에 대하여 A ${plus ? "+" : "−"} B의 ${where}?`, value, "", ["같은 자리에 있는 성분끼리 계산해요.", `${num(A[i][j])} ${plus ? "+" : "−"} ${paren(B[i][j])} = ${num(value)}`], { ...SIGNED, visual });
  }
  if (kind === "scale") {
    const k = randomInt(2, 4);
    const value = k * A[i][j] - B[i][j];
    return ask(id, `두 행렬 A, B에 대하여 ${k}A − B의 ${where}?`, value, "", [`A의 성분에 ${josa(k, "을/를")} 곱하고 B의 성분을 빼요.`, `${k} × ${paren(A[i][j])} − ${paren(B[i][j])} = ${num(value)}`], { ...SIGNED, visual });
  }
  const second = kind === "square" ? A : B;
  const value = A[i][0] * second[0][j] + A[i][1] * second[1][j];
  return ask(id, kind === "square" ? `행렬 A에 대하여 A²의 ${where}?` : `두 행렬 A, B에 대하여 AB의 ${where}?`, value, "", [`앞 행렬의 ${i + 1}행과 뒤 행렬의 ${j + 1}열을 차례로 곱해서 더해요.`, `${paren(A[i][0])} × ${paren(second[0][j])} + ${paren(A[i][1])} × ${paren(second[1][j])} = ${num(value)}`], { ...SIGNED, visual: kind === "square" ? { ...visual, items: visual.items.slice(0, 1) } : visual });
};

// ═══ 공통수학2 ═══════════════════════════════════════════════

const lineEquation: Generator = (_g, d) => {
  const id = "line-equation";
  const kind = pickFrom(level(d, ["distance", "middle", "parallel"], ["distance", "divide", "parallel", "perpendicular"], ["divide", "perpendicular", "toLine"]));
  const [x, y] = [randomInt(-5, 5), randomInt(-5, 5)];
  if (kind === "distance") {
    const [a, b, c] = pickFrom(TRIPLES.slice(0, 4));
    const [dx, dy] = shuffle([a, b]).map((v) => v * pickFrom([1, -1]));
    return ask(id, `두 점 A${point(x, y)}, B${point(x + dx, y + dy)} 사이의 거리는?`, c, "", [`x좌표의 차는 ${Math.abs(dx)}, y좌표의 차는 ${Math.abs(dy)}`, `√(${Math.abs(dx)}² + ${Math.abs(dy)}²) = ${c}`]);
  }
  if (kind === "middle" || kind === "divide") {
    const [m, n] = kind === "middle" ? [1, 1] : pickFrom([[1, 2], [2, 1], [3, 1], [1, 3], [2, 3], [3, 2]]);
    const [sx, sy] = [nonZero(-3, 3), nonZero(-3, 3)];
    const [bx, by] = [x + sx * (m + n), y + sy * (m + n)];
    const askX = Math.random() < 0.5;
    const value = askX ? x + sx * m : y + sy * m;
    const [from, to] = askX ? [x, bx] : [y, by];
    return ask(id, `두 점 A${point(x, y)}, B${point(bx, by)}에 대하여 선분 AB${kind === "middle" ? "의 중점" : `를 ${m} : ${josa(n, "으로/로")} 내분하는 점`}의 ${askX ? "x" : "y"}좌표는?`, value, "", [kind === "middle" ? "중점의 좌표는 두 좌표의 평균이에요." : "내분점의 좌표는 (m × B의 좌표 + n × A의 좌표) ÷ (m + n)이에요.", `${kind === "middle" ? `(${num(from)} + ${paren(to)})` : `(${m} × ${paren(to)} + ${n} × ${paren(from)})`} ÷ ${m + n} = ${num(value)}`], SIGNED);
  }
  if (kind === "toLine") {
    const [a, b, c] = pickFrom([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]]);
    const s = pickFrom([1, -1]);
    const distance = randomInt(1, 6);
    const constant = pickFrom([1, -1]) * distance * c - (a * x + s * b * y);
    return ask(id, `점 ${point(x, y)}${p(y, "과/와")} 직선 ${coef(a, "x")}${joinTerm(s * b, "y")}${constant ? joinTerm(constant) : ""} = 0 사이의 거리는?`, distance, "", ["점 (p, q)와 직선 ax + by + c = 0 사이의 거리는 |ap + bq + c| ÷ √(a² + b²)예요.", `|${num(a * x + s * b * y + constant)}| ÷ ${c} = ${distance}`]);
  }
  const slope = kind === "perpendicular" ? pickFrom([-4, -3, -2, 2, 3, 4]) : nonZero(-4, 4);
  const given = kind === "perpendicular" ? `기울기가 ${slope > 0 ? "−" : ""}1/${Math.abs(slope)}인 직선에 수직이고` : `직선 y = ${linearDisplay(slope, nonZero(-9, 9))}에 평행하고`;
  const b = y - slope * x;
  return makeStory(id, {
    prompt: `${given} 점 ${point(x, y)}${p(y, "을/를")} 지나는 직선의 방정식은?\ny = ?`,
    answer: linearAnswer(slope, b),
    displayAnswer: `y = ${linearDisplay(slope, b)}`,
    inputType: "expression",
    steps: [kind === "perpendicular" ? `수직이면 기울기의 곱이 −1이므로 기울기는 ${num(slope)}` : `평행하면 기울기가 같으므로 기울기는 ${num(slope)}`, `y = ${coef(slope, "x")} + b에 점의 좌표를 넣으면 b = ${num(b)}`, `y = ${linearDisplay(slope, b)}`],
  });
};

/** (x − a)² + (y − b)² */
const circleText = (a: number, b: number) => [["x", a], ["y", b]].map(([v, c]) => (c ? `(${v}${joinTerm(-Number(c))})²` : `${v}²`)).join(" + ");
const MEETS = ["두 점에서 만난다", "한 점에서 만난다", "만나지 않는다"];

const circleEquation: Generator = (_g, d) => {
  const id = "circle-equation";
  const kind = pickFrom(level(d, ["center", "radius"], ["center", "radius", "general", "shift"], ["general", "shift", "meet", "tangent"]));
  const [a, b, r] = [nonZero(-6, 6), nonZero(-6, 6), randomInt(1, 9)];
  const askX = Math.random() < 0.5;
  const which = askX ? "x" : "y";
  if (kind === "center") return ask(id, `원 ${circleText(a, b)} = ${r * r}의 중심의 ${which}좌표는?`, askX ? a : b, "", ["(x − a)² + (y − b)² = r²의 중심은 (a, b)예요.", `중심은 ${point(a, b)}이므로 ${which}좌표는 ${josa(num(askX ? a : b), "이에요/예요")}.`], SIGNED);
  if (kind === "radius") return ask(id, `원 ${circleText(a, b)} = ${r * r}의 반지름의 길이는?`, r, "", ["(x − a)² + (y − b)² = r²의 반지름은 r이에요.", `${r * r} = ${r}²이므로 반지름은 ${josa(r, "이에요/예요")}.`], SIGNED);
  if (kind === "general") {
    const constant = a * a + b * b - r * r;
    return ask(id, `원 x² + y²${joinTerm(-2 * a, "x")}${joinTerm(-2 * b, "y")}${constant ? joinTerm(constant) : ""} = 0의 반지름의 길이는?`, r, "", [`완전제곱식으로 고치면 ${circleText(a, b)} = ${r * r}`, `반지름은 ${josa(r, "이에요/예요")}.`], SIGNED);
  }
  if (kind === "shift") {
    const [dx, dy] = [nonZero(-5, 5), nonZero(-5, 5)];
    const value = askX ? a + dx : b + dy;
    return ask(id, `원 ${circleText(a, b)} = ${josa(r * r, "을/를")} x축의 방향으로 ${num(dx)}만큼, y축의 방향으로 ${num(dy)}만큼 평행이동한 원의 중심의 ${which}좌표는?`, value, "", [`중심 ${point(a, b)}${p(b, "이/가")} 똑같이 움직여요.`, `옮긴 중심은 ${point(a + dx, b + dy)}이므로 ${which}좌표는 ${josa(num(value), "이에요/예요")}.`], SIGNED);
  }
  // 원점이 중심인 원과 직선 3x + 4y = 5k (원점에서의 거리 k)
  const [m, n, c] = pickFrom([[3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10]]);
  const far = randomInt(1, 9);
  if (kind === "tangent") {
    return ask(id, `원 x² + y² = ${far * far}${p(far * far, "과/와")} 직선 ${m}x + ${n}y = k가 접할 때, 양수 k의 값은?`, far * c, "", ["접하면 원의 중심과 직선 사이의 거리가 반지름과 같아요.", `k ÷ ${c} = ${far}이므로 k = ${far * c}`]);
  }
  const type = randomInt(0, 2);
  const radius = type === 1 ? far : type === 0 ? far + randomInt(1, 3) : Math.max(1, far - randomInt(1, 3));
  const answer = MEETS[radius > far ? 0 : radius === far ? 1 : 2];
  return choose(id, `원 x² + y² = ${radius * radius}${p(radius * radius, "과/와")} 직선 ${m}x + ${n}y = ${far * c}의 위치 관계는?`, answer, MEETS, [`원의 중심과 직선 사이의 거리는 ${far * c} ÷ ${c} = ${far}, 반지름은 ${radius}`, `거리가 반지름${radius > far ? "보다 작으므로" : radius === far ? "과 같으므로" : "보다 크므로"} ${answer}`]);
};

const CONDITIONS = ["필요조건이지만 충분조건은 아니다", "충분조건이지만 필요조건은 아니다", "필요충분조건이다", "아무 조건도 아니다"];

const setLogic: Generator = (_g, d) => {
  const id = "set-logic";
  const kind = pickFrom(level(d, ["union", "subsets"], ["union", "subsets", "condition", "neither"], ["condition", "neither", "containing", "intersection"]));
  const both = randomInt(2, 12);
  const [onlyA, onlyB] = [randomInt(2, 20), randomInt(2, 20)];
  const [A, B] = [onlyA + both, onlyB + both];
  const all = onlyA + onlyB + both;
  if (kind === "union") return ask(id, `n(A) = ${A}, n(B) = ${B}, n(A∩B) = ${both}일 때, n(A∪B)의 값은?`, all, "", ["n(A∪B) = n(A) + n(B) − n(A∩B)", `${A} + ${B} − ${both} = ${all}`]);
  if (kind === "intersection") return ask(id, `n(A) = ${A}, n(B) = ${B}, n(A∪B) = ${all}일 때, n(A∩B)의 값은?`, both, "", ["n(A∩B) = n(A) + n(B) − n(A∪B)", `${A} + ${B} − ${all} = ${both}`]);
  if (kind === "neither") {
    const rest = randomInt(1, 10);
    return ask(id, `학생 ${all + rest}명 중에서 축구를 좋아하는 학생이 ${A}명, 농구를 좋아하는 학생이 ${B}명, 둘 다 좋아하는 학생이 ${both}명이에요. 둘 다 좋아하지 않는 학생은 몇 명일까요?`, rest, "명", [`하나라도 좋아하는 학생은 ${A} + ${B} − ${both} = ${all}명`, `${all + rest} − ${all} = ${rest}명`]);
  }
  if (kind === "condition") {
    const k = randomInt(2, 12);
    const cases: [string, string, number, string][] = [
      [`x = ${k}`, `x² = ${k * k}`, 1, `x² = ${k * k}이면 x = −${k}일 수도 있어요.`],
      [`x² = ${k * k}`, `x = ${k}`, 0, `x = −${k}일 때 p는 참이지만 q는 거짓이에요.`],
      [`x > ${k}`, `x > ${k + 3}`, 0, `x > ${k + 3}이면 항상 x > ${k}이지만 거꾸로는 아니에요.`],
      [`x > ${k + 3}`, `x > ${k}`, 1, `x > ${k + 3}이면 항상 x > ${k}이지만 거꾸로는 아니에요.`],
      [`x + ${k} = ${k + 3}`, "x = 3", 2, "두 조건을 만족시키는 x가 모두 3으로 같아요."],
      [`|x| = ${k}`, `x² = ${k * k}`, 2, `두 조건을 만족시키는 x가 ${k}, −${josa(k, "으로/로")} 같아요.`],
      [`x < ${k}`, `x > ${k - 5}`, 3, "어느 쪽에서도 다른 쪽이 따라 나오지 않아요."],
    ];
    const [left, right, type, why] = pickFrom(cases);
    return choose(id, `실수 x에 대하여 p: ${left}, q: ${right}일 때, p는 q이기 위한 어떤 조건일까요?`, CONDITIONS[type], CONDITIONS, ["p이면 q인지, q이면 p인지 차례로 따져요.", why]);
  }
  const n = randomInt(3, 9);
  const list = shuffle(Array.from({ length: 15 }, (_, i) => i + 1)).slice(0, n).sort((x, y) => x - y);
  if (kind === "containing") {
    const m = randomInt(1, 2);
    const fixed = list.slice(0, m);
    return ask(id, `집합 {${list.join(", ")}}의 부분집합 중에서 ${josa(fixed.join(", "), "을/를")} ${m === 2 ? "모두 " : ""}원소로 갖는 것은 몇 개일까요?`, 2 ** (n - m), "개", ["꼭 들어가는 원소를 뺀 나머지로 부분집합을 만들어요.", `2${sup(n - m)} = ${2 ** (n - m)}개`]);
  }
  return ask(id, `집합 {${list.join(", ")}}의 부분집합은 모두 몇 개일까요?`, 2 ** n, "개", [`원소가 ${n}개이므로 원소마다 넣거나 빼는 2가지가 있어요.`, `2${sup(n)} = ${2 ** n}개`]);
};

const functionCompose: Generator = (_g, d) => {
  const id = "function-compose";
  const kind = pickFrom(level(d, ["compose", "inverse"], ["compose", "inverse", "composeText"], ["composeText", "inverse", "composeSquare", "inverseCompose"]));
  const [a, b, c, e] = [nonZero(-level(d, 1, 4, 5), 5), nonZero(-9, 9), nonZero(-level(d, 1, 4, 5), 5), nonZero(-9, 9)];
  const [f, g] = [linearDisplay(a, b), linearDisplay(c, e)];
  const k = nonZero(-level(d, 3, 5, 6), 6);
  const inner = a * k + b;
  if (kind === "inverse") {
    return ask(id, `함수 f(x) = ${f}에 대하여 f⁻¹(${num(inner)})의 값은?`, k, "", [`f⁻¹(${num(inner)}) = k라 하면 f(k) = ${num(inner)}`, `${linearDisplay(a, b).replace("x", "k")} = ${num(inner)}이므로 k = ${num(k)}`], SIGNED);
  }
  if (kind === "composeText") {
    return makeStory(id, { prompt: `두 함수 f(x) = ${f}, g(x) = ${g}에 대하여 합성함수 (g∘f)(x)의 식은?`, answer: linearAnswer(c * a, c * b + e), displayAnswer: linearDisplay(c * a, c * b + e), inputType: "expression", steps: ["g(x)의 x 자리에 f(x)를 통째로 넣어요.", `${paren(c)}(${f})${joinTerm(e)} = ${linearDisplay(c * a, c * b + e)}`] });
  }
  if (kind === "inverseCompose") {
    // (f⁻¹∘g)(x0): g(x0) = f(k)가 되게 상수를 맞춘다
    const x0 = nonZero(-4, 4);
    const shift = inner - c * x0;
    return ask(id, `두 함수 f(x) = ${f}, g(x) = ${linearDisplay(c, shift)}에 대하여 (f⁻¹∘g)(${num(x0)})의 값은?`, k, "", [`g(${num(x0)}) = ${num(inner)}`, `f(k) = ${num(inner)}인 k를 찾으면 k = ${num(k)}`], SIGNED);
  }
  const square = kind === "composeSquare";
  const value = square ? inner * inner + e : c * inner + e;
  return ask(id, `두 함수 f(x) = ${f}, g(x) = ${square ? `x²${joinTerm(e)}` : g}에 대하여 (g∘f)(${num(k)})의 값은?`, value, "", [`먼저 f(${num(k)}) = ${num(inner)}`, `g(${num(inner)}) = ${num(value)}`], SIGNED);
};

const rationalFunction: Generator = (_g, d) => {
  const id = "rational-function";
  const kind = pickFrom(level(d, ["asymptote", "root"], ["asymptote", "root", "value", "domain"], ["divide", "domain", "root", "rootMax"]));
  const [k, h, v] = [nonZero(-9, 9), nonZero(-8, 8), nonZero(-8, 8)];
  /** 두 축과 점근선이 모두 보이게 */
  const hyperbola = (top: number, labels: [string?, string?] = []) => {
    const s = Math.max(2.5 * Math.sqrt(Math.abs(top)), 1.25 * Math.abs(h), 1.25 * Math.abs(v));
    return graph({ curve: { type: "rational", k: top, p: h, q: v }, x: [h - s, h + s], y: [v - s, v + s], guides: [{ x: h, label: labels[0] }, { y: v, label: labels[1] }] });
  };
  const rootCurve = (a: number, width: number, guides: Graph["guides"] = []) => graph({ curve: { type: "root", a, b: -a * h, c: v }, x: [h - width * 0.25, h + width], guides });
  const askX = Math.random() < 0.5;
  if (kind === "asymptote") {
    return ask(id, `유리함수 y = ${num(k)}/(x${joinTerm(-h)})${joinTerm(v)}의 그래프의 점근선은 x = a, y = b예요. ${askX ? "a" : "b"}의 값은?`, askX ? h : v, "", ["y = k/(x − p) + q의 점근선은 x = p, y = q예요.", `점근선은 x = ${num(h)}, y = ${num(v)}이므로 ${askX ? "a" : "b"} = ${num(askX ? h : v)}`], { ...SIGNED, ...hyperbola(k, ["x = a", "y = b"]) });
  }
  if (kind === "divide") {
    const top = k - h * v;
    return ask(id, `유리함수 y = (${linearDisplay(v, top)})/(x${joinTerm(-h)})의 그래프의 점근선은 x = a, y = b예요. ${askX ? "a" : "b"}의 값은?`, askX ? h : v, "", [`분자를 나누면 y = ${num(k)}/(x${joinTerm(-h)})${joinTerm(v)}`, `점근선은 x = ${num(h)}, y = ${num(v)}이므로 ${askX ? "a" : "b"} = ${num(askX ? h : v)}`], { ...SIGNED, ...hyperbola(k, ["x = a", "y = b"]) });
  }
  if (kind === "value") {
    const q = nonZero(-5, 5);
    const gap = nonZero(-4, 4);
    return ask(id, `유리함수 y = ${num(q * gap)}/(x${joinTerm(-h)})${joinTerm(v)}에서 x = ${num(h + gap)}일 때, y의 값은?`, q + v, "", [`분모는 ${num(h + gap)}${joinTerm(-h)} = ${num(gap)}`, `${num(q * gap)} ÷ ${paren(gap)}${joinTerm(v)} = ${num(q + v)}`], { ...SIGNED, ...hyperbola(q * gap) });
  }
  if (kind === "domain") {
    const a = randomInt(2, 5);
    return ask(id, `무리함수 y = √(${a}x${joinTerm(-a * h)})${joinTerm(v)}의 정의역은 x ≥ a예요. a의 값은?`, h, "", ["근호 안이 0 이상이어야 해요.", `${a}x${joinTerm(-a * h)} ≥ 0이므로 x ≥ ${num(h)}`], { ...SIGNED, ...rootCurve(a, 8, [{ x: h, label: "x = a" }]) });
  }
  const s = randomInt(1, 9);
  if (kind === "rootMax") {
    const low = h + randomInt(0, 3) ** 2;
    const high = h + randomInt(4, 7) ** 2;
    const isMax = Math.random() < 0.5;
    const value = Math.sqrt((isMax ? high : low) - h) + v;
    return ask(id, `${num(low)} ≤ x ≤ ${num(high)}에서 함수 y = √(x${joinTerm(-h)})${joinTerm(v)}의 ${isMax ? "최댓값" : "최솟값"}은?`, value, "", ["x가 커질수록 함숫값도 커져요.", `x = ${num(isMax ? high : low)}일 때 √${(isMax ? high : low) - h}${joinTerm(v)} = ${num(value)}`], { ...SIGNED, ...rootCurve(1, (high - h) * 1.2, [{ x: low }, { x: high }]) });
  }
  return ask(id, `무리함수 y = √(x${joinTerm(-h)})${joinTerm(v)}에서 x = ${num(h + s * s)}일 때, y의 값은?`, s + v, "", [`근호 안은 ${num(h + s * s)}${joinTerm(-h)} = ${s * s}`, `√${s * s}${joinTerm(v)} = ${num(s + v)}`], { ...SIGNED, ...rootCurve(1, Math.max(8, s * s * 1.3)) });
};

export const HIGH1_GENERATORS: Record<string, Generator> = {
  "poly-remainder": polyRemainder,
  complex,
  "quadratic-roots": quadraticRoots,
  "quadratic-inequality": quadraticInequality,
  permutation,
  matrix,
  "line-equation": lineEquation,
  "circle-equation": circleEquation,
  "set-logic": setLogic,
  "function-compose": functionCompose,
  "rational-function": rationalFunction,
};
