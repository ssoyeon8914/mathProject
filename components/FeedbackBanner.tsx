"use client";

import { useEffect, useMemo, useRef } from "react";
import { Kongi } from "@/components/Kongi";
import { getGrowth } from "@/lib/growth";
import { formatUserAnswer, mixedNumberLabel } from "@/lib/problems/utils";

type Props = {
  isCorrect: boolean;
  userAnswer: string;
  displayAnswer: string;
  explanation: string;
  /** 풀이 단계. 있으면 번호 목록으로 보여 준다. */
  steps?: string[];
  /** 지금까지 연속으로 맞힌 개수 */
  streak: number;
  /** 틀린 문제가 오답 노트에 어떻게 되는지: 새로 담김 / 그대로 남음 */
  noteStatus: "added" | "kept";
  onNext: () => void;
  isLast: boolean;
  /** 중고등: 캐릭터 대신 ✓/! 표시 */
  secondary?: boolean;
};

export function FeedbackBanner({
  isCorrect,
  userAnswer,
  displayAnswer,
  explanation,
  steps,
  streak,
  noteStatus,
  onNext,
  isLast,
  secondary = false,
}: Props) {
  // 키보드로 답을 낸 뒤 Enter를 한 번 더 누르면 바로 다음 문제로 가도록 버튼에 포커스를 둔다.
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    nextRef.current?.focus();
  }, []);

  const mixed = mixedNumberLabel(displayAnswer);
  // 풀이 화면은 브라우저에서만 그려지므로 바로 읽어도 된다
  const equipped = useMemo(() => getGrowth().equipped, []);

  return (
    <div
      className={`animate-pop rounded-3xl p-5 shadow-[0_4px_0_var(--color-surface-line)] ${
        isCorrect ? "bg-mint-soft" : "bg-white"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        {secondary ? (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl font-black text-white ${
              isCorrect ? "bg-mint-strong" : "bg-oops"
            }`}
            aria-hidden
          >
            {isCorrect ? "✓" : "!"}
          </span>
        ) : (
          <Kongi size={44} mood={isCorrect ? "cheer" : "oops"} equipped={equipped} />
        )}
        <p className="font-[family-name:var(--font-display)] text-2xl text-ink">
          {isCorrect ? "정답이에요! 잘했어요" : "아깝다! 한 번 더 보자"}
        </p>
        {isCorrect && streak > 1 && (
          <span className="ml-auto shrink-0 rounded-full bg-white px-3 py-1 text-sm font-bold text-mint-strong">
            {streak}개 연속!
          </span>
        )}
      </div>

      {!isCorrect && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-oops-soft px-4 py-3">
            <p className="text-xs font-bold text-ink/60">내 답</p>
            <p className="mt-0.5 font-[family-name:var(--font-display)] text-2xl text-oops line-through decoration-2">
              {formatUserAnswer(userAnswer)}
            </p>
          </div>
          <div className="rounded-2xl bg-surface px-4 py-3">
            <p className="text-xs font-bold text-ink/60">정답</p>
            <p className="mt-0.5 font-[family-name:var(--font-display)] text-2xl text-ink">{displayAnswer}</p>
            {mixed && <p className="text-xs font-bold text-ink/60">= {mixed}</p>}
          </div>
        </div>
      )}

      <div className={`mt-4 rounded-2xl px-4 py-3 ${isCorrect ? "bg-white/70" : "bg-surface/60"}`}>
        <p className="text-xs font-bold text-ink/60">이렇게 풀어요</p>
        {steps && steps.length > 0 ? (
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-[15px] leading-relaxed text-ink">
            {steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        ) : (
          <p className="mt-1 text-[15px] leading-relaxed text-ink">{explanation}</p>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        {!isCorrect && (
          <span className="shrink-0 rounded-2xl bg-ink/5 px-3 py-3.5 text-sm font-bold text-ink/70">
            {noteStatus === "added" ? "오답 노트에 담겨요 ✓" : "오답 노트에 그대로 있어요"}
          </span>
        )}
        <button ref={nextRef} type="button" onClick={onNext} className="btn-primary flex-1 text-lg">
          {isLast ? "결과 보기" : "다음 문제"}
        </button>
      </div>
    </div>
  );
}
