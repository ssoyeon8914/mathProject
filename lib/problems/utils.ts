import { prettyExpression } from "./expression";
import type { Difficulty, Problem } from "@/types/problem";

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function createProblemId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 글 배치 문제. 풀이 단계를 설명으로도 쓴다 */
export function makeStory(
  topicId: string,
  fields: Pick<Problem, "prompt" | "answer"> & Partial<Problem> & { steps: string[] },
): Problem {
  return {
    id: createProblemId(topicId),
    topicId,
    displayAnswer: fields.answer,
    explanation: fields.steps.join(" "),
    inputType: "number",
    promptLayout: "story",
    ...fields,
  };
}

/** Digits / magnitude ranges by difficulty for whole-number ops */
export function wholeNumberRange(
  difficulty: Difficulty,
  grade: number,
): { min: number; max: number } {
  const gradeBoost = Math.max(0, grade - 1);

  switch (difficulty) {
    case "easy":
      return { min: 1, max: Math.min(20 + gradeBoost * 5, 50) };
    case "medium":
      return { min: 5, max: Math.min(50 + gradeBoost * 20, 200) };
    case "hard":
      return { min: 10, max: Math.min(100 + gradeBoost * 50, 999) };
  }
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

export function simplifyFraction(num: number, den: number): { num: number; den: number } {
  const g = gcd(num, den);
  return { num: num / g, den: den / g };
}

export function formatFraction(num: number, den: number): string {
  if (den === 1) return String(num);
  return `${num}/${den}`;
}

/** 부동소수점 오차 없이 소수를 자릿수에 맞춰 반올림해 숫자로 반환 */
export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/** 불필요한 0을 제거한 소수 문자열 (채점용 정규 문자열) */
export function formatDecimal(value: number, digits = 2): string {
  return String(roundTo(value, digits));
}

export function pickFrom<T>(items: readonly T[]): T {
  return items[randomInt(0, items.length - 1)];
}

/** 순서를 섞은 새 배열 */
export function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ── 조사 ─────────────────────────────────────────────────────
/** 숫자 0~9를 읽을 때 마지막 음절의 받침 (영·일·이·삼·사·오·육·칠·팔·구) */
const DIGIT_FINAL: { has: boolean; rieul: boolean }[] = [
  { has: true, rieul: false }, // 영
  { has: true, rieul: true }, // 일
  { has: false, rieul: false }, // 이
  { has: true, rieul: false }, // 삼
  { has: false, rieul: false }, // 사
  { has: false, rieul: false }, // 오
  { has: true, rieul: false }, // 육
  { has: true, rieul: true }, // 칠
  { has: true, rieul: true }, // 팔
  { has: false, rieul: false }, // 구
];

/**
 * 숫자 뒤에 붙는 단위를 읽었을 때 마지막 소리의 받침.
 * 그램·킬로그램만 받침(ㅁ)이 있고, 미터·리터·도·퍼센트 등은 받침이 없다.
 */
const UNIT_FINAL: Record<string, { has: boolean; rieul: boolean }> = {
  kg: { has: true, rieul: false }, // 킬로그램
  g: { has: true, rieul: false }, // 그램
  km: { has: false, rieul: false }, // 킬로미터
  m: { has: false, rieul: false }, // 미터
  cm: { has: false, rieul: false }, // 센티미터
  mm: { has: false, rieul: false }, // 밀리미터
  "cm²": { has: false, rieul: false }, // 제곱센티미터
  "cm³": { has: false, rieul: false }, // 세제곱센티미터
  L: { has: false, rieul: false }, // 리터
  mL: { has: false, rieul: false }, // 밀리리터
  "°": { has: false, rieul: false }, // 도
  "%": { has: false, rieul: false }, // 퍼센트
};

const UNIT_SUFFIX = /\d(kg|km|cm²|cm³|cm|mm|mL|g|m|L|°|%)$/;

/** 단어·숫자를 읽었을 때 마지막 소리의 받침. 판단할 수 없으면 null. */
function finalSound(word: string): { has: boolean; rieul: boolean } | null {
  // 음수 "−6"은 "마이너스 육"으로 읽으므로 부호를 떼고 숫자로 본다
  const text = word.trim().replace(/^[−-](?=\d)/, "");
  if (!text) return null;

  // 2kg → "2 킬로그램"처럼 단위를 읽는다
  const unit = text.match(UNIT_SUFFIX);
  if (unit) return UNIT_FINAL[unit[1]];

  // 분수 a/b 는 "b분의 a"로 읽으므로 분자 기준 (대분수 "1과 1/2"도 끝의 분수로 읽는다)
  const fraction = text.match(/(?:^|\s)(\d+)\/\d+$/);
  if (fraction) return finalSound(fraction[1]);

  if (/^\d+(\.\d+)?$/.test(text)) {
    if (text.includes(".")) return DIGIT_FINAL[Number(text[text.length - 1])];
    const last = Number(text[text.length - 1]);
    if (last !== 0 || text === "0") return DIGIT_FINAL[last];
    const zeros = text.length - text.replace(/0+$/, "").length;
    if (zeros === 1) return { has: true, rieul: false }; // 십
    if (zeros === 2) return { has: true, rieul: false }; // 백
    return { has: true, rieul: false }; // 천·만
  }

  // 글자 뒤에 수가 붙은 말(중1, 고3, Lv.5)은 끝의 수로 읽는다: 중일 → "로", 레벨오 → "가"
  const trailing = text.match(/[^\d](\d+)$/);
  if (trailing) return finalSound(trailing[1]);

  const code = text.charCodeAt(text.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    return { has: jong !== 0, rieul: jong === 8 };
  }
  return null;
}

const JOSA_FORMS = {
  "은/는": ["은", "는"],
  "이/가": ["이", "가"],
  "을/를": ["을", "를"],
  "과/와": ["과", "와"],
  "으로/로": ["으로", "로"],
  "이에요/예요": ["이에요", "예요"],
} as const;

/** 받침에 맞는 조사를 붙인다. 예: josa(14, "은/는") → "14는", josa("사각형", "이/가") → "사각형이" */
export function josa(word: string | number, pair: keyof typeof JOSA_FORMS): string {
  const text = String(word);
  const [withFinal, withoutFinal] = JOSA_FORMS[pair];
  const sound = finalSound(text);
  if (!sound) {
    // 받침을 알 수 없으면 관용 표기로 둘 다 보여 준다: 은(는), (으)로, (이)에요
    if (pair === "으로/로") return `${text}(으)로`;
    if (pair === "이에요/예요") return `${text}(이)에요`;
    return `${text}${withFinal}(${withoutFinal})`;
  }
  if (pair === "으로/로") return text + (sound.has && !sound.rieul ? withFinal : withoutFinal);
  return text + (sound.has ? withFinal : withoutFinal);
}

/** 가분수 "8/3"을 대분수 "2와 2/3"으로 읽어 준다(단위가 붙어 있으면 그대로 붙인다). 가분수가 아니면 null */
export function mixedNumberLabel(fraction: string): string | null {
  const m = fraction.match(/^(\d+)\/(\d+)([a-zA-Z]*)$/);
  if (!m) return null;
  const [num, den] = [Number(m[1]), Number(m[2])];
  if (den === 0 || num <= den || num % den === 0) return null;
  return `${josa(Math.floor(num / den), "과/와")} ${num % den}/${den}${m[3]}`;
}

/** 아이가 입력한 답을 보여 줄 때: 대분수 "2 1/3" → "2와 1/3" */
export function formatUserAnswer(answer: string): string {
  const m = answer.trim().match(/^(\d+)\s+(\d+\/\d+)$/);
  return m ? `${josa(Number(m[1]), "과/와")} ${m[2]}` : answer;
}

/**
 * 보기 3개(정답 + 헷갈리기 쉬운 오답 2개)를 작은 수부터 순서대로 만든다.
 * 오답은 정답 가까이(±1·±2, 큰 수는 ±10·±100)에서 고르고 음수는 뺀다.
 */
export function makeChoices(answer: number): string[] {
  const offsets =
    answer < 20 ? [-2, -1, 1, 2] : answer < 100 ? [-10, -2, -1, 1, 2, 10] : [-100, -10, 10, 100];
  const pool = offsets.map((o) => answer + o).filter((n) => n >= 0);
  const picked = new Set<number>([answer]);
  while (picked.size < 3 && pool.length > 0) {
    picked.add(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return [...picked].sort((x, y) => x - y).map(String);
}

/** 입력 방식에 맞게 아이가 낸 답을 보여 준다 (식은 2x−1처럼, 대분수는 2와 1/3처럼) */
export function displayUserAnswer(answer: string, inputType: string): string {
  return inputType === "expression" ? prettyExpression(answer) : formatUserAnswer(answer);
}
