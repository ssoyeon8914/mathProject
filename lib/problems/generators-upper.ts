/**
 * 초3~6 유형의 추가 문제 모양. 기본 생성기(generators-*.ts)와 섞어 낸다(generators.ts의 pickGenerator).
 * □ 구하기, 거꾸로 묻기, 생활 문제, 비교하기, 그림·그래프 읽기를 유형마다 2~5가지씩 둔다.
 */
import type { Difficulty, Grade, LabeledValue, Problem } from "@/types/problem";
import { formatDecimal, formatFraction, gcd, josa, lcm, makeStory, pickFrom, randomInt, shuffle, simplifyFraction } from "./utils";

type Shape = { grades: Grade[]; make: (grade: Grade, difficulty: Difficulty) => Problem };
type Extra = Partial<Problem>;

const level = <T,>(difficulty: Difficulty, easy: T, medium: T, hard: T): T => ({ easy, medium, hard })[difficulty];

/** 수로 답하는 문제. 소수 답이면 소수점 키를 보여 준다 */
function ask(topicId: string, prompt: string, value: number, unit: string, steps: string[], extra: Extra = {}): Problem {
  const answer = formatDecimal(value, 3);
  return makeStory(topicId, { prompt, answer, displayAnswer: `${answer}${unit}`, steps, allowDecimalInput: answer.includes("."), ...extra });
}

/** 글자 보기를 고르는 문제 */
function choose(topicId: string, prompt: string, answer: string, choices: string[], steps: string[], extra: Extra = {}): Problem {
  return makeStory(topicId, { prompt, answer, choices, steps, inputType: "choice", ...extra });
}

/** 분수로 답하는 문제. steps는 약분하기 전 분수(top/bottom)로 끝나고, 약분이 필요하면 한 단계를 더한다 */
function askFraction(topicId: string, prompt: string, top: number, bottom: number, steps: string[], unit = ""): Problem {
  const f = simplifyFraction(top, bottom);
  const answer = formatFraction(f.num, f.den);
  return makeStory(topicId, { prompt, answer, displayAnswer: `${answer}${unit}`, inputType: "fraction", steps: f.den === bottom ? steps : [...steps, `약분하면 ${answer}`] });
}

/** 대분수 글: 2와 1/3 */
const mixed = (whole: number, top: number, bottom: number) => `${josa(whole, "과/와")} ${top}/${bottom}`;
const fits = "□에 알맞은 수는?";

/** 기약 진분수 [분자, 분모] */
function properFraction(maxDen: number, minDen = 2): [number, number] {
  const den = randomInt(minDen, maxDen);
  const num = pickFrom(Array.from({ length: den - 1 }, (_, i) => i + 1).filter((n) => gcd(n, den) === 1));
  return [num, den];
}

function differentInts(count: number, min: number, max: number): number[] {
  const picked = new Set<number>();
  while (picked.size < count) picked.add(randomInt(min, max));
  return [...picked];
}

// ═══ 수와 연산 ═══════════════════════════════════════════════

const addition: Shape[] = [
  {
    grades: [3],
    make: (_g, d) => {
      const [a, b] = [randomInt(20, level(d, 90, 400, 800)), randomInt(20, level(d, 90, 300, 800))];
      return ask("addition", `□ + ${b} = ${a + b} — ${fits}`, a, "", ["덧셈식은 뺄셈식으로 바꿔 구할 수 있어요.", `□ = ${a + b} − ${b} = ${a}`]);
    },
  },
  {
    grades: [3],
    make: (_g, d) => {
      const [a, b, c] = [1, 2, 3].map(() => randomInt(10, level(d, 40, 150, 300)));
      return ask("addition", `${a} + ${b} + ${c} = ?`, a + b + c, "", ["앞에서부터 차례로 더해요.", `${a} + ${b} = ${a + b}`, `${a + b} + ${c} = ${a + b + c}`]);
    },
  },
  {
    grades: [3],
    make: (_g, d) => {
      const [a, b] = [randomInt(30, level(d, 90, 400, 700)), randomInt(20, level(d, 60, 300, 290))];
      return ask("addition", `도서관에 어제 ${a}명, 오늘은 어제보다 ${b}명 더 왔어요. 오늘 온 사람은 몇 명일까요?`, a + b, "명", ["‘더 왔어요’이므로 더해요.", `${a} + ${b} = ${a + b}명`]);
    },
  },
];

const subtraction: Shape[] = [
  {
    grades: [3],
    make: (_g, d) => {
      const [b, c] = [randomInt(15, level(d, 50, 300, 450)), randomInt(15, level(d, 50, 300, 450))];
      return ask("subtraction", `${b + c} − □ = ${c} — ${fits}`, b, "", ["전체에서 남은 수를 빼면 □예요.", `□ = ${b + c} − ${c} = ${b}`]);
    },
  },
  {
    grades: [3],
    make: (_g, d) => {
      const [b, c] = [randomInt(15, level(d, 50, 300, 450)), randomInt(15, level(d, 50, 300, 450))];
      return ask("subtraction", `□ − ${b} = ${c} — ${fits}`, b + c, "", ["뺄셈식은 덧셈식으로 바꿔 구할 수 있어요.", `□ = ${c} + ${b} = ${b + c}`]);
    },
  },
  {
    grades: [3],
    make: (_g, d) => {
      const [small, more] = [randomInt(20, level(d, 60, 300, 500)), randomInt(11, level(d, 40, 200, 450))];
      return ask("subtraction", `줄넘기를 민지는 ${small + more}번, 준호는 ${small}번 했어요. 민지는 준호보다 몇 번 더 했을까요?`, more, "번", ["두 수의 차를 구해요.", `${small + more} − ${small} = ${more}번`]);
    },
  },
];

const multiplication: Shape[] = [
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [a, b] = [randomInt(2, level(d, 9, 9, 30)), randomInt(3, 9)];
      return ask("multiplication", `□ × ${b} = ${a * b} — ${fits}`, a, "", ["곱셈식은 나눗셈식으로 바꿔 구할 수 있어요.", `□ = ${a * b} ÷ ${b} = ${a}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [a, b] = [randomInt(2, 9), randomInt(2, 9)];
      const [x, y] = level(d, [10, 1], [10, 10], [100, 10]);
      return ask("multiplication", `${a * x} × ${b * y} = ?`, a * x * b * y, "", [`${a} × ${b} = ${a * b}`, `0을 ${String(x * y).length - 1}개 붙이면 ${a * x * b * y}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [tens, ones, b] = [randomInt(1, level(d, 3, 6, 9)), randomInt(1, 9), randomInt(2, 9)];
      const a = tens * 10 + ones;
      return ask("multiplication", `${a} × ${josa(b, "은/는")} ${tens * 10} × ${josa(b, "과/와")} □ × ${b}의 합과 같아요. ${fits}`, ones, "", [`${josa(a, "을/를")} ${josa(tens * 10, "과/와")} ${josa(ones, "으로/로")} 나누어 곱해요.`, `□ = ${ones}`]);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      const [a, b] = [randomInt(101, level(d, 300, 500, 900)), randomInt(11, level(d, 20, 40, 90))];
      const ones = b % 10;
      return ask("multiplication", `${a} × ${b} = ?`, a * b, "", [
        ...(ones ? [] : [`${a} × ${b / 10} = ${(a * b) / 10}`]),
        `${a} × ${b - ones} = ${a * (b - ones)}`,
        ...(ones ? [`${a} × ${ones} = ${a * ones}`, `${a * (b - ones)} + ${a * ones} = ${a * b}`] : []),
      ]);
    },
  },
];

function withRemainder(grade: Grade, d: Difficulty) {
  const divisor = grade === 4 && d !== "easy" ? randomInt(11, level(d, 20, 25, 45)) : randomInt(3, 9);
  const quotient = randomInt(2, level(d, 9, 19, 29));
  const rest = randomInt(1, divisor - 1);
  return { divisor, quotient, rest, total: divisor * quotient + rest };
}

const division: Shape[] = [
  {
    grades: [3, 4],
    make: (g, d) => {
      const { divisor, quotient, rest, total } = withRemainder(g, d);
      const askRest = Math.random() < 0.5;
      return ask("division", `${total} ÷ ${divisor}의 ${askRest ? "나머지는" : "몫은"} 얼마일까요?`, askRest ? rest : quotient, "", [`${divisor} × ${quotient} = ${divisor * quotient}`, `${total} − ${divisor * quotient} = ${rest}이므로 몫은 ${quotient}, 나머지는 ${josa(rest, "이에요/예요")}.`]);
    },
  },
  {
    grades: [3, 4],
    make: (g, d) => {
      const { divisor, quotient, rest, total } = withRemainder(g, d);
      return ask("division", `어떤 수를 ${josa(divisor, "으로/로")} 나누었더니 몫이 ${quotient}, 나머지가 ${josa(rest, "이에요/예요")}. 어떤 수는 얼마일까요?`, total, "", ["(나누는 수) × (몫) + (나머지) = 어떤 수", `${divisor} × ${quotient} + ${rest} = ${total}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [b, q] = [randomInt(2, 9), randomInt(3, level(d, 9, 15, 30))];
      return ask("division", `□ ÷ ${b} = ${q} — ${fits}`, b * q, "", ["나눗셈식은 곱셈식으로 바꿔 구할 수 있어요.", `□ = ${q} × ${b} = ${b * q}`]);
    },
  },
  {
    grades: [3, 4],
    make: (g, d) => {
      const { divisor, quotient, rest, total } = withRemainder(g, d);
      return ask("division", `달걀 ${total}개를 한 판에 ${divisor}개까지 담아요. 달걀을 모두 담으려면 판은 적어도 몇 개 필요할까요?`, quotient + 1, "개", [`${total} ÷ ${divisor} = ${quotient} … ${rest}`, `남은 ${rest}개도 담아야 하므로 ${quotient} + 1 = ${quotient + 1}개`]);
    },
  },
];

const fractionAdd: Shape[] = [
  {
    grades: [3, 4],
    make: (_g, d) => {
      const den = randomInt(5, level(d, 9, 12, 15));
      const first = randomInt(1, den - 2);
      const second = randomInt(1, den - 1 - first);
      return askFraction("fraction-add", `피자 한 판의 ${first}/${den}만큼을 민지가, ${second}/${den}만큼을 준호가 먹었어요. 두 사람이 먹은 피자는 한 판의 얼마일까요?`, first + second, den, ["분모가 같으면 분자끼리 더해요.", `${first} + ${second} = ${first + second} → ${first + second}/${den}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const den = randomInt(4, level(d, 8, 12, 20));
      const a = randomInt(1, den - 2);
      const b = randomInt(1, den - a - 1);
      return ask("fraction-add", `${a}/${den} + □/${den} = ${a + b}/${den} — ${fits}`, b, "", ["분모가 같으면 분자끼리 생각해요.", `${a} + □ = ${a + b}이므로 □ = ${b}`]);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      const den = randomInt(3, level(d, 7, 10, 15));
      // 분자의 합이 분모보다 커서 답이 가분수가 된다
      const a = randomInt(2, den - 1);
      const b = randomInt(den - a + 1, den - 1);
      return askFraction("fraction-add", `${a}/${den} + ${b}/${den} = ?`, a + b, den, ["분모가 같으면 분자끼리 더해요.", `${a} + ${b} = ${a + b} → ${a + b}/${den}`]);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      const den = randomInt(3, level(d, 7, 9, 12));
      const a = randomInt(1, den - 2);
      const b = d === "hard" ? randomInt(den - a, den - 1) : randomInt(1, den - a - 1);
      const [x, y] = [randomInt(1, 3), randomInt(1, 3)];
      const top = (x + y) * den + a + b;
      return askFraction("fraction-add", `${mixed(x, a, den)} + ${mixed(y, b, den)} = ?`, top, den, [
        `자연수끼리 더하면 ${x + y}, 분수끼리 더하면 ${a + b}/${den}`,
        `모두 합하면 ${top}/${den}`,
      ]);
    },
  },
];

const fractionSub: Shape[] = [
  {
    grades: [3, 4],
    make: (_g, d) => {
      const den = randomInt(4, level(d, 8, 12, 20));
      const a = randomInt(2, den - 1);
      const b = randomInt(1, a - 1);
      return ask("fraction-sub", `${a}/${den} − □/${den} = ${a - b}/${den} — ${fits}`, b, "", ["분모가 같으면 분자끼리 생각해요.", `${a} − □ = ${a - b}이므로 □ = ${b}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const den = randomInt(3, level(d, 9, 15, 25));
      const b = randomInt(1, den - 1);
      return askFraction("fraction-sub", `1 − ${b}/${den} = ?`, den - b, den, [`1은 ${josa(`${den}/${den}`, "과/와")} 같아요.`, `${den} − ${b} = ${den - b} → ${den - b}/${den}`]);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      const den = randomInt(3, level(d, 7, 9, 12));
      // 어려움은 자연수에서 1을 받아내림한다
      const a = randomInt(d === "hard" ? 1 : 2, d === "hard" ? den - 2 : den - 1);
      const b = d === "hard" ? randomInt(a + 1, den - 1) : randomInt(1, a - 1);
      const y = randomInt(1, 2);
      const x = y + randomInt(1, 3);
      const [p, q] = [x * den + a, y * den + b];
      return askFraction("fraction-sub", `${mixed(x, a, den)} − ${mixed(y, b, den)} = ?`, p - q, den, ["대분수를 가분수로 바꿔요.", `${p}/${den} − ${q}/${den} = ${p - q}/${den}`]);
    },
  },
];

/** 소수 자릿수: 3학년은 한 자리, 4학년 보통부터 두 자리 */
const decimalScale = (g: Grade, d: Difficulty) => (g === 4 && d !== "easy" ? 100 : 10);
const DECIMAL: Extra = { allowDecimalInput: true };

const decimalAdd: Shape[] = [
  {
    grades: [3, 4],
    make: (g, d) => {
      const s = decimalScale(g, d);
      const [a, b] = [randomInt(2, 5 * s), randomInt(2, 5 * s)];
      return ask("decimal-add", `□ + ${b / s} = ${(a + b) / s} — ${fits}`, a / s, "", ["덧셈식은 뺄셈식으로 바꿔 구할 수 있어요.", `□ = ${(a + b) / s} − ${b / s} = ${a / s}`], DECIMAL);
    },
  },
  {
    grades: [3, 4],
    make: (g, d) => {
      const s = decimalScale(g, d);
      const [a, b] = [randomInt(2, 6 * s), randomInt(2, 6 * s)];
      return ask("decimal-add", `길이가 ${a / s}m인 끈과 ${b / s}m인 끈을 겹치지 않게 이으면 모두 몇 m일까요?`, (a + b) / s, "m", ["소수점끼리 맞추어 더해요.", `${a / s} + ${b / s} = ${(a + b) / s}m`], DECIMAL);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      const [a, b] = [randomInt(11, 300), randomInt(11, level(d, 200, 400, 900))];
      return ask("decimal-add", `${a / 100} + ${b / 100} = ?`, (a + b) / 100, "", ["소수점끼리 맞추어 더해요.", `${a / 100} + ${b / 100} = ${(a + b) / 100}`], DECIMAL);
    },
  },
];

const decimalSub: Shape[] = [
  {
    grades: [3, 4],
    make: (g, d) => {
      const s = decimalScale(g, d);
      const [b, c] = [randomInt(2, 5 * s), randomInt(2, 5 * s)];
      return ask("decimal-sub", `${(b + c) / s} − □ = ${c / s} — ${fits}`, b / s, "", ["전체에서 남은 수를 빼면 □예요.", `□ = ${(b + c) / s} − ${c / s} = ${b / s}`], DECIMAL);
    },
  },
  {
    grades: [3, 4],
    make: (g, d) => {
      const s = decimalScale(g, d);
      const [b, c] = [randomInt(2, 3 * s), randomInt(2, 4 * s)];
      return ask("decimal-sub", `물이 ${(b + c) / s}L 있었는데 ${b / s}L를 마셨어요. 남은 물은 몇 L일까요?`, c / s, "L", ["소수점끼리 맞추어 빼요.", `${(b + c) / s} − ${b / s} = ${c / s}L`], DECIMAL);
    },
  },
  {
    grades: [3, 4],
    make: (g, d) => {
      const s = decimalScale(g, d);
      const whole = randomInt(1, 9);
      const b = randomInt(1, s - 1);
      return ask("decimal-sub", `${whole} − ${b / s} = ?`, (whole * s - b) / s, "", [`${josa(whole, "을/를")} ${josa(whole.toFixed(s === 10 ? 1 : 2), "으로/로")} 생각하고 소수점을 맞춰요.`, `${whole} − ${b / s} = ${(whole * s - b) / s}`], DECIMAL);
    },
  },
];

const mixedCalc: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [c, q] = [randomInt(2, 9), randomInt(3, level(d, 9, 15, 20))];
      const a = randomInt(1, c * q - 1);
      const b = c * q - a;
      const e = randomInt(2, 9);
      return ask("mixed-calc", `(${a} + ${b}) ÷ ${c} × ${e} = ?`, q * e, "", ["( ) 안을 먼저, 그다음은 앞에서부터 계산해요.", `${a} + ${b} = ${c * q}`, `${c * q} ÷ ${c} = ${q}`, `${q} × ${e} = ${q * e}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [b, c, a] = [randomInt(2, 9), randomInt(2, 9), randomInt(2, 9)];
      const e = randomInt(1, level(d, 9, 30, 60));
      return ask("mixed-calc", `${e} + ${a} × (${b + c} − ${c}) = ?`, e + a * b, "", ["( ) → 곱셈 → 덧셈 순서로 계산해요.", `${b + c} − ${c} = ${b}`, `${a} × ${b} = ${a * b}`, `${e} + ${a * b} = ${e + a * b}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [b, c] = [randomInt(5, level(d, 15, 30, 60)), randomInt(5, 30)];
      const a = b + randomInt(5, level(d, 15, 40, 70));
      return ask("mixed-calc", `${a} − ${b} + ${c} = ?`, a - b + c, "", ["덧셈과 뺄셈이 섞이면 앞에서부터 계산해요.", `${a} − ${b} = ${a - b}`, `${a - b} + ${c} = ${a - b + c}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [price, count] = [randomInt(3, level(d, 7, 9, 15)) * 100, randomInt(2, 6)];
      const paid = Math.ceil((price * count + 1) / 5000) * 5000;
      return ask("mixed-calc", `${price}원짜리 연필 ${count}자루를 사고 ${paid}원을 냈어요. 거스름돈은 얼마일까요?`, paid - price * count, "원", [`하나의 식으로 쓰면 ${paid} − ${price} × ${count}`, `${price} × ${count} = ${price * count}`, `${paid} − ${price * count} = ${paid - price * count}`]);
    },
  },
];

const rounding: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const from = randomInt(3, level(d, 20, 60, 200));
      const to = from + randomInt(4, level(d, 9, 20, 40));
      const [includeFrom, includeTo] = [Math.random() < 0.5, Math.random() < 0.5];
      const count = to - from - 1 + Number(includeFrom) + Number(includeTo);
      const [first, last] = [includeFrom ? from : from + 1, includeTo ? to : to - 1];
      return ask("rounding", `${from} ${includeFrom ? "이상" : "초과"} ${to} ${includeTo ? "이하" : "미만"}인 자연수는 모두 몇 개일까요?`, count, "개", ["이상·이하는 그 수를 넣고, 초과·미만은 넣지 않아요.", `${first}부터 ${last}까지이므로 ${last} − ${first} + 1 = ${count}개`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const place = d === "easy" ? 10 : 100;
      const target = randomInt(2, 90) * place;
      const askMin = Math.random() < 0.5;
      const answer = askMin ? target - place / 2 : target + place / 2 - 1;
      return ask("rounding", `반올림하여 ${place === 10 ? "십" : "백"}의 자리까지 나타내면 ${josa(target, "이/가")} 되는 자연수 중에서 가장 ${askMin ? "작은" : "큰"} 수는?`, answer, "", ["바로 아래 자리 숫자가 5 이상이면 올리고 4 이하면 버려요.", `${target - place / 2}부터 ${target + place / 2 - 1}까지이므로 답은 ${josa(answer, "이에요/예요")}.`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const pack = pickFrom(level(d, [10], [10, 100], [20, 50, 100]));
      const quotient = randomInt(3, 30);
      const rest = randomInt(1, pack - 1);
      const total = pack * quotient + rest;
      return Math.random() < 0.5
        ? ask("rounding", `학생 ${total}명이 한 번에 ${pack}명씩 배를 타요. 모두 타려면 배는 적어도 몇 번 운행해야 할까요?`, quotient + 1, "번", [`${total} ÷ ${pack} = ${quotient} … ${rest}`, `남은 ${rest}명도 타야 하므로 올림해서 ${quotient + 1}번`])
        : ask("rounding", `귤 ${total}개를 한 상자에 ${pack}개씩 담아 팔아요. 팔 수 있는 상자는 최대 몇 개일까요?`, quotient, "개", [`${total} ÷ ${pack} = ${quotient} … ${rest}`, `남은 ${rest}개는 한 상자가 안 되므로 버림해서 ${quotient}개`]);
    },
  },
];

const factorsMultiples: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [a, limit] = [randomInt(3, 12), randomInt(30, level(d, 60, 100, 200))];
      const count = Math.floor(limit / a);
      return ask("factors-multiples", `1부터 ${limit}까지의 수 중에서 ${a}의 배수는 모두 몇 개일까요?`, count, "개", [`${josa(limit, "을/를")} ${josa(a, "으로/로")} 나눈 몫만큼 있어요.`, `${a} × ${count} = ${a * count}까지이므로 ${count}개`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const g = pickFrom(level(d, [4, 6, 8], [6, 8, 9, 12], [12, 16, 18, 20]));
      const [x, y] = pickFrom([[1, 2], [2, 3], [3, 4], [2, 5], [3, 5]]);
      const divisors = Array.from({ length: g }, (_, i) => i + 1).filter((n) => g % n === 0);
      return ask("factors-multiples", `${josa(g * x, "과/와")} ${g * y}의 공약수는 모두 몇 개일까요?`, divisors.length, "개", [`두 수의 최대공약수는 ${josa(g, "이에요/예요")}.`, `공약수는 ${g}의 약수와 같아요: ${divisors.join(", ")} → ${divisors.length}개`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const g = randomInt(3, level(d, 8, 12, 18));
      const [x, y] = pickFrom([[2, 3], [3, 4], [3, 5], [4, 5], [2, 5]]);
      return ask("factors-multiples", `사과 ${g * x}개와 배 ${g * y}개를 최대한 많은 사람에게 남김없이 똑같이 나누어 주려고 해요. 몇 명에게 줄 수 있을까요?`, g, "명", ["‘최대한 많이, 똑같이’는 최대공약수를 구해요.", `${josa(g * x, "과/와")} ${g * y}의 최대공약수는 ${g}이므로 ${g}명`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [a, b] = differentInts(2, 3, level(d, 8, 12, 15));
      const answer = lcm(a, b);
      return ask("factors-multiples", `가 버스는 ${a}분마다, 나 버스는 ${b}분마다 출발해요. 지금 동시에 출발했다면 몇 분 뒤에 처음으로 다시 동시에 출발할까요?`, answer, "분", ["‘처음으로 다시 동시에’는 최소공배수를 구해요.", `${josa(a, "과/와")} ${b}의 최소공배수는 ${answer}이므로 ${answer}분 뒤`]);
    },
  },
];

/** 분모가 다른 두 기약 진분수 (첫 번째가 더 크다) */
function unlikePair(d: Difficulty): { a: [number, number]; b: [number, number]; den: number; pa: number; pb: number } {
  const max = level(d, 6, 9, 12);
  const [a, b] = [properFraction(max), properFraction(max)];
  const den = lcm(a[1], b[1]);
  const [pa, pb] = [(a[0] * den) / a[1], (b[0] * den) / b[1]];
  if (a[1] === b[1] || pa <= pb) return unlikePair(d);
  return { a, b, den, pa, pb };
}

const fractionAddUnlike: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const { a, b, den, pa, pb } = unlikePair(d);
      const [x, y] = [randomInt(1, 3), randomInt(1, 3)];
      const top = (x + y) * den + pa + pb;
      return askFraction("fraction-add-unlike", `${mixed(x, a[0], a[1])} + ${mixed(y, b[0], b[1])} = ?`, top, den, [`분모를 ${josa(den, "으로/로")} 통분하면 분수끼리의 합은 ${pa}/${den} + ${pb}/${den} = ${pa + pb}/${den}`, `자연수의 합 ${josa(x + y, "과/와")} 더하면 ${top}/${den}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const { a, b, den, pa, pb } = unlikePair(d);
      return askFraction("fraction-add-unlike", `□ + ${b[0]}/${b[1]} = ${a[0]}/${a[1]} — ${fits}`, pa - pb, den, ["덧셈식은 뺄셈식으로 바꿔 구해요.", `□ = ${a[0]}/${a[1]} − ${b[0]}/${b[1]} = ${pa}/${den} − ${pb}/${den} = ${pa - pb}/${den}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const { a, b, den, pa, pb } = unlikePair(d);
      return askFraction("fraction-add-unlike", `우유를 아침에 ${a[0]}/${a[1]}L, 저녁에 ${b[0]}/${b[1]}L 마셨어요. 모두 몇 L를 마셨을까요?`, pa + pb, den, [`분모를 ${josa(den, "으로/로")} 통분해요.`, `${pa}/${den} + ${pb}/${den} = ${pa + pb}/${den}`], "L");
    },
  },
];

const fractionSubUnlike: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const { a, b, den, pa, pb } = unlikePair(d);
      const y = randomInt(1, 2);
      const x = y + randomInt(1, 3);
      // 어려움은 빼는 분수가 더 커서 받아내림이 생긴다
      const [f, g, pf, pg] = d === "hard" ? [b, a, pb, pa] : [a, b, pa, pb];
      const [p, q] = [x * den + pf, y * den + pg];
      return askFraction("fraction-sub-unlike", `${mixed(x, f[0], f[1])} − ${mixed(y, g[0], g[1])} = ?`, p - q, den, [`분모를 ${josa(den, "으로/로")} 통분하고 가분수로 바꿔요.`, `${p}/${den} − ${q}/${den} = ${p - q}/${den}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const { a, b, den, pa, pb } = unlikePair(d);
      const [big, small] = [a.join("/"), b.join("/")];
      const pair = shuffle([big, small]);
      return choose("fraction-sub-unlike", `${josa(pair[0], "과/와")} ${pair[1]} 중에서 더 큰 분수는?`, big, pair, [`통분하면 ${big} = ${pa}/${den}, ${small} = ${pb}/${den}`, `분자가 더 큰 쪽은 ${big}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const { a, b, den, pa, pb } = unlikePair(d);
      return askFraction("fraction-sub-unlike", `끈 ${a[0]}/${a[1]}m에서 ${b[0]}/${b[1]}m를 잘라 썼어요. 남은 끈은 몇 m일까요?`, pa - pb, den, [`분모를 ${josa(den, "으로/로")} 통분해요.`, `${pa}/${den} − ${pb}/${den} = ${pa - pb}/${den}`], "m");
    },
  },
];

const fractionMul: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [n, den] = properFraction(level(d, 5, 8, 12));
      const whole = den * randomInt(2, level(d, 5, 8, 10));
      return ask("fraction-mul", `${whole}의 ${josa(`${n}/${den}`, "은/는")} 얼마일까요?`, (whole / den) * n, "", [`${josa(whole, "을/를")} ${josa(den, "으로/로")} 나눈 것 중의 ${n}만큼이에요.`, `${whole} ÷ ${den} × ${n} = ${(whole / den) * n}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [n, den] = properFraction(level(d, 6, 9, 12));
      const whole = randomInt(2, level(d, 5, 9, 15));
      return askFraction("fraction-mul", `${n}/${den} × ${whole} = ?`, n * whole, den, ["분모는 그대로 두고 분자와 자연수를 곱해요.", `${n} × ${whole} = ${n * whole} → ${n * whole}/${den}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [[n1, d1], [n2, d2]] = [properFraction(level(d, 4, 6, 8)), properFraction(level(d, 4, 6, 8))];
      const whole = randomInt(1, 3);
      const top = whole * d1 + n1;
      return askFraction("fraction-mul", `${mixed(whole, n1, d1)} × ${n2}/${d2} = ?`, top * n2, d1 * d2, [`대분수를 가분수로 바꾸면 ${top}/${d1}`, `${top}/${d1} × ${n2}/${d2} = ${top * n2}/${d1 * d2}`]);
    },
  },
];

const fractionDiv: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [n, den] = properFraction(level(d, 6, 9, 12));
      const whole = randomInt(2, level(d, 4, 6, 9));
      return askFraction("fraction-div", `${n}/${den} ÷ ${whole} = ?`, n, den * whole, [`나누기 ${josa(whole, "을/를")} 곱하기 ${josa(`1/${whole}`, "으로/로")} 바꿔요.`, `${n}/${den} × 1/${whole} = ${n}/${den * whole}`]);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const [n, den] = properFraction(level(d, 5, 8, 12));
      const whole = randomInt(2, level(d, 5, 8, 12));
      if (n === 1) {
        return askFraction("fraction-div", `${whole} ÷ 1/${den} = ?`, whole * den, 1, [`나누기 ${josa(`1/${den}`, "은/는")} 곱하기 ${josa(den, "과/와")} 같아요.`, `${whole} × ${den} = ${whole * den}`]);
      }
      return askFraction("fraction-div", `${whole} ÷ ${n}/${den} = ?`, whole * den, n, [`뒤 분수를 뒤집으면 ${den}/${n}`, `${whole} × ${den}/${n} = ${whole * den}/${n}`]);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const [cup, count] = [randomInt(5, level(d, 8, 12, 20)), randomInt(2, 9)];
      // 주스 양은 기약분수로 보여 준다
      const f = simplifyFraction(count, cup);
      if (f.den === 1) return fractionDiv[2].make(6, d);
      return ask("fraction-div", `주스 ${f.num}/${f.den}L를 한 컵에 1/${cup}L씩 나누어 담으면 몇 컵이 될까요?`, count, "컵", [`${f.num}/${f.den} ÷ 1/${cup} = ${f.num}/${f.den} × ${cup}`, `${f.num} × ${cup} ÷ ${f.den} = ${count}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [n, den] = properFraction(level(d, 7, 9, 12), 3);
      const people = randomInt(2, level(d, 5, 8, 9));
      return askFraction("fraction-div", `색 테이프 ${n}/${den}m를 ${people}명이 똑같이 나누어 가지면 한 명이 몇 m씩 가질까요?`, n, den * people, [`${n}/${den} ÷ ${people} = ${n}/${den} × 1/${people}`, `${n}/${den} × 1/${people} = ${n}/${den * people}`], "m");
    },
  },
];

const decimalMul: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const a = randomInt(11, 999) / 100;
      const power = pickFrom(level(d, [10, 100], [10, 100, 1000], [0.1, 10, 100, 1000]));
      const places = Math.abs(Math.round(Math.log10(power)));
      return ask("decimal-mul", `${a} × ${power} = ?`, a * power, "", [`소수점을 ${power > 1 ? "오른쪽" : "왼쪽"}으로 ${places}칸 옮겨요.`, `${a} × ${power} = ${formatDecimal(a * power, 3)}`], DECIMAL);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [a, b] = [randomInt(12, 48), randomInt(11, level(d, 19, 29, 49))];
      const both = d !== "easy" && Math.random() < 0.6;
      const value = (a * b) / (both ? 100 : 10);
      return ask("decimal-mul", `${a} × ${b} = ${josa(a * b, "을/를")} 이용하면 ${a / 10} × ${both ? b / 10 : b}의 값은?`, value, "", [`곱하는 수의 소수 자릿수를 합하면 ${both ? 2 : 1}자리예요.`, `${a * b}에서 소수점을 왼쪽으로 ${both ? 2 : 1}칸 옮기면 ${formatDecimal(value)}`], DECIMAL);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [a, b] = [randomInt(11, 49), randomInt(level(d, 2, 12, 12), level(d, 9, 29, 59))];
      const side = d === "easy" ? b : b / 10;
      return ask("decimal-mul", `가로 ${a / 10}m, 세로 ${side}m인 직사각형 모양 텃밭의 넓이는 몇 m²일까요?`, (a * Math.round(side * 10)) / 100, "m²", ["직사각형의 넓이 = 가로 × 세로", `${a / 10} × ${side} = ${formatDecimal((a * Math.round(side * 10)) / 100)}m²`], DECIMAL);
    },
  },
];

const decimalDiv: Shape[] = [
  {
    grades: [6],
    make: (_g, d) => {
      const [b, q] = [randomInt(2, level(d, 9, 15, 35)), randomInt(2, level(d, 9, 15, 25))];
      return ask("decimal-div", `${(b * q) / 10} ÷ ${b / 10} = ?`, q, "", ["나누는 수와 나누어지는 수를 똑같이 10배 해요.", `${b * q} ÷ ${b} = ${q}`], DECIMAL);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const b = pickFrom(level(d, [2, 5], [4, 5], [4, 8, 20, 25]));
      const a = b * randomInt(1, 5) + randomInt(1, b - 1);
      return ask("decimal-div", `${a} ÷ ${b} = ? (몫을 소수로 나타내요)`, a / b, "", ["나누어떨어질 때까지 0을 내려 계산해요.", `${a} ÷ ${b} = ${formatDecimal(a / b, 3)}`], DECIMAL);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [people, each] = [randomInt(3, 9), randomInt(11, level(d, 29, 59, 99))];
      return ask("decimal-div", `리본 ${(people * each) / 10}m를 ${people}명이 똑같이 나누어 가지면 한 명이 몇 m씩 가질까요?`, each / 10, "m", ["전체 길이를 사람 수로 나눠요.", `${(people * each) / 10} ÷ ${people} = ${each / 10}m`], DECIMAL);
    },
  },
];

const fractionDecimal: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const scale = d === "easy" ? 10 : d === "medium" ? 100 : pickFrom([100, 1000]);
      // 1000분의 몇은 약분이 되는 125의 배수만
      const top = scale === 1000 ? 125 * pickFrom([1, 3, 5, 7]) : randomInt(1, scale - 1);
      return askFraction("fraction-decimal", `${josa(top / scale, "을/를")} 기약분수로 나타내면 얼마일까요?`, top, scale, [`소수 ${String(top / scale).length - 2}자리이므로 분모가 10, 100, 1000인 분수로 바꿔요.`, `${top / scale} = ${top}/${scale}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const den = pickFrom(level(d, [2, 4, 5], [4, 5, 8, 20], [8, 20, 25, 40]));
      const n = randomInt(1, den - 1);
      const value = n / den;
      const gap = randomInt(1, 9) / level(d, 10, 20, 100);
      const other = Number(formatDecimal(Math.random() < 0.5 ? value + gap : Math.abs(value - gap), 3));
      if (other === value || other === 0) return fractionDecimal[1].make(5, d);
      const [f, s] = [`${n}/${den}`, String(other)];
      const answer = value > other ? f : s;
      const pair = shuffle([f, s]);
      return choose("fraction-decimal", `${josa(pair[0], "과/와")} ${pair[1]} 중에서 더 큰 수는?`, answer, pair, [`분수를 소수로 바꾸면 ${f} = ${formatDecimal(value, 3)}`, `${josa(s, "과/와")} 비교하면 더 큰 수는 ${josa(answer, "이에요/예요")}.`]);
    },
  },
];

// ═══ 변화와 관계 ═════════════════════════════════════════════

const pattern: Shape[] = [
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [step, last] = [randomInt(3, level(d, 9, 15, 25)), randomInt(1, 30)];
      const seq = [5, 4, 3, 2, 1].map((i) => last + step * i);
      return ask("pattern", `${seq.slice(0, 4).join(", ")}, ? — 줄어드는 규칙이에요. 다음에 올 수는?`, seq[4], "", [`${step}씩 작아지는 규칙이에요.`, `${seq[3]} − ${step} = ${seq[4]}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [start, step, blank] = [randomInt(1, 50), randomInt(3, level(d, 9, 20, 50)), randomInt(1, 3)];
      const seq = [0, 1, 2, 3, 4].map((i) => start + step * i);
      return ask("pattern", `${seq.map((n, i) => (i === blank ? "□" : n)).join(", ")} — ${fits}`, seq[blank], "", [`${step}씩 커지는 규칙이에요.`, `${seq[blank - 1]} + ${step} = ${seq[blank]}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      // 늘어나는 수가 1씩(어려움은 2씩) 커지는 규칙
      const [start, first, grow] = [randomInt(1, 12), randomInt(1, 5), level(d, 1, 1, 2)];
      const seq = [start];
      for (let i = 0; i < 5; i++) seq.push(seq[i] + first + grow * i);
      const gaps = [0, 1, 2, 3, 4].map((i) => first + grow * i);
      return ask("pattern", `${seq.slice(0, 5).join(", ")}, ? — 커지는 수가 점점 늘어나요. 다음에 올 수는?`, seq[5], "", [`더하는 수가 ${gaps.slice(0, 3).join(", ")}, ${josa(gaps[3], "으로/로")} ${grow}씩 커져요.`, `${seq[4]} + ${gaps[4]} = ${seq[5]}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [first, add, order] = [randomInt(1, 6), randomInt(2, 5), randomInt(5, level(d, 6, 10, 20))];
      const answer = first + add * (order - 1);
      return ask("pattern", `바둑돌을 첫째에 ${first}개, 둘째에 ${first + add}개, 셋째에 ${first + add * 2}개 놓았어요. 같은 규칙이면 ${order}번째에는 몇 개일까요?`, answer, "개", [`${add}개씩 늘어나는 규칙이에요.`, `${first} + ${add} × ${order - 1} = ${answer}개`]);
    },
  },
];

const equality: Shape[] = [
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [x, b, k] = [randomInt(5, level(d, 20, 50, 90)), randomInt(3, 20), randomInt(1, 15)];
      return ask("equality", `${x + b} − ${b} = ${x + b + k} − □ — ${fits}`, b + k, "", [`빼어지는 수가 ${k}만큼 커졌어요.`, "값이 같으려면 빼는 수도 똑같이 커져야 해요.", `□ = ${b} + ${k} = ${b + k}`]);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      const [a, b, k] = [randomInt(2, 9), randomInt(2, 9), randomInt(2, level(d, 3, 4, 5))];
      return ask("equality", `${a * k} × ${b} = ${a} × □ — ${fits}`, b * k, "", [`왼쪽: ${a * k} × ${b} = ${a * k * b}`, `□ = ${a * k * b} ÷ ${a} = ${b * k}`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const hi = level(d, 20, 60, 200);
      const [a, b] = [randomInt(5, hi), randomInt(5, hi)];
      const [shift, gap] = [randomInt(1, 4), pickFrom([-2, -1, 0, 0, 1, 2])];
      const [c, e] = [a + shift, b - shift + gap];
      const answer = gap === 0 ? "=" : gap < 0 ? ">" : "<";
      if (e < 1) return equality[2].make(3, d);
      return choose("equality", `${a} + ${b} ○ ${c} + ${e} — ○에 알맞은 기호는?`, answer, [">", "=", "<"], [`왼쪽: ${a} + ${b} = ${a + b}`, `오른쪽: ${c} + ${e} = ${c + e}`, `두 값을 비교하면 ○에 알맞은 기호는 ${answer}`]);
    },
  },
];

const correspondence: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const k = randomInt(2, level(d, 5, 9, 12));
      const n = randomInt(5, level(d, 8, 12, 20));
      return ask("correspondence", `□가 1, 2, 3, 4일 때 △는 ${k}, ${k * 2}, ${k * 3}, ${josa(k * 4, "이에요/예요")}. □가 ${n}일 때 △는 얼마일까요?`, n * k, "", [`△는 □의 ${k}배예요.`, `${n} × ${k} = ${n * k}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [gap, younger, later] = [randomInt(2, 9), randomInt(5, 12), randomInt(3, level(d, 10, 20, 40))];
      return ask("correspondence", `동생이 ${younger}살일 때 형은 ${younger + gap}살이에요. 동생이 ${younger + later}살이 되면 형은 몇 살일까요?`, younger + later + gap, "살", [`형의 나이는 늘 동생보다 ${gap}살 많아요.`, `${younger + later} + ${gap} = ${younger + later + gap}살`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const k = randomInt(2, level(d, 5, 8, 9));
      const plus = Math.random() < 0.5;
      const start = randomInt(2, 5); // 1, 2만으로는 □ + k와 □ × k가 겹칠 수 있어 세 값을 보여 준다
      const xs = [0, 1, 2].map((i) => start + i);
      const ys = xs.map((x) => (plus ? x + k : x * k));
      const answer = plus ? `△ = □ + ${k}` : `△ = □ × ${k}`;
      return choose(
        "correspondence",
        `□가 ${xs.join(", ")}일 때 △는 ${ys[0]}, ${ys[1]}, ${josa(ys[2], "이에요/예요")}. 대응 관계를 나타낸 식은?`,
        answer,
        [`△ = □ + ${k}`, `△ = □ × ${k}`, `△ = □ − ${k}`, `△ = □ + ${k + 1}`],
        [plus ? `△는 늘 □보다 ${k}만큼 커요.` : `△는 늘 □의 ${k}배예요.`, `식으로 쓰면 ${answer}`],
      );
    },
  },
];

const ratio: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const total = pickFrom(level(d, [10, 20], [20, 25, 30, 40], [40, 50, 60, 80]));
      const heads = randomInt(Math.ceil(total * 0.3), Math.floor(total * 0.7));
      return askFraction("ratio", `동전을 ${total}번 던져서 그림 면이 ${heads}번 나왔어요. 던진 횟수에 대한 그림 면이 나온 횟수의 비율을 기약분수로 나타내면 얼마일까요?`, heads, total, ["‘~에 대한’ 앞의 수가 기준량이에요.", `${heads} ÷ ${total} = ${heads}/${total}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [a, b] = differentInts(2, 2, level(d, 10, 20, 40)).sort((x, y) => x - y);
      return askFraction("ratio", `${a} : ${b}의 비율을 기약분수로 나타내면 얼마일까요?`, a, b, ["비율 = 비교하는 양 ÷ 기준량이에요. 기준량은 : 뒤의 수예요.", `${a} ÷ ${b} = ${a}/${b}`]);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const percent = randomInt(1, 19) * 5;
      const total = pickFrom(level(d, [100, 200], [200, 300, 400], [120, 160, 240, 500]));
      const answer = (total * percent) / 100;
      return ask("ratio", `전교생 ${total}명 중에서 ${percent}%가 안경을 썼어요. 안경을 쓴 학생은 몇 명일까요?`, answer, "명", ["비교하는 양 = 기준량 × 비율", `${total} × ${percent / 100} = ${answer}명`]);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const price = randomInt(2, level(d, 9, 20, 40)) * 1000;
      const percent = pickFrom(level(d, [10, 20, 50], [10, 20, 30, 40], [15, 25, 35, 45]));
      const off = (price * percent) / 100;
      return ask("ratio", `${price}원짜리 물건을 ${percent}% 할인해서 팔아요. 할인된 가격은 얼마일까요?`, price - off, "원", [`할인 금액은 ${price} × ${percent / 100} = ${off}원`, `${price} − ${off} = ${price - off}원`]);
    },
  },
];

const proportion: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [p, q] = pickFrom([[2, 3], [3, 4], [3, 5], [2, 5], [4, 5], [5, 6], [4, 7]]);
      const k = randomInt(2, level(d, 6, 9, 15));
      const [a, b] = Math.random() < 0.5 ? [p, q] : [q, p];
      return ask("proportion", `${a * k} : ${josa(b * k, "을/를")} 가장 간단한 자연수의 비로 나타내면 ${a} : □예요. ${fits}`, b, "", [`두 수의 최대공약수 ${josa(k, "으로/로")} 나눠요.`, `${b * k} ÷ ${k} = ${b}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [count, want] = differentInts(2, 2, level(d, 6, 9, 15));
      const unit = randomInt(2, level(d, 5, 9, 15)) * 100;
      return ask("proportion", `요구르트 ${count}개가 ${count * unit}원이에요. 같은 요구르트 ${want}개는 얼마일까요?`, want * unit, "원", [`비례식으로 쓰면 ${count} : ${count * unit} = ${want} : □`, `□ = ${count * unit} × ${want} ÷ ${count} = ${want * unit}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [m, n] = differentInts(2, 1, 5);
      const k = randomInt(3, level(d, 8, 15, 30));
      const askMore = Math.random() < 0.5;
      const part = askMore ? Math.max(m, n) : Math.min(m, n);
      return ask("proportion", `구슬 ${(m + n) * k}개를 언니와 동생이 ${m} : ${josa(n, "으로/로")} 나누어 가졌어요. 더 ${askMore ? "많이" : "적게"} 가진 사람의 구슬은 몇 개일까요?`, part * k, "개", [`전체를 ${m + n}묶음으로 보면 한 묶음은 ${(m + n) * k} ÷ ${m + n} = ${k}개`, `${k} × ${part} = ${part * k}개`]);
    },
  },
];

// ═══ 도형과 측정 ═════════════════════════════════════════════

const REGULAR = [[5, "정오각형"], [6, "정육각형"], [8, "정팔각형"]] as const;

const geometry: Shape[] = [
  {
    grades: [3, 4, 5, 6],
    make: (_g, d) => {
      const [a, b] = differentInts(2, 3, level(d, 10, 20, 40));
      const total = 2 * (a + b);
      return ask("geometry", `둘레가 ${total}cm이고 가로가 ${a}cm인 직사각형의 세로는 몇 cm일까요?`, b, "cm", [`가로와 세로의 합은 ${total} ÷ 2 = ${total / 2}cm`, `${total / 2} − ${a} = ${b}cm`]);
    },
  },
  {
    grades: [3],
    make: (_g, d) => {
      const r = randomInt(2, level(d, 9, 20, 45));
      return Math.random() < 0.5
        ? ask("geometry", `반지름이 ${r}cm인 원의 지름은 몇 cm일까요?`, r * 2, "cm", ["지름은 반지름의 2배예요.", `${r} × 2 = ${r * 2}cm`])
        : ask("geometry", `지름이 ${r * 2}cm인 원의 반지름은 몇 cm일까요?`, r, "cm", ["반지름은 지름의 반이에요.", `${r * 2} ÷ 2 = ${r}cm`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const side = randomInt(3, level(d, 12, 25, 60));
      return ask("geometry", `철사 ${side * 4}cm를 겹치지 않게 모두 써서 정사각형을 만들었어요. 한 변의 길이는 몇 cm일까요?`, side, "cm", ["정사각형은 네 변의 길이가 같아요.", `${side * 4} ÷ 4 = ${side}cm`]);
    },
  },
  {
    grades: [4, 5, 6],
    make: (_g, d) => {
      const [n, name] = pickFrom(REGULAR);
      const side = randomInt(3, level(d, 9, 15, 30));
      return ask("geometry", `한 변이 ${side}cm인 ${name}의 둘레는 몇 cm일까요?`, n * side, "cm", [`${josa(name, "은/는")} 변 ${n}개의 길이가 모두 같아요.`, `${side} × ${n} = ${n * side}cm`]);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      const leg = randomInt(5, level(d, 12, 20, 40));
      // 세 변이 모두 같으면 "길이가 다른 한 변"이라고 할 수 없다
      const base = pickFrom(Array.from({ length: leg * 2 - 3 }, (_, i) => i + 3).filter((n) => n !== leg));
      return ask("geometry", `세 변의 길이의 합이 ${leg * 2 + base}cm인 이등변삼각형이 있어요. 길이가 다른 한 변이 ${base}cm라면 길이가 같은 변 하나는 몇 cm일까요?`, leg, "cm", [`길이가 같은 두 변의 합은 ${leg * 2 + base} − ${base} = ${leg * 2}cm`, `${leg * 2} ÷ 2 = ${leg}cm`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [w, h] = [randomInt(3, level(d, 10, 15, 25)), randomInt(3, level(d, 10, 15, 20))];
      return ask("geometry", `넓이가 ${w * h}cm²이고 가로가 ${w}cm인 직사각형의 세로는 몇 cm일까요?`, h, "cm", ["세로 = 넓이 ÷ 가로", `${w * h} ÷ ${w} = ${h}cm`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const hi = level(d, 10, 14, 20);
      const [width, height] = [randomInt(6, hi), randomInt(6, hi)];
      const [cutWidth, cutHeight] = [randomInt(2, width - 3), randomInt(2, height - 3)];
      const answer = width * height - cutWidth * cutHeight;
      return ask("geometry", "그림과 같은 도형의 넓이는 몇 cm²일까요?", answer, "cm²", [
        `큰 직사각형의 넓이: ${width} × ${height} = ${width * height}cm²`,
        `잘라 낸 부분의 넓이: ${cutWidth} × ${cutHeight} = ${cutWidth * cutHeight}cm²`,
        `${width * height} − ${cutWidth * cutHeight} = ${answer}cm²`,
      ], { visual: { kind: "lShape", width, height, cutWidth, cutHeight } });
    },
  },
];

const angle: Shape[] = [
  {
    grades: [4],
    make: (_g, d) => {
      const unit = level(d, 10, 5, 1);
      const whole = pickFrom([90, 180]);
      const a = unit * randomInt(Math.ceil(15 / unit), Math.floor((whole - 15) / unit));
      return ask("angle", `${whole === 90 ? "직각" : "직선이 이루는 각(180°)"}을 두 각으로 나누었더니 한 각이 ${a}°예요. 다른 한 각은 몇 도일까요?`, whole - a, "°", [`두 각의 합은 ${whole}°예요.`, `${whole}° − ${a}° = ${whole - a}°`]);
    },
  },
  {
    grades: [4],
    make: (_g, d) => {
      let a = 90;
      while (a === 90) a = level(d, 10, 5, 1) * randomInt(level(d, 2, 4, 15), level(d, 17, 34, 170));
      const answer = a < 90 ? "예각" : "둔각";
      return choose("angle", `${a}°는 예각, 직각, 둔각 중에서 무엇일까요?`, answer, ["예각", "직각", "둔각"], ["예각은 0°보다 크고 90°보다 작은 각, 둔각은 90°보다 크고 180°보다 작은 각이에요.", `${a}°는 90°보다 ${a < 90 ? "작으므로" : "크므로"} ${josa(answer, "이에요/예요")}.`]);
    },
  },
  {
    grades: [4],
    make: () => {
      const hour = pickFrom([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
      const gaps = Math.min(hour, 12 - hour);
      return ask("angle", `시계가 ${hour}시를 가리킬 때, 긴바늘과 짧은바늘이 이루는 작은 쪽의 각은 몇 도일까요?`, gaps * 30, "°", ["숫자 한 칸 사이의 각은 360° ÷ 12 = 30°예요.", `${gaps}칸 벌어졌으므로 30° × ${gaps} = ${gaps * 30}°`], { visual: { kind: "clock", hour, minute: 0 } });
    },
  },
];

const polygonArea: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [base, height] = [randomInt(3, level(d, 10, 16, 24)), randomInt(3, level(d, 10, 16, 24))];
      return ask("polygon-area", `넓이가 ${base * height}cm²이고 밑변이 ${base}cm인 평행사변형의 높이는 몇 cm일까요?`, height, "cm", ["높이 = 넓이 ÷ 밑변", `${base * height} ÷ ${base} = ${height}cm`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [half, height] = [randomInt(2, level(d, 6, 9, 14)), randomInt(3, level(d, 10, 16, 24))];
      return ask("polygon-area", `넓이가 ${half * height}cm²이고 밑변이 ${half * 2}cm인 삼각형의 높이는 몇 cm일까요?`, height, "cm", ["높이 = 넓이 × 2 ÷ 밑변", `${half * height} × 2 ÷ ${half * 2} = ${height}cm`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [w, h] = [2 * randomInt(3, level(d, 6, 9, 12)), randomInt(4, level(d, 10, 16, 20))];
      const answer = (w * h) / 2;
      return ask("polygon-area", `가로 ${w}cm, 세로 ${h}cm인 직사각형의 네 변의 가운데 점을 이어 마름모를 만들었어요. 마름모의 넓이는 몇 cm²일까요?`, answer, "cm²", ["마름모의 두 대각선은 직사각형의 가로, 세로와 길이가 같아요.", `${w} × ${h} ÷ 2 = ${answer}cm²`]);
    },
  },
];

const PI_NOTE = "(원주율 3.14)";

const circle: Shape[] = [
  {
    grades: [6],
    make: (_g, d) => {
      const diameter = randomInt(2, level(d, 10, 20, 40));
      const length = formatDecimal(diameter * 3.14);
      return ask("circle", `원주가 ${length}cm인 원의 지름은 몇 cm일까요? ${PI_NOTE}`, diameter, "cm", ["지름 = 원주 ÷ 원주율", `${length} ÷ 3.14 = ${diameter}cm`], DECIMAL);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const r = 2 * randomInt(1, level(d, 5, 8, 12));
      const answer = (r * r * 3.14) / 2;
      return ask("circle", `반지름이 ${r}cm인 반원의 넓이는 몇 cm²일까요? ${PI_NOTE}`, answer, "cm²", [`원의 넓이는 ${r} × ${r} × 3.14 = ${formatDecimal(r * r * 3.14)}cm²`, `반으로 나누면 ${formatDecimal(answer)}cm²`], DECIMAL);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const [diameter, turns] = [randomInt(2, level(d, 6, 9, 15)) * 10, randomInt(2, level(d, 5, 10, 20))];
      const answer = diameter * 3.14 * turns;
      return ask("circle", `지름이 ${diameter}cm인 굴렁쇠를 ${turns}바퀴 굴렸어요. 굴렁쇠가 굴러간 거리는 몇 cm일까요? ${PI_NOTE}`, answer, "cm", ["한 바퀴 굴러간 거리는 원주와 같아요.", `${diameter} × 3.14 × ${turns} = ${formatDecimal(answer)}cm`], DECIMAL);
    },
  },
];

const AXES = [[3, "정삼각형"], [4, "정사각형"], [5, "정오각형"], [6, "정육각형"], [8, "정팔각형"]] as const;

const symmetry: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const unit = level(d, 10, 5, 1);
      const a = unit * randomInt(Math.ceil(30 / unit), Math.floor(80 / unit));
      const b = unit * randomInt(Math.ceil(30 / unit), Math.floor(80 / unit));
      return ask("symmetry", `삼각형 ㄱㄴㄷ과 삼각형 ㄹㅁㅂ은 서로 합동이에요. 각 ㄱ이 ${a}°, 각 ㄴ이 ${b}°일 때 각 ㄷ의 대응각인 각 ㅂ은 몇 도일까요?`, 180 - a - b, "°", [`각 ㄷ은 180° − ${a}° − ${b}° = ${180 - a - b}°`, `합동인 도형은 대응각의 크기가 같으므로 각 ㅂ도 ${180 - a - b}°`]);
    },
  },
  {
    grades: [5, 6],
    make: () => {
      const [n, name] = pickFrom(AXES);
      return ask("symmetry", `${name}은 선대칭도형이에요. 대칭축은 모두 몇 개일까요?`, n, "개", ["정다각형의 대칭축은 변의 수만큼 있어요.", `변이 ${n}개이므로 대칭축도 ${n}개`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [a, b] = [randomInt(3, level(d, 10, 18, 30)), randomInt(3, level(d, 10, 18, 30))];
      return ask("symmetry", `선대칭도형인 사각형이 대칭축으로 나뉘어 있어요. 대칭축 한쪽에 있는 두 변이 ${a}cm, ${b}cm일 때 사각형의 둘레는 몇 cm일까요?`, 2 * (a + b), "cm", ["대칭축 양쪽의 대응변은 길이가 같아요.", `(${a} + ${b}) × 2 = ${2 * (a + b)}cm`]);
    },
  },
];

const PRISM_NAME: Record<number, string> = { 3: "삼", 4: "사", 5: "오", 6: "육", 7: "칠", 8: "팔" };

const solid: Shape[] = [
  {
    grades: [6],
    make: (_g, d) => {
      const n = randomInt(3, level(d, 6, 7, 8));
      const prism = Math.random() < 0.5;
      const [part, count] = pickFrom(
        prism ? ([["면", n + 2], ["모서리", n * 3], ["꼭짓점", n * 2]] as const) : ([["면", n + 1], ["모서리", n * 2], ["꼭짓점", n + 1]] as const),
      );
      const kind = prism ? "각기둥" : "각뿔";
      const others = shuffle([3, 4, 5, 6, 7, 8].filter((m) => m !== n)).slice(0, 2);
      return choose("solid", `${josa(part, "이/가")} ${count}개인 ${kind}의 이름은?`, `${PRISM_NAME[n]}${kind}`, [n, ...others].sort((a, b) => a - b).map((m) => `${PRISM_NAME[m]}${kind}`), [
        `밑면의 변이 ${n}개일 때 ${josa(part, "이/가")} ${count}개예요.`,
        `밑면이 ${PRISM_NAME[n]}각형이므로 ${PRISM_NAME[n]}${kind}`,
      ]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [a, b, c] = [1, 2, 3].map(() => randomInt(2, level(d, 8, 12, 20)));
      return ask("solid", `가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 직육면체의 모든 모서리 길이의 합은 몇 cm일까요?`, 4 * (a + b + c), "cm", ["길이가 같은 모서리가 4개씩 3쌍 있어요.", `(${a} + ${b} + ${c}) × 4 = ${4 * (a + b + c)}cm`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const a = randomInt(2, level(d, 10, 20, 40));
      return ask("solid", `정육면체의 모든 모서리 길이의 합이 ${a * 12}cm예요. 한 모서리는 몇 cm일까요?`, a, "cm", ["정육면체는 길이가 같은 모서리가 12개예요.", `${a * 12} ÷ 12 = ${a}cm`]);
    },
  },
];

const volume: Shape[] = [
  {
    grades: [6],
    make: (_g, d) => {
      const [a, b, c] = [1, 2, 3].map(() => randomInt(2, level(d, 6, 10, 15)));
      return ask("volume", `부피가 ${a * b * c}cm³이고 가로가 ${a}cm, 세로가 ${b}cm인 직육면체의 높이는 몇 cm일까요?`, c, "cm", [`밑면의 넓이는 ${a} × ${b} = ${a * b}cm²`, `${a * b * c} ÷ ${a * b} = ${c}cm`]);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const [unit, count] = [randomInt(2, level(d, 2, 3, 4)), [1, 2, 3].map(() => randomInt(2, level(d, 4, 5, 6)))];
      const [a, b, c] = count.map((n) => n * unit);
      const answer = count[0] * count[1] * count[2];
      return ask("volume", `가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 상자에 한 모서리가 ${unit}cm인 정육면체를 빈틈없이 쌓으면 몇 개 들어갈까요?`, answer, "개", [`가로, 세로, 높이에 ${count.join("개, ")}개씩 놓여요.`, `${count.join(" × ")} = ${answer}개`]);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const n = randomInt(1, level(d, 9, 20, 60));
      return Math.random() < 0.5
        ? ask("volume", `${n}m³는 몇 cm³일까요?`, n * 1000000, "cm³", ["1m³는 1000000cm³예요.", `${n} × 1000000 = ${n * 1000000}cm³`])
        : ask("volume", `${n * 1000000}cm³는 몇 m³일까요?`, n, "m³", ["1000000cm³는 1m³예요.", `${n * 1000000} ÷ 1000000 = ${n}m³`]);
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const a = randomInt(2, level(d, 6, 9, 12));
      return ask("volume", `겉넓이가 ${6 * a * a}cm²인 정육면체의 한 모서리는 몇 cm일까요?`, a, "cm", [`한 면의 넓이는 ${6 * a * a} ÷ 6 = ${a * a}cm²`, `${a} × ${a} = ${a * a}이므로 한 모서리는 ${a}cm`]);
    },
  },
];

/** 분(0~719)을 "3시 40분"으로 */
function clockText(total: number): string {
  const t = ((total % 720) + 720) % 720;
  return `${Math.floor(t / 60) || 12}시${t % 60 ? ` ${t % 60}분` : ""}`;
}

const time: Shape[] = [
  {
    grades: [3, 4],
    make: (_g, d) => {
      const hour = randomInt(1, 12);
      const minute = 5 * randomInt(1, 11);
      const gap = d === "easy" ? 5 * randomInt(2, 6) : 5 * randomInt(5, level(d, 0, 11, 20));
      const after = d === "easy" || Math.random() < 0.5;
      const now = (hour % 12) * 60 + minute;
      const target = after ? now + gap : now - gap;
      const answer = clockText(target);
      return choose("time", `시계가 가리키는 시각에서 ${gap}분 ${after ? "뒤는" : "전은"} 몇 시 몇 분일까요?`, answer, shuffle([answer, clockText(target + 60), clockText(target + (after ? -10 : 10))]), [
        `지금은 ${josa(clockText(now), "이에요/예요")}.`,
        `${gap}분 ${after ? "뒤는" : "전은"} ${answer}`,
      ], { visual: { kind: "clock", hour, minute } });
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const start = 60 * randomInt(1, 9) + 5 * randomInt(0, 11);
      const length = 5 * randomInt(3, level(d, 11, 20, 35));
      return ask("time", `영화가 ${clockText(start)}에 시작해서 ${clockText(start + length)}에 끝났어요. 영화는 몇 분 동안 했을까요?`, length, "분", [
        "끝난 시각에서 시작한 시각을 빼요.",
        `${clockText(start + length)} − ${clockText(start)} = ${length >= 60 ? `${Math.floor(length / 60)}시간 ${length % 60}분 = ` : ""}${length}분`,
      ]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [m, s] = [randomInt(1, level(d, 3, 6, 15)), randomInt(1, 59)];
      const total = m * 60 + s;
      return Math.random() < 0.5
        ? ask("time", `${m}분 ${s}초는 몇 초일까요?`, total, "초", [`${m}분은 ${m * 60}초`, `${m * 60} + ${s} = ${total}초`])
        : ask("time", `${total}초는 ${m}분 몇 초일까요?`, s, "초", [`${m}분은 ${m * 60}초`, `${total} − ${m * 60} = ${s}초`]);
    },
  },
];

const COMPOUND = [
  { grades: [3, 4, 5, 6], big: "km", small: "m", factor: 1000 },
  { grades: [3, 4, 5, 6], big: "kg", small: "g", factor: 1000 },
  { grades: [3, 4, 5, 6], big: "L", small: "mL", factor: 1000 },
  { grades: [3, 4], big: "cm", small: "mm", factor: 10 },
] as const;

const unitFor = (g: Grade) => pickFrom(COMPOUND.filter((u) => (u.grades as readonly Grade[]).includes(g)));

const unitConversion: Shape[] = [
  {
    grades: [3, 4, 5, 6],
    make: (g, d) => {
      const { big, small, factor } = unitFor(g);
      const n = randomInt(1, level(d, 5, 9, 30));
      const rest = factor === 10 ? randomInt(1, 9) : level(d, 100, 50, 5) * randomInt(1, level(d, 9, 19, 199));
      const total = n * factor + rest;
      return ask("unit-conversion", `${n}${big} ${josa(`${rest}${small}`, "은/는")} 몇 ${small}일까요?`, total, small, [`${josa(`${n}${big}`, "은/는")} ${n * factor}${small}`, `${n * factor} + ${rest} = ${total}${small}`]);
    },
  },
  {
    grades: [3, 4, 5, 6],
    make: (g, d) => {
      const { big, small, factor } = unitFor(g);
      const n = randomInt(1, level(d, 5, 9, 20));
      const rest = factor === 10 ? randomInt(1, 9) : level(d, 100, 50, 10) * randomInt(1, level(d, 9, 19, 99));
      const left = n * factor + rest;
      // 0의 개수를 착각하기 쉬운 수와 비교한다
      const right = n * factor + (factor === 10 ? randomInt(0, 9) : level(d, 100, 50, 10) * randomInt(0, level(d, 9, 19, 99)));
      const [l, r] = [`${n}${big} ${rest}${small}`, `${right}${small}`];
      const answer = left === right ? "=" : left > right ? ">" : "<";
      return choose("unit-conversion", `${l} ○ ${r} — ○에 알맞은 기호는?`, answer, [">", "=", "<"], [`${l} = ${left}${small}`, `${josa(left, "과/와")} ${josa(right, "을/를")} 비교하면 ○는 ${answer}`]);
    },
  },
  {
    grades: [5, 6],
    make: (g, d) => {
      const { big, small, factor } = unitFor(g);
      const scale = level(d, 10, 100, 1000);
      let top = 0;
      while (top % 10 === 0) top = randomInt(11, level(d, 99, 499, 4999));
      const value = (top * factor) / scale;
      return Math.random() < 0.5
        ? ask("unit-conversion", `${josa(`${top / scale}${big}`, "은/는")} 몇 ${small}일까요?`, value, small, [`1${big} = ${factor}${small}`, `${top / scale} × ${factor} = ${value}${small}`], DECIMAL)
        : ask("unit-conversion", `${josa(`${value}${small}`, "은/는")} 몇 ${big}일까요? (소수로 나타내요)`, top / scale, big, [`${factor}${small} = 1${big}`, `${value} ÷ ${factor} = ${top / scale}${big}`], DECIMAL);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const n = randomInt(1, level(d, 9, 30, 90));
      return Math.random() < 0.5
        ? ask("unit-conversion", `${n}m²는 몇 cm²일까요?`, n * 10000, "cm²", ["1m²는 100cm × 100cm = 10000cm²예요.", `${n} × 10000 = ${n * 10000}cm²`])
        : ask("unit-conversion", `${n * 10000}cm²는 몇 m²일까요?`, n, "m²", ["10000cm²는 1m²예요.", `${n * 10000} ÷ 10000 = ${n}m²`]);
    },
  },
];

// ═══ 자료와 가능성 ═══════════════════════════════════════════

const SURVEYS = [
  { title: "마을별 나무 수", unit: "그루", labels: ["가 마을", "나 마을", "다 마을", "라 마을"] },
  { title: "반별 학생이 읽은 책 수", unit: "권", labels: ["1반", "2반", "3반", "4반"] },
  { title: "좋아하는 운동별 학생 수", unit: "명", labels: ["축구", "수영", "야구", "농구"] },
] as const;
const TRENDS = [
  { title: "강낭콩의 키", unit: "cm", labels: ["1일", "8일", "15일", "22일", "29일"] },
  { title: "월별 도서관 이용자 수", unit: "명", labels: ["3월", "4월", "5월", "6월", "7월"] },
] as const;

/** 막대·그림그래프에서 물을 것: 특정 값 · 차 · 합 · 가장 많은 것 */
function askChart(title: string, unit: string, items: LabeledValue[], visual: Problem["visual"]): Problem {
  const [p, q] = shuffle(items).slice(0, 2).sort((a, b) => b.value - a.value);
  const intro = `${josa(title, "을/를")} 나타낸 그래프예요.`;
  const kind = pickFrom(["value", "diff", "total", "most"] as const);
  const base = { visual };
  if (kind === "value") return ask("graph-reading", `${intro} ${josa(p.label, "은/는")} 몇 ${unit}일까요?`, p.value, unit, ["그래프의 눈금과 그림을 읽어요.", `${josa(p.label, "은/는")} ${p.value}${unit}`], base);
  if (kind === "diff") return ask("graph-reading", `${intro} ${josa(p.label, "은/는")} ${q.label}보다 몇 ${unit} 더 많을까요?`, p.value - q.value, unit, [`${p.label} ${p.value}${unit}, ${q.label} ${q.value}${unit}`, `${p.value} − ${q.value} = ${p.value - q.value}${unit}`], base);
  if (kind === "total") {
    const sum = items.reduce((s, i) => s + i.value, 0);
    return ask("graph-reading", `${intro} 모두 합하면 몇 ${unit}일까요?`, sum, unit, ["모든 값을 더해요.", `${items.map((i) => i.value).join(" + ")} = ${sum}${unit}`], base);
  }
  const top = items.reduce((m, i) => (i.value > m.value ? i : m));
  return choose("graph-reading", `${intro} 가장 많은 것은?`, top.label, items.map((i) => i.label), ["가장 큰 값을 찾아요.", `${josa(top.label, "이/가")} ${top.value}${josa(unit, "으로/로")} 가장 많아요.`], base);
}

const graphReading: Shape[] = [
  {
    grades: [3],
    make: (_g, d) => {
      const s = pickFrom(SURVEYS);
      const values = differentInts(4, level(d, 11, 11, 15), level(d, 35, 45, 59));
      const items = s.labels.map((label, i) => ({ label, value: values[i] }));
      return askChart(s.title, s.unit, items, { kind: "chart", style: "pictograph", items, unit: s.unit });
    },
  },
  {
    grades: [4, 5],
    make: (_g, d) => {
      const s = pickFrom(SURVEYS);
      const step = level(d, 1, 2, 5);
      const items = differentInts(4, 2, 10).map((n, i) => ({ label: s.labels[i], value: n * step }));
      return askChart(s.title, s.unit, items, { kind: "chart", style: "bars", items, unit: s.unit, step });
    },
  },
  {
    grades: [4, 5],
    make: (_g, d) => {
      const s = pickFrom(TRENDS);
      const step = level(d, 1, 2, 5);
      // 늘어난 양이 서로 달라야 "가장 많이 늘어난 때"가 하나로 정해진다
      const gaps = shuffle([0, 1, 2, 4]);
      const values = [randomInt(1, 3)];
      for (const gap of gaps) values.push(values[values.length - 1] + gap);
      const items = s.labels.map((label, i) => ({ label, value: values[i] * step }));
      const visual = { kind: "chart" as const, style: "line" as const, items, unit: s.unit, step };
      const intro = `${josa(s.title, "을/를")} 나타낸 꺾은선그래프예요.`;
      if (Math.random() < 0.5) {
        const names = gaps.map((_, i) => `${s.labels[i]}~${s.labels[i + 1]}`);
        const answer = names[gaps.indexOf(4)];
        return choose("graph-reading", `${intro} 가장 많이 늘어난 때는 언제와 언제 사이일까요?`, answer, names, ["선이 가장 많이 기울어진 곳을 찾아요.", `가장 가파른 곳은 ${answer}`], { visual });
      }
      const [from, to] = differentInts(2, 0, 4).sort((a, b) => a - b);
      const diff = items[to].value - items[from].value;
      return ask("graph-reading", `${intro} ${items[from].label}부터 ${items[to].label}까지 몇 ${s.unit} 늘었을까요?`, diff, s.unit, [`${items[from].label} ${items[from].value}${s.unit}, ${items[to].label} ${items[to].value}${s.unit}`, `${items[to].value} − ${items[from].value} = ${diff}${s.unit}`], { visual });
    },
  },
  {
    grades: [6],
    make: (_g, d) => {
      const s = SURVEYS[2];
      const parts = shuffle(pickFrom([[40, 30, 20, 10], [45, 25, 20, 10], [35, 30, 20, 15], [50, 25, 15, 10], [40, 25, 20, 15]]));
      const items = s.labels.map((label, i) => ({ label, value: parts[i] }));
      const visual = { kind: "chart" as const, style: "band" as const, items };
      const item = pickFrom(items);
      const total = pickFrom(level(d, [100, 200], [200, 300, 400], [120, 160, 240, 500]));
      const count = (total * item.value) / 100;
      const intro = `${josa(s.title, "을/를")} 나타낸 띠그래프예요.`;
      if (Math.random() < 0.6) {
        return ask("graph-reading", `${intro} 전체가 ${total}명이면 ${josa(item.label, "을/를")} 좋아하는 학생은 몇 명일까요?`, count, "명", [`${josa(item.label, "은/는")} 전체의 ${item.value}%예요.`, `${total} × ${item.value / 100} = ${count}명`], { visual });
      }
      const [p, q] = shuffle(items).slice(0, 2);
      return ask("graph-reading", `${intro} ${josa(p.label, "과/와")} ${josa(q.label, "을/를")} 좋아하는 학생은 모두 전체의 몇 %일까요?`, p.value + q.value, "%", ["두 항목의 백분율을 더해요.", `${p.value} + ${q.value} = ${p.value + q.value}%`], { visual });
    },
  },
];

const average: Shape[] = [
  {
    grades: [5, 6],
    make: (_g, d) => {
      const count = level(d, 3, 4, 5);
      const known = Array.from({ length: count - 1 }, () => randomInt(5, level(d, 15, 30, 90)));
      const sum = known.reduce((a, b) => a + b, 0);
      // 나머지 한 값이 1 이상이 되는 평균 중에서 고른다
      const mean = Math.floor(sum / count) + randomInt(1, 5);
      const rest = mean * count - sum;
      return ask("average", `${count}개의 수 ${known.join(", ")}, □의 평균이 ${josa(mean, "이에요/예요")}. ${fits}`, rest, "", [`전체의 합은 ${mean} × ${count} = ${mean * count}`, `□ = ${mean * count} − ${sum} = ${rest}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [people, mean] = [randomInt(3, level(d, 6, 15, 30)), randomInt(5, level(d, 20, 40, 90))];
      return ask("average", `학생 ${people}명이 모은 붙임딱지 수의 평균이 ${mean}장이에요. 모은 붙임딱지는 모두 몇 장일까요?`, people * mean, "장", ["자료의 합 = 평균 × 자료의 수", `${mean} × ${people} = ${people * mean}장`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const count = level(d, 3, 4, 5);
      const mean = randomInt(60, 85);
      const next = mean + (count + 1) * randomInt(1, 3);
      const answer = (mean * count + next) / (count + 1);
      return ask("average", `수학 시험을 ${count}번 본 평균이 ${mean}점이에요. 다음 시험에서 ${next}점을 받으면 ${count + 1}번의 평균은 몇 점이 될까요?`, answer, "점", [`${count}번의 합은 ${mean} × ${count} = ${mean * count}점`, `(${mean * count} + ${next}) ÷ ${count + 1} = ${answer}점`]);
    },
  },
];

const WORDS = ["불가능하다", "~아닐 것 같다", "반반이다", "~일 것 같다", "확실하다"];
const COLORS = ["빨강", "파랑", "노랑"];

const possibility: Shape[] = [
  {
    grades: [5, 6],
    make: () => {
      const total = pickFrom([4, 6, 8, 10]);
      const red = pickFrom([0, 1, total / 2, total - 1, total]);
      const answer = WORDS[red === 0 ? 0 : red === total ? 4 : red * 2 === total ? 2 : red * 2 < total ? 1 : 3];
      const bag = [red && `빨간 공 ${red}개`, total - red && `파란 공 ${total - red}개`].filter(Boolean);
      return choose("possibility", `주머니에 ${bag.length === 2 ? `${josa(bag[0] as string, "과/와")} ${josa(bag[1] as string, "이/가")}` : `${bag[0]}만`} 있어요. 공 한 개를 꺼낼 때 빨간 공이 나올 가능성은?`, answer, WORDS, [`공 ${total}개 중에서 빨간 공은 ${red}개예요.`, `그래서 가능성을 말로 나타내면 ‘${answer}’예요.`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const size = level(d, 4, 6, 8);
      const [first, second] = shuffle(COLORS);
      // 한 색이 반보다 많게: 나머지 색이 섞여 있어도 답이 하나다
      const major = randomInt(size / 2 + 1, size - 1);
      const sectors = shuffle(Array.from({ length: size }, (_, i) => (i < major ? first : second)));
      const askMore = Math.random() < 0.5;
      const answer = askMore ? first : second;
      return choose("possibility", `회전판을 돌릴 때 화살이 멈출 가능성이 더 ${askMore ? "높은" : "낮은"} 색은?`, answer, [first, second].sort(), [`똑같이 나눈 ${size}칸 중에서 ${first} ${major}칸, ${second} ${size - major}칸이에요.`, `칸이 더 ${askMore ? "많은" : "적은"} ${josa(answer, "이에요/예요")}.`], { visual: { kind: "spinner", sectors } });
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const size = pickFrom(level(d, [4, 6], [6, 8], [8, 10]));
      const color = pickFrom(COLORS);
      const other = pickFrom(COLORS.filter((c) => c !== color));
      const filled = pickFrom([0, size / 2, size]);
      const sectors = shuffle(Array.from({ length: size }, (_, i) => (i < filled ? color : other)));
      return ask("possibility", `회전판을 돌릴 때 화살이 ${color}에 멈출 가능성을 수로 나타내면? (0, 0.5, 1 중에서)`, filled / size, "", [`똑같이 나눈 ${size}칸 중에서 ${josa(color, "은/는")} ${filled}칸이에요.`, `가능성은 ${josa(filled / size, "이에요/예요")}.`], { visual: { kind: "spinner", sectors }, allowDecimalInput: true });
    },
  },
];

// ═══ 문장제 ══════════════════════════════════════════════════

const wordProblem: Shape[] = [
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [boxes, each] = [randomInt(3, 9), randomInt(4, level(d, 9, 20, 35))];
      const eaten = randomInt(3, Math.min(boxes * each - 1, level(d, 10, 30, 80)));
      return ask("word-problem", `귤이 한 봉지에 ${each}개씩 ${boxes}봉지 있어요. 그중에서 ${eaten}개를 먹었다면 남은 귤은 몇 개일까요?`, boxes * each - eaten, "개", [`처음 귤은 ${each} × ${boxes} = ${boxes * each}개`, `${boxes * each} − ${eaten} = ${boxes * each - eaten}개`]);
    },
  },
  {
    grades: [3, 4],
    make: (_g, d) => {
      const [a, b] = [randomInt(3, level(d, 9, 20, 40)) * 100, randomInt(2, level(d, 9, 20, 40)) * 100];
      const paid = Math.ceil((a + b + 1) / 5000) * 5000;
      return ask("word-problem", `${a}원짜리 공책과 ${b}원짜리 펜을 사고 ${paid}원을 냈어요. 거스름돈은 얼마일까요?`, paid - a - b, "원", [`물건값은 ${a} + ${b} = ${a + b}원`, `${paid} − ${a + b} = ${paid - a - b}원`]);
    },
  },
  {
    grades: [4, 5, 6],
    make: (_g, d) => {
      const [gap, count] = [randomInt(3, level(d, 9, 15, 25)), randomInt(5, level(d, 10, 20, 40))];
      return ask("word-problem", `길이가 ${gap * count}m인 곧은 길의 한쪽에 ${gap}m 간격으로 나무를 심어요. 처음과 끝에도 심는다면 나무는 몇 그루 필요할까요?`, count + 1, "그루", [`간격의 수는 ${gap * count} ÷ ${gap} = ${count}개`, `나무는 간격보다 1그루 더 많으므로 ${count} + 1 = ${count + 1}그루`]);
    },
  },
  {
    grades: [4, 5, 6],
    make: (_g, d) => {
      const [x, k] = [randomInt(5, level(d, 20, 40, 80)), randomInt(3, 9)];
      return ask("word-problem", `어떤 수에 ${josa(k, "을/를")} 곱해야 할 것을 잘못해서 더했더니 ${josa(x + k, "이/가")} 되었어요. 바르게 계산하면 얼마일까요?`, x * k, "", [`어떤 수는 ${x + k} − ${k} = ${x}`, `바르게 계산하면 ${x} × ${k} = ${x * k}`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [n, den] = properFraction(level(d, 5, 8, 10), 3);
      const total = den * randomInt(3, level(d, 8, 12, 20));
      const used = (total / den) * n;
      return ask("word-problem", `색종이 ${total}장 중에서 전체의 ${josa(`${n}/${den}`, "을/를")} 썼어요. 남은 색종이는 몇 장일까요?`, total - used, "장", [`쓴 색종이는 ${total} × ${n}/${den} = ${used}장`, `${total} − ${used} = ${total - used}장`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [speed, hours] = [randomInt(4, level(d, 8, 9, 10)) * 10, randomInt(2, level(d, 4, 6, 9))];
      return Math.random() < 0.5
        ? ask("word-problem", `한 시간에 ${speed}km를 가는 자동차가 ${hours}시간 동안 가면 몇 km를 갈까요?`, speed * hours, "km", ["간 거리 = 한 시간에 가는 거리 × 시간", `${speed} × ${hours} = ${speed * hours}km`])
        : ask("word-problem", `한 시간에 ${speed}km를 가는 자동차가 ${speed * hours}km를 가려면 몇 시간이 걸릴까요?`, hours, "시간", ["걸리는 시간 = 거리 ÷ 한 시간에 가는 거리", `${speed * hours} ÷ ${speed} = ${hours}시간`]);
    },
  },
  {
    grades: [5, 6],
    make: (_g, d) => {
      const [small, gap] = [randomInt(5, level(d, 20, 50, 120)), randomInt(2, level(d, 10, 30, 60))];
      const askBig = Math.random() < 0.5;
      return ask("word-problem", `두 수의 합은 ${small * 2 + gap}, 차는 ${josa(gap, "이에요/예요")}. 두 수 중에서 더 ${askBig ? "큰" : "작은"} 수는 얼마일까요?`, askBig ? small + gap : small, "", [`작은 수의 2배는 ${small * 2 + gap} − ${gap} = ${small * 2}`, `작은 수는 ${small * 2} ÷ 2 = ${small}${askBig ? `, 큰 수는 ${small} + ${gap} = ${small + gap}` : ""}`]);
    },
  },
];

export const UPPER_SHAPES: Record<string, Shape[]> = {
  addition,
  subtraction,
  multiplication,
  division,
  "fraction-add": fractionAdd,
  "fraction-sub": fractionSub,
  "decimal-add": decimalAdd,
  "decimal-sub": decimalSub,
  "mixed-calc": mixedCalc,
  rounding,
  "factors-multiples": factorsMultiples,
  "fraction-add-unlike": fractionAddUnlike,
  "fraction-sub-unlike": fractionSubUnlike,
  "fraction-mul": fractionMul,
  "fraction-div": fractionDiv,
  "decimal-mul": decimalMul,
  "decimal-div": decimalDiv,
  "fraction-decimal": fractionDecimal,
  pattern,
  equality,
  correspondence,
  ratio,
  proportion,
  geometry,
  angle,
  "polygon-area": polygonArea,
  circle,
  symmetry,
  solid,
  volume,
  time,
  "unit-conversion": unitConversion,
  "graph-reading": graphReading,
  average,
  possibility,
  "word-problem": wordProblem,
};
