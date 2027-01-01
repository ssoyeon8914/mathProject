/** 중학교 문제 (6단계 중고등 확장의 첫 유형들) */
import type { Difficulty, Grade, Problem } from "@/types/problem";
import { createProblemId, josa, pickFrom, randomInt } from "./utils";

type Generator = (grade: Grade, difficulty: Difficulty) => Problem;

const MINUS = "−";

/** 화면용 수: 음수는 − 기호 */
export function num(n: number): string {
  return n < 0 ? `${MINUS}${-n}` : String(n);
}

/** 식 안의 수: 음수는 괄호로 (−3) */
export function paren(n: number): string {
  return n < 0 ? `(${MINUS}${-n})` : String(n);
}

/** 수 뒤에 붙는 조사만 (괄호로 감싼 음수에도 쓰려고): p(-3, "으로/로") → "으로" */
export function p(n: number, pair: Parameters<typeof josa>[1]): string {
  const w = String(Math.abs(n));
  return josa(w, pair).slice(w.length);
}

/** 0이 아닌 정수 */
export function nonZero(min: number, max: number): number {
  let n = 0;
  while (n === 0) n = randomInt(min, max);
  return n;
}

/** 계수가 붙은 항: 1x → x, −1x → −x */
export function coef(n: number, v: string): string {
  if (n === 1) return v;
  if (n === -1) return `${MINUS}${v}`;
  return `${num(n)}${v}`;
}

/** 앞 항 뒤에 이어 붙이는 항: + 3x / − 3x / + 5 / − 5 */
export function joinTerm(n: number, v = ""): string {
  const body = v ? coef(Math.abs(n), v) : String(Math.abs(n));
  return n < 0 ? ` ${MINUS} ${body}` : ` + ${body}`;
}

/** ax + b 를 계산용 문자열로 (채점용 정답) */
export function linearAnswer(a: number, b: number): string {
  const x = a === 0 ? "" : a === 1 ? "x" : a === -1 ? "-x" : `${a}x`;
  if (b === 0) return x || "0";
  return x ? `${x}${b < 0 ? "-" : "+"}${Math.abs(b)}` : String(b);
}

/** ax + b 를 화면용으로 */
export function linearDisplay(a: number, b: number): string {
  if (a === 0) return num(b);
  return `${coef(a, "x")}${b === 0 ? "" : joinTerm(b)}`;
}

// ── 정수의 계산 ───────────────────────────────────────────────
function generateIntegerOps(_grade: Grade, difficulty: Difficulty): Problem {
  const hi = difficulty === "easy" ? 9 : difficulty === "medium" ? 15 : 30;
  const op = pickFrom(["+", "−", "×", "÷"] as const);
  let a = nonZero(-hi, hi);
  let b = nonZero(-hi, hi);
  // 적어도 하나는 음수가 나오게 한다
  if (a > 0 && b > 0) b = -b;
  let answer: number;
  let steps: string[];
  if (op === "+") {
    answer = a + b;
    steps =
      Math.sign(a) === Math.sign(b)
        ? ["부호가 같으면 절댓값끼리 더하고, 그 부호를 붙여요.", `${Math.abs(a)} + ${Math.abs(b)} = ${Math.abs(answer)} → ${num(answer)}`]
        : [
            "부호가 다르면 절댓값의 차에, 절댓값이 큰 수의 부호를 붙여요.",
            `${Math.max(Math.abs(a), Math.abs(b))} − ${Math.min(Math.abs(a), Math.abs(b))} = ${Math.abs(answer)} → ${num(answer)}`,
          ];
  } else if (op === "−") {
    answer = a - b;
    steps = ["빼는 수의 부호를 바꿔서 더하기로 바꿔요.", `${paren(a)} + ${paren(-b)} = ${num(answer)}`];
  } else if (op === "×") {
    a = nonZero(-9, 9);
    b = nonZero(-9, 9);
    if (a > 0 && b > 0) a = -a;
    answer = a * b;
    steps = ["부호가 같으면 +, 다르면 −예요.", `${Math.abs(a)} × ${Math.abs(b)} = ${Math.abs(answer)} → ${num(answer)}`];
  } else {
    const q = nonZero(-9, 9);
    b = nonZero(-9, 9);
    if (q > 0 && b > 0) b = -b; // 나누는 수나 몫 중 하나는 음수
    a = q * b;
    answer = q;
    steps = ["부호가 같으면 +, 다르면 −예요.", `${Math.abs(a)} ÷ ${Math.abs(b)} = ${Math.abs(answer)} → ${num(answer)}`];
  }
  return {
    id: createProblemId("int"),
    topicId: "integer-ops",
    prompt: `${paren(a)} ${op} ${paren(b)} = ?`,
    answer: String(answer),
    displayAnswer: num(answer),
    explanation: `${steps.join(" ")}`,
    steps,
    inputType: "number",
    allowNegativeInput: true,
  };
}

// ── 문자와 식 ─────────────────────────────────────────────────
function generateAlgebraSimplify(_grade: Grade, difficulty: Difficulty): Problem {
  const hi = difficulty === "easy" ? 6 : 9;
  if (Math.random() < 0.5) {
    // 동류항 정리: ax + bx + c
    const a = nonZero(1, hi);
    let b = nonZero(-hi, hi);
    if (a + b === 0) b = b > 0 ? b + 1 : b - 1;
    const c = nonZero(-hi, hi);
    const sum = a + b;
    return {
      id: createProblemId("alg"),
      topicId: "algebra-simplify",
      prompt: `다음 식을 간단히 하세요.\n${coef(a, "x")}${joinTerm(b, "x")}${joinTerm(c)}`,
      answer: linearAnswer(sum, c),
      displayAnswer: linearDisplay(sum, c),
      explanation: `x가 있는 항끼리 모으면 ${coef(a, "x")}${joinTerm(b, "x")} = ${coef(sum, "x")}, 상수항은 그대로예요.`,
      steps: [
        "x가 있는 항(동류항)끼리 모아요.",
        `${coef(a, "x")}${joinTerm(b, "x")} = ${coef(sum, "x")}`,
        `상수항 ${num(c)}${p(c, "을/를")} 붙이면 ${linearDisplay(sum, c)}`,
      ],
      inputType: "expression",
      promptLayout: "story",
    };
  }
  // 분배법칙: k(x + m)
  const k = nonZero(-hi, hi);
  const m = nonZero(-hi, hi);
  return {
    id: createProblemId("alg"),
    topicId: "algebra-simplify",
    prompt: `다음 식을 간단히 하세요.\n${paren(k)}(x${joinTerm(m)})`,
    answer: linearAnswer(k, k * m),
    displayAnswer: linearDisplay(k, k * m),
    explanation: `괄호 안의 각 항에 ${num(k)}${p(k, "을/를")} 곱해요.`,
    steps: [
      `괄호 안의 각 항에 ${num(k)}${p(k, "을/를")} 곱해요 (분배법칙).`,
      `${paren(k)} × x = ${coef(k, "x")}, ${paren(k)} × ${paren(m)} = ${num(k * m)}`,
      linearDisplay(k, k * m),
    ],
    inputType: "expression",
    promptLayout: "story",
  };
}

// ── 일차방정식 ────────────────────────────────────────────────
function generateLinearEquation(_grade: Grade, difficulty: Difficulty): Problem {
  const x = difficulty === "easy" ? randomInt(1, 9) : nonZero(-9, 9);
  const a = difficulty === "hard" ? nonZero(-9, 9) : randomInt(2, difficulty === "easy" ? 5 : 9);
  const b = difficulty === "easy" ? randomInt(1, 12) : nonZero(-15, 15);
  const c = a * x + b;
  // 쉬운 문제(계수·상수가 양수, x가 작은 자연수)는 저울 그림으로
  const visual = a > 0 && a <= 4 && b > 0 && b <= 6 && x > 0 ? { kind: "balance" as const, xCount: a, ones: b, right: c } : undefined;
  return {
    id: createProblemId("leq"),
    topicId: "linear-equation",
    prompt: `${coef(a, "x")}${joinTerm(b)} = ${num(c)} 일 때, x의 값은?`,
    answer: String(x),
    displayAnswer: num(x),
    explanation: `양쪽에서 ${num(b)}${p(b, "을/를")} 빼면 ${coef(a, "x")} = ${num(c - b)}, 양쪽을 ${paren(a)}${p(a, "으로/로")} 나누면 x = ${josa(num(x), "이에요/예요")}.`,
    steps: [
      `양쪽에서 ${num(b)}${p(b, "을/를")} 빼요: ${coef(a, "x")} = ${num(c)} − ${paren(b)} = ${num(c - b)}`,
      `양쪽을 ${paren(a)}${p(a, "으로/로")} 나눠요: x = ${num(c - b)} ÷ ${paren(a)} = ${num(x)}`,
    ],
    inputType: "number",
    allowNegativeInput: true,
    promptLayout: "story",
    visual,
  };
}

// ── 연립일차방정식 ────────────────────────────────────────────
function generateSimultaneous(_grade: Grade, difficulty: Difficulty): Problem {
  const x = difficulty === "easy" ? randomInt(1, 9) : nonZero(-6, 9);
  const y = difficulty === "easy" ? randomInt(1, 9) : nonZero(-6, 9);
  const askX = Math.random() < 0.5;
  // 어려움: 2x + y, 쉬움·보통: x + y  (둘째 식은 x − y)
  const k = difficulty === "hard" ? 2 : 1;
  const s = k * x + y;
  const d = x - y;
  const first = `${coef(k, "x")} + y = ${num(s)}`;
  const second = `x − y = ${num(d)}`;
  const steps = [
    `두 식을 더하면 y가 없어져요: ${k + 1}x = ${num(s)} + ${paren(d)} = ${num(s + d)}`,
    `x = ${num(s + d)} ÷ ${k + 1} = ${num(x)}`,
    ...(askX ? [] : [`x − y = ${num(d)}에 x = ${num(x)}${p(x, "을/를")} 넣으면 y = ${num(x)} − ${paren(d)} = ${num(y)}`]),
  ];
  return {
    id: createProblemId("sim"),
    topicId: "simultaneous",
    prompt: `연립방정식 ${first}, ${second} 에서 ${askX ? "x" : "y"}의 값은?`,
    answer: String(askX ? x : y),
    displayAnswer: num(askX ? x : y),
    explanation: steps.join(" "),
    steps,
    inputType: "number",
    allowNegativeInput: true,
    promptLayout: "story",
  };
}

// ── 일차함수 ──────────────────────────────────────────────────
function generateLinearFunction(_grade: Grade, difficulty: Difficulty): Problem {
  const a = nonZero(difficulty === "easy" ? 1 : -5, 5);
  const b = difficulty === "easy" ? randomInt(0, 9) : randomInt(-9, 9);
  const kind = pickFrom(["value", "formula", "slope"] as const);
  if (kind === "value") {
    const x = difficulty === "easy" ? randomInt(1, 5) : nonZero(-5, 5);
    const y = a * x + b;
    return {
      id: createProblemId("lfn"),
      topicId: "linear-function",
      prompt: `일차함수 y = ${linearDisplay(a, b)} 에서 x = ${num(x)} 일 때, y의 값은?`,
      answer: String(y),
      displayAnswer: num(y),
      explanation: `x 자리에 ${num(x)}${p(x, "을/를")} 넣으면 y = ${josa(num(y), "이에요/예요")}.`,
      steps: [`x 자리에 ${num(x)}${p(x, "을/를")} 넣어요.`, `y = ${num(a)} × ${paren(x)}${b === 0 ? "" : joinTerm(b)} = ${num(y)}`],
      inputType: "number",
      allowNegativeInput: true,
      promptLayout: "story",
    };
  }
  if (kind === "formula") {
    return {
      id: createProblemId("lfn"),
      topicId: "linear-function",
      prompt: `기울기가 ${num(a)}이고 y절편이 ${num(b)}인 일차함수의 식은?\ny = ?`,
      answer: linearAnswer(a, b),
      displayAnswer: `y = ${linearDisplay(a, b)}`,
      explanation: `일차함수 y = ax + b에서 a가 기울기, b가 y절편이에요.`,
      steps: ["일차함수 y = ax + b에서 a는 기울기, b는 y절편이에요.", `a = ${num(a)}, b = ${num(b)} → y = ${linearDisplay(a, b)}`],
      inputType: "expression",
      promptLayout: "story",
    };
  }
  // 두 점을 지나는 직선의 기울기 (정수 기울기)
  const x1 = randomInt(-3, 3);
  const dx = randomInt(1, 4);
  const x2 = x1 + dx;
  const y1 = a * x1 + b;
  const y2 = a * x2 + b;
  return {
    id: createProblemId("lfn"),
    topicId: "linear-function",
    prompt: `두 점 (${num(x1)}, ${num(y1)}), (${num(x2)}, ${num(y2)})${p(y2, "을/를")} 지나는 직선의 기울기는?`,
    answer: String(a),
    displayAnswer: num(a),
    explanation: `기울기 = (y의 증가량) ÷ (x의 증가량) = ${num(y2 - y1)} ÷ ${dx} = ${josa(num(a), "이에요/예요")}.`,
    steps: [
      "기울기 = (y의 증가량) ÷ (x의 증가량)",
      `x의 증가량 ${num(x2)} − ${paren(x1)} = ${dx}, y의 증가량 ${num(y2)} − ${paren(y1)} = ${num(y2 - y1)}`,
      `${num(y2 - y1)} ÷ ${dx} = ${num(a)}`,
    ],
    inputType: "number",
    allowNegativeInput: true,
    promptLayout: "story",
  };
}

export const SECONDARY_GENERATORS: Record<string, Generator> = {
  "integer-ops": generateIntegerOps,
  "algebra-simplify": generateAlgebraSimplify,
  "linear-equation": generateLinearEquation,
  simultaneous: generateSimultaneous,
  "linear-function": generateLinearFunction,
};
