"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { useRouter } from "next/navigation";
import { NumberKeypad } from "@/components/NumberKeypad";
import { ProgressBar } from "@/components/ProgressBar";
import { FeedbackBanner } from "@/components/FeedbackBanner";
import { FractionDisplay } from "@/components/FractionDisplay";
import { checkAnswer } from "@/lib/problems";
import { generateProblemSet } from "@/lib/problems/generators";
import {
  loadQuizConfig,
  loadQuizProblems,
  loadQuizProgress,
  saveQuizProblems,
  saveQuizProgress,
  saveQuizSession,
  clearQuizRun,
  type QuizConfig,
  type QuizProgress,
} from "@/lib/quiz-state";
import {
  addWrongNotesFromAttempts,
  buildScoreFromSession,
  getAllWrongNotes,
  markWrongNoteResolved,
  saveLastSession,
  saveScoreRecord,
} from "@/lib/storage";
import type { Attempt, Problem, QuizSession } from "@/types/problem";

type QuizInit = {
  config: QuizConfig;
  problems: Problem[];
  /** 새로고침 전에 풀던 진행 상황 (없으면 처음부터) */
  progress: QuizProgress | null;
};

/** sessionStorage의 설정으로 문제 세트를 준비한다. 이미 저장된 세트가 있으면 그대로 쓴다. */
function loadQuizInit(): QuizInit | null {
  const cfg = loadQuizConfig();
  if (!cfg) return null;

  let loaded = loadQuizProblems();
  if (!loaded || loaded.length === 0) {
    if (cfg.mode === "wrong-notes" && cfg.wrongNoteIds?.length) {
      const notes = getAllWrongNotes().filter((n) =>
        cfg.wrongNoteIds!.includes(n.id),
      );
      loaded = notes.map((n) => ({
        id: n.id,
        topicId: n.topicId,
        prompt: n.prompt,
        answer: n.correctAnswer,
        displayAnswer: n.displayAnswer,
        explanation: n.explanation,
        inputType: n.inputType,
        promptLayout: n.promptLayout ?? "story",
        allowDecimalInput: n.allowDecimalInput,
      }));
    } else {
      loaded = generateProblemSet(
        cfg.topicId,
        cfg.grade,
        cfg.difficulty,
        cfg.problemCount,
      );
    }
    if (!loaded.length) return null;
    saveQuizProblems(loaded);
  }
  return { config: cfg, problems: loaded, progress: loadQuizProgress() };
}

export function QuizClient() {
  const router = useRouter();
  const hydrated = useHydrated();
  // 저장 후 다시 불러도 같은 세트를 돌려주므로 여러 번 호출돼도 안전하다.
  const init = useMemo(() => (hydrated ? loadQuizInit() : null), [hydrated]);

  useEffect(() => {
    if (hydrated && !init) {
      router.replace(loadQuizConfig()?.mode === "wrong-notes" ? "/notes" : "/");
    }
  }, [hydrated, init, router]);

  if (!init) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-teal-900/70">
        문제를 준비하고 있어요…
      </div>
    );
  }

  return (
    <QuizRunner
      config={init.config}
      problems={init.problems}
      progress={init.progress}
    />
  );
}

function QuizRunner({ config, problems, progress }: QuizInit) {
  const router = useRouter();
  // 새로고침했으면 다음에 풀 문제부터 이어 간다.
  const [index, setIndex] = useState(() => progress?.session.attempts.length ?? 0);
  const [session, setSession] = useState<QuizSession>(() => progress?.session ?? {
    id: `session-${Date.now().toString(36)}`,
    topicId: config.topicId,
    grade: config.grade,
    difficulty: config.difficulty,
    problemCount: problems.length,
    attempts: [],
    startedAt: Date.now(),
    timed: config.timed,
    timeLimitSeconds: config.timeLimitSeconds,
    mode: config.mode ?? "practice",
  });
  const [answer, setAnswer] = useState("");
  const [fracNum, setFracNum] = useState("");
  const [fracDen, setFracDen] = useState("");
  const [fracPart, setFracPart] = useState<"num" | "den">("num");
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    explanation: string;
    displayAnswer: string;
  } | null>(null);
  const [streak, setStreak] = useState(() => progress?.streak ?? 0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(() =>
    progress
      ? progress.secondsLeft
      : config.timed && config.timeLimitSeconds
        ? config.timeLimitSeconds
        : null,
  );

  const current = problems[index];
  const isFraction = current?.inputType === "fraction";
  const showDecimal = !!current?.allowDecimalInput;

  // 성적이 두 번 저장되지 않도록 세트 마무리는 한 번만 한다.
  const finishedRef = useRef(false);
  const finishQuiz = useCallback(
    (finalSession: QuizSession) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const finished: QuizSession = {
        ...finalSession,
        finishedAt: Date.now(),
      };
      saveQuizSession(finished);
      clearQuizRun();
      saveLastSession(finished);

      if (config.mode === "wrong-notes") {
        // 오답 노트 재도전
        // - 다시 틀린 문제는 기존 노트가 그대로 남아 있으므로 새로 추가하지 않는다.
        // - 여러 유형이 섞여 있어 유형별 성적·대시보드에 넣지 않는다.
        finished.attempts
          .filter((a) => a.isCorrect)
          .forEach((a) => markWrongNoteResolved(a.problemId));
      } else {
        saveScoreRecord(buildScoreFromSession(finished));
        addWrongNotesFromAttempts(finished.attempts);
      }

      router.push("/result");
    },
    [config.mode, router],
  );

  // 마지막 문제를 답한 뒤 결과 화면으로 가기 전에 새로고침한 경우
  useEffect(() => {
    if (index >= problems.length) finishQuiz(session);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 처음 한 번만 확인한다
  }, []);

  useEffect(() => {
    if (secondsLeft === null || feedback) return;
    if (secondsLeft <= 0) {
      finishQuiz(session);
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => (s === null ? s : s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, feedback, session, finishQuiz]);

  // 제한 시간 모드: 남은 시간을 매초 저장해서, 새로고침해도 시간이 되돌아가지 않게 한다.
  useEffect(() => {
    if (secondsLeft === null || finishedRef.current) return;
    saveQuizProgress({ session, streak, secondsLeft });
  }, [secondsLeft, session, streak]);

  useEffect(() => {
    if (feedback) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key >= "0" && event.key <= "9") {
        event.preventDefault();
        appendDigit(event.key);
        return;
      }
      if (event.key === "." && showDecimal) {
        event.preventDefault();
        addDecimal();
        return;
      }
      if (event.key === "Backspace") {
        event.preventDefault();
        backspace();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        submit();
        return;
      }
      if (event.key === "/" && isFraction) {
        event.preventDefault();
        setFracPart("den");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keypad helpers close over latest input state
  }, [feedback, isFraction, showDecimal, answer, fracNum, fracDen, fracPart]);

  const displayValue = useMemo(() => {
    if (!current) return "";
    if (isFraction) return "";
    return answer;
  }, [answer, current, isFraction]);

  function resetInputs() {
    setAnswer("");
    setFracNum("");
    setFracDen("");
    setFracPart("num");
    setFeedback(null);
  }

  function appendDigit(digit: string) {
    if (feedback) return;
    if (isFraction) {
      if (fracPart === "num") setFracNum((v) => (v + digit).slice(0, 4));
      else setFracDen((v) => (v + digit).slice(0, 4));
      return;
    }
    setAnswer((v) => (v + digit).slice(0, 8));
  }

  function backspace() {
    if (feedback) return;
    if (isFraction) {
      if (fracPart === "num") setFracNum((v) => v.slice(0, -1));
      // 분모가 비어 있으면 분자로 돌아간다 (키보드로 분자에 돌아갈 방법)
      else if (!fracDen) setFracPart("num");
      else setFracDen((v) => v.slice(0, -1));
      return;
    }
    setAnswer((v) => v.slice(0, -1));
  }

  function clearAll() {
    if (feedback) return;
    if (isFraction) {
      setFracNum("");
      setFracDen("");
      return;
    }
    setAnswer("");
  }

  function addDecimal() {
    if (feedback || isFraction) return;
    setAnswer((v) => (v.includes(".") ? v : `${v || "0"}.`));
  }

  function submit() {
    if (!current || feedback) return;

    // 분수 입력에서 분모를 비워 두면 자연수 답으로 본다 (예: 3/4 + 1/4 = 1)
    const userAnswer = isFraction
      ? fracDen
        ? `${fracNum}/${fracDen}`
        : fracNum
      : answer;

    if (!userAnswer || (isFraction && !fracNum)) return;

    const isCorrect = checkAnswer(userAnswer, current.answer, current.inputType);
    const attempt: Attempt = {
      problemId: current.id,
      topicId: current.topicId,
      prompt: current.prompt,
      userAnswer,
      correctAnswer: current.answer,
      displayAnswer: current.displayAnswer,
      isCorrect,
      explanation: current.explanation,
      answeredAt: Date.now(),
      inputType: current.inputType,
      promptLayout: current.promptLayout,
      allowDecimalInput: current.allowDecimalInput,
    };

    const nextSession: QuizSession = {
      ...session,
      attempts: [...session.attempts, attempt],
    };
    const nextStreak = isCorrect ? streak + 1 : 0;
    setSession(nextSession);
    setStreak(nextStreak);
    saveQuizProgress({ session: nextSession, streak: nextStreak, secondsLeft });
    setFeedback({
      isCorrect,
      explanation: current.explanation,
      displayAnswer: current.displayAnswer,
    });
  }

  function goNext() {
    const nextIndex = index + 1;
    if (nextIndex >= problems.length) {
      finishQuiz(session);
      return;
    }
    setIndex(nextIndex);
    resetInputs();
  }

  if (!current) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-teal-900/70">
        문제를 준비하고 있어요…
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-5 px-4 py-6">
      <ProgressBar
        completed={session.attempts.length}
        total={problems.length}
        currentLabel={index + 1}
      />

      <div className="flex items-center justify-between text-sm font-semibold text-teal-900/60">
        <span>
          {streak > 1 ? `연속 정답 ${streak}개!` : "차근차근 풀어봐요"}
        </span>
        {secondsLeft !== null && (
          <span
            className={`rounded-full px-3 py-1 ${
              secondsLeft <= 10
                ? "bg-amber-100 text-amber-800"
                : "bg-teal-50 text-teal-800"
            }`}
            aria-live="polite"
          >
            {Math.floor(secondsLeft / 60)}:
            {String(secondsLeft % 60).padStart(2, "0")}
          </span>
        )}
      </div>

      <section className="card-panel animate-fade-in">
        <p className="mb-2 text-sm font-semibold text-teal-700">문제 {index + 1}</p>
        <p
          className={`font-[family-name:var(--font-display)] text-center font-bold tracking-tight text-teal-950 ${
            current.promptLayout === "story"
              ? "text-xl leading-relaxed sm:text-2xl"
              : "text-4xl sm:text-5xl"
          }`}
        >
          {current.prompt}
        </p>

        <div className="mt-8 flex min-h-[6rem] flex-col items-center justify-center gap-2">
          {isFraction ? (
            <>
              <FractionDisplay
                numerator={fracNum}
                denominator={fracDen}
                activePart={fracPart}
                onSelectPart={setFracPart}
              />
              <p className="text-xs text-teal-800/60">
                답이 자연수이면 분자 칸에만 쓰세요.
              </p>
            </>
          ) : (
            <div
              className="min-w-[8rem] rounded-2xl bg-sky-50 px-6 py-4 text-center text-4xl font-bold tabular-nums text-teal-950 ring-2 ring-teal-100"
              aria-live="polite"
            >
              {displayValue || "?"}
            </div>
          )}
        </div>
      </section>

      {feedback ? (
        <FeedbackBanner
          isCorrect={feedback.isCorrect}
          explanation={feedback.explanation}
          displayAnswer={feedback.displayAnswer}
          onNext={goNext}
          isLast={index >= problems.length - 1}
        />
      ) : (
        <>
          <NumberKeypad
            onDigit={appendDigit}
            onBackspace={backspace}
            onClear={clearAll}
            onDecimal={addDecimal}
            showDecimal={showDecimal}
          />
          <button
            type="button"
            onClick={submit}
            className="btn-primary w-full text-lg"
            disabled={
              isFraction ? !fracNum : answer.length === 0
            }
          >
            정답 확인
          </button>
        </>
      )}
    </div>
  );
}
