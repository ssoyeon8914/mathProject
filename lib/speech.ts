import { josa } from "@/lib/problems/utils";

/**
 * 문제 글을 소리 내어 읽기 좋게 바꾼다. 기호는 한국어 낱말로, 분수 a/b는 "b분의 a"로 읽는다.
 * 예: "3/4 + 1/4 = ?" → "4분의 3 더하기 4분의 1, 답은 얼마일까요"
 * 음수 부호(맨 앞, 괄호·등호·연산 기호·쉼표 바로 뒤의 −)는 "빼기"가 아니라 "마이너스"로 읽는다.
 * 예: "(−3) + 5" → "(마이너스 3) 더하기 5", "x − y" → "x 빼기 y"
 */
export function toSpeechText(prompt: string): string {
  return prompt
    .replace(/(\d+)과 (\d+)\/(\d+)/g, "$1과 $3분의 $2")
    .replace(/(\d+)와 (\d+)\/(\d+)/g, "$1와 $3분의 $2")
    .replace(/(\d+)\/√(\d+)/g, "루트 $2분의 $1")
    .replace(/(\d+)\/(\d+)/g, "$2분의 $1")
    .replace(/\s*=\s*\?\s*$/, ", 답은 얼마일까요")
    .replace(/(^|[(=+×÷,<>≤≥]\s*)[−-]\s*(?=[\dxy(])/g, "$1마이너스 ")
    // 빼기 기호는 뒤를 띄우고 음수 부호는 수에 붙여 쓴다: "근이 −7일 때" → "근이 마이너스 7일 때"
    .replace(/(\s)[−-](?=\d)/g, "$1마이너스 ")
    // 등호는 앞말에 맞는 조사로 읽는다: "11 =" → "11은", "y =" → "y는", "□ =" → "네모는"
    .replace(/(\S+)\s*=\s*/g, (_, prev: string) => `${prev}${equalsParticle(prev)} `)
    .replace(/±/g, " 플러스 마이너스 ")
    .replace(/√/g, " 루트 ")
    .replace(/\bsin\b/g, "사인")
    .replace(/\bcos\b/g, "코사인")
    .replace(/\btan\b/g, "탄젠트")
    .replace(/>/g, " 크다 ")
    .replace(/</g, " 작다 ")
    .replace(/≥/g, " 크거나 같다 ")
    .replace(/≤/g, " 작거나 같다 ")
    .replace(/\+/g, " 더하기 ")
    .replace(/[−-]/g, " 빼기 ")
    .replace(/×/g, " 곱하기 ")
    .replace(/÷/g, " 나누기 ")
    .replace(/□/g, "네모")
    .replace(/○/g, "동그라미")
    .replace(/△/g, "세모")
    .replace(/π/g, "파이")
    .replace(/∠\s*/g, "각 ")
    .replace(/—/g, ", ")
    .replace(/cm²/g, "제곱센티미터")
    .replace(/cm³/g, "세제곱센티미터")
    .replace(/m²/g, "제곱미터")
    .replace(/m³/g, "세제곱미터")
    // 지수: x³ → "x의 3제곱", (x²)³ → "(x의 2제곱)의 3제곱"
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => `의 ${[...s].map((ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(ch)).join("")}제곱`)
    .replace(/\s+/g, " ")
    .replace(/\s+([,.?])/g, "$1")
    .trim();
}

/** "=" 앞말에 붙일 조사(은/는). 수는 읽는 소리(십일 → 은), 문자 x·y와 네모(□)는 받침이 없어 "는" */
function equalsParticle(prev: string): string {
  const number = prev.match(/(\d+(?:\.\d+)?)\)?$/);
  if (number) return josa(number[1], "은/는").slice(number[1].length);
  if (/[가-힣]$/.test(prev)) return josa(prev, "은/는").slice(prev.length);
  return "는";
}

/** 브라우저가 소리 읽기(Web Speech)를 지원하는지 */
export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** 한국어로 읽어 준다. 읽는 중이면 멈추고 처음부터 다시 읽는다. */
export function speak(text: string): void {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ko-KR";
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

/** 읽던 소리를 멈춘다 (다음 문제로 넘어갈 때) */
export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}
