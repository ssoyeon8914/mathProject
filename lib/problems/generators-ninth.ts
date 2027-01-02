/** 중3 문제: 제곱근·근호 / 곱셈 공식·인수분해·이차방정식·이차함수 / 삼각비·원 / 산포도·상자그림·산점도 */
import type { Difficulty, Grade, Problem } from "@/types/problem";
import { formatFraction, gcd, josa, makeStory as make, pickFrom, randomInt, shuffle, simplifyFraction } from "./utils";
import { coef, joinTerm, nonZero, num, p, paren } from "./generators-secondary";

export type Generator = (grade: Grade, difficulty: Difficulty) => Problem;

export const fits = "□에 알맞은 수는?";
export const level = <T,>(difficulty: Difficulty, easy: T, medium: T, hard: T): T => ({ easy, medium, hard })[difficulty];

/** 수로 답하는 문제. 답이 음수일 수 있는 유형은 늘 − 키를 보여 준다(자판 모양이 힌트가 되지 않게) */
export function ask(topicId: string, prompt: string, value: number, unit: string, steps: string[], extra: Partial<Problem> = {}): Problem {
  return make(topicId, { prompt, answer: String(value), displayAnswer: `${num(value)}${unit}`, steps, ...extra });
}
export const SIGNED = { allowNegativeInput: true };

export function choose(topicId: string, prompt: string, answer: string, choices: string[], steps: string[], extra: Partial<Problem> = {}): Problem {
  return make(topicId, { prompt, answer, choices, steps, inputType: "choice", ...extra });
}

export function askFraction(topicId: string, prompt: string, top: number, bottom: number, steps: string[], extra: Partial<Problem> = {}): Problem {
  const f = simplifyFraction(top, bottom);
  const answer = formatFraction(f.num, f.den);
  return make(topicId, { prompt, answer, inputType: "fraction", steps: f.den === bottom || steps[steps.length - 1].endsWith(` ${answer}`) ? steps : [...steps, `약분하면 ${answer}`], ...extra });
}

/** ax² + bx + c를 화면용으로 (0인 항은 쓰지 않는다) */
export function quadratic(a: number, b: number, c: number): string {
  return `${coef(a, "x²")}${b ? joinTerm(b, "x") : ""}${c ? joinTerm(c) : ""}`;
}
/** (ax + b) */
export const factor = (a: number, b: number) => `(${coef(a, "x")}${joinTerm(b)})`;

/** 제곱인 인수가 없는 수 (근호 안에 남는 수) */
const SQUARE_FREE = [2, 3, 5, 6, 7, 10];
/** 제곱수가 아닌 수 */
const notSquare = (min: number, max: number) => {
  let n = 4;
  while (Number.isInteger(Math.sqrt(n))) n = randomInt(min, max);
  return n;
};

// ═══ 수와 연산 ═══════════════════════════════════════════════

const squareRoot: Generator = (_g, d) => {
  const id = "square-root";
  const kind = pickFrom(level(d, ["root", "value", "compare"], ["value", "compare", "between", "irrational"], ["between", "irrational", "compare", "natural", "mixed"]));
  const a = randomInt(2, level(d, 12, 15, 20));
  if (kind === "root") {
    const positive = Math.random() < 0.5;
    return ask(id, `${a * a}의 ${positive ? "양" : "음"}의 제곱근은?`, positive ? a : -a, "", [`제곱해서 ${josa(a * a, "이/가")} 되는 수는 ${a}, ${josa(`−${a}`, "이에요/예요")}.`, `${positive ? "양" : "음"}의 제곱근은 ${josa(num(positive ? a : -a), "이에요/예요")}.`], SIGNED);
  }
  if (kind === "value") {
    if (Math.random() < 0.5) {
      return ask(id, `√((−${a})²) = ?`, a, "", [`(−${a})² = ${a * a}`, `√${a * a} = ${a} (근호를 벗기면 양수예요)`], SIGNED);
    }
    const minus = Math.random() < 0.5;
    return ask(id, `${minus ? "−" : ""}√${a * a} = ?`, minus ? -a : a, "", [`${a}² = ${a * a}이므로 √${a * a} = ${a}`, `답은 ${josa(num(minus ? -a : a), "이에요/예요")}.`], SIGNED);
  }
  if (kind === "compare") {
    const inside = notSquare(Math.max(2, a * a - 9), a * a + 9);
    const rootFirst = Math.random() < 0.5;
    const answer = a * a > inside === rootFirst ? "<" : ">";
    const [left, right] = rootFirst ? [`√${inside}`, a] : [a, `√${inside}`];
    return choose(id, `${left} ○ ${right} — ○에 알맞은 기호는?`, answer, [">", "=", "<"], [`${a} = √${a * a}`, `근호 안의 수 ${josa(inside, "과/와")} ${josa(a * a, "을/를")} 비교하면 알맞은 기호는 ${answer}`]);
  }
  if (kind === "between") {
    const low = notSquare(2, level(d, 20, 40, 90));
    let high = low;
    while (Math.floor(Math.sqrt(high)) <= Math.floor(Math.sqrt(low))) high = notSquare(low + 5, low + level(d, 30, 60, 150));
    const [from, to] = [Math.floor(Math.sqrt(low)) + 1, Math.floor(Math.sqrt(high))];
    return ask(id, `√${josa(low, "과/와")} √${high} 사이에 있는 자연수는 모두 몇 개일까요?`, to - from + 1, "개", [
      `자연수 n에 대하여 ${low} < n² < ${high}인 n을 찾아요.`,
      `${[...new Set([from, to])].map((n) => `${n}² = ${n * n}`).join(", ")}이므로 ${from === to ? `n은 ${from} 하나뿐이에요. 1개` : `${from}부터 ${to}까지 ${to - from + 1}개`}`,
    ]);
  }
  if (kind === "natural") {
    const free = pickFrom(SQUARE_FREE);
    const k = randomInt(1, 5);
    const inside = free * k * k;
    return ask(id, `√(${inside} × n)이 자연수가 되게 하는 가장 작은 자연수 n은?`, free, "", [`${inside} = ${k > 1 ? `${k}² × ` : ""}${free}`, `근호 안이 제곱수가 되려면 ${josa(free, "을/를")} 곱해야 해요. n = ${free}`]);
  }
  if (kind === "mixed") {
    const b = randomInt(2, 12);
    const n = randomInt(2, 30);
    return ask(id, `(√${n})² − √${b * b} = ?`, n - b, "", [`(√${n})² = ${n}, √${b * b} = ${b}`, `${n} − ${b} = ${num(n - b)}`], SIGNED);
  }
  const answer = `√${notSquare(2, 60)}`;
  const q = randomInt(3, 9);
  return choose(id, "다음 중 무리수는?", answer, shuffle([answer, `√${a * a}`, `−${randomInt(1, q - 1)}/${q}`, `0.${randomInt(11, 98)}`]), ["분수로 나타낼 수 없는 수가 무리수예요.", `√${a * a} = ${a}처럼 근호가 벗겨지면 유리수예요.`, `근호를 벗길 수 없는 ${josa(answer, "이/가")} 무리수예요.`]);
};

const radical: Generator = (_g, d) => {
  const id = "radical";
  const kind = pickFrom(level(d, ["out", "in", "sum"], ["out", "sum", "product", "simplifySum"], ["simplifySum", "product", "rationalize", "conjugate"]));
  const free = pickFrom(level(d, [2, 3, 5], SQUARE_FREE, SQUARE_FREE));
  const k = randomInt(2, level(d, 6, 8, 9));
  const fill = (equation: string, value: number, steps: string[]) => ask(id, `${equation} — ${fits}`, value, "", steps, SIGNED);
  if (kind === "out") return fill(`√${k * k * free} = □√${free}`, k, [`${k * k * free} = ${k}² × ${free}`, `제곱인 수는 근호 밖으로 나와요: √${k * k * free} = ${k}√${free}`]);
  if (kind === "in") return fill(`${k}√${free} = √□`, k * k * free, ["근호 밖의 수는 제곱해서 근호 안에 넣어요.", `${k}² × ${free} = ${k * k * free}`]);
  if (kind === "rationalize") {
    const times = randomInt(2, 9);
    return ask(id, `${times * free}/√${free}의 분모를 유리화하면 □√${free}${p(free, "이에요/예요")}. ${fits}`, times, "", [`분모와 분자에 √${josa(free, "을/를")} 곱해요.`, `${times * free}√${free} ÷ ${free} = ${times}√${free}`], SIGNED);
  }
  if (kind === "conjugate") {
    let [a, b] = [0, 0];
    while (a === b) [a, b] = [notSquare(2, 20), notSquare(2, 20)];
    return ask(id, `(√${a} + √${b})(√${a} − √${b}) = ?`, a - b, "", ["(a + b)(a − b) = a² − b²을 이용해요.", `${a} − ${b} = ${num(a - b)}`], SIGNED);
  }
  if (kind === "product") {
    // √(g·m) × √(g·n) = g√(mn)
    const g = pickFrom([2, 3, 5, 7]);
    const [m, n] = pickFrom([[2, 3], [2, 5], [3, 5], [1, 2], [1, 3], [2, 7], [1, 5]].filter((pair) => !pair.includes(g))); // √9처럼 바로 벗겨지는 수는 빼고
    const [x, y] = shuffle([g * m, g * n]);
    return fill(`√${x} × √${y} = □√${m * n}`, g, [`근호 안끼리 곱해요: √${x * y}`, `${x * y} = ${g}² × ${m * n}이므로 ${g}√${m * n}`]);
  }
  const b = randomInt(2, level(d, 6, 8, 9));
  const plus = Math.random() < 0.5;
  const same = !plus && k === b;
  const second = same ? b + 1 : b;
  const total = plus ? k + second : k - second;
  const op = plus ? "+" : "−";
  const combine = `근호 부분이 같으면 앞의 수끼리 계산해요: ${k} ${op} ${second} = ${num(total)}`;
  if (kind === "sum") return fill(`${k}√${free} ${op} ${second}√${free} = □√${free}`, total, [combine, `□ = ${num(total)}`]);
  return fill(`√${k * k * free} ${op} √${second * second * free} = □√${free}`, total, [`√${k * k * free} = ${k}√${free}, √${second * second * free} = ${second}√${free}`, combine]);
};

// ═══ 변화와 관계 ═════════════════════════════════════════════

const expansion: Generator = (_g, d) => {
  const id = "expansion";
  const kind = pickFrom(level(d, ["square", "coefficient", "difference"], ["square", "coefficient", "difference", "numbers"], ["general", "bigSquare", "numbers"]));
  const a = nonZero(-level(d, 6, 9, 9), 9);
  if (kind === "square") {
    return ask(id, `(x${joinTerm(a)})² = x² + □x + ${a * a} — ${fits}`, 2 * a, "", [`${a > 0 ? "(x + a)² = x² + 2ax + a²" : "(x − a)² = x² − 2ax + a²"}`, `x의 계수는 2 × ${paren(a)} = ${num(2 * a)}`], SIGNED);
  }
  if (kind === "difference") {
    const n = randomInt(2, 12);
    const answer = `x² − ${n * n}`;
    return choose(id, `(x + ${n})(x − ${n})${p(n, "을/를")} 전개하면?`, answer, shuffle([answer, `x² + ${n * n}`, `x² − ${2 * n}x − ${n * n}`, `x² − ${2 * n}x + ${n * n}`]), ["(a + b)(a − b) = a² − b²이에요.", `x² − ${n}² = ${answer}`]);
  }
  if (kind === "numbers") {
    const base = pickFrom([20, 30, 40, 50, 100, 200]);
    const gap = randomInt(1, 5);
    return ask(id, `곱셈 공식을 이용하여 ${base + gap} × ${josa(base - gap, "을/를")} 계산하면 얼마일까요?`, base * base - gap * gap, "", [`(${base} + ${gap})(${base} − ${gap}) = ${base}² − ${gap}²`, `${base * base} − ${gap * gap} = ${base * base - gap * gap}`]);
  }
  if (kind === "bigSquare") {
    const m = randomInt(2, 5);
    const n = randomInt(1, 7);
    const answer = quadratic(m * m, 2 * m * n, n * n);
    return choose(id, `${factor(m, n)}²을 전개하면?`, answer, shuffle([answer, quadratic(m * m, 0, n * n), quadratic(m * m, m * n, n * n), quadratic(m, 2 * m * n, n * n)]), ["(a + b)² = a² + 2ab + b²이에요.", `(${m}x)² + 2 × ${m}x × ${n} + ${n}² = ${answer}`]);
  }
  const b = nonZero(-9, 9);
  const [m, n] = kind === "general" ? [randomInt(2, 4), randomInt(1, 4)] : [1, 1];
  const askX = Math.random() < 0.7;
  const outer = m * b;
  const inner = a * n;
  return ask(id, `${factor(m, a)}${factor(n, b)}의 전개식에서 ${askX ? "x의 계수는" : "상수항은"}?`, askX ? outer + inner : a * b, "", askX
    ? ["x가 나오는 곱만 모아요.", `${coef(m, "x")} × ${paren(b)} + ${paren(a)} × ${coef(n, "x")}의 계수는 ${num(outer)}${joinTerm(inner)} = ${num(outer + inner)}`]
    : ["상수항은 수끼리 곱한 값이에요.", `${paren(a)} × ${paren(b)} = ${num(a * b)}`], SIGNED);
};

/** m과 서로소인 수를 뽑는다: 괄호 안에 공통인수가 남으면 덜 된 인수분해가 된다 */
function coprime(m: number, draw: () => number): number {
  let n = draw();
  while (gcd(m, Math.abs(n)) !== 1) n = draw();
  return n;
}

const factoring: Generator = (_g, d) => {
  const id = "factoring";
  const kind = pickFrom(level(d, ["common", "difference", "pair"], ["pair", "difference", "perfect", "choose"], ["general", "perfect", "choose", "bigDifference"]));
  const fill = (equation: string, value: number, steps: string[]) => ask(id, `${equation} — ${fits}`, value, "", steps, SIGNED);
  if (kind === "common") {
    const [k, m] = [randomInt(2, 7), randomInt(1, 5)];
    const n = coprime(m, () => nonZero(-7, 7));
    return fill(`${coef(k * m, "x²")}${joinTerm(k * n, "x")} = ${k}x(${coef(m, "x")} + □)`, n, [`두 항에 모두 들어 있는 ${k}x로 묶어요.`, `${coef(k * n, "x")} ÷ ${k}x = ${num(n)}`]);
  }
  if (kind === "difference" || kind === "bigDifference") {
    const m = kind === "bigDifference" ? randomInt(2, 7) : 1;
    const n = coprime(m, () => randomInt(2, 13));
    return fill(`${coef(m * m, "x²")} − ${n * n} = (${coef(m, "x")} + ${n})(${coef(m, "x")} − □)`, n, ["a² − b² = (a + b)(a − b)를 이용해요.", `${n * n} = ${n}²이므로 □ = ${n}`]);
  }
  if (kind === "perfect") {
    const n = nonZero(-12, 12);
    return ask(id, `x²${joinTerm(2 * n, "x")} + □가 완전제곱식이 되도록 할 때, ${fits}`, n * n, "", ["x의 계수의 반을 제곱해요.", `${paren(2 * n)} ÷ 2 = ${num(n)}, ${paren(n)}² = ${n * n}`], SIGNED);
  }
  const a = nonZero(-9, 9);
  let b = a;
  while (Math.abs(a) === Math.abs(b)) b = nonZero(-9, 9);
  const text = quadratic(1, a + b, a * b);
  const find = `곱이 ${num(a * b)}, 합이 ${num(a + b)}인 두 수는 ${num(a)}, ${josa(num(b), "이에요/예요")}.`;
  if (kind === "pair") return fill(`${text} = ${factor(1, a)}(x + □)`, b, [find, `□ = ${num(b)}`]);
  if (kind === "choose") {
    const pair = (x: number, y: number) => `${factor(1, x)}${factor(1, y)}`;
    return choose(id, `${text}의 인수분해로 알맞은 것은?`, pair(a, b), shuffle([pair(a, b), pair(-a, -b), pair(a, -b), pair(-a, b)]), [find, `${text} = ${pair(a, b)}`]);
  }
  const [m, n] = [randomInt(2, 4), randomInt(1, 3)];
  const [c, e] = [coprime(m, () => nonZero(-9, 9)), coprime(n, () => nonZero(-9, 9))];
  return fill(`${quadratic(m * n, m * e + c * n, c * e)} = ${factor(m, c)}(${coef(n, "x")} + □)`, e, ["전개했을 때 상수항이 같아야 해요.", `${paren(c)} × □ = ${num(c * e)}이므로 □ = ${num(e)}`]);
};

const quadraticEquation: Generator = (_g, d) => {
  const id = "quadratic-equation";
  const kind = pickFrom(level(d, ["square", "roots", "factored"], ["roots", "coefficient", "double", "numbers"], ["roots", "coefficient", "double", "formula", "numbers"]));
  if (kind === "square") {
    const [n, s] = [randomInt(2, 12), randomInt(0, 5)];
    const larger = Math.random() < 0.5;
    const root = (larger ? n : -n) + s;
    return ask(id, `이차방정식 ${s ? `(x − ${s})²` : "x²"} = ${n * n}의 두 근 중에서 더 ${larger ? "큰" : "작은"} 근은?`, root, "", [`${s ? `x − ${s}` : "x"} = ±${n}`, `더 ${larger ? "큰" : "작은"} 근은 ${s ? `${num(larger ? n : -n)} + ${s} = ` : ""}${num(root)}`], SIGNED);
  }
  if (kind === "numbers") {
    const n = randomInt(3, level(d, 9, 15, 25));
    const gap = d === "hard" ? 2 : 1;
    return ask(id, `${gap === 2 ? `연속하는 두 ${n % 2 ? "홀수" : "짝수"}` : "연속하는 두 자연수"}의 곱이 ${n * (n + gap)}일 때, 두 수 중에서 작은 수는?`, n, "", [`작은 수를 x라 하면 x(x + ${gap}) = ${n * (n + gap)}`, `x² + ${coef(gap, "x")} − ${n * (n + gap)} = (x − ${n})(x + ${n + gap}) = 0`, `x는 자연수이므로 x = ${n}`]);
  }
  if (kind === "double") {
    const n = nonZero(-12, 12);
    return ask(id, `이차방정식 x²${joinTerm(2 * n, "x")} + k = 0이 중근을 가질 때, k의 값은?`, n * n, "", ["중근을 가지려면 왼쪽이 완전제곱식이어야 해요.", `k = (${num(2 * n)} ÷ 2)² = ${n * n}`], SIGNED);
  }
  if (kind === "formula") {
    // (x + h)² = r, r은 제곱수가 아님
    const h = nonZero(-6, 6);
    const r = notSquare(2, 30);
    const c = h * h - r;
    return ask(id, `이차방정식 ${quadratic(1, 2 * h, c)} = 0의 해는 x = ${num(-h)} ± √□예요. ${fits}`, r, "", [`(x${joinTerm(h)})² = ${h * h}${joinTerm(-c)} = ${r}`, `x = ${num(-h)} ± √${r}`]);
  }
  const a = nonZero(-level(d, 6, 9, 12), level(d, 6, 9, 12));
  let b = a;
  while (b === a) b = nonZero(-9, 9);
  const text = quadratic(1, -(a + b), a * b);
  if (kind === "coefficient") {
    return ask(id, `이차방정식 x² + ax${joinTerm(a * b)} = 0의 한 근이 ${num(a)}일 때, a의 값은?`, -(a + b), "", [`x = ${num(a)}${p(a, "을/를")} 넣으면 ${a * a} + ${paren(a)}a${joinTerm(a * b)} = 0`, `${num(a)}a = ${num(-(a * a + a * b))}이므로 a = ${num(-(a + b))}`], SIGNED);
  }
  const larger = Math.random() < 0.5;
  const root = larger ? Math.max(a, b) : Math.min(a, b);
  const shown = `${factor(1, -a)}${factor(1, -b)}`;
  return ask(id, `이차방정식 ${kind === "factored" ? shown : text} = 0의 두 근 중에서 더 ${larger ? "큰" : "작은"} 근은?`, root, "", [
    ...(kind === "factored" ? [] : [`인수분해하면 ${shown} = 0`]),
    `x = ${num(a)} 또는 x = ${num(b)}`,
    `더 ${larger ? "큰" : "작은"} 근은 ${josa(num(root), "이에요/예요")}.`,
  ], SIGNED);
};

/** y = a(x − h)² + k의 오른쪽 식 */
export function vertexForm(a: number, h: number, k: number): string {
  return `${coef(a, h ? `(x${joinTerm(-h)})²` : "x²")}${k ? joinTerm(k) : ""}`;
}

const quadraticFunction: Generator = (_g, d) => {
  const id = "quadratic-function";
  const kind = pickFrom(level(d, ["value", "read", "shape"], ["vertex", "read", "shift", "findA"], ["complete", "graphA", "shift", "findA"]));
  const a = pickFrom([-3, -2, -1, 1, 2, 3]);
  const [h, k] = [nonZero(-5, 5), nonZero(-5, 5)];
  const askX = Math.random() < 0.5;
  const which = askX ? "x" : "y";
  const vertexStep = `꼭짓점은 (${num(h)}, ${num(k)})이므로 ${which}좌표는 ${josa(num(askX ? h : k), "이에요/예요")}.`;
  if (kind === "value") {
    const [x, c] = [nonZero(-5, 5), randomInt(-9, 9)];
    const y = a * x * x + c;
    return ask(id, `이차함수 y = ${vertexForm(a, 0, c)}에서 x = ${num(x)}일 때, y의 값은?`, y, "", [`x 자리에 ${josa(num(x), "을/를")} 넣어요.`, `y = ${num(a)} × ${x * x}${c ? joinTerm(c) : ""} = ${num(y)}`], SIGNED);
  }
  if (kind === "shape") {
    const answer = a > 0 ? "아래로 볼록" : "위로 볼록";
    return choose(id, `이차함수 y = ${vertexForm(a, Math.random() < 0.5 ? h : 0, k)}의 그래프의 모양은?`, answer, ["아래로 볼록", "위로 볼록"], [`x²의 계수는 ${num(a)}, ${a > 0 ? "양수" : "음수"}예요.`, `그래프는 ${answer}해요.`]);
  }
  if (kind === "read" || kind === "graphA") {
    const lead = a > 0 ? pickFrom([1, 2]) : pickFrom([-1, -2]);
    const [vx, vy] = [nonZero(-3, 3), lead > 0 ? randomInt(-5, 2) : randomInt(-2, 5)];
    const graph = { kind: "parabola" as const, a: lead, h: vx, k: vy };
    if (kind === "read") {
      const value = askX ? vx : vy;
      return ask(id, `이차함수의 그래프에서 꼭짓점의 ${which}좌표는?`, value, "", [`꼭짓점은 그래프가 ${lead > 0 ? "가장 낮은" : "가장 높은"} 점이에요.`, `꼭짓점은 (${num(vx)}, ${num(vy)})이므로 ${which}좌표는 ${josa(num(value), "이에요/예요")}.`], { ...SIGNED, visual: graph });
    }
    const mark = { x: vx + pickFrom([-1, 1]), y: vy + lead };
    return ask(id, `그래프의 식이 y = a${vertexForm(1, vx, vy)}일 때, 점 P를 이용하여 구한 a의 값은?`, lead, "", [`점 P의 좌표 (${num(mark.x)}, ${num(mark.y)})${p(mark.y, "을/를")} 식에 넣어요.`, `${num(mark.y)} = a × ${paren(mark.x - vx)}²${vy ? joinTerm(vy) : ""}이므로 a = ${num(lead)}`], { ...SIGNED, visual: { ...graph, mark } });
  }
  if (kind === "shift") {
    return ask(id, `이차함수 y = ${vertexForm(a, 0, 0)}의 그래프를 x축의 방향으로 ${num(h)}만큼, y축의 방향으로 ${num(k)}만큼 평행이동했어요. 꼭짓점의 ${which}좌표는?`, askX ? h : k, "", [`꼭짓점 (0, 0)도 똑같이 움직여요.`, vertexStep], SIGNED);
  }
  if (kind === "findA") {
    const x = nonZero(-4, 4);
    return ask(id, `이차함수 y = ax²의 그래프가 점 (${num(x)}, ${num(a * x * x)})${p(a * x * x, "을/를")} 지날 때, a의 값은?`, a, "", [`${num(a * x * x)} = a × ${paren(x)}²`, `a = ${num(a * x * x)} ÷ ${x * x} = ${num(a)}`], SIGNED);
  }
  if (kind === "complete") {
    const lead = pickFrom([-2, -1, 1, 2]);
    return ask(id, `이차함수 y = ${quadratic(lead, -2 * lead * h, lead * h * h + k)}의 그래프에서 꼭짓점의 ${which}좌표는?`, askX ? h : k, "", [`완전제곱식으로 고치면 y = ${vertexForm(lead, h, k)}`, vertexStep], SIGNED);
  }
  return ask(id, `이차함수 y = ${vertexForm(a, h, k)}의 그래프에서 꼭짓점의 ${which}좌표는?`, askX ? h : k, "", ["y = a(x − p)² + q의 꼭짓점은 (p, q)예요.", vertexStep], SIGNED);
};

// ═══ 도형과 측정 ═════════════════════════════════════════════

export const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [7, 24, 25], [9, 12, 15], [20, 21, 29], [12, 16, 20]];

/** [식, 값의 분자, 분모, 풀이] */
const SPECIAL: [string, number, number, string][] = [
  ["sin 30° + cos 60°", 1, 1, "1/2 + 1/2"],
  ["sin 30° × tan 45°", 1, 2, "1/2 × 1"],
  ["sin 60° × cos 30°", 3, 4, "√3/2 × √3/2"],
  ["sin 45° × cos 45°", 1, 2, "√2/2 × √2/2"],
  ["tan 30° × tan 60°", 1, 1, "√3/3 × √3"],
  ["sin 60° × tan 60°", 3, 2, "√3/2 × √3"],
  ["cos 30° × tan 30°", 1, 2, "√3/2 × √3/3"],
  ["tan 45° − sin 30°", 1, 2, "1 − 1/2"],
  ["cos 60° + tan 45°", 3, 2, "1/2 + 1"],
  ["sin 60° × tan 30°", 1, 2, "√3/2 × √3/3"],
  ["cos 30° × tan 60°", 3, 2, "√3/2 × √3"],
  ["sin 30° × cos 60°", 1, 4, "1/2 × 1/2"],
];

const trigRatio: Generator = (_g, d) => {
  const id = "trig-ratio";
  const kind = pickFrom(level(d, ["ratio"], ["ratio", "special", "length"], ["special", "length", "third", "third"]));
  // 그림: 직각 B는 왼쪽 아래, A는 오른쪽 아래, C는 위. AB가 밑변, BC가 높이
  const corners = { right: "B", acute: "A", top: "C" };
  if (kind === "special") {
    const [text, top, bottom, values] = pickFrom(SPECIAL);
    return askFraction(id, `${text} = ?`, top, bottom, [`삼각비의 값을 넣으면 ${values}`, `계산하면 ${formatFraction(top, bottom)}`]);
  }
  if (kind === "length") {
    const k = randomInt(2, 12);
    const [angle, given, asked, root, width, height] = pickFrom([
      [30, `AC = ${2 * k}cm`, "BC", "", Math.sqrt(3), 1],
      [30, `AC = ${2 * k}cm`, "AB", "√3", Math.sqrt(3), 1],
      [60, `AC = ${2 * k}cm`, "AB", "", 1, Math.sqrt(3)],
      [60, `AC = ${2 * k}cm`, "BC", "√3", 1, Math.sqrt(3)],
      [60, `AB = ${k}cm`, "BC", "√3", 1, Math.sqrt(3)],
      [45, `AB = ${k}cm`, "AC", "√2", 1, 1],
      [45, `AB = ${k}cm`, "BC", "", 1, 1],
    ] as const);
    const ratio = asked === "AC" ? "cos 45° = AB/AC" : given.startsWith("AC") ? (asked === "BC" ? `sin ${angle}° = BC/AC` : `cos ${angle}° = AB/AC`) : `tan ${angle}° = BC/AB`;
    const label = (side: string) => (given.startsWith(side) ? given.split("= ")[1] : side === asked ? "?" : "");
    return ask(id, `∠B = 90°인 직각삼각형 ABC에서 ∠A = ${angle}°, ${given}예요. ${root ? `${asked} = □${root} cm일 때, ${fits}` : `${asked}는 몇 cm일까요?`}`, k, root ? "" : "cm", [`${ratio}를 이용해요.`, `${asked} = ${k}${root}cm`], {
      visual: { kind: "rightTriangle", width, height, labels: { width: label("AB"), height: label("BC"), hypotenuse: label("AC") }, corners: { ...corners, acute: `A ${angle}°` } },
    });
  }
  const [x, y, c] = pickFrom(TRIPLES);
  const [width, height] = shuffle([x, y]);
  const name = pickFrom(["sin", "cos", "tan"] as const);
  const [top, bottom, sides] = { sin: [height, c, "BC/AC"], cos: [width, c, "AB/AC"], tan: [height, width, "BC/AB"] }[name] as [number, number, string];
  if (kind === "third") {
    // 비의 값과 한 변으로 다른 변 구하기 (sin 또는 cos)
    const times = randomInt(2, 6);
    const useSin = name !== "cos";
    const part = useSin ? height : width;
    const f = simplifyFraction(part, c);
    const side = useSin ? "BC" : "AB";
    return ask(id, `∠B = 90°인 직각삼각형 ABC에서 ${useSin ? "sin" : "cos"} A = ${f.num}/${f.den}, AC = ${f.den * times}cm예요. ${side}는 몇 cm일까요?`, f.num * times, "cm", [`${useSin ? "sin" : "cos"} A = ${side}/AC`, `${side} = ${f.den * times} × ${f.num}/${f.den} = ${f.num * times}cm`], {
      visual: { kind: "rightTriangle", width, height, labels: { width: useSin ? "" : "?", height: useSin ? "?" : "", hypotenuse: `${f.den * times}cm` }, corners },
    });
  }
  return askFraction(id, `∠B = 90°인 직각삼각형 ABC에서 AB = ${width}, BC = ${height}, AC = ${c}일 때, ${name} A의 값은?`, top, bottom, [`∠A를 기준으로 ${name} A = ${sides}예요.`, `${name} A = ${top}/${bottom}`], {
    visual: { kind: "rightTriangle", width, height, labels: { width: String(width), height: String(height), hypotenuse: String(c) }, corners },
  });
};

const circleLine: Generator = (_g, d) => {
  const id = "circle-line";
  const kind = pickFrom(level(d, ["chord", "tangentPair"], ["chord", "distance", "tangentAngle", "tangent"], ["distance", "tangent", "tangentAngle", "quad"]));
  const [x, y, c] = pickFrom(TRIPLES);
  const [half, gap] = shuffle([x, y]);
  if (kind === "chord") {
    return ask(id, `반지름이 ${c}cm인 원의 중심 O에서 현 AB까지의 거리가 ${gap}cm예요. 현 AB의 길이는 몇 cm일까요?`, half * 2, "cm", [`현의 반은 √(${c}² − ${gap}²) = ${half}cm`, `중심에서 내린 수선은 현을 반으로 나누므로 ${half} × 2 = ${half * 2}cm`], { visual: { kind: "chord", half, gap, labels: { radius: `${c}cm`, gap: `${gap}cm`, chord: "?" } } });
  }
  if (kind === "distance") {
    return ask(id, `반지름이 ${c}cm인 원에서 현 AB의 길이가 ${half * 2}cm예요. 원의 중심 O에서 현 AB까지의 거리는 몇 cm일까요?`, gap, "cm", [`현의 반은 ${half * 2} ÷ 2 = ${half}cm`, `거리는 √(${c}² − ${half}²) = ${gap}cm`], { visual: { kind: "chord", half, gap, labels: { radius: `${c}cm`, gap: "?", chord: `${half * 2}cm` } } });
  }
  if (kind === "tangent") {
    return ask(id, `반지름이 ${half}cm인 원 O 밖의 점 P에서 원에 그은 접선이 점 A에서 만나요. OP = ${c}cm일 때, PA는 몇 cm일까요?`, gap, "cm", ["접선은 접점을 지나는 반지름과 수직이에요. ∠OAP = 90°", `PA = √(${c}² − ${half}²) = ${gap}cm`]);
  }
  if (kind === "tangentPair") {
    const [pa, r] = [randomInt(5, 20), randomInt(2, 9)];
    return ask(id, `원 O 밖의 점 P에서 원에 그은 두 접선의 접점을 A, B라고 해요. PA = ${pa}cm, 반지름이 ${r}cm일 때, 사각형 OAPB의 둘레는 몇 cm일까요?`, 2 * (pa + r), "cm", [`두 접선의 길이는 같아요: PB = PA = ${pa}cm`, `${pa} × 2 + ${r} × 2 = ${2 * (pa + r)}cm`]);
  }
  if (kind === "tangentAngle") {
    const angle = level(d, 10, 5, 1) * randomInt(level(d, 4, 8, 40), level(d, 14, 28, 140));
    return ask(id, `원 O 밖의 점 P에서 원에 그은 두 접선의 접점을 A, B라고 해요. ∠APB = ${angle}°일 때, ∠AOB는 몇 도일까요?`, 180 - angle, "°", ["∠OAP = ∠OBP = 90°이고 사각형의 네 각의 합은 360°예요.", `∠AOB = 180° − ${angle}° = ${180 - angle}°`]);
  }
  const [ab, cd, bc] = [randomInt(6, 15), randomInt(6, 15), randomInt(4, 11)];
  return ask(id, `원에 외접하는 사각형 ABCD에서 AB = ${ab}cm, BC = ${bc}cm, CD = ${cd}cm예요. DA는 몇 cm일까요?`, ab + cd - bc, "cm", ["원에 외접하는 사각형은 마주 보는 두 변의 합이 같아요: AB + CD = BC + DA", `DA = ${ab} + ${cd} − ${bc} = ${ab + cd - bc}cm`]);
};

const inscribedAngle: Generator = (_g, d) => {
  const id = "inscribed-angle";
  const kind = pickFrom(level(d, ["toInscribed", "toCentral", "semicircle", "quad"], ["toInscribed", "toCentral", "semicircle", "quad", "arc"], ["quad", "arc", "isosceles", "semicircle"]));
  const unit = level(d, 5, 5, 1);
  const angle = unit * randomInt(Math.ceil(25 / unit), Math.floor(80 / unit));
  const degree = (prompt: string, value: number, steps: string[], visual?: Problem["visual"]) => ask(id, `${prompt} 몇 도일까요?`, value, "°", steps, visual ? { visual } : {});
  if (kind === "toInscribed") {
    return degree(`원 O에서 호 AB에 대한 중심각 ∠AOB = ${angle * 2}°예요. 원주각 ∠APB는`, angle, ["원주각의 크기는 중심각의 반이에요.", `∠APB = ${angle * 2}° ÷ 2 = ${angle}°`], { kind: "inscribed", angle, labels: { center: `${angle * 2}°`, edge: "?" } });
  }
  if (kind === "toCentral") {
    return degree(`원 O에서 호 AB에 대한 원주각 ∠APB = ${angle}°예요. 중심각 ∠AOB는`, angle * 2, ["중심각의 크기는 원주각의 2배예요.", `∠AOB = ${angle}° × 2 = ${angle * 2}°`], { kind: "inscribed", angle, labels: { center: "?", edge: `${angle}°` } });
  }
  if (kind === "isosceles") {
    return degree(`원 O 위의 세 점 A, B, P에서 ∠APB = ${angle}°예요. ∠OAB는`, 90 - angle, [`중심각 ∠AOB = ${angle}° × 2 = ${angle * 2}°`, `OA = OB이므로 ∠OAB = (180° − ${angle * 2}°) ÷ 2 = ${90 - angle}°`], { kind: "inscribed", angle, labels: { center: "", edge: `${angle}°` } });
  }
  if (kind === "semicircle") {
    return degree(`AB는 원 O의 지름이고 점 P는 원 위의 점이에요. ∠PAB = ${angle}°일 때, ∠PBA는`, 90 - angle, ["반원에 대한 원주각은 90°이므로 ∠APB = 90°예요.", `∠PBA = 180° − 90° − ${angle}° = ${90 - angle}°`]);
  }
  if (kind === "quad") {
    const a = angle + pickFrom([0, 30]);
    return degree(`원에 내접하는 사각형 ABCD에서 ∠A = ${a}°예요. ∠C는`, 180 - a, ["원에 내접하는 사각형은 마주 보는 두 각의 합이 180°예요.", `∠C = 180° − ${a}° = ${180 - a}°`]);
  }
  const [times, small] = [randomInt(2, 4), randomInt(10, 22)];
  return degree(`한 원에서 호 CD의 길이가 호 AB의 길이의 ${times}배예요. 호 AB에 대한 원주각이 ${small}°일 때, 호 CD에 대한 원주각은`, small * times, ["원주각의 크기는 호의 길이에 정비례해요.", `${small}° × ${times} = ${small * times}°`]);
};

// ═══ 자료와 가능성 ═══════════════════════════════════════════

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** 합이 0인 편차들. 분산이 조건에 맞을 때까지 다시 뽑는다 */
function deviations(count: number, max: number, accept: (variance: number) => boolean): number[] {
  for (;;) {
    const head = Array.from({ length: count - 1 }, () => randomInt(-max, max));
    const all = shuffle([...head, -sum(head)]);
    const variance = sum(all.map((v) => v * v)) / count;
    if (Math.abs(sum(head)) <= max && variance > 0 && accept(variance)) return all;
  }
}

const dispersion: Generator = (_g, d) => {
  const id = "dispersion";
  const kind = pickFrom(level(d, ["deviation", "value"], ["deviation", "variance", "compare"], ["variance", "deviationUnit", "compare"]));
  const count = level(d, 4, 5, 5);
  if (kind === "compare") {
    const [a, b] = shuffle(Array.from({ length: 9 }, (_, i) => i + 11)).slice(0, 2).map((v) => v / 10);
    const mean = randomInt(60, 85);
    const even = Math.random() < 0.5;
    const answer = a < b === even ? "1반" : "2반";
    return choose(id, `두 반의 수학 점수 평균은 ${mean}점으로 같고, 표준편차는 1반이 ${a}점, 2반이 ${b}점이에요. 점수가 더 ${even ? "고른" : "흩어진"} 반은?`, answer, ["1반", "2반"], ["표준편차가 작을수록 자료가 평균 가까이에 모여 있어 고르게 분포해요.", `표준편차가 더 ${even ? "작은" : "큰"} ${josa(answer, "이에요/예요")}.`]);
  }
  if (kind === "deviation") {
    const all = deviations(count, level(d, 5, 9, 9), () => true);
    const known = all.slice(0, -1);
    const answer = all[count - 1];
    return ask(id, `자료 ${count}개의 편차가 ${known.map(num).join(", ")}, x예요. x의 값은?`, answer, "", ["편차의 합은 항상 0이에요.", `${num(sum(known))} + x = 0이므로 x = ${num(answer)}`], SIGNED);
  }
  if (kind === "value") {
    const [mean, gap] = [randomInt(10, 80), nonZero(-9, 9)];
    return ask(id, `평균이 ${mean}점인 시험에서 어떤 학생의 편차가 ${num(gap)}점이에요. 이 학생의 점수는 몇 점일까요?`, mean + gap, "점", ["편차 = 변량 − 평균이에요.", `${mean} + ${paren(gap)} = ${mean + gap}점`]);
  }
  const standard = kind === "deviationUnit";
  const all = deviations(count, 6, (v) => (standard ? Number.isInteger(Math.sqrt(v)) : Number.isInteger(v)));
  const mean = randomInt(8, 30);
  const squares = sum(all.map((v) => v * v));
  const variance = squares / count;
  const answer = standard ? Math.sqrt(variance) : variance;
  return ask(id, `자료 ${all.map((v) => mean + v).join(", ")}의 ${standard ? "표준편차는" : "분산은"}?`, answer, "", [
    `평균은 ${mean * count} ÷ ${count} = ${mean}`,
    `편차의 제곱의 합은 ${all.map((v) => `${paren(v)}²`).join(" + ")} = ${squares}`,
    `분산은 ${squares} ÷ ${count} = ${variance}`,
    ...(standard ? [`표준편차는 √${variance} = ${answer}`] : []),
  ]);
};

const median = (xs: number[]) => (xs[Math.floor((xs.length - 1) / 2)] + xs[Math.ceil((xs.length - 1) / 2)]) / 2;
/** 사분위수: 중앙값을 기준으로 나눈 아래쪽·위쪽 절반의 중앙값 (자료가 홀수 개면 중앙값은 뺀다) */
function quartiles(sorted: number[]) {
  const half = Math.floor(sorted.length / 2);
  return { q1: median(sorted.slice(0, half)), q2: median(sorted), q3: median(sorted.slice(-half)) };
}

const boxPlot: Generator = (_g, d) => {
  const id = "box-plot";
  const decimal = { allowDecimalInput: true };
  if (d === "easy" || Math.random() < 0.5) {
    const unit = level(d, 2, 1, 1);
    const [min, q1, q2, q3, max] = shuffle(Array.from({ length: 20 / unit + 1 }, (_, i) => i * unit)).slice(0, 5).sort((a, b) => a - b);
    const visual = { kind: "boxPlot" as const, min, q1, median: q2, q3, max };
    const [name, value, step] = pickFrom([
      ["중앙값은", q2, "상자 안의 선이 중앙값이에요."],
      ["제1사분위수는", q1, "상자의 왼쪽 끝이 제1사분위수예요."],
      ["제3사분위수는", q3, "상자의 오른쪽 끝이 제3사분위수예요."],
      ["범위는", max - min, `범위 = 최댓값 − 최솟값 = ${max} − ${min}`],
      ["사분위범위는", q3 - q1, `사분위범위 = 제3사분위수 − 제1사분위수 = ${q3} − ${q1}`],
    ] as [string, number, string][]);
    return ask(id, `상자그림으로 나타낸 자료의 ${name}?`, value, "", [step, `답은 ${josa(value, "이에요/예요")}.`], { ...decimal, visual });
  }
  const count = level(d, 7, 7, pickFrom([8, 9, 10, 11]));
  const data = Array.from({ length: count }, () => randomInt(1, 30));
  const sorted = [...data].sort((a, b) => a - b);
  const { q1, q2, q3 } = quartiles(sorted);
  const [name, value] = pickFrom([["제1사분위수는", q1], ["제3사분위수는", q3], ["사분위범위는", q3 - q1]] as [string, number][]);
  return ask(id, `자료 ${data.join(", ")}의 ${name}?`, value, "", [
    `작은 수부터 놓으면 ${sorted.join(", ")}`,
    `중앙값은 ${q2}, 제1사분위수는 ${q1}, 제3사분위수는 ${q3}`,
    `답은 ${josa(value, "이에요/예요")}.`,
  ], decimal);
};

type Dot = { x: number; y: number };
/** 상관계수 */
function correlation(dots: Dot[]): number {
  const [mx, my] = [sum(dots.map((q) => q.x)) / dots.length, sum(dots.map((q) => q.y)) / dots.length];
  const xy = sum(dots.map((q) => (q.x - mx) * (q.y - my)));
  return xy / Math.sqrt(sum(dots.map((q) => (q.x - mx) ** 2)) * sum(dots.map((q) => (q.y - my) ** 2))) || 0;
}
/** 겹치지 않는 점 count개 (1~10점) */
function scatterDots(count: number, accept: (r: number) => boolean, slope: number): Dot[] {
  for (;;) {
    const seen = new Map<string, Dot>();
    while (seen.size < count) {
      const x = randomInt(1, 10);
      const y = slope === 0 ? randomInt(1, 10) : (slope > 0 ? x : 11 - x) + randomInt(-2, 2);
      if (y >= 1 && y <= 10) seen.set(`${x},${y}`, { x, y });
    }
    const dots = [...seen.values()];
    if (accept(correlation(dots))) return dots;
  }
}

const scatter: Generator = (_g, d) => {
  const id = "scatter";
  const intro = "학생들의 국어 점수와 영어 점수를 나타낸 산점도예요.";
  const count = level(d, 9, 12, 15);
  const kind = pickFrom(level(d, ["relation", "atLeast"], ["relation", "atLeast", "higher", "same"], ["both", "higher", "percent", "sumOver"]));
  const slope = pickFrom([1, -1, 0]);
  if (kind === "relation") {
    const dots = scatterDots(count, (r) => (slope === 0 ? Math.abs(r) < 0.15 : r * slope > 0.8), slope);
    const answer = slope > 0 ? "양의 상관관계" : slope < 0 ? "음의 상관관계" : "상관관계가 없다";
    return choose(id, `${intro} 두 점수 사이의 상관관계는?`, answer, ["양의 상관관계", "음의 상관관계", "상관관계가 없다"], [
      slope > 0 ? "국어 점수가 커질수록 영어 점수도 대체로 커져요." : slope < 0 ? "국어 점수가 커질수록 영어 점수는 대체로 작아져요." : "점이 흩어져 있어 커지거나 작아지는 경향이 없어요.",
      `그래서 답은 ‘${answer}’예요.`,
    ], { visual: { kind: "scatter", dots } });
  }
  const cut = randomInt(4, 8);
  const subject = pickFrom(["국어", "영어"] as const);
  const score = (q: Dot) => (subject === "국어" ? q.x : q.y);
  const other = subject === "국어" ? "영어" : "국어";
  const [condition, test] = {
    atLeast: [`${subject} 점수가 ${cut}점 이상인`, (q: Dot) => score(q) >= cut],
    both: [`두 점수가 모두 ${cut}점 이상인`, (q: Dot) => q.x >= cut && q.y >= cut],
    higher: [`${subject} 점수가 ${other} 점수보다 높은`, (q: Dot) => (subject === "국어" ? q.x > q.y : q.y > q.x)],
    same: ["두 점수가 같은", (q: Dot) => q.x === q.y],
    sumOver: [`두 점수의 합이 ${cut + 8}점 이상인`, (q: Dot) => q.x + q.y >= cut + 8],
    percent: [`${subject} 점수가 ${cut}점 이상인`, (q: Dot) => score(q) >= cut],
  }[kind] as [string, (q: Dot) => boolean];
  let dots: Dot[];
  let hits: number;
  const size = kind === "percent" ? 20 : count;
  do {
    // 경향도 다시 뽑는다: 음의 상관관계에서는 "합이 14점 이상" 같은 점이 아예 나올 수 없다
    dots = scatterDots(size, () => true, pickFrom([1, -1, 0]));
    hits = dots.filter(test).length;
  } while (hits === 0);
  const visual = { kind: "scatter" as const, dots };
  const how = kind === "higher" || kind === "same" ? "두 점수가 같은 점들을 잇는 대각선을 그어 보면 쉬워요." : "조건에 맞는 선을 긋고 그 안의 점을 세어요. 선 위의 점도 ‘이상’에 들어가요.";
  if (kind === "percent") {
    return ask(id, `학생 20명의 국어 점수와 영어 점수를 나타낸 산점도예요. ${condition} 학생은 전체의 몇 %일까요?`, hits * 5, "%", [how, `${hits}명이므로 ${hits}/20 × 100 = ${hits * 5}%`], { visual });
  }
  return ask(id, `${intro} ${condition} 학생은 몇 명일까요?`, hits, "명", [how, `조건에 맞는 점은 ${hits}개이므로 ${hits}명`], { visual });
};

export const NINTH_GENERATORS: Record<string, Generator> = {
  "square-root": squareRoot,
  radical,
  expansion,
  factoring,
  "quadratic-equation": quadraticEquation,
  "quadratic-function": quadraticFunction,
  "trig-ratio": trigRatio,
  "circle-line": circleLine,
  "inscribed-angle": inscribedAngle,
  dispersion,
  "box-plot": boxPlot,
  scatter,
};
