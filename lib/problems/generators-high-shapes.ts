/** 고1~고3 추가 문제 모양: 거꾸로 묻기·조건 바꾸기·생활 문제·다른 공식. 기본 모양(generators-high*.ts)과 섞어 낸다 */
import type { Difficulty, Problem } from "@/types/problem";
import { josa, pickFrom, randomInt, shuffle } from "./utils";
import { coef, joinTerm, linearDisplay, nonZero, num, p, paren } from "./generators-secondary";
import { ask, askFraction, choose, factor, quadratic, SIGNED, TRIPLES } from "./generators-ninth";
import type { Spot } from "@/lib/figure";
import type { Point } from "@/lib/graph";
import { apart, axisDistance, bellTail, between, chordGraph, circleGraph, cuboid, cutPaper, focusTriangle, hyperbola, lineGraph, movedLine, nestedSquares, parallelLines, polyGraph, roads, rootGraph, shadow, slantedBox, slicedBall, tangentGraph, tangentLength } from "./high-figures";
import { centerGraph, parabolaGraph, parallelogram } from "./generators-high3";
import { askPoly, combinations, graph, permutations, point, poly, sub, sup, valueAt } from "./generators-high";
import { byAngles, derive, fractionText, integralText, triangle } from "./generators-high2";

/** levels: 나오는 난이도 (e 쉬움, m 보통, h 어려움) */
export type HighShape = { levels: string; make: (id: string, d: Difficulty) => Problem };
const on = (levels: string, make: HighShape["make"]): HighShape => ({ levels, make });
export const fitsLevel = (s: HighShape, d: Difficulty) => s.levels.includes(d[0]);

const coin = () => Math.random() < 0.5;
const sign = () => pickFrom([1, -1]);
/** 조건이 맞을 때까지 다시 뽑는다 */
function draw<T>(make: () => T, ok: (v: T) => boolean): T {
  let v = make();
  while (!ok(v)) v = make();
  return v;
}
/** x − 3처럼 괄호 없는 일차식 */
const minus = (v: number, name = "x") => `${name}${v ? joinTerm(-v) : ""}`;
/** 소수 계산 오차를 없앤다 */
const round = (v: number) => Math.round(v * 1000) / 1000;
const DECIMAL = { ...SIGNED, allowDecimalInput: true };
const is = (v: number | string) => josa(typeof v === "number" ? num(v) : v, "이에요/예요");
const cm = (v: number) => `${v}cm`;

// ═══ 고1 ═════════════════════════════════════════════════════

const HIGH1: Record<string, HighShape[]> = {
  "poly-remainder": [
    on("em", (id) => {
      const [a, q, r] = [nonZero(-4, 5), nonZero(-6, 6), nonZero(-9, 9)];
      const k = draw(() => nonZero(-4, 5), (v) => v !== a);
      const value = (k - a) * (k + q) + r;
      return ask(id, `다항식 f(x)를 ${minus(a)}${p(a, "으로/로")} 나누었을 때의 몫이 ${minus(-q)}, 나머지가 ${num(r)}일 때, f(${num(k)})의 값은?`, value, "", [`f(x) = ${factor(1, -a)}${factor(1, q)}${joinTerm(r)}`, `x = ${num(k)}${p(k, "을/를")} 넣으면 ${paren(k - a)} × ${paren(k + q)}${joinTerm(r)} = ${num(value)}`], SIGNED);
    }),
    on("mh", (id, d) => {
      const k = randomInt(2, 9);
      if (d === "hard") return ask(id, `x + 1/x = ${k}일 때, x³ + 1/x³의 값은?`, k ** 3 - 3 * k, "", ["x³ + 1/x³ = (x + 1/x)³ − 3(x + 1/x)", `${k}³ − 3 × ${k} = ${k ** 3 - 3 * k}`], SIGNED);
      const t = nonZero(-8, 8);
      if (coin()) return ask(id, `x + 1/x = ${k}일 때, x² + 1/x²의 값은?`, k * k - 2, "", ["x² + 1/x² = (x + 1/x)² − 2", `${k}² − 2 = ${k * k - 2}`], SIGNED);
      return ask(id, `x − y = ${k}, xy = ${num(t)}일 때, x² + y²의 값은?`, k * k + 2 * t, "", ["x² + y² = (x − y)² + 2xy", `${k}² + 2 × ${paren(t)} = ${num(k * k + 2 * t)}`], SIGNED);
    }),
    on("h", (id) => {
      const [m, n, a] = [nonZero(-5, 5), nonZero(-9, 9), nonZero(-4, 4)];
      const b = draw(() => nonZero(-4, 4), (v) => v !== a);
      const [r, s] = [m * a + n, m * b + n];
      return askPoly(id, `다항식 f(x)를 ${minus(a)}${p(a, "으로/로")} 나눈 나머지가 ${num(r)}, ${minus(b)}${p(b, "으로/로")} 나눈 나머지가 ${is(s)}. f(x)를 ${factor(1, -a)}${factor(1, -b)}${p(b, "으로/로")} 나눈 나머지는?`, [m, n], "", [`이차식으로 나눈 나머지를 mx + n으로 놓으면 x = ${num(a)}일 때 ${num(r)}, x = ${num(b)}일 때 ${num(s)}`, `m = ${num(m)}, n = ${num(n)}이므로 나머지는 ${poly([m, n])}`]);
    }),
  ],
  complex: [
    on("e", (id) => {
      const [a, b] = [nonZero(-9, 9), nonZero(-9, 9)];
      return ask(id, `복소수 z = ${num(a)}${joinTerm(b, "i")}와 그 켤레복소수의 합은?`, 2 * a, "", [`켤레복소수는 허수부분의 부호만 바꾼 ${num(a)}${joinTerm(-b, "i")}`, `허수부분은 없어지고 2 × ${paren(a)} = ${num(2 * a)}`], SIGNED);
    }),
    on("m", (id) => {
      const [a, b] = [randomInt(1, 10), randomInt(1, 10)];
      return ask(id, `√(−${a * a}) × √(−${b * b})의 값은?`, -a * b, "", [`√(−${a * a}) = ${coef(a, "i")}, √(−${b * b}) = ${coef(b, "i")}`, `${a} × ${b} × i² = ${num(-a * b)}`], SIGNED);
    }),
    on("mh", (id) => {
      const [c, e] = [randomInt(1, 4), nonZero(-3, 3)];
      const [x, y] = [nonZero(-6, 6), nonZero(-6, 6)];
      const [a, b] = [x * c - y * e, x * e + y * c];
      const top = a === 0 ? coef(b, "i") : `${num(a)}${b ? joinTerm(b, "i") : ""}`;
      const real = coin();
      const size = c * c + e * e;
      return ask(id, `(${top})/(${c}${joinTerm(e, "i")})의 ${real ? "실수부분" : "허수부분"}은?`, real ? x : y, "", [`분모의 켤레복소수 ${c}${joinTerm(-e, "i")}를 분모와 분자에 곱하면 분모는 ${size}`, `${num(x)}${joinTerm(y, "i")}이므로 ${real ? "실수부분" : "허수부분"}은 ${is(real ? x : y)}.`], SIGNED);
    }),
    on("h", (id) => {
      const n = randomInt(10, 99);
      const sums = ["0", "i", "−1 + i", "−1"];
      return choose(id, `i + i² + i³ + … + i${sup(n)}의 값과 같은 것은?`, sums[n % 4], sums, ["i + i² + i³ + i⁴ = i − 1 − i + 1 = 0이므로 네 개씩 묶으면 없어져요.", `${n} = 4 × ${Math.floor(n / 4)} + ${n % 4}이므로 남는 것은 ${sums[n % 4]}`]);
    }),
  ],
  "quadratic-roots": [
    on("em", (id) => {
      const [r, s] = draw(() => [nonZero(-8, 8), nonZero(-8, 8)], ([x, y]) => x + y !== 0);
      return ask(id, `이차방정식 ${quadratic(1, -(r + s), 0)} + k = 0의 한 근이 ${num(r)}일 때, 다른 한 근은?`, s, "", [`두 근의 합은 ${num(r + s)}`, `${num(r + s)} − ${paren(r)} = ${num(s)}`], SIGNED);
    }),
    on("mh", (id, d) => {
      const [b, c] = [nonZero(-9, 9), nonZero(-9, 9)];
      const given = `이차방정식 ${quadratic(1, b, c)} = 0의 두 근을 α, β라 할 때,`;
      const known = `α + β = ${num(-b)}, αβ = ${num(c)}`;
      if (d === "medium") return ask(id, `${given} (α − β)²의 값은?`, b * b - 4 * c, "", [known, `(α − β)² = (α + β)² − 4αβ = ${b * b} − 4 × ${paren(c)} = ${num(b * b - 4 * c)}`], SIGNED);
      const k = nonZero(-5, 5);
      const value = c - b * k + k * k;
      return ask(id, `${given} (α${joinTerm(k)})(β${joinTerm(k)})의 값은?`, value, "", [known, `전개하면 αβ${joinTerm(k, "(α + β)")} + ${k * k} = ${num(c)}${joinTerm(-b * k)} + ${k * k} = ${num(value)}`], SIGNED);
    }),
    on("h", (id) => {
      const [x, y] = [nonZero(-5, 5), nonZero(-5, 5)];
      const askB = coin();
      const value = askB ? x * x + y * y : -2 * x;
      return ask(id, `실수 a, b에 대하여 이차방정식 x² + ax + b = 0의 한 근이 ${num(x)}${joinTerm(y, "i")}일 때, ${askB ? "b" : "a"}의 값은?`, value, "", [`계수가 실수이므로 다른 한 근은 켤레복소수 ${num(x)}${joinTerm(-y, "i")}`, askB ? `b는 두 근의 곱이므로 ${x * x} + ${y * y} = ${value}` : `a = −(두 근의 합) = −${paren(2 * x)} = ${num(value)}`], SIGNED);
    }),
  ],
  "quadratic-inequality": [
    on("e", (id) => {
      const k = randomInt(2, 15);
      const strict = coin();
      const count = 2 * k + (strict ? -1 : 1);
      const mark = strict ? "<" : "≤";
      return ask(id, `이차부등식 x² ${mark} ${josa(k * k, "을/를")} 만족시키는 정수 x는 모두 몇 개일까요?`, count, "개", [`x² − ${k * k} = (x + ${k})(x − ${k})이므로 −${k} ${mark} x ${mark} ${k}`, `0을 빠뜨리지 않고 세면 ${count}개`], polyGraph([1, 0, -k * k], -k, k));
    }),
    on("m", (id) => {
      const u = randomInt(1, 4);
      const v = u + randomInt(1, 5);
      return ask(id, `똑바로 위로 던진 공의 t초 뒤 높이가 (${5 * (u + v)}t − 5t²)m예요. 공의 높이가 ${5 * u * v}m 이상인 시간은 몇 초 동안일까요?`, v - u, "초", [`${5 * (u + v)}t − 5t² ≥ ${5 * u * v}${p(5 * u * v, "을/를")} 정리하면 (t − ${u})(t − ${v}) ≤ 0`, `${u} ≤ t ≤ ${v}이므로 ${v} − ${u} = ${v - u}초`], graph({ curve: { type: "poly", c: [-5, 5 * (u + v), 0] }, x: [-0.12 * (u + v), 1.1 * (u + v)], y: [-0.2 * 5 * u * v, 1.45 * (u + v) ** 2], guides: [{ y: 5 * u * v }], axes: ["t", "높이"] }));
    }),
    on("mh", (id) => {
      const u = nonZero(-7, 5);
      const v = draw(() => u + randomInt(1, 9), (w) => w !== 0 && w !== -u);
      const askA = coin();
      const value = askA ? -(u + v) : u * v;
      return ask(id, `이차부등식 x² + ax + b < 0의 해가 ${num(u)} < x < ${num(v)}일 때, 상수 ${askA ? "a" : "b"}의 값은?`, value, "", [`왼쪽은 ${factor(1, -u)}${factor(1, -v)}${p(v, "으로/로")} 인수분해돼요.`, `전개하면 ${quadratic(1, -(u + v), u * v)}이므로 ${askA ? "a" : "b"} = ${num(value)}`], { ...SIGNED, ...polyGraph([1, -(u + v), u * v], u, v) });
    }),
    on("h", (id) => {
      const u = nonZero(-7, 3);
      const v = draw(() => u + randomInt(4, 10), (w) => w !== 0);
      const k = draw(() => randomInt(u, v - 2), (w) => w !== 0);
      return ask(id, `연립부등식 ${minus(k)} > 0, ${quadratic(1, -(u + v), u * v)} ≤ 0을 만족시키는 정수 x는 모두 몇 개일까요?`, v - k, "개", [`첫째 부등식의 해는 x > ${num(k)}, 둘째 부등식의 해는 ${num(u)} ≤ x ≤ ${num(v)}`, `겹치는 부분은 ${num(k)} < x ≤ ${num(v)}이므로 ${v - k}개`], polyGraph([1, -(u + v), u * v], u, v, { guides: [{ x: k }] }));
    }),
  ],
  permutation: [
    on("e", (id) => {
      const [a, b, c] = [randomInt(2, 7), randomInt(2, 6), randomInt(2, 4)];
      return ask(id, `윗옷 ${a}벌, 바지 ${b}벌, 신발 ${c}켤레 중에서 하나씩 골라 입는 경우의 수는?`, a * b * c, "가지", ["함께 고르는 경우이므로 곱의 법칙을 써요.", `${a} × ${b} × ${c} = ${a * b * c}가지`]);
    }),
    on("m", (id) => {
      const n = randomInt(5, 12);
      if (coin()) return ask(id, `모임에 온 ${n}명이 서로 한 번씩 악수를 할 때, 악수는 모두 몇 번 할까요?`, combinations(n, 2), "번", [`악수 한 번은 ${n}명 중에서 2명을 고르는 것과 같아요.`, `${sub(n)}C₂ = ${n} × ${n - 1} ÷ 2 = ${combinations(n, 2)}번`]);
      return ask(id, `원 위에 서로 다른 점 ${n}개가 있어요. 이 중 세 점을 꼭짓점으로 하는 삼각형은 모두 몇 개일까요?`, combinations(n, 3), "개", ["원 위의 세 점은 한 직선 위에 있지 않으므로 세 점을 고르는 조합이에요.", `${sub(n)}C₃ = ${combinations(n, 3)}개`]);
    }),
    on("mh", (id) => {
      const n = randomInt(5, 15);
      const ordered = coin();
      const value = ordered ? n * (n - 1) : combinations(n, 2);
      return ask(id, `서로 다른 n개에서 2개를 ${ordered ? "골라 한 줄로 나열하는" : "순서 없이 고르는"} 경우의 수가 ${value}가지일 때, n의 값은?`, n, "", [ordered ? `n(n − 1) = ${value}` : `n(n − 1) ÷ 2 = ${value}이므로 n(n − 1) = ${2 * value}`, `이웃한 두 수의 곱 ${n} × ${n - 1}이므로 n = ${n}`]);
    }),
    on("h", (id) => {
      const n = randomInt(4, 9);
      const r = randomInt(3, 4);
      const value = n * permutations(n, r - 1);
      return ask(id, `0부터 ${n}까지의 숫자가 하나씩 적힌 카드 ${n + 1}장 중에서 ${r}장을 뽑아 만들 수 있는 ${r}자리 자연수는 모두 몇 개일까요?`, value, "개", [`맨 앞자리에는 0이 올 수 없으므로 ${n}가지`, `나머지 자리는 남은 ${n}장에서 ${r - 1}장을 나열해요: ${n} × ${permutations(n, r - 1)} = ${value}개`]);
    }),
    on("h", (id) => {
      const [a, b, r] = [randomInt(3, 6), randomInt(3, 6), randomInt(2, 3)];
      const [all, none] = [combinations(a + b, r), combinations(b, r)];
      return ask(id, `1학년 ${a}명과 2학년 ${b}명 중에서 대표 ${r}명을 뽑을 때, 1학년이 적어도 한 명 포함되는 경우의 수는?`, all - none, "가지", [`전체 ${sub(a + b)}C${sub(r)} = ${all}에서 2학년만 뽑는 ${sub(b)}C${sub(r)} = ${none}${p(none, "을/를")} 빼요.`, `${all} − ${none} = ${all - none}가지`]);
    }),
  ],
  matrix: [
    on("e", (id) => {
      const [a, b, c] = [randomInt(1, 5), nonZero(-4, 4), nonZero(-6, 6)];
      const [i, j] = [randomInt(1, 3), randomInt(1, 3)];
      const value = a * i + b * j + c;
      return ask(id, `행렬 A의 (i, j) 성분이 ${coef(a, "i")}${joinTerm(b, "j")}${joinTerm(c)}일 때, A의 (${i}, ${j}) 성분은?`, value, "", [`i는 행, j는 열이므로 i = ${i}, j = ${j}${p(j, "을/를")} 넣어요.`, `${a} × ${i}${b < 0 ? " − " : " + "}${Math.abs(b)} × ${j}${joinTerm(c)} = ${num(value)}`], SIGNED);
    }),
    on("em", (id, d) => matrixProblem(id, d, "solve")),
    on("mh", (id, d) => matrixProblem(id, d, "total")),
    on("h", (id, d) => matrixProblem(id, d, "commute")),
  ],
  "line-equation": [
    on("em", (id) => {
      const [m, n, x] = [nonZero(-4, 4), nonZero(-9, 9), randomInt(-4, 3)];
      const to = x + randomInt(1, 4);
      const [y, end] = [m * x + n, m * to + n];
      return askPoly(id, `두 점 A${point(x, y)}, B${point(to, end)}${p(end, "을/를")} 지나는 직선의 방정식은?\ny = ?`, [m, n], "y = ", [`기울기는 (${num(end)} − ${paren(y)}) ÷ (${num(to)} − ${paren(x)}) = ${num(m)}`, `점 A의 좌표를 넣으면 y = ${poly([m, n])}`], lineGraph([m, n], [["A", x], ["B", to]]));
    }),
    on("mh", (id) => {
      const [m, n, dx, dy] = [nonZero(-4, 4), nonZero(-9, 9), nonZero(-5, 5), nonZero(-6, 6)];
      const moved = [m, n - m * dx + dy];
      return askPoly(id, `직선 y = ${poly([m, n])}${p(n, "을/를")} x축의 방향으로 ${num(dx)}만큼, y축의 방향으로 ${num(dy)}만큼 평행이동한 직선의 방정식은?\ny = ?`, moved, "y = ", [`x 대신 ${minus(dx)}, y 대신 ${minus(dy, "y")}${p(dy, "을/를")} 넣어요.`, `${minus(dy, "y")} = ${m === 1 ? "" : m === -1 ? "−" : num(m)}${factor(1, -dx)}${joinTerm(n)}이므로 y = ${poly(moved)}`], movedLine([m, n], moved[1]));
    }),
    on("m", (id) => {
      const [x, y, m] = [randomInt(-4, 4), randomInt(-5, 5), nonZero(-4, 4)];
      const [s, t] = [randomInt(1, 3), randomInt(4, 7)];
      return ask(id, `세 점 A${point(x, y)}, B${point(x + s, y + m * s)}, C(${num(x + t)}, k)가 한 직선 위에 있을 때, k의 값은?`, y + m * t, "", [`직선 AB의 기울기는 ${num(m)}`, `k = ${num(y)}${joinTerm(m * t)} = ${num(y + m * t)}`], { ...SIGNED, ...lineGraph([m, y - m * x], [["A", x], ["B", x + s], ["C", x + t]]) });
    }),
    on("h", (id) => {
      const [a, b, c] = pickFrom([[3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10]]);
      const gap = randomInt(1, 6);
      const c1 = draw(() => nonZero(-15, 15), (v) => v + gap * c !== 0);
      const c2 = c1 + gap * c;
      const s = sign();
      const line = (k: number) => `${a}x${joinTerm(s * b, "y")}${joinTerm(k)} = 0`;
      return ask(id, `평행한 두 직선 ${line(c1)}과 ${line(c2)} 사이의 거리는?`, gap, "", ["두 직선 ax + by + c = 0과 ax + by + d = 0 사이의 거리는 |c − d| ÷ √(a² + b²)예요.", `${gap * c} ÷ ${c} = ${gap}`], parallelLines(a, s * b, c1, c2));
    }),
  ],
  "circle-equation": [
    on("em", (id, d) => {
      const [dx, dy, r] = pickFrom(TRIPLES.slice(0, 4));
      const [a, b] = [randomInt(-5, 5), randomInt(-5, 5)];
      const [u, v] = shuffle([dx, dy]).map((w) => w * sign());
      const given = `두 점 A${point(a - u, b - v)}, B${point(a + u, b + v)}${p(b + v, "을/를")} 지름의 양 끝으로 하는 원의`;
      const picture = circleGraph(a, b, r, [["A", a - u, b - v], ["B", a + u, b + v]], { segments: [[{ x: a - u, y: b - v }, { x: a + u, y: b + v }]] });
      if (d === "medium") return ask(id, `${given} 반지름의 길이는?`, r, "", [`두 점의 x좌표의 차는 ${2 * Math.abs(u)}, y좌표의 차는 ${2 * Math.abs(v)}이므로 지름은 ${2 * r}`, `${2 * r} ÷ 2 = ${r}`], { ...SIGNED, ...picture });
      const askX = coin();
      return ask(id, `${given} 중심의 ${askX ? "x" : "y"}좌표는?`, askX ? a : b, "", ["원의 중심은 지름의 중점이에요.", `중심은 ${point(a, b)}이므로 ${askX ? "x" : "y"}좌표는 ${is(askX ? a : b)}.`], { ...SIGNED, ...picture });
    }),
    on("mh", (id) => {
      const [x, y, far] = pickFrom(TRIPLES.slice(0, 4));
      const [a, b, r] = [nonZero(-5, 5), nonZero(-5, 5), randomInt(1, far - 1)];
      const P = [a + x * sign(), b + y * sign()];
      const isMax = coin();
      return ask(id, `점 P${point(P[0], P[1])}${p(P[1], "과/와")} 원 ${circle(a, b)} = ${r * r} 위의 점 사이의 거리의 ${isMax ? "최댓값" : "최솟값"}은?`, isMax ? far + r : far - r, "", [`점 P와 원의 중심 ${point(a, b)} 사이의 거리는 √(${x * x} + ${y * y}) = ${far}, 반지름은 ${r}`, `${far} ${isMax ? "+" : "−"} ${r} = ${isMax ? far + r : far - r}`], { ...SIGNED, ...circleGraph(a, b, r, [["P", P[0], P[1]], ["C", a, b]], { segments: [[{ x: P[0], y: P[1] }, { x: a, y: b }]] }) });
    }),
    on("h", (id) => {
      // 중심에서 점까지의 거리 d, 반지름 r, 접선의 길이가 모두 자연수
      const far = pickFrom([25, 25, 5, 10, 13, 15, 17]);
      const legs = [...TRIPLES, [15, 20, 25], [9, 12, 15]].filter((t) => t[2] === far);
      const [[x, y], [r, length]] = [shuffle(pickFrom(legs).slice(0, 2)), shuffle(pickFrom(legs).slice(0, 2))];
      const [a, b] = [nonZero(-5, 5), nonZero(-5, 5)];
      const P = [a + x * sign(), b + y * sign()];
      return ask(id, `점 P${point(P[0], P[1])}에서 원 ${circle(a, b)} = ${r * r}에 그은 접선의 길이는?`, length, "", [`점 P와 원의 중심 ${point(a, b)} 사이의 거리는 ${far}`, `접선은 반지름과 수직이므로 √(${far * far} − ${r * r}) = ${length}`], { ...SIGNED, ...tangentLength(a, b, r, P[0], P[1]) });
    }),
    on("h", (id) => {
      const [far, half, r] = shuffle(TRIPLES.slice(0, 4).flatMap(([x, y, z]) => [[x, y, z], [y, x, z]]))[0];
      const [m, n, c] = pickFrom([[3, 4, 5], [4, 3, 5], [5, 12, 13]]);
      return ask(id, `원 x² + y² = ${r * r}${p(r * r, "과/와")} 직선 ${m}x + ${n}y = ${far * c}${p(far * c, "이/가")} 두 점 A, B에서 만날 때, 선분 AB의 길이는?`, 2 * half, "", [`원의 중심과 직선 사이의 거리는 ${far * c} ÷ ${c} = ${far}`, `선분 AB의 절반은 √(${r * r} − ${far * far}) = ${half}이므로 길이는 ${2 * half}`], { ...SIGNED, ...chordGraph(r, m, n, far * c) });
    }),
  ],
  "set-logic": [
    on("em", (id, d) => {
      const all = randomInt(20, 60);
      if (d === "easy") {
        const a = randomInt(5, all - 5);
        return ask(id, `전체집합 U의 원소가 ${all}개이고 부분집합 A의 원소가 ${a}개일 때, A의 여집합의 원소는 모두 몇 개일까요?`, all - a, "개", ["여집합은 전체집합에서 A의 원소를 뺀 집합이에요.", `${all} − ${a} = ${all - a}개`]);
      }
      const [m, n] = pickFrom([[2, 3], [2, 5], [3, 4], [3, 5], [2, 7], [4, 5]]);
      const [x, y, z] = [m, n, m * n].map((v) => Math.floor(all / v));
      return ask(id, `1부터 ${all}까지의 자연수 중에서 ${m}의 배수이거나 ${n}의 배수인 수는 모두 몇 개일까요?`, x + y - z, "개", [`${m}의 배수는 ${x}개, ${n}의 배수는 ${y}개, 둘 다인 ${m * n}의 배수는 ${z}개`, `${x} + ${y} − ${z} = ${x + y - z}개`]);
    }),
    on("mh", (id) => {
      const k = randomInt(2, 9);
      const [left, right, notLeft, notRight] = pickFrom([[`x = ${k}`, `x² = ${k * k}`, `x ≠ ${k}`, `x² ≠ ${k * k}`], [`x > ${k}`, `x² > ${k * k}`, `x ≤ ${k}`, `x² ≤ ${k * k}`], [`x = ${k}`, `${k}x = ${k * k}`, `x ≠ ${k}`, `${k}x ≠ ${k * k}`]]);
      const contra = coin();
      const [same, back, inverse] = [`${notRight}이면 ${notLeft}이다`, `${right}이면 ${left}이다`, `${notLeft}이면 ${notRight}이다`];
      return choose(id, `명제 "${left}이면 ${right}이다"의 ${contra ? "대우는" : "역은"}?`, contra ? same : back, shuffle([same, back, inverse]), [contra ? "대우는 가정과 결론을 서로 바꾸고 둘 다 부정한 명제예요." : "역은 가정과 결론을 서로 바꾼 명제예요.", `"${contra ? same : back}"를 골라요.`]);
    }),
    on("h", (id) => {
      const list = draw(() => shuffle(Array.from({ length: 15 }, (_, i) => i + 1)).slice(0, randomInt(4, 7)).sort((x, y) => x - y), (v) => v.some((x) => x % 2 === 0) && v.some((x) => x % 2));
      const [n, odd] = [list.length, list.filter((v) => v % 2).length];
      const value = 2 ** n - 2 ** odd;
      return ask(id, `집합 {${list.join(", ")}}의 부분집합 중에서 짝수를 적어도 하나 원소로 갖는 것은 몇 개일까요?`, value, "개", [`전체 부분집합 2${sup(n)} = ${2 ** n}개에서 홀수만으로 만든 부분집합 2${sup(odd)} = ${2 ** odd}개를 빼요.`, `${2 ** n} − ${2 ** odd} = ${value}개`]);
    }),
    on("h", (id) => {
      const [s, t] = [randomInt(1, 4), randomInt(1, 7)];
      const k = pickFrom([1, 2, 3, 5]);
      const [a, b] = [k * s * s, k * t * t];
      const root = k * s * t;
      return ask(id, `x > 0일 때, ${coef(a, "x")} + ${b}/x의 최솟값은?`, 2 * root, "", ["두 양수의 합은 2 × √(두 수의 곱)보다 크거나 같아요.", `2 × √(${a} × ${b}) = 2 × ${root} = ${2 * root}`]);
    }),
  ],
  "function-compose": [
    on("em", (id) => {
      const [a, b, k] = [nonZero(-6, 6), nonZero(-9, 9), draw(() => randomInt(-4, 5), (v) => v !== 0)];
      const value = a * k + b;
      return ask(id, `함수 f(x) = ax${joinTerm(b)}에 대하여 f(${num(k)}) = ${num(value)}일 때, 상수 a의 값은?`, a, "", [`x = ${num(k)}${p(k, "을/를")} 넣으면 ${coef(k, "a")}${joinTerm(b)} = ${num(value)}`, `${coef(k, "a")} = ${num(value - b)}이므로 a = ${num(a)}`], SIGNED);
    }),
    on("mh", (id, d) => {
      const [a, b, k] = [pickFrom([-3, -2, 2, 3]), nonZero(-7, 7), nonZero(-4, 4)];
      const f = (x: number) => a * x + b;
      const values = [f(k), f(f(k)), f(f(f(k)))];
      const three = d === "hard";
      return ask(id, `함수 f(x) = ${linearDisplay(a, b)}에 대하여 (${three ? "f∘f∘f" : "f∘f"})(${num(k)})의 값은?`, values[three ? 2 : 1], "", [`f(${num(k)}) = ${num(values[0])}`, `${[`f(${num(values[0])}) = ${num(values[1])}`, ...(three ? [`f(${num(values[1])}) = ${num(values[2])}`] : [])].join(", ")}`], SIGNED);
    }),
    on("mh", (id) => {
      const [a, b] = [randomInt(2, 7), nonZero(-9, 9)];
      return askPoly(id, `함수 f(x) = (x${joinTerm(b)})/${a}의 역함수 f⁻¹(x)의 식은?`, [a, -b], "", [`y = (x${joinTerm(b)})/${a}에서 x를 y로 나타내면 x = ${a}y${joinTerm(-b)}`, `x와 y를 바꾸면 f⁻¹(x) = ${linearDisplay(a, -b)}`]);
    }),
    on("h", (id) => {
      const [m, n] = [randomInt(2, 4), randomInt(4, 7)];
      const one = coin();
      const value = one ? permutations(n, m) : n ** m;
      return ask(id, `집합 X의 원소는 ${m}개, 집합 Y의 원소는 ${n}개예요. X에서 Y로의 ${one ? "일대일함수" : "함수"}는 모두 몇 개일까요?`, value, "개", [one ? "X의 원소마다 서로 다른 Y의 원소를 하나씩 골라요." : "X의 원소마다 Y의 원소를 하나씩 자유롭게 골라요.", `${one ? Array.from({ length: m }, (_, i) => n - i).join(" × ") : `${n}${sup(m)}`} = ${value}개`]);
    }),
  ],
  "rational-function": [
    on("e", (id) => {
      const [h, n] = [nonZero(-9, 9), randomInt(1, 9)];
      return ask(id, `함수 y = √(${minus(h)})의 그래프와 직선 y = ${n}${p(n, "이/가")} 만나는 점의 x좌표는?`, n * n + h, "", [`√(${minus(h)}) = ${n}이므로 근호 안은 ${n * n}`, `${minus(h)} = ${n * n}이므로 x = ${num(n * n + h)}`], { ...SIGNED, ...rootGraph(1, -h, n * n + h, { guides: [{ y: n }] }) });
    }),
    on("em", (id) => {
      const [h, v, gap, q] = [nonZero(-6, 6), nonZero(-6, 6), nonZero(-4, 4), nonZero(-5, 5)];
      return ask(id, `유리함수 y = ${num(gap * q)}/x의 그래프를 x축의 방향으로 ${num(h)}만큼, y축의 방향으로 ${num(v)}만큼 평행이동한 그래프가 점 (${num(h + gap)}, k)를 지날 때, k의 값은?`, q + v, "", [`옮긴 그래프의 식은 y = ${num(gap * q)}/(${minus(h)})${joinTerm(v)}`, `x = ${num(h + gap)}${p(h + gap, "을/를")} 넣으면 ${num(gap * q)} ÷ ${paren(gap)}${joinTerm(v)} = ${num(q + v)}`], { ...SIGNED, ...hyperbola(gap * q, h, v, h + gap) });
    }),
    on("mh", (id) => {
      const [a, x, y] = [nonZero(-5, 5), nonZero(-4, 6), randomInt(1, 7)];
      const b = y * y - a * x;
      if (b === 0) return ask(id, `무리함수 y = √(ax)의 그래프가 점 (${num(x)}, ${y})${p(y, "을/를")} 지날 때, 상수 a의 값은?`, a, "", [`좌표를 넣고 양쪽을 제곱하면 ${coef(x, "a")} = ${y * y}`, `a = ${num(a)}`], { ...SIGNED, ...rootGraph(a, 0, x) });
      return ask(id, `무리함수 y = √(ax${joinTerm(b)})의 그래프가 점 (${num(x)}, ${y})${p(y, "을/를")} 지날 때, 상수 a의 값은?`, a, "", [`좌표를 넣고 양쪽을 제곱하면 ${coef(x, "a")}${joinTerm(b)} = ${y * y}`, `${coef(x, "a")} = ${num(a * x)}이므로 a = ${num(a)}`], { ...SIGNED, ...rootGraph(a, b, x) });
    }),
    on("h", (id) => {
      const [h, v, gap, q] = draw(() => [nonZero(-6, 6), nonZero(-6, 6), nonZero(-4, 4), nonZero(-5, 5)], (w) => w[2] * w[3] !== w[0] * w[1]);
      const top = linearDisplay(v, gap * q - h * v);
      return ask(id, `함수 f(x) = (${top})/(${minus(h)})에 대하여 f⁻¹(${num(q + v)})의 값은?`, h + gap, "", [`f⁻¹(${num(q + v)}) = k라 하면 f(k) = ${num(q + v)}`, `${top.replace("x", "k")} = ${paren(q + v)}(${minus(h, "k")})${p(h, "을/를")} 풀면 k = ${num(h + gap)}`], { ...SIGNED, ...hyperbola(gap * q, h, v) });
    }),
  ],
};

/** (x − a)² + (y − b)² (a, b는 0이 아닌 수) */
function circle(a: number, b: number) {
  return `(${minus(a)})² + (${minus(b, "y")})²`;
}

function matrixProblem(id: string, d: Difficulty, kind: "solve" | "total" | "commute"): Problem {
  const fill = () => [0, 1].map(() => [0, 1].map(() => randomInt(d === "easy" ? -3 : -4, 6)));
  const [A, B] = [fill(), fill()];
  const [i, j] = [randomInt(0, 1), randomInt(0, 1)];
  const extra = { ...SIGNED, visual: { kind: "matrix" as const, items: [{ name: "A", rows: A }, { name: "B", rows: B }] } };
  if (kind === "solve") {
    const k = d === "easy" ? 1 : randomInt(2, 3);
    const value = B[i][j] - k * A[i][j];
    return ask(id, `두 행렬 A, B에 대하여 ${k === 1 ? "" : k}A + X = B일 때, 행렬 X의 (${i + 1}, ${j + 1}) 성분은?`, value, "", [`X = B − ${k === 1 ? "" : k}A`, `${num(B[i][j])} − ${k === 1 ? "" : `${k} × `}${paren(A[i][j])} = ${num(value)}`], extra);
  }
  const product = (M: number[][], N: number[][]) => M.map((row) => [0, 1].map((c) => row[0] * N[0][c] + row[1] * N[1][c]));
  const AB = product(A, B);
  if (kind === "total") {
    const all = AB.flat();
    return ask(id, "두 행렬 A, B에 대하여 행렬 AB의 모든 성분의 합은?", all.reduce((x, y) => x + y, 0), "", [`AB의 1행은 ${AB[0].map(num).join(", ")}, 2행은 ${AB[1].map(num).join(", ")}`, `${all.map((v) => paren(v)).join(" + ")} = ${num(all.reduce((x, y) => x + y, 0))}`], extra);
  }
  const BA = product(B, A);
  const value = AB[i][j] - BA[i][j];
  return ask(id, `두 행렬 A, B에 대하여 AB − BA의 (${i + 1}, ${j + 1}) 성분은?`, value, "", [`AB의 성분은 ${num(AB[i][j])}, BA의 성분은 ${is(BA[i][j])}.`, `${num(AB[i][j])} − ${paren(BA[i][j])} = ${num(value)}`], extra);
}

// ═══ 고2 ═════════════════════════════════════════════════════

/** 상용로그의 어림값 */
const LOG10: Record<number, number> = { 2: 0.301, 3: 0.477 };
/** [세 변, 넓이]가 모두 자연수인 삼각형 */
const HERON = [[13, 14, 15, 84], [5, 5, 6, 12], [5, 5, 8, 12], [10, 13, 13, 60], [9, 10, 17, 36], [7, 15, 20, 42], [10, 17, 21, 84], [13, 13, 24, 60], [4, 13, 15, 24]];
/** 0°부터 360°까지에서 사인·코사인 값이 정해진 각 */
const WAVE_VALUES: [string, number][] = [["1/2", 0.5], ["√2/2", Math.SQRT1_2], ["√3/2", Math.sqrt(3) / 2], ["−1/2", -0.5], ["−√2/2", -Math.SQRT1_2], ["−√3/2", -Math.sqrt(3) / 2]];

const HIGH2: Record<string, HighShape[]> = {
  "exponent-root": [
    on("e", (id) => {
      const a = pickFrom([2, 3, 5, 10]);
      const [x, y] = [randomInt(2, 7), randomInt(2, 6)];
      const z = draw(() => randomInt(2, x + y), (v) => x + y - v <= (a === 2 ? 6 : 3));
      const n = x + y - z;
      return ask(id, `${a}${sup(x)} × ${a}${sup(y)} ÷ ${a}${sup(z)}의 값은?`, a ** n, "", [`밑이 같으면 곱셈은 지수를 더하고 나눗셈은 빼요: ${x} + ${y} − ${z} = ${n}`, `${a}${sup(n)} = ${a ** n}`]);
    }),
    on("em", (id) => {
      const k = randomInt(3, 5);
      const times = randomInt(1, 3);
      const a = randomInt(2, times === 3 ? 6 : 10);
      return ask(id, `(${{ 3: "³√", 4: "⁴√", 5: "⁵√" }[k]}${a})${sup(k * times)}의 값은?`, a ** times, "", [`${a}의 1/${k}제곱을 ${k * times}제곱하는 것과 같아요.`, `1/${k} × ${k * times} = ${times}이므로 답은 ${times === 1 ? "" : `${a}${sup(times)} = `}${a ** times}`]);
    }),
    on("mh", (id) => {
      const a = pickFrom([2, 3, 5]);
      const [m, k] = [randomInt(2, a === 2 ? 4 : 3), randomInt(2, 7)];
      const less = coin();
      if (less) return askFraction(id, `${a}ˣ = ${k}일 때, (1/${a ** m})ˣ의 값은?`, 1, k ** m, [`1/${a ** m} = ${a}⁻${sup(m)}이므로 (1/${a ** m})ˣ = (${a}ˣ)⁻${sup(m)}`, `${k}⁻${sup(m)} = 1/${k ** m}`]);
      return ask(id, `${a}ˣ = ${k}일 때, ${a ** m}ˣ의 값은?`, k ** m, "", [`${a ** m} = ${a}${sup(m)}이므로 ${a ** m}ˣ = (${a}ˣ)${sup(m)}`, `${k}${sup(m)} = ${k ** m}`]);
    }),
    on("h", (id) => {
      const k = randomInt(3, 12);
      return ask(id, `a > 0이고 √a + 1/√a = ${k}일 때, a + 1/a의 값은?`, k * k - 2, "", ["양쪽을 제곱하면 a + 2 + 1/a", `${k * k} − 2 = ${k * k - 2}`]);
    }),
  ],
  logarithm: [
    on("e", (id) => {
      const a = randomInt(2, 10);
      const n = randomInt(a === 10 ? 1 : 2, a <= 3 ? 5 : 3);
      return ask(id, `log${sub(a)} x = ${n}일 때, x의 값은?`, a ** n, "", [`로그의 정의에서 x = ${a}${sup(n)}`, `${a}${sup(n)} = ${a ** n}`], SIGNED);
    }),
    on("mh", (id) => {
      const [x, y] = draw(() => [randomInt(0, 4), randomInt(0, 3)], ([u, v]) => u + v >= 2 && u > 0 && v > 0);
      const value = round(x * LOG10[2] + y * LOG10[3]);
      const inside = 2 ** x * 3 ** y;
      return ask(id, `log₁₀ 2 = 0.301, log₁₀ 3 = 0.477로 계산할 때, log₁₀ ${inside}의 값은?`, value, "", [`${inside} = ${[...Array(x).fill(2), ...Array(y).fill(3)].join(" × ")}`, `${x} × 0.301 + ${y} × 0.477 = ${value}`], DECIMAL);
    }),
    on("h", (id) => {
      // 어림값으로 구해도 자릿수가 틀리지 않는 지수만
      const a = pickFrom([2, 3] as const);
      const n = draw(() => randomInt(10, 60), (v) => Math.abs(((v * LOG10[a]) % 1) - 0.5) < 0.45);
      const size = round(n * LOG10[a]);
      return ask(id, `${a}${sup(n)}은 몇 자리 자연수일까요? (log₁₀ ${a} = ${LOG10[a]}로 계산해요)`, Math.floor(size) + 1, "자리", [`log₁₀ ${a}${sup(n)} = ${n} × ${LOG10[a]} = ${size}`, `정수 부분이 ${Math.floor(size)}이므로 ${Math.floor(size) + 1}자리 수예요.`], SIGNED);
    }),
  ],
  "exp-log-equation": [
    on("e", (id) => {
      const [times, n, start] = [randomInt(2, 4), randomInt(2, 5), 10 * randomInt(1, 9)];
      return ask(id, `세균이 1시간마다 ${times}배로 늘어나요. 지금 ${start}마리인 세균이 ${start * times ** n}마리가 되는 것은 몇 시간 뒤일까요?`, n, "시간", [`x시간 뒤에는 ${start} × ${times}ˣ마리이므로 ${times}ˣ = ${times ** n}`, `${times ** n} = ${times}${sup(n)}이므로 x = ${n}`]);
    }),
    on("em", (id) => {
      const [a, h, k] = [randomInt(2, 5), nonZero(-9, 9), nonZero(-9, 9)];
      if (coin()) return ask(id, `함수 y = ${a}ˣ${h > 0 ? "⁻" : "⁺"}${sup(Math.abs(h))}${joinTerm(k)}의 그래프의 점근선은 y = a예요. a의 값은?`, k, "", [`${a}ˣ${h > 0 ? "⁻" : "⁺"}${sup(Math.abs(h))} 부분은 0보다 크고 0에 한없이 가까워져요.`, `점근선은 y = ${num(k)}`], { ...SIGNED, ...graph({ curve: { type: "exp", base: a, shift: -h, up: k }, x: [h - 5, h + 2], y: [Math.min(0, k) - 3, Math.max(0, k) + 9], guides: [{ y: k, label: "y = a" }] }) });
      return ask(id, `함수 y = log${sub(a)} (${minus(h)})${joinTerm(k)}의 그래프의 점근선은 x = a예요. a의 값은?`, h, "", ["진수가 0에 한없이 가까워지는 곳이 점근선이에요.", `${minus(h)} = 0에서 x = ${num(h)}`], { ...SIGNED, ...graph({ curve: { type: "log", base: a, shift: -h, up: k }, x: [Math.min(0, h) - 3, Math.max(0, h) + 9], y: [Math.min(0, k) - 4, Math.max(0, k) + 4], guides: [{ x: h, label: "x = a" }] }) });
    }),
    on("mh", (id) => {
      const a = randomInt(2, 4);
      const [from, k] = [randomInt(-1, 1), nonZero(-9, 9)];
      const to = from + randomInt(2, 3);
      const isMax = from < 0 || coin();
      const x = isMax ? to : from;
      const value = a ** (x + 1) + k;
      return ask(id, `${num(from)} ≤ x ≤ ${num(to)}에서 함수 y = ${a}ˣ⁺¹${joinTerm(k)}의 ${isMax ? "최댓값" : "최솟값"}은?`, value, "", ["밑이 1보다 크므로 x가 커질수록 함숫값도 커져요.", `x = ${num(x)}일 때 ${a ** (x + 1)}${joinTerm(k)} = ${num(value)}`], { ...SIGNED, ...graph({ curve: { type: "exp", base: a, shift: 1, up: k }, x: [from - 1, to + 0.3], guides: [{ x: from }, { x: to }] }) });
    }),
    on("h", (id) => {
      const a = randomInt(2, 5);
      const [n, s] = [randomInt(2, a === 2 ? 6 : 3), nonZero(-5, 5)];
      return ask(id, `부등식 (1/${a})ˣ${s > 0 ? "⁺" : "⁻"}${sup(Math.abs(s))} > 1/${a ** n}${p(1, "을/를")} 만족시키는 정수 x의 최댓값은?`, n - s - 1, "", [`1/${a ** n} = (1/${a})${sup(n)}이고 밑이 1보다 작으므로 부등호의 방향이 바뀌어 x${joinTerm(s)} < ${n}`, `x < ${num(n - s)}이므로 가장 큰 정수는 ${is(n - s - 1)}.`], { ...SIGNED, ...graph({ curve: { type: "exp", base: 1 / a, shift: s }, x: [n - s - 1.3, n - s + 4], y: [-0.25 / a ** n, 2.6 / a ** n], guides: [{ y: 1 / a ** n }] }) });
    }),
  ],
  "trig-function": [
    on("e", (id) => {
      const angle = draw(() => 10 * randomInt(1, 108), (v) => v % 90 !== 0);
      const rest = angle % 360;
      const q = Math.floor(rest / 90) + 1;
      return ask(id, `${angle}°는 제몇 사분면의 각일까요? (수만 써요)`, q, "", [angle > 360 ? `${angle}° = 360° × ${Math.floor(angle / 360)} + ${rest}°` : `한 바퀴 360°보다 작으므로 ${angle}°를 그대로 봐요.`, `${rest}°는 ${(q - 1) * 90}°와 ${q * 90}° 사이이므로 제${q}사분면의 각이에요.`]);
    }),
    on("mh", (id) => {
      const [base, size] = pickFrom([[30, "√3/3"], [45, "1"], [60, "√3"]] as [number, string][]);
      const q = randomInt(2, 4);
      const angle = [0, 0, 180 - base, 180 + base, 360 - base][q];
      const other = size === "√3" ? "√3/3" : "√3";
      const answer = `${q === 3 ? "" : "−"}${size}`;
      return choose(id, `tan ${angle}°의 값은?`, answer, [size, `−${size}`, other, `−${other}`], [`${angle}°는 제${q}사분면의 각이고 tan ${base}° = ${size}`, `제${q}사분면에서 tan의 부호는 ${q === 3 ? "+" : "−"}이므로 ${answer}`]);
    }),
    on("mh", (id) => {
      const fn = pickFrom(["sin", "cos"] as const);
      const [text, value] = pickFrom(WAVE_VALUES);
      const first = Math.round(((fn === "sin" ? Math.asin(value) : Math.acos(value)) * 180) / Math.PI);
      const found = (fn === "sin" ? [(first + 360) % 360, 180 - first] : [first, 360 - first]).sort((x, y) => x - y);
      const small = coin();
      return ask(id, `0° ≤ x < 360°일 때, 방정식 ${fn} x = ${text}의 해 중에서 가장 ${small ? "작은" : "큰"} 것은 몇 도일까요?`, found[small ? 0 : 1], "°", [`${fn} 값의 크기가 ${text.replace("−", "")}인 기준각을 찾고 부호가 맞는 사분면을 골라요.`, `해는 ${found[0]}°, ${found[1]}°이므로 가장 ${small ? "작은" : "큰"} 것은 ${found[small ? 0 : 1]}°`], graph({ curve: { type: "wave", fn, a: 1, b: 1, c: 0 }, x: [-0.3, 2 * Math.PI + 0.3], y: [-1.3, 1.3], guides: [{ y: value }] }));
    }),
    on("h", (id) => {
      const [a, b] = pickFrom([[5, 4], [4, 3], [6, 5], [7, 5], [7, 6], [8, 7], [9, 7], [9, 8], [10, 9], [11, 8]]);
      return askFraction(id, `sin θ + cos θ = ${a}/${b}일 때, sin θ cos θ의 값은?`, a * a - b * b, 2 * b * b, ["양쪽을 제곱하면 1 + 2 sin θ cos θ", `(${a * a}/${b * b} − 1) ÷ 2 = ${fractionText(a * a - b * b, 2 * b * b)}`]);
    }),
  ],
  "sine-cosine-law": [
    on("e", (id) => {
      const [A, R] = [pickFrom([30, 90, 150]), randomInt(2, 20)];
      const value = A === 90 ? 2 * R : R;
      return ask(id, `삼각형 ABC의 외접원의 반지름이 ${R}cm이고 A = ${A}°일 때, a는 몇 cm일까요?`, value, "cm", ["사인법칙: a = 2R sin A", `2 × ${R} × ${A === 90 ? "1" : "1/2"} = ${cm(value)}`], byAngles(A, (180 - A) * 0.4, value, { labels: { A: `${A}°`, a: "?" }, circle: true }));
    }),
    on("em", (id) => {
      // 한 변이 너무 짧으면 그림에서 길이와 각의 글자가 붙는다
      const [x, y] = draw(() => [randomInt(2, 15), 2 * randomInt(1, 8)], ([p, q]) => Math.max(p, q) <= 2.5 * Math.min(p, q));
      const A = pickFrom([30, 150]);
      return ask(id, `이웃한 두 변이 ${x}cm, ${y}cm이고 그 끼인각이 ${A}°인 평행사변형의 넓이는 몇 cm²일까요?`, (x * y) / 2, "cm²", ["평행사변형의 넓이 = 두 변의 곱 × sin(끼인각)", `${x} × ${y} × 1/2 = ${(x * y) / 2}cm²`], slantedBox(x, y, A));
    }),
    on("m", (id) => {
      const [a, b, c] = pickFrom([[2, 3, 4], [3, 4, 5], [4, 5, 6], [3, 5, 7], [5, 6, 7], [2, 4, 5], [5, 7, 8]]);
      const times = randomInt(2, 9);
      const i = randomInt(0, 2);
      const value = [a, b, c][i] * times;
      return ask(id, `삼각형 ABC에서 sin A : sin B : sin C = ${a} : ${b} : ${c}이고 둘레가 ${(a + b + c) * times}cm일 때, ${"abc"[i]}는 몇 cm일까요?`, value, "cm", ["사인법칙에서 세 변의 비는 사인 값의 비와 같아요.", `${(a + b + c) * times} × ${[a, b, c][i]}/${a + b + c} = ${cm(value)}`], triangle({ a, b, c, labels: { ["abc"[i]]: "?" } }));
    }),
    on("h", (id) => {
      const times = randomInt(1, 2);
      const [a, b, c, area] = pickFrom(HERON);
      const [x, y, z] = shuffle([a, b, c]).map((v) => v * times);
      const s = (x + y + z) / 2;
      const S = area * times * times;
      return ask(id, `세 변의 길이가 ${x}cm, ${y}cm, ${z}cm인 삼각형의 넓이는 몇 cm²일까요?`, S, "cm²", [`둘레의 절반은 s = ${s}이고, 헤론의 공식은 넓이 = √(s(s − a)(s − b)(s − c))예요.`, `√(${s} × ${s - x} × ${s - y} × ${s - z}) = ${S}cm²`], triangle({ a: x, b: y, c: z, labels: { a: cm(x), b: cm(y), c: cm(z) } }));
    }),
  ],
  sequence: [
    on("e", (id) => {
      const [first, gap, n] = [nonZero(-9, 12), pickFrom([-5, -4, -3, -2, 2, 3, 4, 5]), randomInt(5, 20)];
      const value = first + (n - 1) * gap;
      return ask(id, `첫째항이 ${num(first)}, 공차가 ${num(gap)}인 등차수열에서 ${josa(num(value), "은/는")} 제n항이에요. n의 값은?`, n, "", [`${num(first)} + (n − 1) × ${paren(gap)} = ${num(value)}`, `n − 1 = ${n - 1}이므로 n = ${n}`], SIGNED);
    }),
    on("m", (id) => {
      const [u, s, t] = draw(() => [randomInt(1, 4), randomInt(1, 6), randomInt(1, 6)], ([, x, y]) => x !== y);
      const [a, b] = [u * s * s, u * t * t];
      return ask(id, `세 양수 ${a}, x, ${josa(b, "이/가")} 이 순서대로 등비수열을 이룰 때, x의 값은?`, u * s * t, "", [`등비중항이므로 x² = ${a} × ${b} = ${a * b}`, `x는 양수이므로 x = ${u * s * t}`], SIGNED);
    }),
    on("mh", (id) => {
      const gap = randomInt(2, 7);
      const first = draw(() => randomInt(15, 90), (v) => v % gap !== 0);
      const n = Math.ceil(first / gap) + 1;
      return ask(id, `첫째항이 ${first}, 공차가 ${num(-gap)}인 등차수열에서 처음으로 음수가 되는 항은 제n항이에요. n의 값은?`, n, "", [`${first} − ${gap}(n − 1) < 0이 되는 가장 작은 n을 찾아요.`, `제${n - 1}항은 ${first - gap * (n - 2)}, 제${n}항은 ${num(first - gap * (n - 1))}이므로 n = ${n}`], SIGNED);
    }),
    on("h", (id) => {
      const [a, b, k] = [randomInt(1, 5), nonZero(-8, 8), randomInt(3, 15)];
      const S = (n: number) => a * n * n + b * n;
      return ask(id, `첫째항부터 제n항까지의 합이 ${quadratic(a, b, 0).replaceAll("x", "n")}인 수열의 제${k}항은?`, S(k) - S(k - 1), "", [`제${k}항 = (제${k}항까지의 합) − (제${k - 1}항까지의 합)`, `${num(S(k))} − ${paren(S(k - 1))} = ${num(S(k) - S(k - 1))}`], SIGNED);
    }),
  ],
  sigma: [
    on("em", (id, d) => {
      const power = d === "easy" ? randomInt(1, 2) : randomInt(2, 3);
      const n = randomInt(power === 1 ? 10 : 5, [0, 40, 12, 8][power]);
      const e = power === 1 ? "" : sup(power);
      const ones = (n * (n + 1)) / 2;
      const value = [0, ones, (ones * (2 * n + 1)) / 3, ones * ones][power];
      const rule = ["", `${n} × ${n + 1} ÷ 2`, `${n} × ${n + 1} × ${2 * n + 1} ÷ 6`, `(${n} × ${n + 1} ÷ 2)²`][power];
      return ask(id, `1${e} + 2${e} + 3${e} + … + ${n}${e}의 값은?`, value, "", [["", "1부터 n까지의 합은 n(n + 1) ÷ 2", "제곱의 합은 n(n + 1)(2n + 1) ÷ 6", "세제곱의 합은 1부터 n까지의 합의 제곱"][power], `${rule} = ${value}`], SIGNED);
    }),
    on("m", (id) => {
      const [n, S, m, c] = [randomInt(5, 20), nonZero(-20, 40), randomInt(2, 5), nonZero(-6, 6)];
      const value = m * S + c * n;
      return ask(id, `∑ aₖ = ${num(S)}일 때, ∑ (${m}aₖ${joinTerm(c)})의 값은? (모두 k = 1부터 ${n}까지)`, value, "", [`상수 ${num(c)}${p(c, "은/는")} ${n}번 더해지므로 ${num(c * n)}`, `${m} × ${paren(S)}${joinTerm(c * n)} = ${num(value)}`], SIGNED);
    }),
    on("mh", (id) => {
      const [first, c, k] = [nonZero(-5, 9), randomInt(1, 5), randomInt(5, 10)];
      const added = (c * k * (k - 1)) / 2;
      return ask(id, `a₁ = ${num(first)}, aₙ₊₁ = aₙ + ${coef(c, "n")}으로 정의된 수열에서 a${sub(k)}의 값은?`, first + added, "", [`n = 1부터 ${k - 1}까지 차례로 더하면 a${sub(k)} = a₁ + ${c === 1 ? "" : `${c} × `}(1 + 2 + … + ${k - 1})`, `${num(first)} + ${added} = ${num(first + added)}`], SIGNED);
    }),
    on("h", (id) => {
      const m = randomInt(3, 10);
      return ask(id, `∑ 1/(√(k + 1) + √k)의 값은? (k = 1부터 ${m * m - 1}까지)`, m - 1, "", ["분모를 유리화하면 √(k + 1) − √k이므로 가운데가 모두 없어져요.", `√${m * m} − √1 = ${m - 1}`], SIGNED);
    }),
  ],
  "function-limit": [
    on("em", (id) => {
      const [f, g, m, n, x] = [nonZero(-6, 6), nonZero(-6, 6), randomInt(2, 4), nonZero(-3, 3), randomInt(1, 5)];
      const multiply = coin();
      const value = multiply ? f * g : m * f + n * g;
      return ask(id, `x가 ${x}에 한없이 가까워질 때, f(x)의 극한값은 ${num(f)}, g(x)의 극한값은 ${is(g)}. 이때 ${multiply ? "f(x)g(x)" : `${m}f(x)${joinTerm(n, "g(x)")}`}의 극한값은?`, value, "", ["극한값이 있는 두 함수는 극한값끼리 계산할 수 있어요.", multiply ? `${num(f)} × ${paren(g)} = ${num(value)}` : `${m} × ${paren(f)}${n < 0 ? " − " : " + "}${Math.abs(n)} × ${paren(g)} = ${num(value)}`], SIGNED);
    }),
    on("em", (id) => {
      const [x, a, b, c, e] = [nonZero(-4, 4), nonZero(-4, 4), nonZero(-7, 7), nonZero(-4, 4), nonZero(-7, 7)];
      const left = coin();
      const [m, n] = left ? [a, b] : [c, e];
      return ask(id, `함수 f(x)는 x < ${num(x)}일 때 ${linearDisplay(a, b)}, x ≥ ${num(x)}일 때 ${linearDisplay(c, e)}${p(e, "이에요/예요")}. x가 ${num(x)}보다 ${left ? "작은" : "큰"} 쪽에서 ${num(x)}에 한없이 가까워질 때, f(x)의 극한값은?`, m * x + n, "", [`x가 ${num(x)}보다 ${left ? "작으면" : "크면"} f(x) = ${linearDisplay(m, n)}`, `${num(m)} × ${paren(x)}${joinTerm(n)} = ${num(m * x + n)}`], SIGNED);
    }),
    on("mh", (id) => {
      const [x, a, b, c] = [nonZero(-4, 4), nonZero(-4, 4), nonZero(-7, 7), nonZero(-5, 5)];
      const value = x * x + a * x + b - c * x;
      return ask(id, `함수 f(x)는 x < ${num(x)}일 때 ${quadratic(1, a, b)}, x ≥ ${num(x)}일 때 ${coef(c, "x")} + k예요. f(x)가 모든 실수 x에서 연속일 때, 상수 k의 값은?`, value, "", [`x = ${num(x)}에서 두 식의 값이 같아야 해요.`, `${num(x * x + a * x + b)} = ${num(c * x)} + k이므로 k = ${num(value)}`], SIGNED);
    }),
    on("h", (id) => {
      const [r, a] = [randomInt(2, 9), nonZero(-8, 8)];
      const inside = minus(a - r * r);
      const flip = coin();
      const [root, line] = [`(√(${inside}) − ${r})`, `(${minus(a)})`];
      if (a === r * r) return ask(id, `x가 ${a}에 한없이 가까워질 때, (x − ${a})/(√x − ${r})의 극한값은?`, 2 * r, "", [`x − ${a} = (√x − ${r})(√x + ${r})`, `약분하면 √${a} + ${r} = ${2 * r}`], SIGNED);
      if (flip) return ask(id, `x가 ${num(a)}에 한없이 가까워질 때, ${line}/${root}의 극한값은?`, 2 * r, "", [`분모를 유리화하면 √(${inside}) + ${r}${p(r, "으로/로")} 약분돼요.`, `x = ${num(a)}${p(a, "을/를")} 넣으면 ${r} + ${r} = ${2 * r}`], SIGNED);
      return askFraction(id, `x가 ${num(a)}에 한없이 가까워질 때, ${root}/${line}의 극한값은?`, 1, 2 * r, [`분자를 유리화하면 1/(√(${inside}) + ${r})${p(r, "으로/로")} 약분돼요.`, `x = ${num(a)}${p(a, "을/를")} 넣으면 1/${2 * r}`]);
    }),
  ],
  derivative: [
    on("em", (id) => {
      const [a, c, x] = [nonZero(-8, 8), nonZero(-9, 9), nonZero(-4, 4)];
      const k = randomInt(1, 3);
      const slope = 2 * k * x + a;
      return ask(id, `함수 f(x) = ${coef(k, "x²")} + ax${joinTerm(c)}에 대하여 f′(${num(x)}) = ${num(slope)}일 때, 상수 a의 값은?`, a, "", [`f′(x) = ${2 * k}x + a`, `${num(2 * k * x)} + a = ${num(slope)}이므로 a = ${num(a)}`], SIGNED);
    }),
    on("mh", (id) => {
      const k = nonZero(-3, 3);
      const [b, c] = [nonZero(-9, 9), nonZero(-9, 9)];
      const x = nonZero(-4, 4);
      const slope = 2 * k * x + b;
      return ask(id, `곡선 y = ${quadratic(k, b, c)}에 접하고 기울기가 ${num(slope)}인 직선이 있어요. 접점의 x좌표는?`, x, "", [`y′ = ${linearDisplay(2 * k, b)}`, `${linearDisplay(2 * k, b)} = ${num(slope)}${p(slope, "을/를")} 풀면 x = ${num(x)}`], { ...SIGNED, ...tangentGraph([k, b, c], x, slope) });
    }),
    on("h", (id) => {
      const f = [nonZero(-2, 2), nonZero(-4, 4), nonZero(-7, 7), nonZero(-9, 9)];
      const [x, m] = [nonZero(-3, 3), pickFrom([-3, -2, 2, 3, 4, 5])];
      const slope = valueAt(derive(f), x);
      return ask(id, `함수 f(x) = ${poly(f)}에 대하여 h가 0에 한없이 가까워질 때, (f(${num(x)}${joinTerm(m, "h")}) − f(${num(x)}))/h의 극한값은?`, m * slope, "", [`분모를 ${num(m)}h로 맞추면 극한값은 ${num(m)} × f′(${num(x)})`, `f′(x) = ${poly(derive(f))}이므로 ${num(m)} × ${paren(slope)} = ${num(m * slope)}`], SIGNED);
    }),
  ],
  "derivative-use": [
    on("e", (id) => {
      const [m, k, c] = [randomInt(1, 4), randomInt(1, 9), nonZero(-9, 9)];
      return ask(id, `수직선 위를 움직이는 점 P의 시각 t에서의 위치가 x = ${poly([m, -2 * m * k, c], "t")}${p(c, "이에요/예요")}. 점 P가 운동 방향을 바꾸는 시각은 t = k예요. k의 값은?`, k, "", [`속도는 위치를 미분한 ${poly([2 * m, -2 * m * k], "t")}`, `속도의 부호가 바뀌는 때는 속도가 0인 t = ${k}`], SIGNED);
    }),
    on("m", (id) => {
      const u = randomInt(-4, 2);
      const v = u + 2 * randomInt(1, 3);
      const askA = u + v !== 0 && coin();
      const value = askA ? (-3 * (u + v)) / 2 : 3 * u * v;
      return ask(id, `함수 f(x) = x³ + ax² + bx가 x = ${num(u)}, x = ${num(v)}에서 극값을 가질 때, 상수 ${askA ? "a" : "b"}의 값은?`, value, "", [`f′(x) = 3x² + 2ax + b = 0의 두 근이 ${num(u)}, ${is(v)}.`, askA ? `두 근의 합에서 −2a/3 = ${num(u + v)}이므로 a = ${num(value)}` : `두 근의 곱에서 b/3 = ${num(u * v)}이므로 b = ${num(value)}`], { ...SIGNED, ...polyGraph([1, (-3 * (u + v)) / 2, 3 * u * v, 0], u, v, { guides: [{ x: u }, { x: v }] }) });
    }),
    on("mh", (id) => {
      const k = randomInt(1, 8);
      const volume = coin();
      const value = volume ? 16 * k ** 3 : k;
      return ask(id, `한 변이 ${6 * k}cm인 정사각형 종이의 네 귀퉁이에서 같은 크기의 정사각형을 잘라 내고 접어 뚜껑 없는 상자를 만들어요. ${volume ? "상자의 부피의 최댓값은 몇 cm³일까요?" : "부피가 최대일 때, 잘라 낸 정사각형의 한 변은 몇 cm일까요?"}`, value, volume ? "cm³" : "cm", [`잘라 낸 한 변을 xcm라 하면 부피는 V = x(${6 * k} − 2x)², 0 < x < ${3 * k}`, `V′ = 0에서 x = ${k}일 때 최대이고, ${volume ? `부피는 ${k} × ${4 * k}² = ${value}cm³` : `한 변은 ${cm(k)}`}`], cutPaper(6 * k));
    }),
    on("h", (id) => {
      const [h, c] = [nonZero(-5, 5), nonZero(-9, 9)];
      return ask(id, `함수 f(x) = x³${joinTerm(3 * h, "x²")} + kx${joinTerm(c)}${p(c, "이/가")} 실수 전체에서 증가할 때, 실수 k의 최솟값은?`, 3 * h * h, "", [`f′(x) = 3x²${joinTerm(6 * h, "x")} + k가 항상 0 이상이어야 해요.`, `판별식에서 ${36 * h * h} − 12k ≤ 0이므로 k ≥ ${3 * h * h}`], SIGNED);
    }),
  ],
  integral: [
    on("em", (id) => {
      const [a, b, k] = [nonZero(-9, 12), nonZero(-9, 12), randomInt(2, 4)];
      const [m, n] = [randomInt(1, 4), randomInt(5, 9)];
      return ask(id, `함수 f(x)의 정적분이 x = 0부터 ${m}까지는 ${num(a)}, x = ${m}부터 ${n}까지는 ${is(b)}. ${integralText(`${k}f(x)`, 0, n)}`, k * (a + b), "", [`구간을 이으면 x = 0부터 ${n}까지의 정적분은 ${num(a)}${joinTerm(b)} = ${num(a + b)}`, `${k} × ${paren(a + b)} = ${num(k * (a + b))}`], SIGNED);
    }),
    on("m", (id) => {
      const [f, from, x] = [[nonZero(-4, 4), nonZero(-7, 7), nonZero(-9, 9)], randomInt(0, 3), nonZero(-3, 4)];
      return ask(id, `함수 g(x) = ∫ (${poly(f, "t")}) dt에 대하여 g′(${num(x)})의 값은? (t = ${from}부터 x까지)`, valueAt(f, x), "", [`정적분으로 정의된 함수를 미분하면 g′(x) = ${poly(f)}`, `x = ${num(x)}${p(x, "을/를")} 넣으면 ${num(valueAt(f, x))}`], SIGNED);
    }),
    on("mh", (id) => {
      const [a, b, c, e, k] = [nonZero(-5, 5), 3 * nonZero(-3, 3), nonZero(-8, 8), nonZero(-7, 7), randomInt(1, 3)];
      const value = 2 * ((b / 3) * k ** 3 + e * k);
      return ask(id, integralText(`(${poly([a, b, c, e])})`, num(-k), k), value, "", ["구간이 0을 기준으로 대칭이면 홀수 차수인 항의 정적분은 0이에요.", `2 × (${num((b / 3) * k ** 3)}${joinTerm(e * k)}) = ${num(value)}`], { ...SIGNED, ...polyGraph([a, b, c, e], -k, k, { shade: [-k, k] }) });
    }),
    on("h", (id) => {
      const u = randomInt(-3, 2);
      const gap = randomInt(1, 6);
      const v = u + gap;
      const [m, n] = [nonZero(-4, 4), nonZero(-6, 6)];
      const curve = [1, m - u - v, n + u * v];
      return askFraction(id, `곡선 y = ${poly(curve)}${curve[2] ? p(curve[2], "과/와") : "와"} 직선 y = ${poly([m, n])}${p(n, "으로/로")} 둘러싸인 부분의 넓이는?`, gap ** 3, 6, [`두 식을 같게 놓으면 만나는 점은 x = ${num(u)}, x = ${num(v)}`, `넓이는 (x좌표의 차)³ ÷ 6 = ${gap ** 3}/6`], between(curve, [m, n], u, v));
    }),
  ],
};

// ═══ 고3 ═════════════════════════════════════════════════════

const nCr = (n: number, r: number) => `${sub(n)}C${sub(r)}`;
/** 성분이 셋인 점과, 원점까지의 거리가 자연수인 상자 */
const BOXES = [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 5, 14, 15], [2, 10, 11, 15]];
const vec = (...v: number[]) => `(${v.map(num).join(", ")})`;
const SUBJECTS = ["국어", "수학", "영어"];

const HIGH3: Record<string, HighShape[]> = {
  "repeated-permutation": [
    on("em", (id) => {
      const [n, r] = [randomInt(2, 5), randomInt(2, 5)];
      return ask(id, `학생 ${r}명이 ${n}개의 동아리 중에서 각자 하나씩 골라 가입하는 경우의 수는? (같은 동아리를 골라도 돼요)`, n ** r, "가지", [`학생마다 ${n}가지씩 고를 수 있어요.`, `${n}${sup(r)} = ${n ** r}가지`]);
    }),
    on("mh", (id) => {
      const [a, b, c, e] = [randomInt(1, 4), randomInt(1, 3), randomInt(1, 4), randomInt(1, 3)];
      const [x, y] = [combinations(a + b, a), combinations(c + e, c)];
      return ask(id, `바둑판 모양의 길에서 Q는 P에서 오른쪽으로 ${a}칸, 위쪽으로 ${b}칸, R은 Q에서 오른쪽으로 ${c}칸, 위쪽으로 ${e}칸 떨어져 있어요. P에서 Q를 거쳐 R까지 최단 거리로 가는 경우의 수는?`, x * y, "가지", [`P에서 Q까지는 ${x}가지, Q에서 R까지는 ${y}가지`, `이어서 가므로 ${x} × ${y} = ${x * y}가지`], roads(a, b, c, e));
    }),
    on("h", (id) => {
      const n = randomInt(3, 4);
      const r = randomInt(n + 1, 11);
      const names = ["x", "y", "z", "w"].slice(0, n);
      const value = combinations(r - 1, n - 1);
      return ask(id, `방정식 ${names.join(" + ")} = ${josa(r, "을/를")} 만족시키는 자연수 ${names.join(", ")}의 순서쌍은 모두 몇 개일까요?`, value, "개", [`먼저 1씩 나누어 주면 남은 ${josa(r - n, "을/를")} ${n}개의 문자에 나누는 중복조합이에요.`, `${sub(n)}H${sub(r - n)} = ${nCr(r - 1, r - n)} = ${value}`]);
    }),
  ],
  "binomial-theorem": [
    on("e", (id) => {
      const n = randomInt(4, 10);
      const r = randomInt(1, n - 2);
      return ask(id, `${nCr(n, r)} + ${nCr(n, r + 1)}의 값은?`, combinations(n + 1, r + 1), "", [`파스칼의 삼각형에서 이웃한 두 수의 합은 바로 아래 수 ${nCr(n + 1, r + 1)}`, `${combinations(n, r)} + ${combinations(n, r + 1)} = ${combinations(n + 1, r + 1)}`], SIGNED);
    }),
    on("mh", (id) => {
      const [a, n] = [randomInt(1, 5), randomInt(3, 6)];
      const k = randomInt(Math.max(1, n - 3), n - 1);
      const value = combinations(n, k) * a ** (n - k);
      const power = n - k === 1 ? "" : sup(n - k);
      return ask(id, `(x + a)${sup(n)}의 전개식에서 x${k === 1 ? "" : sup(k)}의 계수가 ${value}일 때, 양수 a의 값은?`, a, "", [`그 항의 계수는 ${nCr(n, k)} × a${power} = ${combinations(n, k)}a${power}`, `a${power} = ${a ** (n - k)}이므로 a = ${a}`], SIGNED);
    }),
    on("h", (id) => {
      const [a, n] = [randomInt(2, 4), randomInt(3, 6)];
      return ask(id, `${nCr(n, 0)} + ${a} × ${nCr(n, 1)} + ${a}² × ${nCr(n, 2)} + … + ${a}${sup(n)} × ${nCr(n, n)}의 값은?`, (a + 1) ** n, "", [`(1 + x)${sup(n)}의 전개식에 x = ${josa(a, "을/를")} 넣은 값이에요.`, `${a + 1}${sup(n)} = ${(a + 1) ** n}`], SIGNED);
    }),
    on("h", (id) => {
      const [k, n] = [randomInt(1, 4), randomInt(5, 30)];
      const value = (10 * k * n + 1) % 100;
      return ask(id, `${10 * k + 1}${sup(n)}을 100으로 나누었을 때의 나머지는?`, value, "", [`(1 + ${10 * k})${sup(n)}을 전개하면 셋째 항부터는 모두 100으로 나누어떨어져요.`, `1 + ${n} × ${10 * k} = ${10 * k * n + 1}이므로 나머지는 ${value}`], SIGNED);
    }),
  ],
  "conditional-probability": [
    on("e", (id) => {
      const den = pickFrom([10, 12, 15, 20]);
      const both = randomInt(1, 3);
      const [a, b] = draw(() => [randomInt(both + 1, 9), randomInt(both + 1, 9)], ([x, y]) => x + y - both <= den);
      return askFraction(id, `P(A) = ${fractionText(a, den)}, P(B) = ${fractionText(b, den)}, P(A∩B) = ${fractionText(both, den)}일 때, P(A∪B)의 값은?`, a + b - both, den, ["확률의 덧셈정리: P(A∪B) = P(A) + P(B) − P(A∩B)", `${fractionText(a, den)} + ${fractionText(b, den)} − ${fractionText(both, den)} = ${fractionText(a + b - both, den)}`]);
    }),
    on("em", (id, d) => {
      const [w, b] = [randomInt(2, 7), randomInt(2, 7)];
      const all = combinations(w + b, 2);
      const bag = `흰 공 ${w}개와 검은 공 ${b}개가 든 주머니에서 공 2개를 동시에 꺼낼 때,`;
      if (d === "easy") return askFraction(id, `${bag} 흰 공 1개와 검은 공 1개가 나올 확률은?`, w * b, all, [`전체 경우는 ${nCr(w + b, 2)} = ${all}가지`, `흰 공과 검은 공을 하나씩 고르는 경우는 ${w} × ${b} = ${w * b}가지이므로 ${fractionText(w * b, all)}`]);
      const none = combinations(b, 2);
      return askFraction(id, `${bag} 흰 공이 적어도 1개 나올 확률은?`, all - none, all, [`둘 다 검은 공일 확률은 ${nCr(b, 2)}/${nCr(w + b, 2)} = ${fractionText(none, all)}`, `1 − ${fractionText(none, all)} = ${fractionText(all - none, all)}`]);
    }),
    on("mh", (id, d) => {
      const size = pickFrom([4, 5, 6, 8, 10]);
      const [a, c] = [randomInt(1, size - 1), randomInt(1, size - 1)];
      const given = `주머니 A에는 흰 공 ${a}개와 검은 공 ${size - a}개, 주머니 B에는 흰 공 ${c}개와 검은 공 ${size - c}개가 들어 있어요. 주머니를 하나 임의로 골라 공을 한 개 꺼낼 때,`;
      const total = `흰 공이 나올 확률은 1/2 × ${fractionText(a, size)} + 1/2 × ${fractionText(c, size)} = ${fractionText(a + c, 2 * size)}`;
      if (d === "medium") return askFraction(id, `${given} 흰 공일 확률은?`, a + c, 2 * size, ["주머니를 고를 확률은 각각 1/2이에요.", total]);
      return askFraction(id, `${given} 꺼낸 공이 흰 공이었어요. 이 공이 주머니 A에서 나왔을 확률은?`, a, a + c, [total, `그중 A에서 나온 것은 ${fractionText(a, 2 * size)}이므로 나누면 ${fractionText(a, a + c)}`]);
    }),
  ],
  "random-variable": [
    on("e", (id) => {
      const den = pickFrom([5, 6, 8, 10, 12]);
      const x = randomInt(1, den - 2);
      const y = randomInt(1, den - x - 1);
      const rest = den - x - y;
      return askFraction(id, `확률변수 X가 0, 1, 2의 값만 가지고 P(X = 0) = ${fractionText(x, den)}, P(X = 1) = ${fractionText(y, den)}일 때, P(X = 2)의 값은?`, rest, den, ["모든 확률의 합은 1이에요.", `1 − ${fractionText(x, den)} − ${fractionText(y, den)} = ${fractionText(rest, den)}`]);
    }),
    on("em", (id) => {
      const [m, v] = [nonZero(-6, 9), randomInt(1, 15)];
      return ask(id, `확률변수 X에 대하여 E(X) = ${num(m)}, E(X²) = ${m * m + v}일 때, X의 분산은?`, v, "", ["V(X) = E(X²) − E(X)²", `${m * m + v} − ${paren(m)}² = ${v}`], SIGNED);
    }),
    on("mh", (id) => {
      const [event, den, step] = pickFrom([["짝수의 눈", 2, 4], ["3의 배수의 눈", 3, 9], ["6의 눈", 6, 36]] as [string, number, number][]);
      const n = step * randomInt(1, step === 36 ? 5 : 12);
      const variance = coin();
      const value = variance ? (n * (den - 1)) / (den * den) : n / den;
      return ask(id, `한 개의 주사위를 ${n}번 던질 때, ${event}이 나오는 횟수를 확률변수 X라 해요. X의 ${variance ? "분산" : "평균"}은?`, value, "", [`X는 이항분포 B(${n}, 1/${den})${p(1, "을/를")} 따라요.`, variance ? `${n} × 1/${den} × ${den - 1}/${den} = ${value}` : `${n} × 1/${den} = ${value}`], SIGNED);
    }),
  ],
  "normal-distribution": [
    on("em", (id) => {
      const zs = shuffle([-1, 0, 1, 2, 3]).slice(0, 3);
      const rows = zs.map((z) => {
        const [m, s] = [randomInt(55, 75), randomInt(3, 9)];
        return { m, s, x: m + z * s };
      });
      const best = SUBJECTS[zs.indexOf(Math.max(...zs))];
      return choose(id, `성적이 정규분포를 따르는 시험에서 ${rows.map((r, i) => `${josa(SUBJECTS[i], "은/는")} 평균 ${r.m}점, 표준편차 ${r.s}점에 내 점수 ${r.x}점`).join(", ")}이에요. 다른 학생과 견주어 가장 잘 본 과목은?`, best, SUBJECTS, ["점수를 표준화한 값 (점수 − 평균) ÷ 표준편차를 견주어요.", `${zs.map((z, i) => `${SUBJECTS[i]} ${num(z)}`).join(", ")}이므로 ${josa(best, "이에요/예요")}.`]);
    }),
    on("m", (id) => {
      const [mean, half] = [5 * randomInt(6, 20), randomInt(1, 9)];
      return ask(id, `정규분포를 따르는 모집단에서 표본을 뽑아 구한 모평균 m의 신뢰구간이 ${mean - half} ≤ m ≤ ${mean + half}일 때, 표본평균은?`, mean, "", ["신뢰구간은 표본평균을 가운데로 좌우 길이가 같아요.", `(${mean - half} + ${mean + half}) ÷ 2 = ${mean}`], DECIMAL);
    }),
    on("mh", (id) => {
      const [m, s, total] = [5 * randomInt(8, 14), randomInt(4, 12), 50 * randomInt(2, 20)];
      const k = randomInt(1, 2);
      const above = coin();
      const [tail, value] = [k === 1 ? 0.16 : 0.02, Math.round(total * (k === 1 ? 16 : 2)) / 100];
      return ask(id, `학생 ${total}명의 점수가 평균 ${m}점, 표준편차 ${s}점인 정규분포를 따를 때, 점수가 ${above ? `${m + k * s}점 이상` : `${m - k * s}점 이하`}인 학생은 약 몇 명일까요? (P(0 ≤ Z ≤ 1) = 0.34, P(0 ≤ Z ≤ 2) = 0.48)`, value, "명", [`${above ? m + k * s : m - k * s}점은 평균에서 표준편차의 ${k}배만큼 떨어져 있으므로 확률은 0.5 − ${k === 1 ? 0.34 : 0.48} = ${tail}`, `${total} × ${tail} = ${value}명`], { ...DECIMAL, ...bellTail(k, above) });
    }),
    on("h", (id) => {
      const [root, sd] = [randomInt(2, 12), randomInt(1, 5)];
      return ask(id, `모표준편차가 ${root * sd}인 모집단에서 크기가 n인 표본을 임의추출했더니 표본평균의 표준편차가 ${josa(sd, "이에요/예요")}. n의 값은?`, root * root, "", [`${root * sd} ÷ √n = ${sd}이므로 √n = ${root}`, `n = ${root}² = ${root * root}`], DECIMAL);
    }),
  ],
  "sequence-limit": [
    on("e", (id) => {
      const [a, b, m, n] = [nonZero(-7, 7), nonZero(-7, 7), randomInt(2, 5), nonZero(-4, 4)];
      const value = m * a + n * b;
      return ask(id, `n이 한없이 커질 때, 수열 aₙ의 극한값은 ${num(a)}, 수열 bₙ의 극한값은 ${is(b)}. 이때 ${m}aₙ${joinTerm(n, "bₙ")}의 극한값은?`, value, "", ["수렴하는 두 수열은 극한값끼리 계산할 수 있어요.", `${m} × ${paren(a)}${n < 0 ? " − " : " + "}${Math.abs(n)} × ${paren(b)} = ${num(value)}`], SIGNED);
    }),
    on("m", (id) => {
      const [a, m, c] = [nonZero(-9, 9), randomInt(2, 6), nonZero(-9, 9)];
      return ask(id, `급수 ∑ (aₙ${joinTerm(-a)})${p(a, "이/가")} 수렴할 때, ${m}aₙ${joinTerm(c)}의 극한값은? (n = 1부터 끝없이)`, m * a + c, "", [`급수가 수렴하면 더하는 항은 0에 가까워지므로 aₙ의 극한값은 ${num(a)}`, `${m} × ${paren(a)}${joinTerm(c)} = ${num(m * a + c)}`], SIGNED);
    }),
    on("mh", (id) => {
      const a = randomInt(2, 20);
      return ask(id, `한 변이 ${a}cm인 정사각형의 각 변의 중점을 이어 정사각형을 그리고, 이 과정을 끝없이 되풀이해요. 처음 것까지 모든 정사각형의 넓이의 합은 몇 cm²일까요?`, 2 * a * a, "cm²", [`중점을 이은 정사각형의 넓이는 바로 앞 넓이의 1/2이므로 첫째항 ${a * a}, 공비 1/2인 등비급수예요.`, `${a * a} ÷ (1 − 1/2) = ${2 * a * a}cm²`], nestedSquares(a));
    }),
    on("h", (id) => {
      const [k, a] = [randomInt(2, 9), nonZero(-9, 9)];
      return ask(id, `첫째항이 1, 공비가 (${minus(a)})/${k}인 등비급수가 수렴하도록 하는 정수 x는 모두 몇 개일까요?`, 2 * k - 1, "개", [`−1 < (${minus(a)})/${k} < 1이어야 수렴해요.`, `${num(a - k)} < x < ${num(a + k)}이므로 ${2 * k - 1}개`]);
    }),
  ],
  "transcendental-derivative": [
    on("em", (id) => {
      const [k, a] = draw(() => [nonZero(-6, 6), nonZero(-9, 9)], ([x, y]) => x + y !== 0);
      return askPoly(id, `곡선 y = ${coef(k, "eˣ")}${joinTerm(a, "x")} 위의 점 (0, ${num(k)})에서의 접선의 방정식은?\ny = ?`, [k + a, k], "y = ", [`y′ = ${coef(k, "eˣ")}${joinTerm(a)}이므로 x = 0에서 기울기는 ${num(k + a)}`, `점 (0, ${num(k)})${p(k, "을/를")} 지나므로 y = ${poly([k + a, k])}`]);
    }),
    on("mh", (id) => {
      const [t, a, b, c] = [randomInt(1, 4), randomInt(1, 6), randomInt(1, 5), randomInt(1, 9)];
      const [dx, dy] = [2 * t + a, 2 * b * t + c];
      return askFraction(id, `매개변수 t로 나타낸 곡선 x = ${quadratic(1, a, 0).replaceAll("x", "t")}, y = ${quadratic(b, c, 0).replaceAll("x", "t")}에서 t = ${t}일 때, 접선의 기울기는?`, dy, dx, [`x를 t로 미분하면 2t + ${a}, y를 t로 미분하면 ${2 * b}t + ${c}`, `t = ${josa(t, "을/를")} 넣고 나누면 ${dy} ÷ ${dx} = ${fractionText(dy, dx)}`]);
    }),
    on("h", (id) => {
      const [x, y, r] = pickFrom(TRIPLES.flatMap(([a, b, c]) => [[a, b, c], [b, a, c]]));
      const s = sign();
      return askFraction(id, `원 x² + y² = ${r * r} 위의 점 ${vec(s * x, -s * y)}에서의 접선의 기울기는?`, x, y, ["양쪽을 x로 미분하면 2x + 2yy′ = 0이므로 y′ = −x/y", `−${paren(s * x)} ÷ ${paren(-s * y)} = ${fractionText(x, y)}`], circleGraph(0, 0, r, [["P", s * x, -s * y]], { guides: [{ through: { x: s * x, y: -s * y }, slope: x / y }] }));
    }),
    on("h", (id) => {
      const [a, b, k] = [randomInt(1, 9), nonZero(-9, 9), nonZero(-3, 3)];
      const value = k ** 3 + a * k + b;
      const slope = 3 * k * k + a;
      return askFraction(id, `함수 f(x) = ${poly([1, 0, a, b])}의 역함수를 g(x)라 할 때, g′(${num(value)})의 값은?`, 1, slope, [`f(${num(k)}) = ${num(value)}이므로 g(${num(value)}) = ${num(k)}`, `g′(${num(value)}) = 1 ÷ f′(${num(k)}) = 1/${slope}`]);
    }),
  ],
  "integration-technique": [
    on("em", (id) => {
      const [a, k] = [randomInt(1, 8), randomInt(1, 5)];
      return askFraction(id, integralText(`${a === 1 ? "" : a}√x`, 0, k * k), 2 * a * k ** 3, 3, ["√x는 x의 1/2제곱이므로 부정적분은 2/3 × x√x", `${a === 1 ? "" : `${a} × `}2/3 × ${k ** 3} = ${fractionText(2 * a * k ** 3, 3)}`], graph({ curve: { type: "root", a: a * a, b: 0, c: 0 }, x: [-0.15 * k * k, 1.25 * k * k], shade: [0, k * k] }));
    }),
    on("mh", (id) => {
      const [a, n] = [randomInt(1, 12), randomInt(1, 4)];
      const fn = pickFrom([["sin x", "cos x"], ["cos x", "sin x"]]);
      const body = `${a === 1 ? "" : a}${n === 1 ? fn[0] : `(${fn[0]})${sup(n)}`} ${fn[1]}`;
      return askFraction(id, integralText(body.replace(/^(\d+)(sin|cos)/, "$1 $2"), 0, "π/2"), a, n + 1, [`${fn[0]} = t로 놓으면 t의 범위는 ${fn[0] === "sin x" ? "0부터 1" : "1부터 0"}까지예요.`, `t${n === 1 ? "를" : `${sup(n)}을`} 적분하면 1/${n + 1}이므로 ${a} × 1/${n + 1} = ${fractionText(a, n + 1)}`]);
    }),
    on("h", (id) => {
      const [n, k] = [randomInt(1, 3), randomInt(1, 4)];
      return askFraction(id, integralText(`${n === 1 ? "(ln x)" : `(ln x)${sup(n)}`}/x`, 1, k === 1 ? "e" : `e${sup(k)}`), k ** (n + 1), n + 1, [`ln x = t로 놓으면 1/x dx = dt, t는 0부터 ${k}까지예요.`, `t${n === 1 ? "를" : `${sup(n)}을`} 적분한 값은 ${k ** (n + 1)} ÷ ${n + 1} = ${fractionText(k ** (n + 1), n + 1)}`]);
    }),
    on("h", (id) => {
      const [a, b, k] = [2 * randomInt(1, 4), randomInt(1, 9), randomInt(1, 6)];
      const value = (a / 2) * k * k + b * k;
      return ask(id, `0 ≤ x ≤ ${k}인 x에서 x축에 수직인 평면으로 자른 단면이 한 변의 길이가 √(${a}x + ${b})인 정사각형인 입체도형의 부피는?`, value, "", [`단면의 넓이는 ${a}x + ${b}이므로 이것을 x = 0부터 ${k}까지 적분해요.`, `${a / 2} × ${k * k} + ${b} × ${k} = ${value}`], SIGNED);
    }),
  ],
  conic: [
    on("e", (id) => {
      const q = nonZero(-9, 9);
      return ask(id, `초점이 F(${num(q)}, 0)이고 준선이 x = ${num(-q)}인 포물선의 방정식은 y² = kx예요. k의 값은?`, 4 * q, "", ["초점이 (p, 0)이고 준선이 x = −p인 포물선은 y² = 4px", `k = 4 × ${paren(q)} = ${num(4 * q)}`], { ...SIGNED, ...parabolaGraph("x", q, { guides: [{ x: -q }] }) });
    }),
    on("em", (id) => {
      const [x, y] = draw(() => [randomInt(2, 12), randomInt(2, 12)], ([u, v]) => u !== v);
      const long = coin();
      const half = long ? Math.max(x, y) : Math.min(x, y);
      return ask(id, `타원 x²/${x * x} + y²/${y * y} = 1의 ${long ? "장축" : "단축"}의 길이는?`, 2 * half, "", [`축의 길이는 2 × ${x} = ${2 * x}, 2 × ${y} = ${2 * y}`, `${long ? "긴 쪽이 장축" : "짧은 쪽이 단축"}이므로 ${2 * half}`], centerGraph("ellipse", x, y, false, { points: undefined }));
    }),
    on("mh", (id) => {
      const [q, a, b] = [nonZero(-6, 6), nonZero(-7, 7), nonZero(-7, 7)];
      const askX = coin();
      const value = askX ? a + q : b;
      return ask(id, `포물선 (${minus(b, "y")})² = ${num(4 * q)}(${minus(a)})의 초점의 ${askX ? "x" : "y"}좌표는?`, value, "", [`포물선 y² = ${num(4 * q)}x를 x축의 방향으로 ${num(a)}만큼, y축의 방향으로 ${num(b)}만큼 평행이동한 거예요.`, `초점 (${num(q)}, 0)은 ${vec(a + q, b)}${p(b, "으로/로")} 옮겨지므로 ${num(value)}`], { ...SIGNED, ...graph({ curve: { type: "parabola", axis: "x", p: q, at: { x: a, y: b } }, x: [Math.min(0, a - Math.abs(q)) - 1, Math.max(0, a + Math.abs(q)) + 1].map((w) => w + 2 * q) as [number, number], y: [Math.min(0, b - 3 * Math.abs(q)) - 1, Math.max(0, b + 3 * Math.abs(q)) + 1], equal: true, points: [{ x: a + q, y: b, label: "F" }] }) });
    }),
    on("h", (id) => {
      const [x, y, a] = pickFrom(TRIPLES);
      const [b, c] = shuffle([x, y]);
      if (coin()) return ask(id, `타원 x²/${a * a} + y²/${b * b} = 1의 두 초점 F, F′과 타원 위의 점 P를 이은 삼각형 PFF′의 둘레의 길이는?`, 2 * a + 2 * c, "", [`PF + PF′ = 2 × ${a} = ${2 * a}, FF′ = 2 × √(${a * a} − ${b * b}) = ${2 * c}`, `${2 * a} + ${2 * c} = ${2 * a + 2 * c}`], focusTriangle(a, b));
      return ask(id, `두 점 F(${c}, 0), F′(−${c}, 0)에서의 거리의 합이 ${2 * a}인 타원이 x²/${a * a} + y²/k = 1일 때, 양수 k의 값은?`, b * b, "", [`2a = ${2 * a}이므로 a = ${a}, 초점에서 c = ${c}`, `k = a² − c² = ${a * a} − ${c * c} = ${b * b}`], centerGraph("ellipse", a, b, true));
    }),
  ],
  vector: [
    on("e", (id) => {
      const [A, B] = [[nonZero(-7, 7), nonZero(-7, 7)], [nonZero(-7, 7), nonZero(-7, 7)]];
      const i = randomInt(0, 1);
      return ask(id, `두 점 A${vec(...A)}, B${vec(...B)}에 대하여 A에서 B로 향하는 벡터의 ${i ? "y" : "x"}성분은?`, B[i] - A[i], "", ["끝점의 좌표에서 시작점의 좌표를 빼요.", `${num(B[i])} − ${paren(A[i])} = ${num(B[i] - A[i])}`], { ...SIGNED, ...{ visual: { kind: "vectors" as const, arrows: [{ x: B[0] - A[0], y: B[1] - A[1], from: { x: A[0], y: A[1] }, label: "B", result: true }], spots: [{ x: A[0], y: A[1], label: "A" }], axes: true } } });
    }),
    on("m", (id) => {
      const [x, y, u, v, t] = [nonZero(-5, 5), nonZero(-5, 5), nonZero(-4, 4), nonZero(-4, 4), pickFrom([-3, -2, 2, 3, 4])];
      return ask(id, `점 A${vec(x, y)}${p(y, "을/를")} 지나고 벡터 u = ${vec(u, v)}에 평행한 직선이 점 (${num(x + t * u)}, k)를 지날 때, k의 값은?`, y + t * v, "", [`x좌표가 ${num(t * u)}만큼 변했으므로 벡터 u의 ${num(t)}배만큼 움직였어요.`, `k = ${num(y)}${joinTerm(t * v)} = ${num(y + t * v)}`], { ...SIGNED, ...{ visual: { kind: "vectors" as const, arrows: [{ x: u, y: v, label: "u" }], spots: [{ x, y, label: "A" }], dashes: [[{ x: x - Math.sign(t) * u, y: y - Math.sign(t) * v }, { x: x + t * u, y: y + t * v }]] as [Point, Point][], axes: true } } });
    }),
    on("mh", (id) => {
      const [u, v] = draw(() => [nonZero(-5, 5), nonZero(-5, 5)], ([x, y]) => Math.abs(x) !== Math.abs(y));
      const degree = pickFrom([45, 90, 135]);
      const s = sign();
      // a를 90° 돌린 벡터에 a 또는 −a를 더하면 45° 또는 135°
      const along = degree === 45 ? 1 : degree === 90 ? 0 : -1;
      const b = [along * u - s * v, along * v + s * u];
      const inner = u * b[0] + v * b[1];
      return ask(id, `두 벡터 a = ${vec(u, v)}, b = ${vec(...b)}${p(b[1], "이/가")} 이루는 각의 크기는 몇 도일까요?`, degree, "°", [`a·b = ${num(inner)}, |a|² = ${u * u + v * v}, |b|² = ${b[0] ** 2 + b[1] ** 2}`, `cos θ = a·b ÷ (|a||b|) = ${degree === 45 ? "√2/2" : degree === 90 ? "0" : "−√2/2"}이므로 θ = ${degree}°`], SIGNED);
    }),
    on("h", (id) => {
      const [m, n, s] = draw(() => [randomInt(2, 8), randomInt(2, 8), randomInt(1, 15)], ([x, y, z]) => z > Math.abs(x - y) && z < x + y && (z * z - x * x - y * y) % 2 === 0);
      const value = (s * s - m * m - n * n) / 2;
      return ask(id, `|a| = ${m}, |b| = ${n}, |a + b| = ${s}일 때, 내적 a·b의 값은?`, value, "", ["|a + b|² = |a|² + 2a·b + |b|²", `${s * s} = ${m * m} + 2a·b + ${n * n}이므로 a·b = ${num(value)}`], { ...SIGNED, ...parallelogram([m, 0], [value / m, Math.sqrt(n * n - (value / m) ** 2)], ["a", "b", "a + b"], false) });
    }),
  ],
  "space-coordinate": [
    on("em", (id) => {
      const times = randomInt(1, 3);
      const [x, y, z, diagonal] = pickFrom(BOXES).map((v) => v * times);
      const edges = shuffle([x, y, z]);
      return ask(id, `세 모서리의 길이가 ${edges.map(cm).join(", ")}인 직육면체의 대각선의 길이는 몇 cm일까요?`, diagonal, "cm", ["대각선의 길이 = √(가로² + 세로² + 높이²)", `√(${edges.map((v) => v * v).join(" + ")}) = ${cm(diagonal)}`], cuboid(edges));
    }),
    on("m", (id) => {
      const [x, y, far] = pickFrom(TRIPLES);
      const pair = shuffle([x, y]).map((v) => v * sign());
      const [i, own] = [randomInt(0, 2), nonZero(-9, 9)];
      // 그림에서 P와 수선의 발이 겹쳐 보이면 부호를 뒤집는다
      const offset = [...pair];
      offset.splice(i, 0, 0);
      if (!apart([0, 0, 0], offset as Spot, 0.35 * far)) pair[0] *= -1;
      const P = [...pair];
      P.splice(i, 0, own);
      return ask(id, `좌표공간에서 점 P${vec(...P)}${p(P[2], "과/와")} ${"xyz"[i]}축 사이의 거리는?`, far, "", [`${"xyz"[i]}축에 내린 수선의 발은 ${"xyz"[i]}좌표만 같으므로 나머지 두 좌표로 거리를 구해요.`, `√(${pair[0] ** 2} + ${pair[1] ** 2}) = ${far}`], axisDistance(P as Spot, i));
    }),
    on("mh", (id) => {
      const [S, length] = [2 * randomInt(2, 30), coin()];
      return ask(id, length ? `길이가 ${S}cm인 선분이 평면 α와 이루는 각의 크기가 60°일 때, 이 선분의 α 위로의 정사영의 길이는 몇 cm일까요?` : `평면 α와 이루는 각의 크기가 60°인 평면 위에 넓이가 ${S}cm²인 도형이 있어요. 이 도형의 α 위로의 정사영의 넓이는 몇 cm²일까요?`, S / 2, length ? "cm" : "cm²", [`정사영의 ${length ? "길이 = 선분의 길이" : "넓이 = 도형의 넓이"} × cos θ`, `${S} × 1/2 = ${S / 2}${length ? "cm" : "cm²"}`], shadow(S, length));
    }),
    on("h", (id) => {
      const [x, y, r] = pickFrom(TRIPLES);
      const [depth, radius] = shuffle([x, y]);
      const i = randomInt(0, 2);
      const C = Array.from({ length: 3 }, () => nonZero(-6, 6));
      C[i] = depth * sign();
      const parts = C.map((v, j) => `(${minus(v, "xyz"[j])})²`).join(" + ");
      return ask(id, `구 ${parts} = ${r * r}${p(r * r, "과/와")} ${["yz평면", "zx평면", "xy평면"][i]}이 만나서 생기는 원의 반지름은?`, radius, "", [`구의 중심 ${vec(...C)}${p(C[2], "과/와")} 평면 사이의 거리는 ${depth}`, `√(${r * r} − ${depth * depth}) = ${radius}`], slicedBall());
    }),
  ],
};

export const HIGH_SHAPES: Record<string, HighShape[]> = { ...HIGH1, ...HIGH2, ...HIGH3 };
