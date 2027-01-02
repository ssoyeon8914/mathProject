import { checkAnswer } from "@/lib/problems/checker";
import { josa } from "@/lib/problems/utils";
import { toSpeechText } from "@/lib/speech";
import type { Problem } from "@/types/problem";

/** 테스트용: 고등 문제의 답을 자판으로 넣을 수 있고, 글·조사가 바르며, 소리로 읽을 수 있는지 본다 */
export function checkText(p: Problem): void {
  const must = (ok: boolean, what: string) => {
    if (!ok) throw new Error(`${what}: ${p.prompt} → ${p.displayAnswer} / ${p.explanation} / ${toSpeechText(p.prompt)}`);
  };
  const text = `${p.prompt} ${p.explanation}`;
  must(checkAnswer(p.answer, p.answer, p.inputType), "정답이 채점되지 않는다");
  must(!/NaN|undefined|Infinity|\d\.\d{4,}|− −|\+ −|\(이\)|\(가\)|\(를\)/.test(`${text} ${p.displayAnswer}`), "글에 잘못된 값이 있다");
  if (p.choices) must(new Set(p.choices).size === p.choices.length && p.choices.includes(p.answer), "보기가 잘못됐다");
  else if (p.inputType === "number") {
    must(!p.answer.startsWith("-") || p.allowNegativeInput === true, "− 키가 없다");
    must(!p.answer.includes(".") || p.allowDecimalInput === true, "소수점 키가 없다");
  } else if (p.inputType === "fraction") must(!p.answer.startsWith("-"), "분수 답이 음수다");
  else must(/^[\dxy+\-()^.]+$/.test(p.answer) && !/\^[^2]/.test(p.answer), "자판에 없는 글자가 답에 있다");
  must(p.steps!.length >= 2, "풀이가 한 단계뿐이다");
  for (const m of text.matchAll(/(?<![\d/.])(\d+(?:\/\d+)?)(\)?)(을|를|과|와|으로|로|이|가|은|는)(?![가-힣])/g)) {
    const pair = ["을/를", "과/와", "으로/로", "이/가", "은/는"].find((v) => v.split("/").includes(m[3]))!;
    must(josa(m[1], pair as "을/를") === `${m[1]}${m[3]}`, `조사가 틀렸다(${m[0]})`);
  }
  must(!/[+−×÷=□○√±∠∑∫∘∩∪≠≤≥′″…αβθΠ|/⁰-⁹²³¹ˣⁿ⁺⁻₀-₉ₙₖ]|sin|cos|log|ln/.test(toSpeechText(p.prompt)), "소리로 읽을 수 없는 기호가 있다");
}
