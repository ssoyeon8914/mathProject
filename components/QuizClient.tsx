"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NumberKeypad, type ExtraKey } from "@/components/NumberKeypad";
import { ProgressBar } from "@/components/ProgressBar";
import { FeedbackBanner } from "@/components/FeedbackBanner";
import { FractionDisplay, type FractionPart } from "@/components/FractionDisplay";
import { getTopicById, isSecondary } from "@/lib/curriculum/topics";
import { ProblemVisual } from "@/components/ProblemVisual";
import { canSpeak, speak, stopSpeaking, toSpeechText } from "@/lib/speech";
import { awardSet } from "@/lib/growth";
import { rovingIndex } from "@/lib/roving";
import { applyTheme } from "@/lib/theme";
import { ExpressionKeypad } from "@/components/ExpressionKeypad";
import { parseExpression, prettyExpression } from "@/lib/problems/expression";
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
  getLearnerGrade,
} from "@/lib/storage";
import type { Attempt, Problem, QuizSession } from "@/types/problem";

type QuizInit = {
  config: QuizConfig;
  problems: Problem[];
  /** 새로고침 전에 풀던 진행 상황 (없으면 처음부터) */
  progress: QuizProgress | null;
};

/** 지금 고른 아이의 저장된 설정으로 문제 세트를 준비한다. 이미 저장된 세트가 있으면 그대로 쓴다. */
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
        allowNegativeInput: n.allowNegativeInput,
        steps: n.steps,
        visual: n.visual,
        choices: n.choices,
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
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-ink/70">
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
  // 분수 입력: 대분수 칸(mixed)을 켜면 자연수 칸이 생긴다.
  const [mixed, setMixed] = useState(false);
  const [fracWhole, setFracWhole] = useState("");
  const [fracNum, setFracNum] = useState("");
  const [fracDen, setFracDen] = useState("");
  const [fracPart, setFracPart] = useState<FractionPart>("num");
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; userAnswer: string } | null>(null);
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
  const isExpression = current?.inputType === "expression";
  // 문장처럼 긴 보기는 한 줄에 하나씩 놓는다
  const longChoices = current?.choices?.some((c) => c.length > 12) ?? false;
  const isTextChoice = current?.inputType === "choice";
  const showDecimal = !!current?.allowDecimalInput;
  const showNegative = !!current?.allowNegativeInput;
  const topicName = current ? getTopicById(current.topicId)?.name : undefined;
  // 이 화면은 브라우저에서만 그려지므로(QuizClient가 hydration 뒤에 그림) 바로 확인해도 된다.
  const speechReady = canSpeak();

  // 성적이 두 번 저장되지 않도록 세트 마무리는 한 번만 한다.
  const finishedRef = useRef(false);
  const finishQuiz = useCallback(
    (finalSession: QuizSession) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const finishedAt = Date.now();
      // 맞힌 문제 수만큼 간식 (오답 노트 다시 풀기도 노력이므로 준다)
      const reward = awardSet(finalSession.attempts.filter((a) => a.isCorrect).length, finishedAt);
      const finished: QuizSession = {
        ...finalSession,
        finishedAt,
        reward,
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

  // 중고등 세트면 차분한 화면 색
  useEffect(() => {
    applyTheme(config.mode === "wrong-notes" ? getLearnerGrade() : config.grade);
  }, [config.grade, config.mode]);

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

  const fracOrder: FractionPart[] = mixed ? ["whole", "num", "den"] : ["num", "den"];

  function moveFracPart(step: 1 | -1) {
    const i = fracOrder.indexOf(fracPart);
    const next = fracOrder[i + step];
    if (next) setFracPart(next);
  }

  function setFracValue(part: FractionPart, update: (v: string) => string) {
    if (part === "whole") setFracWhole(update);
    else if (part === "num") setFracNum(update);
    else setFracDen(update);
  }

  const fracValue = { whole: fracWhole, num: fracNum, den: fracDen };

  useEffect(() => {
    if (feedback) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isExpression && /^[0-9xyXY+\-*/^().]$/.test(event.key)) {
        event.preventDefault();
        insertToken(event.key === "*" ? "" : event.key.toLowerCase());
        return;
      }
      // 글자 보기(3시 30분 등)는 숫자 키로 답을 만들 수 없다
      if (isTextChoice && event.key !== "Enter") return;
      if (event.key >= "0" && event.key <= "9") {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === "." && showDecimal) {
        event.preventDefault();
        addDecimal();
      } else if (event.key === "-" && showNegative) {
        event.preventDefault();
        toggleNegative();
      } else if (event.key === "Backspace") {
        event.preventDefault();
        backspace();
      } else if (event.key === "Enter") {
        event.preventDefault();
        submit();
      } else if (isFraction && event.key === "/") {
        event.preventDefault();
        setFracPart("den");
      } else if (isFraction && event.key === " ") {
        event.preventDefault();
        moveFracPart(1);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keypad helpers close over latest input state
  }, [feedback, isFraction, isExpression, isTextChoice, showDecimal, showNegative, answer, mixed, fracWhole, fracNum, fracDen, fracPart]);

  function resetInputs() {
    stopSpeaking();
    setAnswer("");
    setMixed(false);
    setFracWhole("");
    setFracNum("");
    setFracDen("");
    setFracPart("num");
    setFeedback(null);
  }

  function appendDigit(digit: string) {
    if (feedback) return;
    if (isFraction) {
      setFracValue(fracPart, (v) => (v + digit).slice(0, 4));
      return;
    }
    setAnswer((v) => (v + digit).slice(0, 8));
  }

  /** 식 입력: 계산용 기호를 뒤에 붙인다 */
  function insertToken(token: string) {
    if (feedback || !token) return;
    setAnswer((v) => (v + token).slice(0, 30));
  }

  function backspace() {
    if (feedback) return;
    if (isExpression) {
      setAnswer((v) => (v.endsWith("^2") ? v.slice(0, -2) : v.slice(0, -1)));
      return;
    }
    if (isFraction) {
      // 지금 칸이 비어 있으면 앞 칸으로 돌아간다 (키보드로 앞 칸에 돌아갈 방법)
      if (!fracValue[fracPart]) moveFracPart(-1);
      else setFracValue(fracPart, (v) => v.slice(0, -1));
      return;
    }
    setAnswer((v) => v.slice(0, -1));
  }

  function clearAll() {
    if (feedback) return;
    if (isFraction) {
      setFracWhole("");
      setFracNum("");
      setFracDen("");
      setFracPart(mixed ? "whole" : "num");
      return;
    }
    setAnswer("");
  }

  function addDecimal() {
    if (feedback || isFraction) return;
    setAnswer((v) => {
      if (v.includes(".")) return v;
      if (v === "" || v === "-") return `${v}0.`;
      return `${v}.`;
    });
  }

  function toggleNegative() {
    if (feedback || isFraction) return;
    setAnswer((v) => (v.startsWith("-") ? v.slice(1) : `-${v}`));
  }

  function toggleMixed() {
    if (feedback) return;
    const next = !mixed;
    setMixed(next);
    setFracWhole("");
    setFracPart(next ? "whole" : "num");
  }

  /** 지금 입력으로 만든 답. 아직 낼 수 없으면 null */
  function buildAnswer(): string | null {
    // 식은 끝까지 읽을 수 있을 때만 낼 수 있다 (예: "2x+" 는 아직)
    if (isExpression) return answer && parseExpression(answer) ? answer : null;
    if (!isFraction) return answer && answer !== "-" ? answer : null;
    if (mixed) {
      // 대분수: 자연수는 꼭, 분자·분모는 둘 다 쓰거나 둘 다 비운다
      if (!fracWhole) return null;
      if (!fracNum && !fracDen) return fracWhole;
      if (!fracNum || !fracDen) return null;
      return `${fracWhole} ${fracNum}/${fracDen}`;
    }
    // 분모를 비워 두면 자연수 답으로 본다 (예: 3/4 + 1/4 = 1)
    if (!fracNum) return null;
    return fracDen ? `${fracNum}/${fracDen}` : fracNum;
  }

  function submit() {
    if (!current || feedback) return;
    const userAnswer = buildAnswer();
    if (!userAnswer) return;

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
      allowNegativeInput: current.allowNegativeInput,
      steps: current.steps,
      visual: current.visual,
      choices: current.choices,
    };

    const nextSession: QuizSession = {
      ...session,
      attempts: [...session.attempts, attempt],
    };
    const nextStreak = isCorrect ? streak + 1 : 0;
    setSession(nextSession);
    setStreak(nextStreak);
    saveQuizProgress({ session: nextSession, streak: nextStreak, secondsLeft });
    setFeedback({ isCorrect, userAnswer });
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
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-ink/70">
        문제를 준비하고 있어요…
      </div>
    );
  }

  const extraKeys: ExtraKey[] = isFraction
    ? [{ label: "다음 칸", ariaLabel: "다음 칸으로", onPress: () => moveFracPart(1) }]
    : [
        ...(showDecimal ? [{ label: ".", ariaLabel: "소수점", onPress: addDecimal }] : []),
        ...(showNegative ? [{ label: "−", ariaLabel: "음수 부호", onPress: toggleNegative }] : []),
      ];

  // 그림이 있는 중고등 문제는 휴대폰에서 그림을 보며 답을 쓸 수 있게 촘촘히 놓는다
  const compact = !!current.visual && isSecondary(config.grade);
  // "y = ?"는 답 칸 앞에도 적혀 있어 작은 휴대폰에서는 문제에서 뺀다 (quiz-ask)
  const ask = isExpression ? (/\ny = \?$/.exec(current.prompt)?.[0] ?? "") : "";

  return (
    // 넓은 화면은 2단(문제 | 자판·풀이). 보기 고르기는 보기와 확인 버튼이 붙어 있어야 해서 1단으로 둔다
    <div
      className={`mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-8 md:max-w-2xl ${
        current.choices ? "" : "lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center lg:gap-x-8"
      } quiz-tight ${!isSecondary(config.grade) && current.visual ? "quiz-kid-figure" : ""} ${compact ? "quiz-compact max-sm:gap-2 max-sm:pt-2 max-sm:pb-3" : ""}`}
    >
      <div className="flex items-center justify-between gap-2 text-sm font-bold text-ink/70 lg:col-span-full">
        <Link href="/" className="rounded-lg px-1 py-1 hover:text-ink" title="나가도 이어서 풀 수 있어요">
          ← 나가기
        </Link>
        <div className="flex items-center gap-2">
          {streak > 1 && !feedback && (
            <span className="rounded-full bg-mint-soft px-2.5 py-1 text-mint-strong">{streak}개 연속</span>
          )}
          <span className="tabular-nums">
            {index + 1} / {problems.length}
          </span>
          {secondsLeft !== null && (
            <span
              className={`rounded-full px-2.5 py-1 tabular-nums ${
                secondsLeft <= 10 ? "bg-oops-soft text-oops" : "bg-white text-ink"
              }`}
              aria-live="polite"
            >
              ⏱ {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
          )}
        </div>
      </div>

      <div className="lg:col-span-full">
        <ProgressBar results={session.attempts.map((a) => a.isCorrect)} total={problems.length} current={index} />
      </div>

      <section className={`quiz-question animate-fade-in px-1 pt-4 pb-2 text-center ${compact ? "max-sm:pt-0 max-sm:pb-0" : ""}`} key={current.id}>
        <div className="quiz-topic flex items-center justify-center gap-2">
          {topicName && <p className="text-sm font-bold text-ink/70">{topicName}</p>}
          {speechReady && (
            <button
              type="button"
              onClick={() => speak(toSpeechText(current.prompt))}
              className={`flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300 text-lg shadow-[0_3px_0_#e0a800] active:translate-y-0.5 ${compact ? "max-sm:h-8 max-sm:w-8" : ""}`}
              aria-label="문제 읽어 주기"
              title="문제 읽어 주기"
            >
              🔊
            </button>
          )}
        </div>
        <p
          className={`quiz-prompt mt-2 font-[family-name:var(--font-display)] whitespace-pre-line text-ink ${
            current.promptLayout === "story" ? "text-2xl leading-relaxed sm:text-[1.7rem]" : "text-5xl sm:text-6xl"
          } ${compact ? "max-sm:mt-1 max-sm:text-lg max-sm:leading-snug" : ""}`}
        >
          {ask ? current.prompt.slice(0, -ask.length) : current.prompt}
          {ask && <span className="quiz-ask">{ask}</span>}
        </p>

        {current.visual && (
          <div className={`mt-5 ${compact ? "max-sm:mt-2" : ""}`}>
            <ProblemVisual key={current.id} visual={current.visual} compact={compact} />
          </div>
        )}

        <div className={`quiz-answer ${isFraction ? "quiz-answer-fraction" : ""} mt-7 flex min-h-[7rem] flex-col items-center justify-center gap-3 ${compact ? "max-sm:mt-2 max-sm:min-h-[3.25rem] max-sm:gap-1.5" : ""}`}>
          {current.choices ? (
            <div
              className={`grid w-full gap-3 ${longChoices ? "grid-cols-1" : current.choices.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}
              role="radiogroup"
              aria-label="보기"
            >
              {current.choices.map((choice, i, all) => {
                const chosen = answer === choice;
                // 고른 보기(없으면 첫 보기)만 Tab 키로 들어오고, 보기끼리는 화살표 키로 옮겨 고른다
                const focusable = chosen || (!all.includes(answer) && i === 0);
                return (
                  <button
                    key={choice}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    disabled={!!feedback}
                    tabIndex={focusable ? 0 : -1}
                    data-choice={choice}
                    onClick={() => setAnswer(choice)}
                    onKeyDown={(event) => {
                      const next = rovingIndex(event.key, i, all.length);
                      if (next === null) return;
                      event.preventDefault();
                      setAnswer(all[next]);
                      event.currentTarget.parentElement
                        ?.querySelector<HTMLButtonElement>(`[data-choice="${all[next]}"]`)
                        ?.focus();
                    }}
                    className={`${longChoices ? "h-16" : "h-24"} rounded-3xl font-[family-name:var(--font-display)] transition active:translate-y-1 ${
                      choice.length > 4 ? "text-xl break-keep" : isTextChoice && choice.length > 2 ? "text-2xl" : "text-4xl"
                    } ${
                      chosen
                        ? "bg-brand-soft text-brand-strong shadow-[0_5px_0_var(--color-brand)] ring-4 ring-brand"
                        : "bg-white text-ink shadow-[0_5px_0_var(--color-surface-line)]"
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          ) : isExpression ? (
            <div className="flex items-baseline gap-2">
              {/y = \?$/.test(current.prompt) && <span className="text-3xl font-bold text-ink/70">y =</span>}
              <div
                className="min-w-[10rem] border-b-4 border-brand px-3 pb-1 text-4xl font-bold text-brand-strong"
                aria-live="polite"
                aria-label={answer ? `입력한 식 ${prettyExpression(answer)}` : "식을 입력하세요"}
              >
                {prettyExpression(answer)}
                {!feedback && <span className="answer-caret" aria-hidden />}
              </div>
            </div>
          ) : isFraction ? (
            <>
              <FractionDisplay
                whole={mixed ? fracWhole : undefined}
                numerator={fracNum}
                denominator={fracDen}
                activePart={fracPart}
                onSelectPart={setFracPart}
                compact={compact}
              />
              {!feedback && (
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-ink/70">
                  <button
                    type="button"
                    onClick={toggleMixed}
                    aria-pressed={mixed}
                    className={`rounded-full px-3 py-1.5 font-bold ring-2 ${
                      mixed ? "bg-ink text-white ring-ink" : "bg-white text-ink ring-surface-line"
                    }`}
                  >
                    대분수 {mixed ? "켜짐" : "쓰기"}
                  </button>
                  <span>답이 자연수이면 {mixed ? "자연수" : "분자"} 칸에만 쓰세요.</span>
                </div>
              )}
            </>
          ) : (
            <div
              className={`min-w-[10rem] border-b-4 border-brand px-4 pb-1 font-[family-name:var(--font-display)] text-5xl tabular-nums text-brand-strong ${compact ? "max-sm:text-4xl" : ""}`}
              aria-live="polite"
              aria-label={answer ? `입력한 답 ${answer}` : "답을 입력하세요"}
            >
              {answer}
              {!feedback && <span className="answer-caret" aria-hidden />}
            </div>
          )}
        </div>
      </section>

      {feedback ? (
        <FeedbackBanner
          isCorrect={feedback.isCorrect}
          userAnswer={isExpression ? prettyExpression(feedback.userAnswer) : feedback.userAnswer}
          displayAnswer={current.displayAnswer}
          explanation={current.explanation}
          steps={current.steps}
          streak={streak}
          noteStatus={config.mode === "wrong-notes" ? "kept" : "added"}
          onNext={goNext}
          isLast={index >= problems.length - 1}
          secondary={isSecondary(config.grade)}
        />
      ) : (
        <div className={`${current.choices ? "" : "quiz-pad"} rounded-3xl bg-white p-3 shadow-[0_4px_0_var(--color-surface-line)] ${compact ? "max-sm:p-2" : ""}`}>
          {isExpression ? (
            <ExpressionKeypad onInsert={insertToken} onBackspace={backspace} onClear={clearAll} />
          ) : (
            !current.choices && (
              <NumberKeypad onDigit={appendDigit} onBackspace={backspace} onClear={clearAll} extraKeys={extraKeys} />
            )
          )}
          <button
            type="button"
            onClick={submit}
            className={`btn-primary key-submit w-full text-lg ${current.choices ? "" : "mt-3"}`}
            disabled={buildAnswer() === null}
          >
            {current.choices
              ? answer
                ? "이걸로 할래요"
                : "답을 골라 보세요"
              : isExpression && answer && buildAnswer() === null
                ? "식을 끝까지 써 주세요"
                : "확인"}
          </button>
        </div>
      )}
    </div>
  );
}
