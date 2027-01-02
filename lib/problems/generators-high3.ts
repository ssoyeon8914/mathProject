/** 고3 문제: 확률과 통계, 미적분Ⅱ, 기하 */
import { josa, pickFrom, randomInt, shuffle } from "./utils";
import { coef, joinTerm, nonZero, num, p, paren } from "./generators-secondary";
import { ask, askFraction, type Generator, level, quadratic, SIGNED } from "./generators-ninth";
import { boxEdges, project, type SpaceFigure, type Spot, type VectorFigure } from "@/lib/figure";
import type { Graph } from "@/lib/graph";
import { combinations, factorial, graph, sub, sup } from "./generators-high";
import { fractionText, integralText } from "./generators-high2";

/** 소수 계산 오차를 없앤다 */
const round = (v: number) => Math.round(v * 1000) / 1000;
const nCr = (n: number, r: number) => `${sub(n)}C${sub(r)}`;

// ═══ 확률과 통계 ═════════════════════════════════════════════

const repeatedPermutation: Generator = (_g, d) => {
  const id = "repeated-permutation";
  const kind = pickFrom(level(d, ["repeat", "circle", "symbol"], ["repeat", "circle", "same", "path"], ["homogeneous", "same", "path", "equation", "digits"]));
  if (kind === "repeat") {
    const [n, r] = [randomInt(2, 6), randomInt(2, 4)];
    return ask(id, `서로 다른 ${n}개의 문자에서 중복을 허락하여 ${r}개를 골라 일렬로 나열하는 경우의 수는?`, n ** r, "가지", [`자리마다 ${n}가지씩 고를 수 있어요.`, `${n}${sup(r)} = ${n ** r}가지`]);
  }
  if (kind === "symbol") {
    const [n, r] = [randomInt(2, 9), randomInt(2, 3)];
    return ask(id, `중복순열의 수 ${sub(n)}Π${sub(r)}의 값은?`, n ** r, "", [`${n}개에서 중복을 허락해 ${r}개를 나열하는 수예요.`, `${n}${sup(r)} = ${n ** r}`]);
  }
  if (kind === "circle") {
    const n = randomInt(4, 7);
    if (Math.random() < 0.5) {
      const who = pickFrom(["학생", "어른", "친구", "선수"]);
      return ask(id, `${who} ${n}명이 원 모양의 탁자에 둘러앉는 경우의 수는? (회전하여 같은 것은 같은 경우로 보아요)`, factorial(n - 1), "가지", ["한 사람의 자리를 정하고 나머지를 나열해요.", `(${n} − 1)! = ${factorial(n - 1)}가지`]);
    }
    return ask(id, `부부를 포함한 ${n}명이 원 모양의 탁자에 둘러앉을 때, 부부가 이웃하는 경우의 수는? (회전하여 같은 것은 같은 경우로 보아요)`, 2 * factorial(n - 2), "가지", [`부부를 한 사람으로 보면 ${n - 1}명의 원순열이므로 (${n - 1} − 1)! = ${factorial(n - 2)}`, `부부끼리 자리를 바꾸는 2가지를 곱하면 ${2 * factorial(n - 2)}가지`]);
  }
  if (kind === "same") {
    const [a, b, c] = [randomInt(2, 4), randomInt(1, 3), randomInt(0, 2)];
    const n = a + b + c;
    const total = factorial(n) / (factorial(a) * factorial(b) * factorial(c));
    const letters = ["A".repeat(a), "B".repeat(b), "C".repeat(c)].join("").split("").join(", ");
    const below = [a, b, c].filter((v) => v > 1).map((v) => `${v}!`).join(" × ");
    return ask(id, `${n}개의 문자 ${letters}를 모두 일렬로 나열하는 경우의 수는?`, total, "가지", ["같은 것끼리 자리를 바꾸는 경우의 수로 나눠요.", `${n}! ÷ (${below}) = ${total}가지`]);
  }
  if (kind === "path") {
    const [a, b] = [randomInt(2, 6), randomInt(2, 5)];
    return ask(id, `바둑판 모양의 길에서 오른쪽으로 ${a}칸, 위쪽으로 ${b}칸 떨어진 곳까지 최단 거리로 가는 경우의 수는?`, combinations(a + b, a), "가지", [`오른쪽 ${a}번과 위쪽 ${b}번을 나열하는 것과 같아요.`, `${a + b}! ÷ (${a}! × ${b}!) = ${combinations(a + b, a)}가지`]);
  }
  if (kind === "digits") {
    const [n, r] = [randomInt(3, 6), randomInt(3, 4)];
    return ask(id, `숫자 0부터 ${n - 1}까지에서 중복을 허락하여 만들 수 있는 ${r}자리 자연수는 모두 몇 개일까요?`, (n - 1) * n ** (r - 1), "개", [`맨 앞자리에는 0이 올 수 없어 ${n - 1}가지, 나머지 자리는 ${n}가지씩이에요.`, `${n - 1} × ${n}${sup(r - 1)} = ${(n - 1) * n ** (r - 1)}개`]);
  }
  const [n, r] = [randomInt(2, 4), randomInt(3, 9)];
  const total = combinations(n + r - 1, r);
  const steps = [`중복조합의 수 ${sub(n)}H${sub(r)} = ${nCr(n + r - 1, r)}`, `${nCr(n + r - 1, r)} = ${total}`];
  if (kind === "equation") {
    const names = ["x", "y", "z", "w"].slice(0, n);
    return ask(id, `방정식 ${names.join(" + ")} = ${josa(r, "을/를")} 만족시키는 음이 아닌 정수 ${names.join(", ")}의 순서쌍은 모두 몇 개일까요?`, total, "개", steps);
  }
  const goods = pickFrom(["과일", "음료", "꽃", "사탕"]);
  return ask(id, `서로 다른 ${n}종류의 ${goods} 중에서 중복을 허락하여 ${r}개를 고르는 경우의 수는? (고르는 순서는 생각하지 않아요)`, total, "가지", steps);
};

const binomialTheorem: Generator = (_g, d) => {
  const id = "binomial-theorem";
  const kind = pickFrom(level(d, ["plain", "sum"], ["plain", "scaled", "sum"], ["scaled", "two", "constant", "sumPart"]));
  const n = randomInt(4, level(d, 6, 7, 7));
  const r = randomInt(1, n - 1);
  const xPower = (k: number) => (k === 1 ? "x" : `x${sup(k)}`);
  if (kind === "plain" || kind === "scaled") {
    const a = kind === "plain" ? randomInt(1, 2) : pickFrom([-3, -2, -1, 3]);
    const small = Math.min(n, 5);
    const k = Math.min(r, small - 1);
    const value = combinations(small, k) * a ** (small - k);
    return ask(id, `(x${joinTerm(a)})${sup(small)}의 전개식에서 ${xPower(k)}의 계수는?`, value, "", [`이항정리에서 그 항은 ${nCr(small, k)} × ${xPower(k)} × ${paren(a)}${small - k === 1 ? "" : sup(small - k)}`, `${combinations(small, k)} × ${paren(a ** (small - k))} = ${num(value)}`], SIGNED);
  }
  if (kind === "two") {
    const [a, b, m] = [randomInt(2, 3), nonZero(-3, 3), randomInt(3, 5)];
    const k = randomInt(1, m - 1);
    const value = combinations(m, k) * a ** k * b ** (m - k);
    return ask(id, `(${a}x${joinTerm(b)})${sup(m)}의 전개식에서 ${xPower(k)}의 계수는?`, value, "", [`${nCr(m, k)} × ${a}${k === 1 ? "" : sup(k)} × ${paren(b)}${m - k === 1 ? "" : sup(m - k)}의 값을 구해요.`, `${combinations(m, k)} × ${a ** k} × ${paren(b ** (m - k))} = ${num(value)}`], SIGNED);
  }
  if (kind === "constant") {
    const half = randomInt(1, 3);
    const a = nonZero(-4, 5);
    const value = combinations(2 * half, half) * a ** half;
    return ask(id, `(x ${a > 0 ? "+" : "−"} ${Math.abs(a)}/x)${sup(2 * half)}의 전개식에서 상수항은?`, value, "", [`x와 1/x을 ${half}번씩 곱할 때 상수항이 나와요.`, `${nCr(2 * half, half)} × ${paren(a)}${half === 1 ? "" : sup(half)} = ${num(value)}`], SIGNED);
  }
  const m = randomInt(3, level(d, 10, 12, 12));
  if (kind === "sumPart") {
    const even = Math.random() < 0.5;
    const first = even ? [0, 2, 4] : [1, 3, 5];
    const big = randomInt(6, 12);
    const last = big % 2 === (even ? 0 : 1) ? big : big - 1;
    return ask(id, `${nCr(big, first[0])} + ${nCr(big, first[1])} + … + ${nCr(big, last)}의 값은? (아래 수는 ${even ? "짝수" : "홀수"})`, 2 ** (big - 1), "", ["이항계수 전체의 합의 절반이에요.", `2${sup(big)} ÷ 2 = ${2 ** (big - 1)}`]);
  }
  const from = randomInt(0, 2);
  const missing = Array.from({ length: from }, (_, k) => combinations(m, k)).reduce((x, y) => x + y, 0);
  return ask(id, `${nCr(m, from)} + ${nCr(m, from + 1)} + … + ${nCr(m, m)}의 값은?`, 2 ** m - missing, "", [`이항계수 전체의 합은 2${sup(m)} = ${2 ** m}`, from ? `앞에서 빠진 수의 합 ${josa(missing, "을/를")} 빼면 ${2 ** m - missing}` : `모두 더했으므로 ${2 ** m}`]);
};

const conditionalProbability: Generator = (_g, d) => {
  const id = "conditional-probability";
  const kind = pickFrom(level(d, ["given", "independent"], ["given", "table", "draw", "independent"], ["trial", "draw", "table", "second"]));
  if (kind === "given") {
    const den = pickFrom([10, 12, 15, 20, 24, 30]);
    const a = randomInt(3, den - 2);
    const both = randomInt(1, a - 1);
    return askFraction(id, `P(A) = ${fractionText(a, den)}, P(A∩B) = ${fractionText(both, den)}일 때, P(B|A)의 값은?`, both, a, ["조건부확률 P(B|A) = P(A∩B) ÷ P(A)", `${fractionText(both, den)} ÷ ${fractionText(a, den)} = ${fractionText(both, a)}`]);
  }
  if (kind === "independent") {
    const [x, y] = [randomInt(2, 7), randomInt(2, 7)];
    const [a, b] = [randomInt(1, x - 1), randomInt(1, y - 1)];
    const union = d !== "easy" && Math.random() < 0.5;
    const [A, B] = [fractionText(a, x), fractionText(b, y)];
    if (union) return askFraction(id, `두 사건 A, B가 서로 독립이고 P(A) = ${A}, P(B) = ${B}일 때, P(A∪B)의 값은?`, a * y + b * x - a * b, x * y, [`독립이므로 P(A∩B) = ${A} × ${B} = ${fractionText(a * b, x * y)}`, `${A} + ${B} − ${fractionText(a * b, x * y)} = ${fractionText(a * y + b * x - a * b, x * y)}`]);
    return askFraction(id, `두 사건 A, B가 서로 독립이고 P(A) = ${A}, P(B) = ${B}일 때, P(A∩B)의 값은?`, a * b, x * y, ["독립이면 P(A∩B) = P(A) × P(B)", `${A} × ${B} = ${fractionText(a * b, x * y)}`]);
  }
  if (kind === "table") {
    const [a, b, c, e] = Array.from({ length: 4 }, () => randomInt(3, 15));
    const [like, hate] = pickFrom([["축구", "농구"], ["영화", "연극"], ["버스", "지하철"], ["수학", "과학"]]);
    const one = Math.random() < 0.5;
    const [top, other] = one ? [a, c] : [c, a];
    return askFraction(id, `1학년은 ${like} ${a}명, ${hate} ${b}명이고 2학년은 ${like} ${c}명, ${hate} ${e}명이에요. 뽑은 한 학생이 ${josa(like, "을/를")} 고른 학생일 때, ${one ? 1 : 2}학년일 확률은?`, top, top + other, [`${josa(like, "을/를")} 고른 학생은 ${a} + ${c} = ${a + c}명`, `그중 ${one ? 1 : 2}학년은 ${top}명이므로 ${fractionText(top, a + c)}`]);
  }
  if (kind === "trial") {
    const n = randomInt(3, 5);
    const r = randomInt(1, n - 1);
    const dice = Math.random() < 0.6;
    const [a, b] = dice ? pickFrom([[1, 3], [2, 3]]) : [1, 2];
    const text = dice ? `한 개의 주사위를 ${n}번 던질 때, ${a === 1 ? "3의 배수의 눈" : "3의 배수가 아닌 눈"}이 ${r}번 나올 확률은?` : `한 개의 동전을 ${n}번 던질 때, 앞면이 ${r}번 나올 확률은?`;
    return askFraction(id, text, combinations(n, r) * a ** r * (b - a) ** (n - r), b ** n, [`한 번에 일어날 확률은 ${a}/${b}, ${n}번 중 ${r}번을 고르는 수는 ${nCr(n, r)} = ${combinations(n, r)}`, `${combinations(n, r)} × (${a}/${b})${r === 1 ? "" : sup(r)} × (${b - a}/${b})${n - r === 1 ? "" : sup(n - r)} = ${fractionText(combinations(n, r) * a ** r * (b - a) ** (n - r), b ** n)}`]);
  }
  const [white, black] = [randomInt(2, 6), randomInt(2, 6)];
  const all = white + black;
  const bag = `흰 공 ${white}개와 검은 공 ${black}개가 든 주머니에서 공을 한 개씩 두 번 꺼내요. (꺼낸 공은 다시 넣지 않아요)`;
  if (kind === "draw") return askFraction(id, `${bag} 두 번 모두 흰 공일 확률은?`, white * (white - 1), all * (all - 1), ["첫 번째 확률과, 그때 두 번째의 조건부확률을 곱해요.", `${white}/${all} × ${white - 1}/${all - 1} = ${fractionText(white * (white - 1), all * (all - 1))}`]);
  return askFraction(id, `${bag} 두 번째 공이 흰 공일 때, 첫 번째 공도 흰 공이었을 확률은?`, white - 1, all - 1, [`둘 다 흰 공일 확률은 ${fractionText(white * (white - 1), all * (all - 1))}, 두 번째가 흰 공일 확률은 ${fractionText(white, all)}`, `두 확률을 나누면 ${fractionText(white - 1, all - 1)}`]);
};

/** n, p(분자/분모), 평균, 분산이 모두 정수 */
const BINOMIALS = [[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [5, 1], [5, 2], [5, 3], [5, 4], [6, 1], [6, 5], [10, 1], [10, 3]].flatMap(([den, top]) => [1, 2, 3, 4].map((k) => ({ n: k * den * den, den, top, mean: k * den * top, variance: k * top * (den - top) })));

const randomVariable: Generator = (_g, d) => {
  const id = "random-variable";
  const kind = pickFrom(level(d, ["linearMean", "binomialMean"], ["linearMean", "linearVariance", "binomialMean", "binomialVariance", "table"], ["table", "linearVariance", "variance", "findN", "binomialVariance"]));
  const [a, b] = [pickFrom([-3, -2, 2, 3, 4, 5]), nonZero(-9, 9)];
  const line = `${num(a)}X${joinTerm(b)}`;
  if (kind === "linearMean") {
    const m = randomInt(2, 20);
    return ask(id, `확률변수 X의 평균이 ${m}일 때, 확률변수 ${line}의 평균은?`, a * m + b, "", ["E(aX + b) = aE(X) + b", `${num(a)} × ${m}${joinTerm(b)} = ${num(a * m + b)}`], SIGNED);
  }
  if (kind === "linearVariance") {
    const v = randomInt(2, 12);
    if (Math.random() < 0.5) return ask(id, `확률변수 X의 분산이 ${v}일 때, 확률변수 ${line}의 분산은?`, a * a * v, "", ["V(aX + b) = a²V(X)이고 더한 수는 분산을 바꾸지 않아요.", `${a * a} × ${v} = ${a * a * v}`]);
    return ask(id, `확률변수 X의 표준편차가 ${v}일 때, 확률변수 ${line}의 표준편차는?`, Math.abs(a) * v, "", ["σ(aX + b) = |a|σ(X)", `${Math.abs(a)} × ${v} = ${Math.abs(a) * v}`]);
  }
  if (kind === "table" || kind === "variance") {
    const den = pickFrom([4, 5, 6, 8, 10]);
    const first = randomInt(1, den - 2);
    const second = randomInt(1, den - first - 1);
    const weights = [first, second, den - first - second];
    const values = kind === "variance" ? [0, 1, 2] : shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).sort((x, y) => x - y);
    const text = values.map((v, i) => `P(X = ${v}) = ${fractionText(weights[i], den)}`).join(", ");
    const mean = values.reduce((s, v, i) => s + v * weights[i], 0);
    const square = values.reduce((s, v, i) => s + v * v * weights[i], 0);
    if (kind === "table") return askFraction(id, `${text}일 때, 확률변수 X의 평균은?`, mean, den, ["값과 확률을 곱해 모두 더해요.", `${values.map((v, i) => `${v} × ${fractionText(weights[i], den)}`).join(" + ")} = ${fractionText(mean, den)}`]);
    return askFraction(id, `${text}일 때, 확률변수 X의 분산은?`, square * den - mean * mean, den * den, [`E(X) = ${fractionText(mean, den)}, E(X²) = ${fractionText(square, den)}`, `V(X) = E(X²) − E(X)² = ${fractionText(square * den - mean * mean, den * den)}`]);
  }
  const q = pickFrom(BINOMIALS);
  const prob = `${q.top}/${q.den}`;
  if (kind === "binomialMean") return ask(id, `확률변수 X가 이항분포 B(${q.n}, ${prob})${p(q.top, "을/를")} 따를 때, X의 평균은?`, q.mean, "", ["이항분포 B(n, p)의 평균은 np", `${q.n} × ${prob} = ${q.mean}`]);
  if (kind === "binomialVariance") return ask(id, `확률변수 X가 이항분포 B(${q.n}, ${prob})${p(q.top, "을/를")} 따를 때, X의 분산은?`, q.variance, "", ["이항분포 B(n, p)의 분산은 np(1 − p)", `${q.n} × ${prob} × ${q.den - q.top}/${q.den} = ${q.variance}`]);
  return ask(id, `확률변수 X가 이항분포 B(n, ${prob})${p(q.top, "을/를")} 따르고 X의 평균이 ${q.mean}일 때, n의 값은?`, q.n, "", [`평균은 np이므로 n × ${prob} = ${q.mean}`, `n = ${q.n}`]);
};

/** P(0 ≤ Z ≤ z): 소수 둘째 자리까지 */
const Z_TABLE: Record<number, number> = { 1: 0.34, 2: 0.48 };

/** 확률은 소수로 답하므로, 자판 모양이 힌트가 되지 않게 이 유형은 늘 −와 소수점 키를 보여 준다 */
const KEYS = { ...SIGNED, allowDecimalInput: true };

const normalDistribution: Generator = (_g, d) => {
  const id = "normal-distribution";
  const kind = pickFrom(level(d, ["standard", "symmetry"], ["standard", "probability", "back", "symmetry"], ["probability", "sample", "sampleProbability", "interval"]));
  const sigma = pickFrom([2, 3, 4, 5, 6, 8, 10]);
  const mean = 5 * randomInt(6, 20);
  const z = nonZero(-3, 3);
  const dist = `확률변수 X가 평균 ${mean}, 표준편차 ${sigma}인 정규분포를 따를 때`;
  if (kind === "standard") return ask(id, `${dist}, X = ${josa(mean + z * sigma, "을/를")} 표준화한 Z의 값은?`, z, "", ["Z = (X − 평균) ÷ 표준편차", `(${mean + z * sigma} − ${mean}) ÷ ${sigma} = ${num(z)}`], KEYS);
  if (kind === "back") return ask(id, `${dist}, 표준화한 값이 Z = ${num(z)}인 X의 값은?`, mean + z * sigma, "", ["X = 평균 + Z × 표준편차", `${mean} + ${paren(z)} × ${sigma} = ${mean + z * sigma}`], KEYS);
  if (kind === "symmetry") {
    const gap = randomInt(1, 9);
    return ask(id, `정규분포를 따르는 확률변수 X에 대하여 P(X ≤ ${mean - gap}) = P(X ≥ ${mean + gap})일 때, X의 평균은?`, mean, "", ["정규분포 곡선은 평균을 기준으로 좌우가 같아요.", `(${mean - gap} + ${mean + gap}) ÷ 2 = ${mean}`], KEYS);
  }
  const root = pickFrom([2, 3, 4, 5]);
  const size = root * root;
  const big = root * pickFrom([1, 2, 3, 4]);
  if (kind === "sample") return ask(id, `모평균이 ${mean}, 모표준편차가 ${big}인 모집단에서 크기가 ${size}인 표본을 임의추출할 때, 표본평균의 표준편차는?`, big / root, "", ["표본평균의 표준편차 = 모표준편차 ÷ √(표본의 크기)", `${big} ÷ √${size} = ${big / root}`], KEYS);
  const table = `P(0 ≤ Z ≤ 1) = ${Z_TABLE[1]}, P(0 ≤ Z ≤ 2) = ${Z_TABLE[2]}`;
  const k = randomInt(1, 2);
  if (kind === "interval") {
    // 신뢰구간의 길이: 2 × 2 × σ/√n
    return ask(id, `모표준편차가 ${big}인 정규분포에서 크기가 ${size}인 표본을 뽑았더니 표본평균이 ${mean}이었어요. 모평균의 신뢰도 95% 신뢰구간의 길이는? (P(|Z| ≤ 2) = 0.95로 계산해요)`, (4 * big) / root, "", ["신뢰구간의 길이 = 2 × 2 × 모표준편차 ÷ √(표본의 크기)", `4 × ${big} ÷ ${root} = ${(4 * big) / root}`], KEYS);
  }
  const sd = kind === "sampleProbability" ? big / root : sigma;
  const name = kind === "sampleProbability" ? "표본평균이" : "X가";
  const intro = kind === "sampleProbability" ? `평균이 ${mean}, 표준편차가 ${big}인 정규분포를 따르는 모집단에서 크기가 ${size}인 표본을 임의추출할 때` : dist;
  const shape = pickFrom(["over", "under", "between", "both"] as const);
  const [lo, hi] = [mean - k * sd, mean + k * sd];
  const [event, value, work] = {
    over: [`${hi}보다 클`, 0.5 - Z_TABLE[k], `0.5 − ${Z_TABLE[k]}`],
    under: [`${hi} 이하일`, 0.5 + Z_TABLE[k], `0.5 + ${Z_TABLE[k]}`],
    between: [`${lo} 이상 ${hi} 이하일`, 2 * Z_TABLE[k], `2 × ${Z_TABLE[k]}`],
    both: [`${lo} 이상 ${mean + (3 - k) * sd} 이하일`, Z_TABLE[1] + Z_TABLE[2], `${Z_TABLE[k]} + ${Z_TABLE[3 - k]}`],
  }[shape] as [string, number, string];
  return ask(id, `${intro}, ${name} ${event} 확률은? (${table})`, round(value), "", [`${kind === "sampleProbability" ? `표본평균의 표준편차는 ${sd}이므로 ` : ""}표준편차의 몇 배만큼 떨어졌는지로 바꿔 생각해요.`, `${work} = ${round(value)}`], KEYS);
};

// ═══ 미적분Ⅱ ═════════════════════════════════════════════════

const sequenceLimit: Generator = (_g, d) => {
  const id = "sequence-limit";
  const kind = pickFrom(level(d, ["ratio", "series"], ["ratio", "series", "power", "sumFormula"], ["root", "series", "telescope", "power"]));
  const [m, n] = [randomInt(1, 9), randomInt(1, 9)];
  if (kind === "ratio") return askFraction(id, `n이 한없이 커질 때, (${quadratic(m, nonZero(-7, 7), nonZero(-7, 7)).replaceAll("x", "n")})/(${quadratic(n, 0, nonZero(-7, 7)).replaceAll("x", "n")})의 극한값은?`, m, n, ["분모의 가장 높은 차수인 n²으로 분모와 분자를 나눠요.", `최고차항의 계수만 남아 ${fractionText(m, n)}`]);
  if (kind === "root") {
    const a = 2 * randomInt(1, 12);
    const k = pickFrom([1, 1, 2]);
    return ask(id, `n이 한없이 커질 때, √(${k === 1 ? "" : k * k}n² + ${k * a}n) − ${coef(k, "n")}의 극한값은?`, a / 2, "", ["분모가 1이라 생각하고 분자를 유리화해요.", `${k * a}n ÷ (√(${k === 1 ? "" : k * k}n² + ${k * a}n) + ${coef(k, "n")})에서 ${k * a} ÷ ${2 * k} = ${a / 2}`]);
  }
  if (kind === "power") {
    const big = randomInt(3, 9);
    const small = randomInt(2, big - 1);
    return askFraction(id, `n이 한없이 커질 때, (${m} × ${big}ⁿ + ${small}ⁿ)/(${n} × ${big}ⁿ − ${small}ⁿ)의 극한값은?`, m, n, [`분모와 분자를 가장 빨리 커지는 ${big}ⁿ으로 나눠요.`, `(${small}/${big})ⁿ은 0에 가까워지므로 ${fractionText(m, n)}`]);
  }
  if (kind === "telescope") {
    const a = randomInt(1, 30);
    return askFraction(id, `급수 ∑ 1/((n + ${a})(n + ${a + 1}))의 합은? (n = 1부터 끝없이)`, 1, a + 1, [`1/(n + ${a}) − 1/(n + ${a + 1})${p(a + 1, "으로/로")} 나누면 가운데가 모두 없어져요.`, `첫 항의 앞부분만 남아 1/${a + 1}`]);
  }
  if (kind === "sumFormula") {
    const [first, den, top] = [randomInt(1, 9), randomInt(3, 7), 1];
    return askFraction(id, `첫째항이 ${first}, 공비가 ${top}/${den}인 등비수열의 모든 항의 합은?`, first * den, den - top, ["|공비| < 1이므로 합은 첫째항 ÷ (1 − 공비)", `${first} ÷ ${den - top}/${den} = ${fractionText(first * den, den - top)}`]);
  }
  const den = randomInt(2, 9);
  const first = randomInt(1, 9);
  const terms = [0, 1, 2].map((k) => fractionText(first, den ** k));
  return askFraction(id, `${terms.join(" + ")} + …의 합은? (끝없이 더하는 등비급수)`, first * den, den - 1, [`첫째항은 ${first}, 공비는 1/${den}이에요.`, `${first} ÷ (1 − 1/${den}) = ${fractionText(first * den, den - 1)}`]);
};

const transcendentalDerivative: Generator = (_g, d) => {
  const id = "transcendental-derivative";
  const kind = pickFrom(level(d, ["exp", "trig", "log"], ["exp", "trig", "log", "chain", "limit"], ["product", "chain", "quotient", "second", "limit"]));
  const [a, b] = [randomInt(2, 9), nonZero(-9, 9)];
  const f = (body: string, x: string | number, order = "′") => `함수 f(x) = ${body}에 대하여 f${order}(${x})의 값은?`;
  if (kind === "exp") {
    const k = nonZero(-4, 5);
    const body = `${a}e${k === 1 ? "ˣ" : `^(${coef(k, "x")})`}${joinTerm(b, "x")}`;
    return ask(id, f(body, 0), a * k + b, "", [`f′(x) = ${num(a * k)}e${k === 1 ? "ˣ" : `^(${coef(k, "x")})`}${joinTerm(b)}`, `e⁰ = 1이므로 ${num(a * k)}${joinTerm(b)} = ${num(a * k + b)}`], SIGNED);
  }
  if (kind === "trig") {
    const k = randomInt(1, 6);
    const body = `${a} sin ${coef(k, "x")}${joinTerm(b)} cos x`;
    const at = Math.random() < 0.5 || k > 1;
    if (at) return ask(id, f(body, 0), a * k, "", [`f′(x) = ${a * k} cos ${coef(k, "x")}${joinTerm(-b)} sin x`, `cos 0 = 1, sin 0 = 0이므로 ${a * k}`]);
    return ask(id, f(body, "π/2"), -b, "", [`f′(x) = ${a} cos x${joinTerm(-b)} sin x`, `cos π/2 = 0, sin π/2 = 1이므로 ${num(-b)}`], SIGNED);
  }
  if (kind === "log") {
    const x = randomInt(1, 6);
    return ask(id, f(`${a * x} ln x${joinTerm(b, "x")}`, x), a + b, "", [`ln x를 미분하면 1/x이므로 f′(x) = ${a * x}/x${joinTerm(b)}`, `${a * x} ÷ ${x}${joinTerm(b)} = ${num(a + b)}`], SIGNED);
  }
  if (kind === "limit") {
    const [m, n] = [randomInt(1, 9), randomInt(2, 9)];
    const top = pickFrom([`sin ${coef(m, "x")}`, `(e^(${coef(m, "x")}) − 1)`, `ln(1 + ${coef(m, "x")})`]);
    return askFraction(id, `x가 0에 한없이 가까워질 때, ${top}/(${n}x)의 극한값은?`, m, n, [`x가 0에 가까워지면 ${top} ÷ ${coef(m, "x")}의 극한값은 1이에요.`, `남는 것은 ${coef(m, "x")} ÷ ${n}x = ${fractionText(m, n)}`]);
  }
  if (kind === "chain") {
    const [n, x, c] = [randomInt(2, 4), randomInt(-2, 2), randomInt(1, 3)];
    const inner = x * x + b * x + c;
    if (Math.abs(inner) <= 6) {
      const value = n * inner ** (n - 1) * (2 * x + b);
      return ask(id, f(`(${quadratic(1, b, c)})${sup(n)}`, num(x)), value, "", [`합성함수의 미분법: f′(x) = ${n}(${quadratic(1, b, c)})${n === 2 ? "" : sup(n - 1)}(2x${joinTerm(b)})`, `${n} × ${paren(inner)}${n === 2 ? "" : sup(n - 1)} × ${paren(2 * x + b)} = ${num(value)}`], SIGNED);
    }
  }
  if (kind === "quotient") {
    // (ax + b)/(x + c)의 미분계수 = (ac − b)/(x + c)²
    const c = randomInt(1, 5);
    const x = pickFrom([1 - c, -1 - c]);
    return ask(id, f(`(${a}x${joinTerm(b)})/(x + ${c})`, num(x)), a * c - b, "", [`몫의 미분법: f′(x) = (${a}(x + ${c}) − (${a}x${joinTerm(b)}))/(x + ${c})² = ${num(a * c - b)}/(x + ${c})²`, `x = ${num(x)}이면 분모가 1이므로 ${num(a * c - b)}`], SIGNED);
  }
  if (kind === "second") {
    const k = pickFrom([-5, -4, -3, -2, 2, 3, 4, 5]);
    return ask(id, f(`${a}e^(${num(k)}x)${joinTerm(b, "x²")}`, 0, "″"), a * k * k + 2 * b, "", [`f″(x) = ${a * k * k}e^(${num(k)}x)${joinTerm(2 * b)}`, `e⁰ = 1이므로 ${a * k * k}${joinTerm(2 * b)} = ${num(a * k * k + 2 * b)}`], SIGNED);
  }
  return ask(id, f(`(${a}x${joinTerm(b)})eˣ`, 0), a + b, "", [`곱의 미분법: f′(x) = ${a}eˣ + (${a}x${joinTerm(b)})eˣ`, `x = 0을 넣으면 ${a}${joinTerm(b)} = ${num(a + b)}`], SIGNED);
};

const integrationTechnique: Generator = (_g, d) => {
  const id = "integration-technique";
  const kind = pickFrom(level(d, ["exp", "log", "trig"], ["exp", "log", "trig", "chain"], ["chain", "parts", "partsTrig", "logArea"]));
  const a = randomInt(2, level(d, 12, 12, 15));
  if (kind === "exp") {
    const k = randomInt(2, 9);
    return ask(id, integralText(`${a}eˣ`, 0, `ln ${k}`), a * (k - 1), "", [`${a}eˣ의 부정적분은 ${a}eˣ`, `${a} × (${k} − 1) = ${a * (k - 1)}`]);
  }
  if (kind === "log") {
    const k = randomInt(1, 6);
    return ask(id, integralText(`${a}/x`, 1, k === 1 ? "e" : `e${sup(k)}`), a * k, "", ["1/x의 부정적분은 ln x", `${a} × (ln e${k === 1 ? "" : sup(k)} − ln 1) = ${a} × ${k} = ${a * k}`]);
  }
  if (kind === "trig") {
    const [body, to, one, anti] = pickFrom([["sin x", "π", 2, "−cos x"], ["cos x", "π/2", 1, "sin x"], ["sin x", "π/2", 1, "−cos x"], ["cos x", "π", 0, "sin x"]] as [string, string, number, string][]);
    return ask(id, integralText(`${a} ${body}`, 0, to), a * one, "", [`${body}의 부정적분은 ${anti}`, `${a} × ${one} = ${a * one}`]);
  }
  if (kind === "chain") {
    // ∫ 2x(x² + c)^n dx = ((k² + c)^(n+1) − c^(n+1))/(n+1)
    const [c, k] = [randomInt(1, 4), randomInt(1, 3)];
    const n = k === 3 ? 1 : randomInt(1, 2);
    const [from, to] = [c ** (n + 1), (k * k + c) ** (n + 1)];
    return askFraction(id, integralText(`2x(x² + ${c})${n === 1 ? "" : sup(n)}`, 0, k), to - from, n + 1, [`x² + ${c} = t로 놓으면 2x dx = dt, t는 ${c}부터 ${k * k + c}까지예요.`, `t${n === 1 ? "를" : `${sup(n)}을`} 적분하면 (${to} − ${from}) ÷ ${n + 1} = ${fractionText(to - from, n + 1)}`]);
  }
  if (kind === "parts") return ask(id, integralText(`${a}xeˣ`, 0, 1), a, "", [`부분적분으로 ${a}xeˣ의 부정적분은 ${a}(x − 1)eˣ`, `${a} × (0 − (−1)) = ${a}`]);
  if (kind === "partsTrig") {
    const cos = Math.random() < 0.5;
    return cos
      ? ask(id, integralText(`${a}x cos x`, 0, "π"), -2 * a, "", ["부분적분으로 x cos x의 부정적분은 x sin x + cos x", `${a} × (−1 − 1) = ${num(-2 * a)}`], SIGNED)
      : ask(id, integralText(`${a}x sin x`, 0, "π/2"), a, "", ["부분적분으로 x sin x의 부정적분은 −x cos x + sin x", `${a} × (1 − 0) = ${a}`]);
  }
  return ask(id, integralText(`${a} ln x`, 1, "e"), a, "", ["부분적분으로 ln x의 부정적분은 x ln x − x", `${a} × ((e − e) − (0 − 1)) = ${a}`]);
};

// ═══ 기하 ════════════════════════════════════════════════════

/** [a, b, c]: 타원은 a² = b² + c², 쌍곡선은 c² = a² + b² */
const TRIPLE = [[5, 4, 3], [5, 3, 4], [10, 8, 6], [10, 6, 8], [13, 12, 5], [13, 5, 12], [15, 12, 9], [15, 9, 12], [17, 15, 8], [17, 8, 15], [25, 24, 7], [25, 7, 24]];

/** 초점과 곡선 위의 점이 보이는 이차곡선 그림. 가로·세로 비율은 같게 둔다 */
export const parabolaGraph = (axis: "x" | "y", p: number, more: Partial<Graph> = {}) => {
  const [near, far] = [-1.8 * p, 4.2 * p].sort((m, n) => m - n);
  const side: [number, number] = [-3.6 * Math.abs(p), 3.6 * Math.abs(p)];
  const focus = axis === "x" ? { x: p, y: 0 } : { x: 0, y: p };
  return graph({ curve: { type: "parabola", axis, p }, x: axis === "x" ? [near, far] : side, y: axis === "x" ? side : [near, far], equal: true, points: [{ ...focus, label: "F" }], ...more });
};
/** withPoint이면 곡선 위의 점 P와 두 초점을 잇는다 */
export const centerGraph = (type: "ellipse" | "hyperbola", a: number, b: number, withPoint: boolean, more: Partial<Graph> = {}) => {
  const c = Math.sqrt(type === "ellipse" ? Math.abs(a * a - b * b) : a * a + b * b);
  const [F, G] = type === "ellipse" && b > a ? [{ x: 0, y: c }, { x: 0, y: -c }] : [{ x: c, y: 0 }, { x: -c, y: 0 }];
  const P = type === "ellipse" ? { x: a * Math.cos(0.9), y: b * Math.sin(0.9) } : { x: a * Math.cosh(0.9), y: b * Math.sinh(0.9) };
  const reach = type === "ellipse" ? [1.2 * a, 1.2 * b] : [Math.max(1.5 * c, 1.15 * P.x), Math.max(0.9 * c, 1.3 * P.y)];
  return graph({
    curve: { type, a, b }, x: [-reach[0], reach[0]], y: [-reach[1], reach[1]], equal: true,
    points: [{ ...F, label: "F" }, { ...G, label: "F′" }, ...(withPoint ? [{ ...P, label: "P" }] : [])],
    segments: withPoint ? [[P, F], [P, G]] : [], ...more,
  });
};

const conic: Generator = (_g, d) => {
  const id = "conic";
  const kind = pickFrom(level(d, ["focus", "ellipseSum"], ["focus", "directrix", "ellipseSum", "ellipseFocus", "hyperDiff"], ["ellipseFocus", "hyperFocus", "asymptote", "parabolaDistance", "tangent"]));
  const q = nonZero(-9, 9);
  const across = Math.random() < 0.5;
  const curve = across ? `y² = ${num(4 * q)}x` : `x² = ${num(4 * q)}y`;
  const axis = across ? "x" : "y";
  const [big, one, two] = pickFrom(TRIPLE);
  if (kind === "focus") return ask(id, `포물선 ${curve}의 초점의 ${axis}좌표는?`, q, "", [`${across ? "y² = 4px" : "x² = 4py"}의 초점은 ${across ? "(p, 0)" : "(0, p)"}`, `4p = ${num(4 * q)}이므로 p = ${num(q)}`], { ...SIGNED, ...parabolaGraph(axis, q) });
  if (kind === "directrix") return ask(id, `포물선 ${curve}의 준선의 방정식은 ${axis} = k예요. k의 값은?`, -q, "", [`${across ? "y² = 4px" : "x² = 4py"}의 준선은 ${axis} = −p`, `4p = ${num(4 * q)}, p = ${num(q)}이므로 k = ${num(-q)}`], { ...SIGNED, ...parabolaGraph(axis, q, { guides: [across ? { x: -q, label: "x = k" } : { y: -q, label: "y = k" }] }) });
  if (kind === "parabolaDistance") {
    const [f, x] = [randomInt(1, 6), randomInt(1, 12)];
    return ask(id, `포물선 y² = ${4 * f}x 위의 점 P의 x좌표가 ${x}일 때, 점 P에서 초점까지의 거리는?`, x + f, "", [`초점까지의 거리는 준선 x = −${f}까지의 거리와 같아요.`, `${x} + ${f} = ${x + f}`], parabolaGraph("x", f, {
      x: [-1.6 * f, Math.max(1.3 * x, 2.5 * f)], y: [-2.5 * Math.sqrt(f * x), 2.5 * Math.sqrt(f * x)], guides: [{ x: -f }],
      points: [{ x: f, y: 0, label: "F" }, { x, y: 2 * Math.sqrt(f * x), label: "P" }], segments: [[{ x, y: 2 * Math.sqrt(f * x) }, { x: f, y: 0 }]],
    }));
  }
  if (kind === "tangent") {
    // y² = 4px 위의 점 (pt², 2pt)에서 접선의 x절편은 −pt²
    const [f, t] = [randomInt(1, 4), nonZero(-3, 3)];
    return ask(id, `포물선 y² = ${4 * f}x 위의 점 (${f * t * t}, ${num(2 * f * t)})에서의 접선이 x축과 만나는 점의 x좌표는?`, -f * t * t, "", [`접선의 방정식은 ${num(2 * f * t)}y = ${2 * f}(x + ${f * t * t})`, `y = 0을 넣으면 x = ${num(-f * t * t)}`], { ...SIGNED, ...parabolaGraph("x", f, {
      x: [-1.5 * f * t * t, 1.8 * f * t * t], y: [-3 * f * Math.abs(t), 3 * f * Math.abs(t)],
      points: [{ x: f * t * t, y: 2 * f * t, label: "P" }], guides: [{ through: { x: f * t * t, y: 2 * f * t }, slope: 1 / t }],
    }) });
  }
  if (kind === "ellipseSum") {
    const [a, b] = shuffle(Array.from({ length: 11 }, (_, i) => i + 2)).slice(0, 2);
    const long = Math.max(a, b);
    return ask(id, `타원 x²/${a * a} + y²/${b * b} = 1 위의 점 P에서 두 초점까지의 거리의 합은?`, 2 * long, "", ["두 초점까지의 거리의 합은 장축의 길이와 같아요.", `${long * long} = ${long}²이므로 2 × ${long} = ${2 * long}`], centerGraph("ellipse", a, b, true));
  }
  if (kind === "ellipseFocus") {
    const [x, y] = across ? [big, one] : [one, big];
    return ask(id, `타원 x²/${x * x} + y²/${y * y} = 1의 두 초점 사이의 거리는?`, 2 * two, "", [`c² = ${big * big} − ${one * one} = ${two * two}이므로 c = ${two}`, `두 초점 사이의 거리는 2 × ${two} = ${2 * two}`], centerGraph("ellipse", x, y, false));
  }
  if (kind === "hyperDiff") {
    const [a, b] = [randomInt(2, 12), randomInt(2, 9)];
    return ask(id, `쌍곡선 x²/${a * a} − y²/${b * b} = 1 위의 점 P에서 두 초점까지의 거리의 차는?`, 2 * a, "", ["두 초점까지의 거리의 차는 주축의 길이와 같아요.", `${a * a} = ${a}²이므로 2 × ${a} = ${2 * a}`], centerGraph("hyperbola", a, b, true));
  }
  if (kind === "hyperFocus") return ask(id, `쌍곡선 x²/${one * one} − y²/${two * two} = 1의 두 초점 사이의 거리는?`, 2 * big, "", [`c² = ${one * one} + ${two * two} = ${big * big}이므로 c = ${big}`, `두 초점 사이의 거리는 2 × ${big} = ${2 * big}`], centerGraph("hyperbola", one, two, false));
  const [a, b] = [randomInt(2, 9), randomInt(2, 9)];
  return askFraction(id, `쌍곡선 x²/${a * a} − y²/${b * b} = 1의 점근선 중 기울기가 양수인 직선의 기울기는?`, b, a, [`점근선은 y = (b/a)x와 y = −(b/a)x예요. a = ${a}, b = ${b}`, `기울기는 ${fractionText(b, a)}`], centerGraph("hyperbola", a, b, false, { points: undefined, guides: [b / a, -b / a].map((slope) => ({ through: { x: 0, y: 0 }, slope })) }));
};

const pair = (v: number[]) => `(${v.map(num).join(", ")})`;
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const products = (a: number[], b: number[]) => a.map((v, i) => `${paren(v)} × ${paren(b[i])}`).join(" + ");

const vectors = (figure: VectorFigure) => ({ visual: { kind: "vectors" as const, ...figure } });
/** 두 벡터를 이웃한 변으로 하는 평행사변형과 그 대각선. 두 벡터가 나란하면 그리지 않는다 */
export const parallelogram = ([ax, ay]: number[], [bx, by]: number[], names: [string, string, string], axes = true) => {
  const end = { x: ax + bx, y: ay + by };
  if (Math.abs(ax * by - ay * bx) < 0.12 * Math.hypot(ax, ay) * Math.hypot(bx, by)) return {};
  return vectors({
    arrows: [{ x: ax, y: ay, label: names[0] }, { x: bx, y: by, label: names[1] }, { ...end, label: names[2], result: true }],
    dashes: [[{ x: ax, y: ay }, end], [{ x: bx, y: by }, end]], axes,
  });
};

const vector: Generator = (_g, d) => {
  const id = "vector";
  const kind = pickFrom(level(d, ["add", "dot"], ["add", "dot", "size", "perpendicular"], ["angle", "perpendicular", "size", "parallel", "expand"]));
  const [a, b] = [[nonZero(-7, 7), nonZero(-7, 7)], [nonZero(-7, 7), nonZero(-7, 7)]];
  const given = `두 벡터 a = ${pair(a)}, b = ${pair(b)}에 대하여`;
  if (kind === "add") {
    const [m, n] = d === "easy" ? [1, pickFrom([1, -1])] : [randomInt(2, 4), nonZero(-3, 3)];
    const i = randomInt(0, 1);
    const value = m * a[i] + n * b[i];
    return ask(id, `${given} ${m === 1 ? "" : m}a${joinTerm(n, "b")}의 ${i ? "y" : "x"}성분은?`, value, "", ["성분끼리 따로 계산해요.", `${m} × ${paren(a[i])}${n < 0 ? " − " : " + "}${Math.abs(n)} × ${paren(b[i])} = ${num(value)}`], { ...SIGNED, ...parallelogram(a.map((v) => m * v), b.map((v) => n * v), [coef(m, "a"), coef(n, "b"), `${coef(m, "a")}${joinTerm(n, "b")}`]) });
  }
  if (kind === "dot") return ask(id, `${given} 내적 a·b의 값은?`, dot(a, b), "", ["같은 성분끼리 곱해서 더해요.", `${products(a, b)} = ${num(dot(a, b))}`], { ...SIGNED, ...vectors({ arrows: [{ x: a[0], y: a[1], label: "a" }, { x: b[0], y: b[1], label: "b" }], axes: true }) });
  if (kind === "size") {
    const [size, x, y] = pickFrom(TRIPLE);
    const sum = [x * pickFrom([1, -1]), y * pickFrom([1, -1])];
    if (Math.random() < 0.5) return ask(id, `벡터 a = ${pair(sum)}의 크기 |a|의 값은?`, size, "", ["크기는 √(x성분² + y성분²)", `√(${x * x} + ${y * y}) = √${size * size} = ${size}`], vectors({ arrows: [{ x: sum[0], y: sum[1], label: "a", result: true }], dashes: [[{ x: sum[0], y: 0 }, { x: sum[0], y: sum[1] }], [{ x: 0, y: sum[1] }, { x: sum[0], y: sum[1] }]], axes: true }));
    const other = [sum[0] - a[0], sum[1] - a[1]];
    return ask(id, `두 벡터 a = ${pair(a)}, b = ${pair(other)}에 대하여 |a + b|의 값은?`, size, "", [`a + b = ${pair(sum)}`, `√(${x * x} + ${y * y}) = ${size}`], parallelogram(a, other, ["a", "b", "a + b"]));
  }
  if (kind === "angle") {
    const [m, n, degree] = [randomInt(2, 9), 2 * randomInt(1, 5), pickFrom([60, 120])];
    const value = (m * n * (degree === 60 ? 1 : -1)) / 2;
    return ask(id, `두 벡터 a, b가 이루는 각의 크기가 ${degree}°, |a| = ${m}, |b| = ${n}일 때, 내적 a·b의 값은?`, value, "", ["a·b = |a| × |b| × cos θ", `${m} × ${n} × ${degree === 60 ? "1/2" : "(−1/2)"} = ${num(value)}`], { ...SIGNED, ...vectors({ arrows: [{ x: m, y: 0, label: "a" }, { x: n * Math.cos((degree * Math.PI) / 180), y: n * Math.sin((degree * Math.PI) / 180), label: "b" }], angle: `${degree}°` }) });
  }
  if (kind === "expand") {
    const [m, n, inner] = [randomInt(1, 7), randomInt(1, 7), nonZero(-5, 5)];
    if (Math.abs(inner) <= m * n) {
      const value = m * m + 2 * inner + n * n;
      return ask(id, `|a| = ${m}, |b| = ${n}, a·b = ${num(inner)}일 때, |a + b|²의 값은?`, value, "", ["|a + b|² = |a|² + 2a·b + |b|²", `${m * m}${joinTerm(2 * inner)} + ${n * n} = ${value}`], parallelogram([m, 0], [inner / m, Math.sqrt(n * n - (inner / m) ** 2)], ["a", "b", "a + b"], false));
    }
  }
  // 한 성분이 k일 때 수직·평행
  const [u, v, k] = [nonZero(-5, 5), nonZero(-4, 4), nonZero(-7, 7)];
  if (kind === "parallel") {
    const times = pickFrom([-3, -2, 2, 3, 4]);
    return ask(id, `두 벡터 a = ${pair([u, v])}, b = (${num(u * times)}, k)가 서로 평행할 때, k의 값은?`, v * times, "", [`b의 x성분은 a의 x성분의 ${num(times)}배예요.`, `k = ${paren(v)} × ${paren(times)} = ${num(v * times)}`], { ...SIGNED, ...vectors({ arrows: [{ x: u, y: v, label: "a" }, { x: u * times, y: v * times, label: "b", from: { x: -v * 0.6, y: u * 0.6 } }] }) });
  }
  // (u, v)·(x, k) = 0, x = −vk/u가 정수가 되도록 v에 u를 곱한다
  return ask(id, `두 벡터 a = ${pair([u, u * v])}, b = (${num(-v * k)}, k)가 서로 수직일 때, k의 값은?`, k, "", ["수직이면 내적이 0이에요.", `${paren(u)} × ${paren(-v * k)} + ${paren(u * v)} × k = 0이므로 k = ${num(k)}`], { ...SIGNED, ...vectors({ arrows: [{ x: u, y: u * v, label: "a" }, { x: -v * k, y: k, label: "b" }], angle: "90°" }) });
};

/** 가로·세로·높이와 대각선이 모두 자연수 */
const BOXES = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 5, 14, 15], [2, 10, 11, 15], [2, 4, 4, 6]];

const space = (figure: SpaceFigure) => ({ visual: { kind: "space" as const, ...figure } });
const reach = (...spots: Spot[]) => Math.max(...spots.flat().map(Math.abs)) * 1.2;
/** i번째 좌표가 0인 좌표평면에서 점 near가 있는 쪽의 한 부분 */
const coordinatePlane = (i: number, near: number[]): Spot[] => [[1, 1], [-0.35, 1], [-0.35, -0.35], [1, -0.35]].map((corner) => {
  const r = reach(near as Spot);
  const spot = corner.map((v, j) => v * r * Math.sign(near[j < i ? j : j + 1]));
  spot.splice(i, 0, 0);
  return spot as Spot;
});

/** 삼수선의 정리: 평면 α, 수선 PO, 직선 l에 내린 수선 OH */
function perpendiculars(height: number, gap: number) {
  const l = Math.max(height, gap) * 0.7;
  const t = Math.min(height, gap) * 0.18;
  const [O, P, H]: Spot[] = [[0, 0, 0], [0, 0, height], [0, gap, 0]];
  return space({
    points: [{ at: P, label: "P" }, { at: O, label: "O" }, { at: H, label: "H" }],
    edges: [
      { from: P, to: O, label: `${height}cm` }, { from: O, to: H, label: `${gap}cm` }, { from: P, to: H, style: "main", label: "?" }, { from: H, to: [l, gap, 0] }, { from: H, to: [-l, gap, 0], label: "l" },
      // 직각 표시
      { from: [0, t, 0], to: [0, t, t], style: "dash" }, { from: [0, t, t], to: [0, 0, t], style: "dash" }, { from: [t, gap, 0], to: [t, gap - t, 0], style: "dash" }, { from: [t, gap - t, 0], to: [0, gap - t, 0], style: "dash" },
    ],
    plane: [[l * 1.3, -gap * 0.4, 0], [-l * 1.3, -gap * 0.4, 0], [-l * 1.3, gap * 1.5, 0], [l * 1.3, gap * 1.5, 0]], planeLabel: "α",
  });
}

const spaceCoordinate: Generator = (_g, d) => {
  const id = "space-coordinate";
  const kind = pickFrom(level(d, ["origin", "middle", "foot"], ["distance", "middle", "mirror", "origin", "sphere"], ["distance", "sphere", "centroid", "divide", "perpendicular"]));
  const box = pickFrom(BOXES);
  const [step, size] = [shuffle(box.slice(0, 3)).map((v) => v * pickFrom([1, -1])), box[3]];
  // 보는 방향과 나란한 선분은 그림에서 한 점처럼 보이므로 위아래를 뒤집는다
  const seen = project(step as Spot);
  if (Math.hypot(seen.x, seen.y) < 0.3 * size) step[2] *= -1;
  const squares = step.map((v) => v * v).join(" + ");
  const A = Array.from({ length: 3 }, () => nonZero(-6, 6));
  const i = randomInt(0, 2);
  const axis = "xyz"[i];
  // 점과 평면이 그림에서 붙어 보이지 않게 거리를 2 이상으로
  if (kind === "foot" && Math.abs(A[i]) === 1) A[i] *= randomInt(2, 6);
  const foot = A.map((v, j) => (j === i ? 0 : v)) as Spot;
  /** 선분 AB를 m : n으로 나누는 점. 위치 관계만 보여 준다 */
  const divided = (m: number, n: number, name: string, labels: [string?, string?] = []) => {
    const at: Spot = [0, (10 * m) / (m + n), (4 * m) / (m + n)];
    return space({ points: [{ at: [0, 0, 0], label: "A" }, { at: [0, 10, 4], label: "B" }, { at, label: name, up: true }], edges: [{ from: [0, 0, 0], to: at, label: labels[0] }, { from: at, to: [0, 10, 4], label: labels[1] }] });
  };
  if (kind === "origin") return ask(id, `좌표공간에서 원점 O와 점 P${pair(step)} 사이의 거리는?`, size, "", ["거리 = √(x² + y² + z²)", `√(${squares}) = √${size * size} = ${size}`], space({ points: [{ at: [0, 0, 0], label: "O" }, { at: step as Spot, label: "P" }], edges: [...boxEdges([0, 0, 0], step as Spot), { from: [0, 0, 0], to: step as Spot, style: "main" }], axes: reach(step as Spot) }));
  if (kind === "distance") return ask(id, `좌표공간에서 두 점 A${pair(A)}, B${pair(A.map((v, j) => v + step[j]))} 사이의 거리는?`, size, "", ["거리 = √(x좌표의 차² + y좌표의 차² + z좌표의 차²)", `√(${squares}) = ${size}`], space({ points: [{ at: [0, 0, 0], label: "A" }, { at: step as Spot, label: "B" }], edges: [...boxEdges([0, 0, 0], step as Spot), { from: [0, 0, 0], to: step as Spot, style: "main" }] }));
  if (kind === "foot") {
    const plane = ["yz평면", "zx평면", "xy평면"][i];
    return ask(id, `좌표공간에서 점 P${pair(A)}${p(A[2], "과/와")} ${plane} 사이의 거리는?`, Math.abs(A[i]), "", [`${plane}은 ${axis}좌표가 0인 평면이에요.`, `거리는 ${axis}좌표의 절댓값이므로 ${Math.abs(A[i])}`], space({ points: [{ at: A as Spot, label: "P" }, { at: foot, label: "H" }], edges: [{ from: A as Spot, to: foot, style: "main" }], plane: coordinatePlane(i, A), axes: reach(A as Spot) }));
  }
  if (kind === "middle") {
    const M = Array.from({ length: 3 }, () => randomInt(-6, 6));
    const B = M.map((v, j) => 2 * v - A[j]);
    return ask(id, `좌표공간에서 두 점 A${pair(A)}, B${pair(B)}의 중점의 ${axis}좌표는?`, M[i], "", [`${axis}좌표끼리 더해 2로 나눠요.`, `(${num(A[i])} + ${paren(B[i])}) ÷ 2 = ${num(M[i])}`], { ...SIGNED, ...divided(1, 1, "M") });
  }
  if (kind === "mirror") {
    const [name, flips] = pickFrom([["xy평면", [1, 1, -1]], ["yz평면", [-1, 1, 1]], ["zx평면", [1, -1, 1]], ["x축", [1, -1, -1]], ["y축", [-1, 1, -1]], ["z축", [-1, -1, 1]]] as [string, number[]][]);
    const Q = A.map((v, j) => v * flips[j]);
    return ask(id, `점 P${pair(A)}${p(A[2], "을/를")} ${name}에 대하여 대칭이동한 점의 좌표를 (a, b, c)라 할 때, a + b + c의 값은?`, Q[0] + Q[1] + Q[2], "", [`${name}에 대한 대칭이동은 ${[..."xyz"].filter((_v, j) => flips[j] < 0).join("좌표, ")}좌표의 부호를 바꿔요.`, `점 ${pair(Q)}이므로 합은 ${num(Q[0] + Q[1] + Q[2])}`], {
      ...SIGNED,
      ...space({ points: [{ at: A as Spot, label: "P" }, { at: Q as Spot, label: "Q" }], edges: [{ from: A as Spot, to: Q as Spot, style: "main" }], plane: name.includes("평면") ? coordinatePlane(flips.indexOf(-1), A) : undefined, axes: reach(A as Spot) }),
    });
  }
  if (kind === "sphere") {
    const r = randomInt(2, 10);
    const ball = space({ points: [{ at: [0, 0, 0], label: "C" }], edges: [{ from: [0, 0, 0], to: [0, 0.8, 0.6], style: "main", label: "r" }], sphere: 1 });
    const parts = A.map((v, j) => `(${"xyz"[j]}${joinTerm(-v)})²`).join(" + ");
    if (Math.random() < 0.5) return ask(id, `구 ${parts} = ${r * r}의 반지름은?`, r, "", ["(x − a)² + (y − b)² + (z − c)² = r²에서 r이 반지름이에요.", `r² = ${r * r}이므로 r = ${r}`], ball);
    return ask(id, `구 ${parts} = ${r * r}의 중심의 ${axis}좌표는?`, A[i], "", ["(x − a)² + (y − b)² + (z − c)² = r²의 중심은 (a, b, c)", `중심은 ${pair(A)}이므로 ${axis}좌표는 ${num(A[i])}`], { ...SIGNED, ...ball });
  }
  if (kind === "centroid") {
    const [B, G] = [Array.from({ length: 3 }, () => nonZero(-6, 6)), Array.from({ length: 3 }, () => randomInt(-3, 3))];
    const C = G.map((v, j) => 3 * v - A[j] - B[j]);
    return ask(id, `세 점 A${pair(A)}, B${pair(B)}, C${pair(C)}${p(C[2], "을/를")} 꼭짓점으로 하는 삼각형의 무게중심의 ${axis}좌표는?`, G[i], "", [`세 점의 ${axis}좌표를 더해 3으로 나눠요.`, `(${num(A[i])} + ${paren(B[i])} + ${paren(C[i])}) ÷ 3 = ${num(G[i])}`], {
      ...SIGNED,
      // 위치 관계만 보여 주는 삼각형과 세 중선
      ...space({ points: [{ at: [0, 4, 6], label: "A" }, { at: [0, 0, 0], label: "B" }, { at: [0, 11, 0], label: "C" }, { at: [0, 5, 2], label: "G", up: true }], edges: [{ from: [0, 4, 6], to: [0, 0, 0] }, { from: [0, 0, 0], to: [0, 11, 0] }, { from: [0, 11, 0], to: [0, 4, 6] }, { from: [0, 4, 6], to: [0, 5.5, 0], style: "dash" }, { from: [0, 0, 0], to: [0, 7.5, 3], style: "dash" }, { from: [0, 11, 0], to: [0, 2, 3], style: "dash" }] }),
    });
  }
  if (kind === "divide") {
    const [m, n] = pickFrom([[1, 2], [2, 1], [3, 1], [1, 3], [2, 3], [3, 2]]);
    const gap = Array.from({ length: 3 }, () => nonZero(-2, 2));
    const B = A.map((v, j) => v + (m + n) * gap[j]);
    const value = A[i] + m * gap[i];
    return ask(id, `두 점 A${pair(A)}, B${pair(B)}에 대하여 선분 AB를 ${m} : ${josa(n, "으로/로")} 내분하는 점의 ${axis}좌표는?`, value, "", [`${axis}좌표 = (${m} × B의 좌표 + ${n} × A의 좌표) ÷ ${m + n}`, `(${m} × ${paren(B[i])} + ${n} × ${paren(A[i])}) ÷ ${m + n} = ${num(value)}`], { ...SIGNED, ...divided(m, n, "P", [String(m), String(n)]) });
  }
  // 삼수선의 정리: PO ⊥ 평면, OH ⊥ 직선 → PH ⊥ 직선
  const [hyp, x, y] = pickFrom(TRIPLE);
  return ask(id, `평면 α 밖의 점 P에서 α에 내린 수선의 발을 O, O에서 α 위의 직선 l에 내린 수선의 발을 H라 해요. PO = ${x}cm, OH = ${y}cm일 때, 점 P와 직선 l 사이의 거리는 몇 cm일까요?`, hyp, "cm", ["삼수선의 정리에서 PH와 직선 l은 수직이므로 구하는 거리는 PH예요.", `PH = √(${x * x} + ${y * y}) = ${hyp}cm`], perpendiculars(x, y));
};

export const HIGH3_GENERATORS: Record<string, Generator> = {
  "repeated-permutation": repeatedPermutation,
  "binomial-theorem": binomialTheorem,
  "conditional-probability": conditionalProbability,
  "random-variable": randomVariable,
  "normal-distribution": normalDistribution,
  "sequence-limit": sequenceLimit,
  "transcendental-derivative": transcendentalDerivative,
  "integration-technique": integrationTechnique,
  conic,
  vector,
  "space-coordinate": spaceCoordinate,
};
