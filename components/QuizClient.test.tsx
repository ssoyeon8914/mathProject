// @vitest-environment jsdom
/**
 * 풀이 화면 테스트: 브라우저로만 확인하던 흐름(세트 마무리·간식 지급, 보기 고르기, 식 입력, 오답 노트 다시 풀기,
 * 새로고침 이어 풀기)을 화면 단위로 확인한다.
 */
import { StrictMode, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuizClient } from "@/components/QuizClient";
import { AuthProvider } from "@/components/AuthProvider";
import { loginWithName } from "@/lib/auth";
import { getGrowth } from "@/lib/growth";
import {
  clearQuizRun,
  loadQuizSession,
  saveQuizConfig,
  saveQuizProblems,
  saveQuizProgress,
  type QuizConfig,
} from "@/lib/quiz-state";
import { addWrongNotesFromAttempts, getAllWrongNotes, getScoreHistory } from "@/lib/storage";
import type { Attempt, Problem } from "@/types/problem";

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/quiz",
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

function problem(partial: Partial<Problem> & Pick<Problem, "id" | "prompt" | "answer">): Problem {
  return {
    topicId: "addition",
    displayAnswer: partial.answer,
    explanation: "해설",
    inputType: "number",
    ...partial,
  };
}

const config = (overrides: Partial<QuizConfig> = {}): QuizConfig => ({
  topicId: "addition",
  grade: 3,
  difficulty: "easy",
  problemCount: 2,
  timed: false,
  mode: "practice",
  ...overrides,
});

function start(problems: Problem[], cfg: QuizConfig = config({ problemCount: problems.length })) {
  saveQuizConfig(cfg);
  saveQuizProblems(problems);
  return render(
    <StrictMode>
      <AuthProvider>
        <QuizClient />
      </AuthProvider>
    </StrictMode>,
  );
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const type = (digits: string) => [...digits].forEach((d) => click(d));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  clearQuizRun(); // 저장이 막힌 경우를 위한 메모리 사본까지 비운다
  router.push.mockClear();
  router.replace.mockClear();
  loginWithName("테스트");
});
afterEach(() => cleanup());

describe("풀이 화면", () => {
  it("세트를 끝내면 성적·오답 노트·간식 보상을 남기고 결과 화면으로 간다", () => {
    start([problem({ id: "p1", prompt: "2 + 3 = ?", answer: "5" }), problem({ id: "p2", prompt: "4 + 4 = ?", answer: "8" })]);

    type("5");
    click("확인");
    expect(screen.getByText("정답이에요! 잘했어요")).toBeTruthy();
    click("다음 문제");

    type("9"); // 틀림
    click("확인");
    expect(screen.getByText("아깝다! 한 번 더 보자")).toBeTruthy();
    click("결과 보기");

    expect(router.push).toHaveBeenCalledWith("/result");
    expect(getScoreHistory()).toHaveLength(1);
    expect(getScoreHistory()[0]).toMatchObject({ correct: 1, total: 2 });
    expect(getAllWrongNotes().map((n) => n.prompt)).toEqual(["4 + 4 = ?"]);
    // 맞힌 1개 + 오늘 첫 세트 보너스 1
    expect(getGrowth().snacks).toBe(2);
    expect(loadQuizSession()?.reward).toMatchObject({ earned: 1, bonus: 1 });
  });

  it("1~2학년 보기 고르기: 보기를 눌러야 낼 수 있고, 고른 보기로 채점한다", () => {
    start([problem({ id: "c1", prompt: "3 + 4 = ?", answer: "7", choices: ["6", "7", "8"] })], config({ grade: 1, problemCount: 1 }));

    const submit = screen.getByRole("button", { name: "답을 골라 보세요" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect(screen.queryByRole("group", { name: "숫자 자판" })).toBeNull(); // 자판 대신 보기

    fireEvent.click(screen.getByRole("radio", { name: "7" }));
    click("이걸로 할래요");
    expect(screen.getByText("정답이에요! 잘했어요")).toBeTruthy();
  });

  it("보기는 화살표 키로 옮겨 고르고, 고른 보기만 Tab으로 들어온다", () => {
    start([problem({ id: "c2", prompt: "2 + 2 = ?", answer: "4", choices: ["3", "4", "5"] })], config({ grade: 1, problemCount: 1 }));
    const radios = screen.getAllByRole("radio") as HTMLButtonElement[];
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]); // 아직 안 골랐으면 첫 보기

    radios[0].focus();
    fireEvent.keyDown(radios[0], { key: "ArrowRight" });
    expect(screen.getByRole("radio", { checked: true }).textContent).toBe("4");
    expect(document.activeElement?.textContent).toBe("4");
    expect((screen.getAllByRole("radio") as HTMLButtonElement[]).map((r) => r.tabIndex)).toEqual([-1, 0, -1]);

    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" }); // 처음에서 끝으로
    expect(screen.getByRole("radio", { checked: true }).textContent).toBe("5");
  });

  it("식 입력: 끝나지 않은 식은 낼 수 없고, 순서가 달라도 같은 식이면 정답", () => {
    start([
      problem({ id: "e1", topicId: "algebra-simplify", prompt: "다음 식을 간단히 하세요.\n2x − 1", answer: "2x-1", inputType: "expression" }),
    ], config({ grade: 7, topicId: "algebra-simplify", problemCount: 1 }));

    click("2");
    click("x");
    click("더하기");
    const pending = screen.getByRole("button", { name: "식을 끝까지 써 주세요" }) as HTMLButtonElement;
    expect(pending.disabled).toBe(true);

    click("전체 지우기");
    ["빼기", "1", "더하기", "2", "x"].forEach(click); // −1 + 2x
    click("확인");
    expect(screen.getByText("정답이에요! 잘했어요")).toBeTruthy();
  });

  it("음수 키로 음수 답을 낼 수 있다", () => {
    start([
      problem({ id: "n1", topicId: "integer-ops", prompt: "(−3) + 1 = ?", answer: "-2", displayAnswer: "−2", allowNegativeInput: true }),
    ], config({ grade: 7, topicId: "integer-ops", problemCount: 1 }));

    click("음수 부호");
    click("2");
    click("확인");
    expect(screen.getByText("정답이에요! 잘했어요")).toBeTruthy();
  });

  it("오답 노트 다시 풀기: 맞힌 노트는 해결로 바꾸고, 성적에는 넣지 않는다", () => {
    const missed: Attempt = {
      problemId: "old",
      topicId: "addition",
      prompt: "6 + 6 = ?",
      userAnswer: "11",
      correctAnswer: "12",
      displayAnswer: "12",
      isCorrect: false,
      explanation: "해설",
      answeredAt: 1,
      inputType: "number",
    };
    addWrongNotesFromAttempts([missed]);
    const note = getAllWrongNotes()[0];
    saveQuizProblems([]); // 오답 노트 화면과 같은 순서: 문제를 비우고 설정만 저장
    saveQuizConfig(config({ mode: "wrong-notes", wrongNoteIds: [note.id], problemCount: 1 }));
    render(
      <AuthProvider>
        <QuizClient />
      </AuthProvider>,
    );

    type("12");
    click("확인");
    click("결과 보기");

    expect(getAllWrongNotes()[0].resolved).toBe(true);
    expect(getScoreHistory()).toHaveLength(0);
    expect(getGrowth().snacks).toBe(2); // 맞힌 1 + 보너스 1
  });

  it("새로고침하면 풀던 문제부터 이어서 푼다", () => {
    const problems = [problem({ id: "r1", prompt: "1 + 1 = ?", answer: "2" }), problem({ id: "r2", prompt: "2 + 2 = ?", answer: "4" })];
    saveQuizConfig(config());
    saveQuizProblems(problems);
    saveQuizProgress({
      session: {
        id: "s",
        topicId: "addition",
        grade: 3,
        difficulty: "easy",
        problemCount: 2,
        startedAt: 0,
        mode: "practice",
        attempts: [
          {
            problemId: "r1",
            topicId: "addition",
            prompt: "1 + 1 = ?",
            userAnswer: "2",
            correctAnswer: "2",
            displayAnswer: "2",
            isCorrect: true,
            explanation: "",
            answeredAt: 1,
            inputType: "number",
          },
        ],
      },
      streak: 1,
      secondsLeft: null,
    });
    render(
      <AuthProvider>
        <QuizClient />
      </AuthProvider>,
    );

    expect(screen.getByText("2 + 2 = ?")).toBeTruthy();
    expect(screen.getByText("2 / 2")).toBeTruthy();
  });

  it("다른 아이가 풀던 세트는 열지 않고 홈으로 보내며, 시작한 아이로 돌아오면 다시 열린다", () => {
    const open = () =>
      render(
        <AuthProvider>
          <QuizClient />
        </AuthProvider>,
      );
    loginWithName("형");
    saveQuizConfig(config({ problemCount: 1 }));
    saveQuizProblems([problem({ id: "o1", prompt: "3 + 4 = ?", answer: "7" })]);

    loginWithName("동생");
    open();
    expect(screen.queryByText("3 + 4 = ?")).toBeNull();
    expect(router.replace).toHaveBeenCalledWith("/");
    cleanup();

    loginWithName("형");
    open();
    expect(screen.getByText("3 + 4 = ?")).toBeTruthy();
  });

  it("마지막 문제를 답한 뒤 새로고침하면 세트를 한 번만 마무리한다 (StrictMode 이중 실행에도)", () => {
    const answered: Attempt = {
      problemId: "f1",
      topicId: "addition",
      prompt: "1 + 2 = ?",
      userAnswer: "3",
      correctAnswer: "3",
      displayAnswer: "3",
      isCorrect: true,
      explanation: "",
      answeredAt: 1,
      inputType: "number",
    };
    saveQuizConfig(config({ problemCount: 1 }));
    saveQuizProblems([problem({ id: "f1", prompt: "1 + 2 = ?", answer: "3" })]);
    saveQuizProgress({
      session: { id: "s", topicId: "addition", grade: 3, difficulty: "easy", problemCount: 1, startedAt: 0, mode: "practice", attempts: [answered] },
      streak: 1,
      secondsLeft: null,
    });
    render(
      <StrictMode>
        <AuthProvider>
          <QuizClient />
        </AuthProvider>
      </StrictMode>,
    );

    expect(router.push).toHaveBeenCalledWith("/result");
    expect(getScoreHistory()).toHaveLength(1);
    expect(getGrowth().snacks).toBe(2); // 맞힌 1 + 보너스 1 (두 번 주면 3)
  });

  it("키보드로 답을 내고 Enter로 다음 문제로 간다", async () => {
    start([problem({ id: "k1", prompt: "5 + 5 = ?", answer: "10" }), problem({ id: "k2", prompt: "1 + 2 = ?", answer: "3" })]);
    fireEvent.keyDown(window, { key: "1" });
    fireEvent.keyDown(window, { key: "0" });
    fireEvent.keyDown(window, { key: "Enter" });
    const next = screen.getByRole("button", { name: "다음 문제" });
    await act(async () => {});
    expect(document.activeElement).toBe(next); // Enter 한 번 더 누르면 넘어가도록 포커스
  });
});

describe("풀이 화면 — 글자 보기(시계)", () => {
  const clock = (id: string, hour: number) =>
    problem({
      id, topicId: "clock", prompt: "시계가 가리키는 시각은?", answer: `${hour}시`, inputType: "choice",
      choices: [`${hour}시`, `${hour + 1}시`, `${hour}시 30분`], visual: { kind: "clock", hour, minute: 0 },
    });

  it("보기를 골라 채점하고, 글이 같아도 시계가 다르면 오답이 따로 담긴다", () => {
    start([clock("a", 3), clock("b", 7)]);
    expect(screen.getByRole("img", { name: "시계" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "3" }); // 숫자 키로는 답이 만들어지지 않는다
    expect((screen.getByRole("button", { name: "답을 골라 보세요" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("radio", { name: "3시 30분" }));
    click("이걸로 할래요");
    click("다음 문제");
    fireEvent.click(screen.getByRole("radio", { name: "8시" }));
    click("이걸로 할래요");
    click("결과 보기");
    expect(getAllWrongNotes().map((n) => n.correctAnswer).sort()).toEqual(["3시", "7시"]);
  });
});
