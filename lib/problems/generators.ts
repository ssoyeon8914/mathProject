import { problemKey } from "@/lib/merge";
import type { Difficulty, Grade, Problem } from "@/types/problem";
import {
  createProblemId,
  formatFraction,
  josa,
  makeChoices,
  pickFrom,
  randomInt,
  simplifyFraction,
  wholeNumberRange,
} from "./utils";
import { EXTRA_GENERATORS } from "./generators-extra";
import { NUMBER_GENERATORS } from "./generators-number";
import { RELATION_GENERATORS } from "./generators-relation";
import { MEASURE_GENERATORS } from "./generators-measure";
import { DATA_GENERATORS } from "./generators-data";
import { SECONDARY_GENERATORS } from "./generators-secondary";
import { EARLY_GENERATORS } from "./generators-early";
import { MIDDLE_GENERATORS } from "./generators-middle";
import { NINTH_GENERATORS } from "./generators-ninth";
import { HIGH1_GENERATORS } from "./generators-high";
import { HIGH2_GENERATORS } from "./generators-high2";
import { HIGH3_GENERATORS } from "./generators-high3";
import { fitsLevel, HIGH_SHAPES } from "./generators-high-shapes";
import { UPPER_SHAPES } from "./generators-upper";

type Generator = (grade: Grade, difficulty: Difficulty) => Problem;

/** 그림으로 보여 줄 최대 개수 (더 많으면 세기 어렵다) */
const MAX_OBJECTS = 20;
const MAX_ARRAY = 40;
/** 보기 고르기를 쓰는 학년 (자판 대신 큰 보기 3개) */
const CHOICE_MAX_GRADE = 2;

function generateAddition(grade: Grade, difficulty: Difficulty): Problem {
  const range = wholeNumberRange(difficulty, grade);
  let a = randomInt(range.min, range.max);
  let b = randomInt(range.min, range.max);

  // Easy grade 1: keep sums smaller
  if (grade === 1 && difficulty === "easy") {
    a = randomInt(1, 9);
    b = randomInt(1, 10 - a);
  }

  const answer = a + b;
  return {
    id: createProblemId("add"),
    topicId: "addition",
    prompt: `${a} + ${b} = ?`,
    answer: String(answer),
    displayAnswer: String(answer),
    explanation: `${a} 더하기 ${josa(b, "은/는")} ${josa(answer, "이에요/예요")}.`,
    inputType: "number",
    // 저학년 작은 수는 사과 그림으로 세어 볼 수 있게
    visual: grade <= 2 && answer <= MAX_OBJECTS ? { kind: "objects", op: "+", a, b } : undefined,
  };
}

function generateSubtraction(grade: Grade, difficulty: Difficulty): Problem {
  const range = wholeNumberRange(difficulty, grade);
  let a = randomInt(range.min, range.max);
  let b = randomInt(range.min, a);
  // 보통·어려움은 "10 − 10 = 0"처럼 빼는 수가 같아 너무 쉬운 문제를 내지 않는다 (답도 최솟값 이상)
  if (difficulty !== "easy") {
    a = randomInt(range.min * 2, range.max);
    b = randomInt(range.min, a - range.min);
  }

  if (grade === 1 && difficulty === "easy") {
    a = randomInt(2, 10);
    b = randomInt(1, a);
  }

  const answer = a - b;
  return {
    id: createProblemId("sub"),
    topicId: "subtraction",
    prompt: `${a} − ${b} = ?`,
    answer: String(answer),
    displayAnswer: String(answer),
    explanation: `${a}에서 ${josa(b, "을/를")} 빼면 ${josa(answer, "이에요/예요")}.`,
    inputType: "number",
    visual: grade <= 2 && a <= MAX_OBJECTS ? { kind: "objects", op: "−", a, b } : undefined,
  };
}

function generateMultiplication(grade: Grade, difficulty: Difficulty): Problem {
  let a: number;
  let b: number;

  if (difficulty === "easy") {
    a = randomInt(2, 9);
    b = randomInt(2, grade <= 2 ? 5 : 9);
  } else if (difficulty === "medium") {
    a = randomInt(2, 12);
    b = randomInt(2, 12);
  } else {
    a = randomInt(10, 25);
    b = randomInt(2, 12);
  }

  const answer = a * b;
  return {
    id: createProblemId("mul"),
    topicId: "multiplication",
    prompt: `${a} × ${b} = ?`,
    answer: String(answer),
    displayAnswer: String(answer),
    explanation: `${a} 곱하기 ${josa(b, "은/는")} ${josa(answer, "이에요/예요")}.`,
    inputType: "number",
    // a × b = a개씩 b묶음
    visual: grade <= 3 && answer <= MAX_ARRAY ? { kind: "array", each: a, groups: b } : undefined,
  };
}

function generateDivision(grade: Grade, difficulty: Difficulty): Problem {
  let divisor: number;
  let quotient: number;

  if (difficulty === "easy") {
    divisor = randomInt(2, 9);
    quotient = randomInt(2, grade <= 3 ? 5 : 9);
  } else if (difficulty === "medium") {
    divisor = randomInt(2, 12);
    quotient = randomInt(2, 12);
  } else {
    divisor = randomInt(3, 15);
    quotient = randomInt(5, 20);
  }

  const dividend = divisor * quotient;
  return {
    id: createProblemId("div"),
    topicId: "division",
    prompt: `${dividend} ÷ ${divisor} = ?`,
    answer: String(quotient),
    displayAnswer: String(quotient),
    explanation: `${josa(dividend, "을/를")} ${josa(divisor, "으로/로")} 나누면 ${josa(quotient, "이에요/예요")}.`,
    inputType: "number",
  };
}

function generateFractionAdd(_grade: Grade, difficulty: Difficulty): Problem {
  const denMax = difficulty === "easy" ? 6 : difficulty === "medium" ? 10 : 12;
  const den = randomInt(2, denMax);
  const a = randomInt(1, den - 1);
  const b = randomInt(1, den - a);
  const sum = a + b;
  const simplified = simplifyFraction(sum, den);

  return {
    id: createProblemId("fadd"),
    topicId: "fraction-add",
    prompt: `${a}/${den} + ${b}/${den} = ?`,
    visual: { kind: "fractionBars", op: "+", den, a, b },
    answer: formatFraction(simplified.num, simplified.den),
    displayAnswer: formatFraction(simplified.num, simplified.den),
    explanation:
      simplified.den === den
        ? `분모가 같으면 분자만 더해요. ${a} + ${b} = ${sum}이므로 ${josa(`${sum}/${den}`, "이에요/예요")}.`
        : `분자끼리 더하면 ${josa(`${sum}/${den}`, "이/가")} 되고, 약분하면 ${josa(formatFraction(simplified.num, simplified.den), "이에요/예요")}.`,
    steps: [
      "분모가 같으면 분자끼리 더해요.",
      `${a} + ${b} = ${sum} → ${sum}/${den}`,
      ...(simplified.den === den ? [] : [`약분하면 ${formatFraction(simplified.num, simplified.den)}`]),
    ],
    inputType: "fraction",
  };
}

function generateFractionSub(_grade: Grade, difficulty: Difficulty): Problem {
  const denMax = difficulty === "easy" ? 6 : difficulty === "medium" ? 10 : 12;
  const den = randomInt(2, denMax);
  const a = randomInt(2, den);
  const b = randomInt(1, a - 1);
  const diff = a - b;
  const simplified = simplifyFraction(diff, den);

  return {
    id: createProblemId("fsub"),
    topicId: "fraction-sub",
    prompt: `${a}/${den} − ${b}/${den} = ?`,
    visual: { kind: "fractionBars", op: "−", den, a, b },
    answer: formatFraction(simplified.num, simplified.den),
    displayAnswer: formatFraction(simplified.num, simplified.den),
    explanation:
      simplified.den === den
        ? `분모가 같으면 분자만 빼요. ${a} − ${b} = ${diff}이므로 ${josa(`${diff}/${den}`, "이에요/예요")}.`
        : `분자끼리 빼면 ${josa(`${diff}/${den}`, "이/가")} 되고, 약분하면 ${josa(formatFraction(simplified.num, simplified.den), "이에요/예요")}.`,
    steps: [
      "분모가 같으면 분자끼리 빼요.",
      `${a} − ${b} = ${diff} → ${diff}/${den}`,
      ...(simplified.den === den ? [] : [`약분하면 ${formatFraction(simplified.num, simplified.den)}`]),
    ],
    inputType: "fraction",
  };
}

function generateDecimalAdd(_grade: Grade, difficulty: Difficulty): Problem {
  const tenthsA = randomInt(1, difficulty === "hard" ? 99 : 49);
  const tenthsB = randomInt(1, difficulty === "hard" ? 99 : 49);
  const sumTenths = tenthsA + tenthsB;
  const answer = (sumTenths / 10).toFixed(sumTenths % 10 === 0 ? 0 : 1);

  const formatOne = (t: number) => (t % 10 === 0 ? String(t / 10) : (t / 10).toFixed(1));

  return {
    id: createProblemId("dadd"),
    topicId: "decimal-add",
    prompt: `${formatOne(tenthsA)} + ${formatOne(tenthsB)} = ?`,
    answer: String(Number(answer)),
    displayAnswer: String(Number(answer)),
    explanation: `${formatOne(tenthsA)} 더하기 ${josa(formatOne(tenthsB), "은/는")} ${josa(Number(answer), "이에요/예요")}.`,
    inputType: "number",
    allowDecimalInput: true,
  };
}

const GENERATORS: Record<string, Generator> = {
  addition: generateAddition,
  subtraction: generateSubtraction,
  multiplication: generateMultiplication,
  division: generateDivision,
  "fraction-add": generateFractionAdd,
  "fraction-sub": generateFractionSub,
  "decimal-add": generateDecimalAdd,
  ...EXTRA_GENERATORS,
  ...NUMBER_GENERATORS,
  ...RELATION_GENERATORS,
  ...MEASURE_GENERATORS,
  ...DATA_GENERATORS,
  ...SECONDARY_GENERATORS,
  ...EARLY_GENERATORS,
  ...MIDDLE_GENERATORS,
  ...NINTH_GENERATORS,
  ...HIGH1_GENERATORS,
  ...HIGH2_GENERATORS,
  ...HIGH3_GENERATORS,
};

/** 초3~6에서 추가 문제 모양을 낼 비율. 나머지는 유형의 기본 모양이 나온다 */
const EXTRA_SHAPE_SHARE = 0.6;
/** 고등은 기본 모양이 이미 여러 가지라 추가 모양을 덜 섞는다 */
const HIGH_SHAPE_SHARE = 0.4;

/** 추가 문제 모양이 있는 유형·학년이면 기본 모양과 섞어 낸다 */
function pickGenerator(topicId: string, grade: Grade, difficulty: Difficulty, base: Generator): Generator {
  const high = (HIGH_SHAPES[topicId] ?? []).filter((s) => fitsLevel(s, difficulty));
  if (high.length > 0) return Math.random() < HIGH_SHAPE_SHARE ? () => pickFrom(high).make(topicId, difficulty) : base;
  const shapes = (UPPER_SHAPES[topicId] ?? []).filter((s) => s.grades.includes(grade));
  return shapes.length > 0 && Math.random() < EXTRA_SHAPE_SHARE ? pickFrom(shapes).make : base;
}

export function generateProblem(
  topicId: string,
  grade: Grade,
  difficulty: Difficulty,
): Problem {
  const generator = GENERATORS[topicId];
  if (!generator) {
    throw new Error(`Unknown topic: ${topicId}`);
  }
  const problem = pickGenerator(topicId, grade, difficulty, generator)(grade, difficulty);
  // 1~2학년 자연수 답은 보기 3개 중에서 고르게 한다 (유형이 직접 만든 보기가 있으면 그대로 쓴다)
  if (!problem.choices && grade <= CHOICE_MAX_GRADE && problem.inputType === "number" && /^\d+$/.test(problem.answer)) {
    problem.choices = makeChoices(Number(problem.answer));
  }
  return problem;
}

/** 같은 문제가 나오면 다시 뽑는 최대 횟수. 만들 수 있는 문제 수가 세트보다 적으면 중복을 허용한다. */
const MAX_REDRAWS = 50;

export function generateProblemSet(
  topicId: string,
  grade: Grade,
  difficulty: Difficulty,
  count: number,
): Problem[] {
  const seen = new Set<string>();
  const problems: Problem[] = [];
  for (let i = 0; i < count; i++) {
    let problem = generateProblem(topicId, grade, difficulty);
    for (let tries = 0; seen.has(problemKey(problem)) && tries < MAX_REDRAWS; tries++) {
      problem = generateProblem(topicId, grade, difficulty);
    }
    seen.add(problemKey(problem));
    problems.push(problem);
  }
  return problems;
}

export { GENERATORS };
