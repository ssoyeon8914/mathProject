import type { InputType } from "@/types/problem";
import { simplifyFraction } from "./utils";
import { expressionsEquivalent, prettyExpression } from "./expression";

/** 전각 숫자·쉼표·마침표를 반각으로 바꾼다 */
function toHalfWidth(raw: string): string {
  return raw
    .replace(/，/g, ",")
    .replace(/．/g, ".")
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xff10 + 0x30));
}

/** Strip spaces and full-width digits; normalize commas */
export function normalizeRawAnswer(raw: string): string {
  return toHalfWidth(raw).trim().replace(/\s+/g, "");
}

/** 10진수만 허용한다. Number()가 받아 주는 "0x10", "1e3", "Infinity" 등은 거부. "5." 과 ".5"는 허용. */
const DECIMAL_PATTERN = /^-?(\d+\.?\d*|\.\d+)$/;
const INTEGER_PATTERN = /^-?\d+$/;

/** 대분수 "2 1/3" (자연수와 분수 사이 띄어쓰기) */
const MIXED_PATTERN = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/;

function parseFraction(value: string): { num: number; den: number } | null {
  // 띄어쓰기를 지우기 전에 대분수인지 먼저 본다
  const mixed = toHalfWidth(value).trim().match(MIXED_PATTERN);
  if (mixed) {
    const [whole, num, den] = mixed.slice(1).map(Number);
    if (den === 0) return null;
    return simplifyFraction(whole * den + num, den);
  }

  const normalized = normalizeRawAnswer(value);
  if (!normalized) return null;

  const parts = normalized.split("/");
  if (parts.length > 2) return null;

  if (parts.length === 2) {
    const [n, d] = parts;
    if (!INTEGER_PATTERN.test(n) || !INTEGER_PATTERN.test(d)) return null;
    let num = Number(n);
    let den = Number(d);
    if (den === 0) return null;
    // 부호는 분자에 둔다: 1/-2 → -1/2
    if (den < 0) {
      num = -num;
      den = -den;
    }
    return simplifyFraction(num, den);
  }

  // 자연수만 분수(n/1)로 받는다
  if (!INTEGER_PATTERN.test(normalized)) return null;
  return { num: Number(normalized), den: 1 };
}

function parseNumber(value: string): number | null {
  const normalized = normalizeRawAnswer(value);
  if (!DECIMAL_PATTERN.test(normalized)) return null;
  return Number(normalized);
}

export function checkAnswer(
  userAnswer: string,
  correctAnswer: string,
  inputType: InputType,
): boolean {
  if (inputType === "choice") return userAnswer === correctAnswer;

  if (inputType === "expression") {
    return expressionsEquivalent(userAnswer, correctAnswer);
  }

  if (inputType === "fraction") {
    const user = parseFraction(userAnswer);
    const correct = parseFraction(correctAnswer);
    if (!user || !correct) return false;
    return user.num === correct.num && user.den === correct.den;
  }

  const user = parseNumber(userAnswer);
  const correct = parseNumber(correctAnswer);
  if (user === null || correct === null) return false;

  // Compare with small epsilon for decimals
  return Math.abs(user - correct) < 1e-9;
}

export function normalizeAnswerForDisplay(
  userAnswer: string,
  inputType: InputType,
): string {
  if (inputType === "choice") return userAnswer;
  if (inputType === "expression") return prettyExpression(userAnswer);
  const normalized = normalizeRawAnswer(userAnswer);
  if (inputType === "fraction") {
    const frac = parseFraction(userAnswer); // 대분수 띄어쓰기를 살려서 읽는다
    if (!frac) return normalized;
    if (frac.den === 1) return String(frac.num);
    return `${frac.num}/${frac.den}`;
  }
  const n = parseNumber(normalized);
  return n === null ? normalized : String(n);
}

/** Exported for tests */
export function areEquivalentFractions(a: string, b: string): boolean {
  const left = parseFraction(a);
  const right = parseFraction(b);
  if (!left || !right) return false;
  return left.num * right.den === right.num * left.den;
}
