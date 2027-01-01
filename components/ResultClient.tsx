"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getTopicById, isSecondary } from "@/lib/curriculum/topics";
import { loadQuizSession } from "@/lib/quiz-state";
import { saveQuizConfig, saveQuizProblems } from "@/lib/quiz-state";
import { getSessionTotal } from "@/lib/storage";
import { displayUserAnswer, josa } from "@/lib/problems/utils";
import { Kongi } from "@/components/Kongi";
import { getGrowth } from "@/lib/growth";
import type { Reward } from "@/types/growth";
import { useHydrated } from "@/lib/use-hydrated";
import type { QuizSession } from "@/types/problem";

export function ResultClient() {
  const router = useRouter();
  const hydrated = useHydrated();
  const session = useMemo<QuizSession | null>(
    () => (hydrated ? loadQuizSession() : null),
    [hydrated],
  );

  useEffect(() => {
    if (hydrated && !session) router.replace("/");
  }, [hydrated, session, router]);

  const equipped = useMemo(() => (hydrated ? getGrowth().equipped : null), [hydrated]);

  const stats = useMemo(() => {
    if (!session) return null;
    const correct = session.attempts.filter((a) => a.isCorrect).length;
    const total = getSessionTotal(session);
    const unanswered = total - session.attempts.length;
    const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
    const stars = percent >= 90 ? 3 : percent >= 70 ? 2 : percent >= 40 ? 1 : 0;
    return { correct, total, unanswered, percent, stars };
  }, [session]);

  if (!session || !stats) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-ink/70">
        결과를 불러오는 중…
      </div>
    );
  }

  const topic = getTopicById(session.topicId);
  const isWrongNotes = session.mode === "wrong-notes";

  function retry() {
    saveQuizProblems([]);
    saveQuizConfig({
      topicId: session!.topicId,
      grade: session!.grade,
      difficulty: session!.difficulty,
      problemCount: session!.problemCount,
      timed: Boolean(session!.timed),
      timeLimitSeconds: session!.timeLimitSeconds,
      mode: "practice",
    });
    router.push("/quiz");
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8">
      <section className="card-panel animate-pop text-center">
        <p className="text-sm font-semibold text-brand-strong">오늘의 탐험 결과</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-extrabold text-ink">
          {isWrongNotes ? "오답 노트 다시 풀기" : (topic?.name ?? "연습")} 완료!
        </h1>
        <p className="mt-4 text-5xl font-extrabold tabular-nums text-brand-strong">
          {stats.percent}%
        </p>
        <p className="mt-2 text-base font-semibold text-ink/80">
          {stats.correct} / {stats.total} 문제 정답
        </p>
        {stats.unanswered > 0 && (
          <p className="mt-1 text-sm font-semibold text-amber-700">
            시간이 끝나서 {stats.unanswered}문제는 풀지 못했어요.
          </p>
        )}
        <div className="mt-4 flex justify-center gap-2 text-3xl" aria-label={`별 ${stats.stars}개`}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={i < stats.stars ? "text-amber-400" : "text-ink/15"}
            >
              ★
            </span>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink/70">
          {stats.percent >= 90
            ? "멋져요! 거의 다 맞혔어요."
            : stats.percent >= 70
              ? "잘했어요! 조금만 더 연습해 볼까요?"
              : "괜찮아요. 오답 노트에서 다시 도전해 봐요."}
        </p>
      </section>

      {session.reward && (
        <RewardCard reward={session.reward} equipped={equipped} secondary={isSecondary(session.grade)} />
      )}

      <section className="card-panel">
        <h2 className="section-title">문제별 결과</h2>
        <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
          {session.attempts.map((a, idx) => (
            <li
              key={`${a.problemId}-${idx}`}
              className={`rounded-xl px-3 py-2 text-sm ${
                a.isCorrect ? "bg-mint-soft" : "bg-amber-50"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-ink">
                  {idx + 1}. {a.prompt}
                </span>
                <span
                  className={`shrink-0 font-bold ${
                    a.isCorrect ? "text-mint-strong" : "text-amber-700"
                  }`}
                >
                  {a.isCorrect ? "O" : "X"}
                </span>
              </div>
              {!a.isCorrect && (
                <p className="mt-1 text-ink/70">
                  내 답 {displayUserAnswer(a.userAnswer, a.inputType)} → 정답 {a.displayAnswer}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        {isWrongNotes ? (
          <Link href="/notes" className="btn-primary text-center sm:col-span-2">
            오답 노트로 돌아가기
          </Link>
        ) : (
          <>
            <button type="button" onClick={retry} className="btn-primary">
              같은 유형 다시 풀기
            </button>
            <Link href="/notes" className="btn-secondary text-center">
              오답 노트 보기
            </Link>
          </>
        )}
        <Link href="/" className="btn-secondary text-center sm:col-span-2">
          홈으로
        </Link>
      </div>
    </div>
  );
}

/** 이번 세트로 받은 간식과 레벨 업·새 아이템 */
function RewardCard({ reward, equipped, secondary }: { reward: Reward; equipped: string | null; secondary: boolean }) {
  const levelUp = reward.levelAfter > reward.levelBefore;
  return (
    <section
      className={`card-panel animate-pop flex items-center gap-4 ${levelUp ? "bg-gradient-to-br from-amber-50 to-brand-soft" : ""}`}
      aria-label="받은 보상"
    >
      {!secondary && <Kongi size={72} mood={levelUp ? "cheer" : "happy"} equipped={equipped} />}
      <div className="min-w-0 flex-1">
        {levelUp && (
          <p className="font-[family-name:var(--font-display)] text-2xl text-brand-strong">
            {secondary ? `레벨 업! Lv.${reward.levelAfter}` : `레벨 업! 콩이가 Lv.${josa(reward.levelAfter, "이/가")} 됐어요`}
          </p>
        )}
        <p className="font-[family-name:var(--font-display)] text-xl text-ink">
          {secondary ? "XP" : "간식 🍪"} +{reward.earned + reward.bonus}
        </p>
        <p className="text-sm text-ink/70">
          맞힌 문제 {reward.earned}개
          {reward.bonus > 0 && ` · 연속 ${reward.streak}일 보너스 +${reward.bonus}`}
        </p>
        {reward.newItems.length > 0 && (
          <p className="mt-1 text-sm font-bold text-ink">
            새 아이템: {reward.newItems.map((i) => `${i.emoji} ${i.name}`).join(", ")}{" "}
            <Link href="/closet" className="text-brand-strong underline">
              옷장에서 입혀 보기
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
