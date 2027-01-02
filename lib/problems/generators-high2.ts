/** 고2 문제: 대수(지수·로그·삼각함수·수열), 미적분Ⅰ(극한·미분·적분) */
import { gcd, josa, pickFrom, randomInt, shuffle, simplifyFraction } from "./utils";
import { coef, joinTerm, nonZero, num, p, paren } from "./generators-secondary";
import { ask, askFraction, choose, factor, type Generator, level, quadratic, SIGNED } from "./generators-ninth";
import type { TriangleFigure } from "@/lib/figure";
import type { Graph } from "@/lib/graph";
import { askPoly, graph, point, poly, sub, sup, valueAt } from "./generators-high";

/** 분수 글: 약분하고, 분모가 1이면 정수로 */
export function fractionText(top: number, bottom: number): string {
  const f = simplifyFraction(top, bottom);
  return f.den === 1 ? String(f.num) : `${f.num}/${f.den}`;
}
/** 정적분 글. 범위는 괄호로 뒤에 적는다 */
export const integralText = (body: string, from: string | number, to: string | number) => `정적분 ∫ ${body} dx의 값은? (x = ${from}부터 ${to}까지)`;

// ═══ 대수 ════════════════════════════════════════════════════

const ROOT_NAMES: Record<number, string> = { 2: "√", 3: "³√", 4: "⁴√", 5: "⁵√" };

const exponentRoot: Generator = (_g, d) => {
  const id = "exponent-root";
  const kind = pickFrom(level(d, ["root", "fraction"], ["root", "fraction", "negative", "product"], ["product", "negative", "nested", "fraction"]));
  const n = randomInt(2, 4);
  const base = pickFrom({ 2: [2, 3, 4, 5, 6, 7, 8, 9, 10], 3: [2, 3, 4, 5, 6, 7, 10], 4: [2, 3, 5, 10] }[n]!);
  if (kind === "root") {
    const k = randomInt(3, 5);
    const a = randomInt(2, k === 3 ? 10 : k === 4 ? 6 : 4);
    return ask(id, `${ROOT_NAMES[k]}${a ** k}의 값은?`, a, "", [`${k}제곱해서 ${josa(a ** k, "이/가")} 되는 양수를 찾아요.`, `${a}${sup(k)} = ${a ** k}이므로 답은 ${josa(a, "이에요/예요")}.`]);
  }
  if (kind === "fraction") {
    const m = randomInt(1, level(d, 2, 3, 3));
    if (gcd(m, n) === 1 && base ** m <= 1000) {
      return ask(id, `${base ** n}의 ${m}/${n}제곱은?`, base ** m, "", [`${josa(base ** n, "을/를")} ${base}${sup(n)}으로 바꿔요.`, `지수끼리 곱하면 ${n} × ${m}/${n} = ${m}이므로 ${base}${sup(m)} = ${base ** m}`]);
    }
  }
  if (kind === "negative") {
    const [a, m] = [randomInt(2, 7), randomInt(1, 3)];
    const k = randomInt(1, 9);
    return askFraction(id, `${k} × ${a}⁻${sup(m)}의 값은?`, k, a ** m, [`${a}⁻${sup(m)} = 1/${a ** m}`, `${k} × 1/${a ** m} = ${k}/${a ** m}`]);
  }
  if (kind === "nested") {
    // a^(1/2) × a^(1/3) ÷ a^(1/6)꼴: 지수의 합을 묻는다
    const [x, y] = pickFrom([[2, 3], [3, 4], [2, 5], [3, 6], [2, 4], [4, 6], [3, 5]]);
    const a = pickFrom([2, 3, 5, 7, 11, 13]);
    const l = (x * y) / gcd(x, y);
    const top = l / x + l / y;
    return askFraction(id, `${ROOT_NAMES[x]}${a} × ${y === 6 ? "⁶√" : ROOT_NAMES[y]}${josa(a, "을/를")} ${a}의 k제곱으로 나타낼 때, 유리수 k의 값은?`, top, l, [`거듭제곱근을 지수로 바꾸면 1/${x}제곱과 1/${y}제곱이에요.`, `지수끼리 더하면 1/${x} + 1/${y} = ${top}/${l}`]);
  }
  // a^(p/n) × a^(q/n), p + q는 n의 배수
  const a = pickFrom([2, 3, 5]);
  const den = randomInt(2, 5);
  const total = randomInt(1, a === 2 ? 5 : 3);
  // 두 지수가 모두 분수가 되게 (정수이면 문제가 너무 쉬워진다)
  const first = pickFrom(Array.from({ length: den * total - 1 }, (_, i) => i + 1).filter((v) => v % den !== 0));
  const [u, v] = [fractionText(first, den), fractionText(den * total - first, den)];
  return ask(id, `${a}의 ${u}제곱과 ${a}의 ${v}제곱의 곱은?`, a ** total, "", [`밑이 같으면 지수끼리 더해요: ${u} + ${v} = ${total}`, `${a}${sup(total)} = ${a ** total}`]);
};

/** 로그: 밑은 아래 첨자로 */
const log = (base: number, x: number | string) => `log${sub(base)} ${x}`;

const logarithm: Generator = (_g, d) => {
  const id = "logarithm";
  const kind = pickFrom(level(d, ["value", "sum"], ["value", "sum", "difference", "power"], ["changeBase", "chain", "difference", "sum"]));
  const a = randomInt(2, 7);
  if (kind === "value") {
    const n = nonZero(d === "easy" ? 1 : -3, a <= 3 ? 5 : 3);
    const inside = n > 0 ? String(a ** n) : `(1/${a ** -n})`;
    return ask(id, `${log(a, inside)}의 값은?`, n, "", [`${josa(a, "을/를")} 몇 제곱하면 ${inside}${n > 0 ? p(a ** n, "이/가") : "이"} 되는지 생각해요.`, `지수는 ${josa(num(n), "이에요/예요")}.`], SIGNED);
  }
  if (kind === "changeBase") {
    const b = pickFrom([2, 3, 5]);
    const [m, n] = [randomInt(2, b === 2 ? 5 : 3), randomInt(1, b === 2 ? 7 : 4)];
    return askFraction(id, `${log(b ** m, b ** n)}의 값은?`, n, m, [`밑을 ${josa(b, "으로/로")} 바꾸면 ${log(b, b ** n)} ÷ ${log(b, b ** m)}`, `${n} ÷ ${m} = ${n}/${m}`]);
  }
  if (kind === "chain") {
    const n = randomInt(2, a <= 3 ? 5 : 3);
    const middle = pickFrom([2, 3, 5, 6, 7, 10].filter((v) => v !== a));
    return ask(id, `${log(a, middle)} × ${log(middle, a ** n)}의 값은?`, n, "", ["밑의 변환 공식으로 곱하면 가운데 수가 약분돼요.", `${log(a, a ** n)} = ${n}`]);
  }
  if (kind === "power") {
    const [k, n] = [randomInt(2, 9), randomInt(1, 3)];
    return ask(id, `${k} × ${log(a, a ** n)}의 값은?`, k * n, "", [`${log(a, a ** n)} = ${n}`, `${k} × ${n} = ${k * n}`]);
  }
  const base = pickFrom([2, 3, 6, 10, 12]);
  const n = randomInt(base > 3 ? 1 : 2, base > 3 ? 2 : 4);
  const whole = base ** n;
  if (kind === "difference") {
    const k = randomInt(2, 9);
    return ask(id, `${log(base, whole * k)} − ${log(base, k)}의 값은?`, n, "", [`로그의 차는 진수의 나눗셈: ${log(base, `(${whole * k} ÷ ${k})`)}`, `${log(base, whole)} = ${n}`]);
  }
  const divisors = Array.from({ length: whole }, (_, i) => i + 1).filter((v) => v > 1 && v < whole && whole % v === 0);
  const x = divisors.length ? pickFrom(divisors) : 1;
  return ask(id, `${log(base, x)} + ${log(base, whole / x)}의 값은?`, n, "", [`로그의 합은 진수의 곱셈: ${log(base, `(${x} × ${whole / x})`)}`, `${log(base, whole)} = ${n}`]);
};

const expLogEquation: Generator = (_g, d) => {
  const id = "exp-log-equation";
  const kind = pickFrom(level(d, ["exp", "log"], ["exp", "log", "twoBase", "expInequality"], ["twoBase", "substitute", "logInequality", "logSum"]));
  const a = randomInt(2, 5);
  const shift = nonZero(-5, 6);
  const n = randomInt(1, a === 2 ? 7 : a === 3 ? 5 : 3);
  const solution = n - shift;
  /** 곡선과 가로선이 만나는 곳의 x좌표가 해 */
  const expGraph = (label?: string) => graph({ curve: { type: "exp", base: a, shift }, x: [solution - 4, solution + 1], y: [-0.1 * a ** n, 1.6 * a ** n], guides: [{ y: a ** n }, { x: solution, label }] });
  const logGraph = (move: number, label?: string) => graph({ curve: { type: "log", base: a, shift: move }, x: [-move - 0.15 * a ** n, -move + 1.5 * a ** n], y: [-n - 1, n * 1.5 + 0.5], guides: [{ y: n }, { x: a ** n - move, label }] });
  const exponent = `ˣ${shift > 0 ? "⁺" : "⁻"}${sup(Math.abs(shift))}`;
  if (kind === "exp") return ask(id, `방정식 ${a}${exponent} = ${a ** n}의 해는 x = k예요. k의 값은?`, n - shift, "", [`${a ** n} = ${a}${sup(n)}이므로 지수끼리 같아요.`, `x${joinTerm(shift)} = ${n}이므로 x = ${num(n - shift)}`], { ...SIGNED, ...expGraph("x = k") });
  if (kind === "log") return ask(id, `방정식 ${log(a, `(x${joinTerm(shift)})`)} = ${n}의 해는 x = k예요. k의 값은?`, a ** n - shift, "", [`로그의 정의에서 x${joinTerm(shift)} = ${a}${sup(n)} = ${a ** n}`, `x = ${num(a ** n - shift)}`], { ...SIGNED, ...logGraph(shift, "x = k") });
  if (kind === "twoBase") {
    // (b^m)^x = b^(x + s) → (m − 1)x = s
    const b = pickFrom([2, 3, 5]);
    const m = randomInt(2, b === 2 ? 4 : 2);
    const x = nonZero(-4, 5);
    const s = (m - 1) * x;
    return ask(id, `방정식 ${b ** m}ˣ = ${b}ˣ${s > 0 ? "⁺" : "⁻"}${sup(Math.abs(s))}의 해는 x = k예요. k의 값은?`, x, "", [`밑을 ${josa(b, "으로/로")} 맞추면 왼쪽의 지수는 ${m}x예요.`, `${m}x = x${joinTerm(s)}이므로 x = ${num(x)}`], SIGNED);
  }
  if (kind === "expInequality") {
    const least = n - shift + 1;
    return ask(id, `부등식 ${a}${exponent} > ${josa(a ** n, "을/를")} 만족시키는 정수 x의 최솟값은?`, least, "", [`밑이 1보다 크므로 지수도 x${joinTerm(shift)} > ${n}`, `x > ${num(n - shift)}이므로 가장 작은 정수는 ${josa(num(least), "이에요/예요")}.`], { ...SIGNED, ...expGraph() });
  }
  if (kind === "logInequality") {
    const s = randomInt(1, 9);
    const count = a ** n - 1;
    return ask(id, `부등식 ${log(a, `(x − ${s})`)} < ${josa(n, "을/를")} 만족시키는 정수 x는 모두 몇 개일까요?`, count, "개", [`진수는 양수이므로 x > ${s}, 밑이 1보다 크므로 x − ${s} < ${a ** n}`, `${s} < x < ${a ** n + s}이므로 ${count}개`], logGraph(-s));
  }
  if (kind === "substitute") {
    // t = a^x, (t − a^u)(t − a^v) = 0의 두 근의 합
    const [u, v] = shuffle([0, 1, 2, 3].slice(0, a <= 3 ? 4 : 3)).slice(0, 2);
    const [s, t] = [a ** u + a ** v, a ** (u + v)];
    return ask(id, `방정식 ${a}²ˣ − ${s} × ${a}ˣ + ${t} = 0의 두 근의 합은?`, u + v, "", [`${a}ˣ = t로 놓으면 t² − ${s}t + ${t} = (t − ${a ** u})(t − ${a ** v}) = 0`, `x = ${u} 또는 x = ${v}이므로 합은 ${josa(u + v, "이에요/예요")}.`]);
  }
  // log_a x + log_a (x − s) = log_a (x0(x0 − s))
  const [x, s] = [randomInt(4, 12), randomInt(1, 3)];
  return ask(id, `방정식 ${log(a, "x")} + ${log(a, `(x − ${s})`)} = ${log(a, x * (x - s))}의 해는 x = k예요. k의 값은?`, x, "", [`로그를 합치면 x(x − ${s}) = ${x * (x - s)}`, `x = ${x} 또는 x = ${num(s - x)}, 진수는 양수이므로 x = ${x}`], SIGNED);
};

const SIN_COS: Record<string, string[]> = {
  sin: ["0", "1/2", "√2/2", "√3/2", "1"],
  cos: ["1", "√3/2", "√2/2", "1/2", "0"],
};
const SPECIAL_ANGLES = [0, 30, 45, 60, 90];

const trigFunction: Generator = (_g, d) => {
  const id = "trig-function";
  const kind = pickFrom(level(d, ["toRadian", "toDegree", "extreme"], ["toRadian", "period", "extreme", "general", "arc"], ["general", "identity", "period", "sector"]));
  if (kind === "toRadian" || kind === "toDegree") {
    const degree = 15 * randomInt(1, level(d, 24, 48, 48));
    const f = simplifyFraction(degree, 180);
    if (kind === "toRadian") return askFraction(id, `${degree}°를 호도법으로 나타내면 □π예요. □에 알맞은 수는?`, degree, 180, ["180°가 π이므로 180으로 나눠요.", `${degree} ÷ 180 = ${degree}/180`]);
    return ask(id, `호도법의 각 ${f.den === 1 ? (f.num === 1 ? "" : f.num) : `(${f.num}/${f.den})`}π는 몇 도일까요?`, degree, "°", ["π를 180°로 바꿔요.", `180° × ${f.den === 1 ? f.num : `${f.num}/${f.den}`} = ${degree}°`]);
  }
  if (kind === "arc" || kind === "sector") {
    const [r, t] = [randomInt(2, 12), randomInt(1, 5)];
    if (kind === "arc") return ask(id, `반지름이 ${r}cm, 중심각이 ${t}라디안인 부채꼴의 호의 길이는 몇 cm일까요?`, r * t, "cm", ["호의 길이 = 반지름 × 중심각(라디안)", `${r} × ${t} = ${r * t}cm`]);
    return ask(id, `반지름이 ${2 * r}cm, 중심각이 ${t}라디안인 부채꼴의 넓이는 몇 cm²일까요?`, 2 * r * r * t, "cm²", ["부채꼴의 넓이 = 1/2 × 반지름² × 중심각(라디안)", `1/2 × ${4 * r * r} × ${t} = ${2 * r * r * t}cm²`]);
  }
  if (kind === "identity") {
    const [x, y, c] = pickFrom([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25]]);
    const q = randomInt(1, 4);
    const [s, k] = [q <= 2 ? 1 : -1, q === 1 || q === 4 ? 1 : -1];
    const fromSin = Math.random() < 0.5;
    const given = fromSin ? `sin θ = ${s < 0 ? "−" : ""}${x}/${c}` : `cos θ = ${k < 0 ? "−" : ""}${x}/${c}`;
    const sign = fromSin ? k : s;
    const asked = fromSin ? "cos θ" : "sin θ";
    const answer = `${sign < 0 ? "−" : ""}${y}/${c}`;
    return choose(id, `θ가 제${q}사분면의 각이고 ${given}일 때, ${asked}의 값은?`, answer, [`${y}/${c}`, `−${y}/${c}`, `${y}/${x}`, `−${y}/${x}`], [`sin²θ + cos²θ = 1이므로 ${asked}의 크기는 ${y}/${c}`, `제${q}사분면에서 ${asked}의 부호는 ${sign > 0 ? "+" : "−"}이므로 답은 ${answer}`]);
  }
  const fn = pickFrom(["sin", "cos"] as const);
  const [a, b, c] = [pickFrom([-4, -3, -2, 2, 3, 4, 5]), randomInt(1, 8), nonZero(-7, 7)];
  const wave = graph({ curve: { type: "wave", fn, a, b, c }, x: [-0.4 * Math.PI / b, 4.2 * Math.PI / b], guides: [{ y: c }] });
  if (kind === "period") return askFraction(id, `함수 y = ${num(a)} ${fn} ${coef(b, "x")}${joinTerm(c)}의 주기는 □π예요. □에 알맞은 수는?`, 2, b, [`${fn} x의 주기 2π를 x의 계수로 나눠요.`, `2π ÷ ${b}이므로 □ = 2/${b}`], wave);
  if (kind === "extreme") {
    const isMax = Math.random() < 0.5;
    const value = (isMax ? 1 : -1) * Math.abs(a) + c;
    return ask(id, `함수 y = ${num(a)} ${fn} ${coef(b, "x")}${joinTerm(c)}의 ${isMax ? "최댓값" : "최솟값"}은?`, value, "", [`${fn} 값은 −1부터 1까지이므로 ${num(a)}${p(a, "을/를")} 곱하면 −${Math.abs(a)}부터 ${Math.abs(a)}까지예요.`, `${isMax ? Math.abs(a) : num(-Math.abs(a))}${joinTerm(c)} = ${num(value)}`], { ...SIGNED, ...wave });
  }
  // 일반각: 기준각과 사분면
  const index = randomInt(1, 3);
  const base = SPECIAL_ANGLES[index];
  const q = randomInt(2, 4);
  const angle = q === 2 ? 180 - base : q === 3 ? 180 + base : 360 - base;
  const positive = fn === "sin" ? q === 2 : q === 4;
  const size = SIN_COS[fn][index];
  const other = SIN_COS[fn][index === 2 ? 3 : 4 - index];
  const answer = `${positive ? "" : "−"}${size}`;
  const turn = d === "hard" && Math.random() < 0.5 ? 360 : 0;
  return choose(id, `${fn} ${angle + turn}°의 값은?`, answer, [size, `−${size}`, other, `−${other}`], [`${turn ? `${angle + turn}° = 360° + ${angle}°이고, ` : ""}${angle}°는 제${q}사분면의 각이에요.`, `크기는 ${fn} ${base}° = ${size}, 부호는 ${positive ? "+" : "−"}이므로 ${answer}`]);
};

/** [b, c, a]: 끼인각이 60° 또는 120°일 때 세 변이 모두 자연수 */
const COS_60 = [[3, 8, 7], [5, 8, 7], [7, 15, 13], [8, 15, 13], [5, 21, 19], [16, 21, 19]];
const COS_120 = [[3, 5, 7], [7, 8, 13], [5, 16, 19]];

const sinOf = (degree: number) => Math.sin((degree * Math.PI) / 180);
export const triangle = (figure: TriangleFigure) => ({ visual: { kind: "triangle" as const, ...figure } });
/** 두 각과 변 a로 나머지 변을 구해 그린다 */
export const byAngles = (A: number, B: number, a: number, more: Omit<TriangleFigure, "a" | "b" | "c">) => triangle({ a, b: (a * sinOf(B)) / sinOf(A), c: (a * sinOf(A + B)) / sinOf(A), ...more });
/** 두 변 b, c와 끼인각 A로 그린다 */
const bySides = (b: number, c: number, A: number, side?: string) => triangle({
  a: Math.sqrt(b * b + c * c - 2 * b * c * Math.cos((A * Math.PI) / 180)), b, c, labels: { A: `${A}°`, b: `${b}cm`, c: `${c}cm`, a: side },
});

const sineCosineLaw: Generator = (_g, d) => {
  const id = "sine-cosine-law";
  const kind = pickFrom(level(d, ["sine", "area"], ["sine", "area", "cosine", "radius"], ["cosine", "areaRoot", "radius", "angle"]));
  const k = randomInt(2, 15);
  if (kind === "sine") {
    // a/sin A = b/sin B
    const [A, B, top, root] = pickFrom([[30, 90, 2, ""], [30, 45, 1, "√2"], [90, 30, 0.5, ""], [30, 60, 1, "√3"], [30, 120, 1, "√3"], [30, 135, 1, "√2"]] as [number, number, number, string][]);
    const a = A === 90 ? 2 * k : k;
    const value = a * top;
    return ask(id, `삼각형 ABC에서 A = ${A}°, B = ${B}°, a = ${a}cm예요. ${root ? `b = □${root} cm일 때, □에 알맞은 수는?` : "b는 몇 cm일까요?"}`, value, root ? "" : "cm", ["사인법칙: a/sin A = b/sin B", `b = ${a} × sin ${B}° ÷ sin ${A}° = ${value}${root}cm`], byAngles(A, B, a, { labels: { A: `${A}°`, B: `${B}°`, a: `${a}cm`, b: root ? `□${root}cm` : "?" } }));
  }
  if (kind === "radius") {
    const A = pickFrom([30, 150, 90]);
    const a = A === 90 ? 2 * k : k;
    const R = k;
    return ask(id, `삼각형 ABC에서 A = ${A}°, a = ${a}cm일 때, 외접원의 반지름은 몇 cm일까요?`, R, "cm", ["사인법칙: a/sin A = 2R", `2R = ${a} ÷ sin ${A}° = ${2 * R}이므로 R = ${R}cm`], byAngles(A, (180 - A) * 0.4, a, { labels: { A: `${A}°`, a: `${a}cm` }, circle: true }));
  }
  if (kind === "area" || kind === "areaRoot") {
    const c = 2 * randomInt(1, 6);
    const b = randomInt(Math.max(2, c / 2), 12); // 너무 납작한 삼각형은 피한다
    if (kind === "area") {
      const A = pickFrom([30, 150]);
      const [x, y] = [b, c * 2];
      return ask(id, `삼각형 ABC에서 b = ${x}cm, c = ${y}cm, A = ${A}°일 때, 넓이는 몇 cm²일까요?`, (x * y) / 4, "cm²", ["넓이 = 1/2 × b × c × sin A", `1/2 × ${x} × ${y} × 1/2 = ${(x * y) / 4}cm²`], bySides(x, y, A));
    }
    const A = pickFrom([60, 120]);
    return ask(id, `삼각형 ABC에서 b = ${b}cm, c = ${2 * c}cm, A = ${A}°예요. 넓이가 □√3 cm²일 때, □에 알맞은 수는?`, (b * c) / 2, "", ["넓이 = 1/2 × b × c × sin A", `1/2 × ${b} × ${2 * c} × √3/2 = ${(b * c) / 2}√3cm²`], bySides(b, 2 * c, A));
  }
  const A = pickFrom([60, 120]);
  const times = randomInt(1, 4);
  const [b0, c0, a] = pickFrom(A === 60 ? COS_60 : COS_120).map((v) => v * times);
  const [b, c] = shuffle([b0, c0]);
  const product = `2 × ${b} × ${c} × ${A === 60 ? "1/2" : "(−1/2)"}`;
  // 60°인지 120°인지는 모양만 봐도 보이므로 그림을 넣지 않는다
  if (kind === "angle") return ask(id, `삼각형 ABC에서 a = ${a}cm, b = ${b}cm, c = ${c}cm일 때, A는 몇 도일까요?`, A, "°", [`cos A = (b² + c² − a²) ÷ 2bc = ${num(b * b + c * c - a * a)} ÷ ${2 * b * c} = ${A === 60 ? "1/2" : "−1/2"}`, `A = ${A}°`]);
  return ask(id, `삼각형 ABC에서 b = ${b}cm, c = ${c}cm, A = ${A}°일 때, a는 몇 cm일까요?`, a, "cm", ["코사인법칙: a² = b² + c² − 2bc cos A", `a² = ${b * b} + ${c * c} − ${product} = ${a * a}이므로 a = ${a}cm`], bySides(b, c, A, "?"));
};

/** n번째 항: a₁₀ */
const term = (n: number, v = "a") => `${v}${sub(n)}`;

const sequence: Generator = (_g, d) => {
  const id = "sequence";
  const kind = pickFrom(level(d, ["arithmetic", "geometric"], ["arithmetic", "geometric", "difference", "sum"], ["difference", "sum", "geometricSum", "ratio", "middle"]));
  const [first, gap, n] = [nonZero(-9, 12), nonZero(-level(d, 2, 6, 8), 8), randomInt(5, level(d, 10, 15, 20))];
  const nth = first + (n - 1) * gap;
  const ratio = pickFrom(level(d, [2, 3], [-2, 2, 3], [-3, -2, 2, 3]));
  const small = nonZero(level(d, 1, -4, -4), 6);
  const m = randomInt(3, 6);
  if (kind === "arithmetic") return ask(id, `첫째항이 ${num(first)}, 공차가 ${num(gap)}인 등차수열의 제${n}항은?`, nth, "", ["등차수열의 제n항 = 첫째항 + (n − 1) × 공차", `${num(first)} + ${n - 1} × ${paren(gap)} = ${num(nth)}`], SIGNED);
  if (kind === "geometric") {
    const value = small * ratio ** (m - 1);
    return ask(id, `첫째항이 ${num(small)}, 공비가 ${num(ratio)}인 등비수열의 제${m}항은?`, value, "", ["등비수열의 제n항 = 첫째항 × 공비의 (n − 1)제곱", `${num(small)} × ${paren(ratio)}${sup(m - 1)} = ${num(value)}`], SIGNED);
  }
  if (kind === "difference") {
    const [i, j] = [randomInt(2, 5), randomInt(6, 12)];
    const [x, y] = [first + (i - 1) * gap, first + (j - 1) * gap];
    return ask(id, `등차수열에서 ${term(i)} = ${num(x)}, ${term(j)} = ${num(y)}일 때, 공차는?`, gap, "", [`제${i}항에서 제${j}항까지 공차를 ${j - i}번 더해요.`, `(${num(y)} − ${paren(x)}) ÷ ${j - i} = ${num(gap)}`], SIGNED);
  }
  if (kind === "sum") {
    const total = (n * (first + nth)) / 2;
    return ask(id, `첫째항이 ${num(first)}, 공차가 ${num(gap)}인 등차수열의 첫째항부터 제${n}항까지의 합은?`, total, "", [`제${n}항은 ${num(nth)}`, `${n} × (${num(first)}${joinTerm(nth)}) ÷ 2 = ${num(total)}`], SIGNED);
  }
  if (kind === "geometricSum") {
    const total = (small * (ratio ** m - 1)) / (ratio - 1);
    return ask(id, `첫째항이 ${num(small)}, 공비가 ${num(ratio)}인 등비수열의 첫째항부터 제${m}항까지의 합은?`, total, "", ["합 = 첫째항 × (공비의 n제곱 − 1) ÷ (공비 − 1)", `${num(small)} × (${num(ratio ** m)} − 1) ÷ (${num(ratio)} − 1) = ${num(total)}`], SIGNED);
  }
  if (kind === "ratio") {
    const i = randomInt(1, 4);
    const [x, y] = [small * ratio ** (i - 1), small * ratio ** (i + 2)];
    return ask(id, `공비가 실수인 등비수열에서 ${term(i)} = ${num(x)}, ${term(i + 3)} = ${num(y)}일 때, 공비는?`, ratio, "", [`제${i}항에 공비를 3번 곱하면 제${i + 3}항이에요.`, `공비의 세제곱 = ${num(y)} ÷ ${paren(x)} = ${num(ratio ** 3)}이므로 공비는 ${josa(num(ratio), "이에요/예요")}.`], SIGNED);
  }
  const middle = nonZero(-20, 30);
  return ask(id, `세 수 ${num(middle - gap)}, x, ${num(middle + gap)}${p(middle + gap, "이/가")} 이 순서대로 등차수열을 이룰 때, x의 값은?`, middle, "", ["등차중항은 양쪽 두 수의 평균이에요.", `(${num(middle - gap)}${middle + gap ? joinTerm(middle + gap) : " + 0"}) ÷ 2 = ${num(middle)}`], SIGNED);
};

const sigma: Generator = (_g, d) => {
  const id = "sigma";
  const kind = pickFrom(level(d, ["linear", "recursionAdd"], ["linear", "square", "recursion", "property"], ["square", "recursion", "telescope", "property"]));
  const n = randomInt(5, level(d, 10, 12, 20));
  const range = `(k = 1부터 ${n}까지)`;
  const ones = (n * (n + 1)) / 2;
  const squares = (n * (n + 1) * (2 * n + 1)) / 6;
  const [a, b] = [randomInt(1, 6), nonZero(-7, 9)];
  if (kind === "linear") {
    const total = a * ones + b * n;
    return ask(id, `∑ (${coef(a, "k")}${joinTerm(b)})의 값은? ${range}`, total, "", [`1부터 ${n}까지의 합은 ${n} × ${n + 1} ÷ 2 = ${ones}`, `${a} × ${ones}${joinTerm(b * n)} = ${num(total)}`], SIGNED);
  }
  if (kind === "square") {
    const c = nonZero(-3, 4);
    const total = squares + c * ones;
    return ask(id, `∑ (k²${joinTerm(c, "k")})의 값은? ${range}`, total, "", [`제곱의 합은 ${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${squares}, 1부터 ${n}까지의 합은 ${ones}`, `${squares}${joinTerm(c * ones)} = ${num(total)}`], SIGNED);
  }
  if (kind === "telescope") return askFraction(id, `∑ 1/(k(k + 1))의 값은? ${range}`, n, n + 1, ["1/(k(k + 1)) = 1/k − 1/(k + 1)로 나누면 가운데가 모두 없어져요.", `1 − 1/${n + 1} = ${n}/${n + 1}`]);
  if (kind === "property") {
    const [x, y, m, q] = [randomInt(5, 30), randomInt(5, 30), randomInt(2, 5), randomInt(2, 4)];
    const total = m * x - q * y;
    return ask(id, `∑ aₖ = ${x}, ∑ bₖ = ${y}일 때, ∑ (${m}aₖ − ${q}bₖ)의 값은? (모두 ${range.slice(1, -1)})`, total, "", ["∑는 더하기와 상수배를 따로 계산할 수 있어요.", `${m} × ${x} − ${q} × ${y} = ${num(total)}`], SIGNED);
  }
  const start = randomInt(1, 5);
  const steps = randomInt(4, 6);
  const add = nonZero(-4, 6);
  const times = kind === "recursionAdd" ? 1 : pickFrom([2, 3]);
  const values = [start];
  while (values.length < steps) values.push(values[values.length - 1] * times + add);
  return ask(id, `a₁ = ${start}, aₙ₊₁ = ${times === 1 ? "" : times}aₙ${joinTerm(add)}${p(add, "으로/로")} 정의된 수열에서 ${term(steps)}의 값은?`, values[steps - 1], "", ["n에 1, 2, 3, …을 차례로 넣어요.", `${values.map(num).join(" → ")}이므로 ${term(steps)} = ${num(values[steps - 1])}`], SIGNED);
};

// ═══ 미적분Ⅰ ═════════════════════════════════════════════════

const functionLimit: Generator = (_g, d) => {
  const id = "function-limit";
  const kind = pickFrom(level(d, ["plug", "cancel"], ["cancel", "infinity", "continuous", "plug"], ["infinity", "continuous", "missing", "cancelCubic"]));
  const [a, b] = [nonZero(-6, 6), nonZero(-7, 7)];
  if (kind === "plug") {
    const x = nonZero(-3, 4);
    const f = [nonZero(-3, 3), b, a];
    return ask(id, `x가 ${num(x)}에 한없이 가까워질 때, ${poly(f)}의 극한값은?`, valueAt(f, x), "", [`다항함수의 극한값은 x = ${num(x)}${p(x, "을/를")} 넣은 함숫값과 같아요.`, `${num(f[0])} × ${x * x}${joinTerm(f[1] * x)}${joinTerm(f[2])} = ${num(valueAt(f, x))}`], SIGNED);
  }
  if (kind === "infinity") {
    const [m, n] = [randomInt(1, 9), randomInt(1, 9)];
    return askFraction(id, `x가 한없이 커질 때, (${quadratic(m, a, b)})/(${quadratic(n, nonZero(-6, 6), nonZero(-6, 6))})의 극한값은?`, m, n, ["분모의 가장 높은 차수인 x²으로 분모와 분자를 나눠요.", `이차항의 계수만 남아 ${m}/${n}`]);
  }
  if (kind === "cancelCubic") {
    const k = randomInt(1, 6);
    return ask(id, `x가 ${k}에 한없이 가까워질 때, (x³ − ${k ** 3})/(x − ${k})의 극한값은?`, 3 * k * k, "", [`x³ − ${k ** 3} = (x − ${k})(x² + ${coef(k, "x")} + ${k * k})${p(k * k, "으로/로")} 약분해요.`, `x = ${josa(k, "을/를")} 넣으면 ${k * k} × 3 = ${3 * k * k}`]);
  }
  // (x − a)(x − c)/(x − a) → a − c
  const c = nonZero(-7, 7);
  const text = quadratic(1, -(a + c), a * c);
  const value = a - c;
  const reduce = `분자는 ${factor(1, -a)}${factor(1, -c)}${p(c, "으로/로")} 인수분해돼요.`;
  if (kind === "continuous") {
    return ask(id, `함수 f(x)가 x ≠ ${num(a)}일 때 (${text})/(x${joinTerm(-a)}), x = ${num(a)}일 때 k예요. f(x)가 x = ${num(a)}에서 연속일 때, 상수 k의 값은?`, value, "", [`연속이면 x가 ${num(a)}에 가까워질 때의 극한값이 k와 같아요. ${reduce}`, `k = ${num(a)}${joinTerm(-c)} = ${num(value)}`], SIGNED);
  }
  if (kind === "missing") {
    return ask(id, `x가 ${num(a)}에 한없이 가까워질 때, (x² + kx${joinTerm(a * c)})/(x${joinTerm(-a)})의 극한값이 존재해요. 상수 k의 값은?`, -(a + c), "", ["분모가 0에 가까워지므로 분자도 0에 가까워져야 해요.", `${a * a}${joinTerm(a, "k")}${joinTerm(a * c)} = 0이므로 k = ${num(-(a + c))}`], SIGNED);
  }
  return ask(id, `x가 ${num(a)}에 한없이 가까워질 때, (${text})/(x${joinTerm(-a)})의 극한값은?`, value, "", [reduce, `약분하고 x = ${num(a)}${p(a, "을/를")} 넣으면 ${num(a)}${joinTerm(-c)} = ${num(value)}`], SIGNED);
};

/** 다항식의 도함수 계수 */
export const derive = (f: number[]) => f.slice(0, -1).map((c, i) => c * (f.length - 1 - i));

const derivative: Generator = (_g, d) => {
  const id = "derivative";
  const kind = pickFrom(level(d, ["formula", "value"], ["formula", "value", "average", "slope"], ["tangent", "value", "product", "slope"]));
  const cubic = d !== "easy" || Math.random() < 0.4;
  const f = [...(cubic ? [nonZero(-3, 3)] : []), nonZero(-5, 5), nonZero(-7, 7), nonZero(-9, 9)];
  const prime = derive(f);
  const x = nonZero(-3, 3);
  const text = poly(f);
  const rule = `f′(x) = ${poly(prime)}`;
  if (kind === "formula") return askPoly(id, `함수 f(x) = ${text}의 도함수 f′(x)는?`, prime, "", ["xⁿ을 미분하면 지수가 앞으로 나오고 지수는 1 줄어요.", rule]);
  if (kind === "average") {
    const to = x + randomInt(1, 4);
    const value = (valueAt(f, to) - valueAt(f, x)) / (to - x);
    return ask(id, `함수 f(x) = ${text}에서 x의 값이 ${num(x)}에서 ${num(to)}까지 변할 때의 평균변화율은?`, value, "", [`f(${num(to)}) = ${num(valueAt(f, to))}, f(${num(x)}) = ${num(valueAt(f, x))}`, `(${num(valueAt(f, to))} − ${paren(valueAt(f, x))}) ÷ ${to - x} = ${num(value)}`], SIGNED);
  }
  if (kind === "product") {
    const [a, b, c, e] = [randomInt(1, 4), nonZero(-5, 5), nonZero(-4, 4), nonZero(-6, 6)];
    const value = a * (x * x + c * x + e) + (a * x + b) * (2 * x + c);
    return ask(id, `함수 f(x) = (${coef(a, "x")}${joinTerm(b)})(${quadratic(1, c, e)})에 대하여 f′(${num(x)})의 값은?`, value, "", [`곱의 미분법: f′(x) = ${a === 1 ? "" : a}(${quadratic(1, c, e)}) + (${coef(a, "x")}${joinTerm(b)})(2x${joinTerm(c)})`, `x = ${num(x)}${p(x, "을/를")} 넣으면 ${num(value)}`], SIGNED);
  }
  const slope = valueAt(prime, x);
  const touching = graph({ curve: { type: "poly", c: f }, x: [x - 2.2, x + 2.2], guides: [{ through: { x, y: valueAt(f, x) }, slope }], points: [{ x, y: valueAt(f, x), label: "P" }] });
  if (kind === "tangent") {
    const y = valueAt(f, x);
    return askPoly(id, `곡선 y = ${text} 위의 점 ${point(x, y)}에서의 접선의 방정식은?\ny = ?`, [slope, y - slope * x], "y = ", [`y′ = ${poly(prime)}이므로 접선의 기울기는 ${num(slope)}`, `점 ${point(x, y)}${p(y, "을/를")} 지나므로 y = ${poly([slope, y - slope * x])}`], touching);
  }
  const extra = kind === "slope" ? { ...SIGNED, ...touching } : SIGNED;
  return ask(id, kind === "slope" ? `곡선 y = ${text} 위의 x좌표가 ${num(x)}인 점에서의 접선의 기울기는?` : `함수 f(x) = ${text}에 대하여 f′(${num(x)})의 값은?`, slope, "", [rule, `x = ${num(x)}${p(x, "을/를")} 넣으면 ${num(slope)}`], extra);
};

const derivativeUse: Generator = (_g, d) => {
  const id = "derivative-use";
  const kind = pickFrom(level(d, ["where", "velocity"], ["where", "extreme", "velocity", "increase"], ["extreme", "roots", "interval", "acceleration"]));
  // f′(x) = 3a(x − u)(x − v), u + v는 짝수
  const u = randomInt(-3, 1);
  const v = u + 2 * randomInt(1, 2);
  const a = d === "easy" ? 1 : pickFrom([1, -1]);
  const base = [a, (-3 * a * (u + v)) / 2, 3 * a * u * v];
  let c = nonZero(-9, 9);
  const [high, low] = a > 0 ? [u, v] : [v, u];
  if (kind === "roots") {
    // 극댓값·극솟값의 부호로 실근의 개수를 정한다
    const want = randomInt(1, 3);
    const [top, bottom] = [valueAt([...base, 0], high), valueAt([...base, 0], low)];
    c = want === 3 ? -Math.round((top + bottom) / 2) : want === 2 ? -pickFrom([top, bottom]) : -top - randomInt(1, 9);
    const f = [...base, c];
    return ask(id, `삼차방정식 ${poly(f)} = 0의 서로 다른 실근은 모두 몇 개일까요?`, want, "개", [`왼쪽을 f(x)라 하면 극댓값은 ${num(top + c)}, 극솟값은 ${num(bottom + c)}`, want === 3 ? "극댓값은 양수, 극솟값은 음수이므로 x축과 세 번 만나요. 3개" : want === 2 ? "극값 하나가 0이므로 x축과 한 번 접하고 한 번 더 만나요. 2개" : "두 극값의 부호가 같으므로 x축과 한 번만 만나요. 1개"]);
  }
  const f = [...base, c];
  const prime = `f′(x) = ${poly(derive(f))} = ${num(3 * a)}${u * v === 0 ? "x" : factor(1, -u)}${factor(1, -(v === 0 ? u : v))}`;
  const isMax = Math.random() < 0.5;
  const at = isMax ? high : low;
  const name = isMax ? "극대" : "극소";
  const cubic = (more: Partial<Graph>, from = u, to = v) => graph({ curve: { type: "poly", c: f }, x: [from - (v - u) * 0.45, to + (v - u) * 0.45], ...more });
  const peak = cubic({ points: [{ x: at, y: valueAt(f, at), label: name }] });
  if (kind === "where") return ask(id, `함수 f(x) = ${poly(f)}${p(c, "이/가")} ${name}가 되는 x의 값은?`, at, "", [prime, `f′(x)의 부호가 ${isMax ? "양에서 음으로" : "음에서 양으로"} 바뀌는 x = ${num(at)}`], { ...SIGNED, ...peak });
  if (kind === "extreme") return ask(id, `함수 f(x) = ${poly(f)}의 ${isMax ? "극댓값" : "극솟값"}은?`, valueAt(f, at), "", [prime, `x = ${num(at)}에서 ${name}이므로 f(${num(at)}) = ${num(valueAt(f, at))}`], { ...SIGNED, ...peak });
  if (kind === "increase") {
    return ask(id, `함수 f(x) = ${poly(f)}의 그래프가 ${a > 0 ? "감소" : "증가"}하는 구간은 a ≤ x ≤ b예요. ${isMax ? "a" : "b"}의 값은?`, isMax ? u : v, "", [prime, `f′(x)가 ${a > 0 ? "0 이하" : "0 이상"}인 구간은 ${num(u)} ≤ x ≤ ${num(v)}이므로 ${isMax ? "a" : "b"} = ${num(isMax ? u : v)}`], { ...SIGNED, ...cubic({ guides: [{ x: u, label: "x = a" }, { x: v, label: "x = b" }] }) });
  }
  if (kind === "interval") {
    const [from, to] = [u - randomInt(0, 2), v + randomInt(0, 2)];
    const values = [from, u, v, to].map((x) => valueAt(f, x));
    const value = isMax ? Math.max(...values) : Math.min(...values);
    return ask(id, `${num(from)} ≤ x ≤ ${num(to)}에서 함수 f(x) = ${poly(f)}의 ${isMax ? "최댓값" : "최솟값"}은?`, value, "", [`극값은 f(${num(u)}) = ${num(values[1])}, f(${num(v)}) = ${num(values[2])}`, `양 끝의 값은 f(${num(from)}) = ${num(values[0])}, f(${num(to)}) = ${num(values[3])}이므로 ${isMax ? "최댓값" : "최솟값"}은 ${josa(num(value), "이에요/예요")}.`], { ...SIGNED, ...cubic({ x: [from - 0.6, to + 0.6], guides: [{ x: from }, { x: to }] }) });
  }
  const [m, n, k, t] = [randomInt(1, 2), nonZero(-6, 6), nonZero(-9, 9), randomInt(1, 5)];
  const position = [m, n, k, 0];
  const speed = derive(position);
  if (kind === "acceleration") {
    const value = valueAt(derive(speed), t);
    return ask(id, `수직선 위를 움직이는 점 P의 시각 t에서의 위치가 x = ${poly(position, "t")}예요. 시각 t = ${t}에서 점 P의 가속도는?`, value, "", [`속도는 ${poly(speed, "t")}, 가속도는 ${poly(derive(speed), "t")}`, `t = ${josa(t, "을/를")} 넣으면 ${num(value)}`], SIGNED);
  }
  return ask(id, `수직선 위를 움직이는 점 P의 시각 t에서의 위치가 x = ${poly(position, "t")}예요. 시각 t = ${t}에서 점 P의 속도는?`, valueAt(speed, t), "", [`위치를 미분하면 속도는 ${poly(speed, "t")}`, `t = ${josa(t, "을/를")} 넣으면 ${num(valueAt(speed, t))}`], SIGNED);
};

/** 정적분이 정수가 되게: x² 계수는 3의 배수, x 계수는 2의 배수 */
function integrable(d: Parameters<Generator>[1]): number[] {
  return [...(d === "easy" ? [] : [3 * nonZero(-2, 3)]), 2 * nonZero(-4, 5), nonZero(-7, 7)];
}
const integrate = (f: number[]) => [...f.map((c, i) => c / (f.length - i)), 0];

const integral: Generator = (_g, d) => {
  const id = "integral";
  const kind = pickFrom(level(d, ["definite", "indefinite"], ["definite", "indefinite", "area", "travel"], ["definite", "area", "travel", "unknown"]));
  if (kind === "indefinite") {
    const f = [2 * nonZero(-5, 5), nonZero(-9, 9)];
    const C = nonZero(-9, 9);
    return askPoly(id, `f′(x) = ${poly(f)}, f(0) = ${num(C)}일 때, f(x)는?`, [f[0] / 2, f[1], C], "", [`적분하면 f(x) = ${poly([f[0] / 2, f[1], 0])} + C 꼴이에요.`, `f(0) = C = ${num(C)}이므로 f(x) = ${poly([f[0] / 2, f[1], C])}`]);
  }
  if (kind === "area") {
    const u = randomInt(-4, 3);
    const gap = randomInt(1, 6);
    const v = u + gap;
    const text = quadratic(1, -(u + v), u * v);
    return askFraction(id, `곡선 y = ${text}${u * v ? p(u * v, "과/와") : "와"} x축으로 둘러싸인 부분의 넓이는?`, gap ** 3, 6, [`x축과 만나는 점은 x = ${num(u)}, x = ${num(v)}`, `넓이는 (두 점 사이의 거리)³ ÷ 6 = ${gap ** 3}/6`], graph({ curve: { type: "poly", c: [1, -(u + v), u * v] }, x: [u - gap * 0.35, v + gap * 0.35], shade: [u, v] }));
  }
  const from = randomInt(-2, 1);
  const to = from + randomInt(1, 3);
  const f = integrable(d);
  const F = integrate(f);
  const value = valueAt(F, to) - valueAt(F, from);
  if (kind === "travel") {
    // 속도가 늘 양수라 움직인 거리 = 속도의 정적분
    const v = [2 * randomInt(1, 4), randomInt(1, 9)];
    const t = randomInt(2, 7);
    const distance = (v[0] / 2) * t * t + v[1] * t;
    return ask(id, `수직선 위를 움직이는 점 P의 시각 t에서의 속도가 ${josa(poly(v, "t"), "이에요/예요")}. t = 0부터 t = ${t}까지 점 P가 움직인 거리는?`, distance, "", [`속도를 적분하면 ${poly([v[0] / 2, v[1], 0], "t")}`, `t = ${josa(t, "을/를")} 넣으면 ${distance}`], graph({ curve: { type: "poly", c: v }, x: [-0.15 * t, 1.25 * t], shade: [0, t], axes: ["t", "v"] }));
  }
  if (kind === "unknown") {
    const [a, k] = [nonZero(-6, 6), randomInt(1, 5)];
    return ask(id, `정적분 ∫ (2x + a) dx의 값이 ${num(k * k + a * k)}일 때, 상수 a의 값은? (x = 0부터 ${k}까지)`, a, "", [`적분하면 x² + ax이므로 ${k * k} + ${coef(k, "a")} = ${num(k * k + a * k)}`, `a = ${num(a)}`], SIGNED);
  }
  return ask(id, integralText(`(${poly(f)})`, num(from), num(to)), value, "", [`한 부정적분은 F(x) = ${poly(F)}`, `F(${num(to)}) − F(${num(from)}) = ${num(valueAt(F, to))} − ${paren(valueAt(F, from))} = ${num(value)}`], { ...SIGNED, ...graph({ curve: { type: "poly", c: f }, x: [from - 0.8, to + 0.8], shade: [from, to] }) });
};

export const HIGH2_GENERATORS: Record<string, Generator> = {
  "exponent-root": exponentRoot,
  logarithm,
  "exp-log-equation": expLogEquation,
  "trig-function": trigFunction,
  "sine-cosine-law": sineCosineLaw,
  sequence,
  sigma,
  "function-limit": functionLimit,
  derivative,
  "derivative-use": derivativeUse,
  integral,
};
