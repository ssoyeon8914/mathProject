// @vitest-environment jsdom
/** 홈(탐험 지도 · 중고등 기술 트리) 화면 테스트 */
import type { ReactNode } from "react";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HomeClient } from "@/components/HomeClient";
import { loginWithName } from "@/lib/auth";
import { loadQuizConfig, saveQuizConfig, saveQuizProblems, saveQuizProgress } from "@/lib/quiz-state";
import type { Attempt, Problem } from "@/types/problem";
import { getPracticePrefs } from "@/lib/storage";
import { renderWithAuth, resetBrowser, score, seed } from "@/test/screen-setup";

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/" }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  resetBrowser();
  router.push.mockClear();
});
afterEach(() => cleanup());

describe("홈 — 탐험 지도", () => {
  it("오늘의 탐험 '출발'은 지금 여기 정거장을 바로 시작하고 설정을 기억한다", async () => {
    await renderWithAuth(<HomeClient />);
    expect(screen.getByText("수 세기와 비교 10문제")).toBeTruthy(); // 기록 없는 2학년: 첫 정거장
    click("출발 ▶");
    expect(loadQuizConfig()).toMatchObject({ topicId: "number-sense", grade: 2, problemCount: 10, mode: "practice" });
    expect(getPracticePrefs()).toMatchObject({ grade: 2, topicId: "number-sense" });
    expect(router.push).toHaveBeenCalledWith("/quiz");
  });

  it("그 학년 기록으로 별을 매기고 별 2개가 안 된 첫 정거장을 '지금 여기'로 둔다", async () => {
    seed("scores", [score("number-sense", 2, 10), score("addition", 2, 10), score("addition", 2, 9), score("addition", 1, 10)]);
    await renderWithAuth(<HomeClient />);
    expect(screen.getByRole("button", { name: "덧셈, 별 3개" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "뺄셈, 별 0개, 지금 여기" })).toBeTruthy();
  });

  it("정거장을 누르면 설정 칸이 그 단원으로 바뀌고, 고른 설정으로 시작한다", async () => {
    await renderWithAuth(<HomeClient />);
    click(/^곱셈, 별 0개/);
    expect(screen.getByRole("heading", { name: "곱셈" })).toBeTruthy();
    click("어려움");
    click("5문제");
    click("곱셈 시작하기");
    expect(loadQuizConfig()).toMatchObject({ topicId: "multiplication", difficulty: "hard", problemCount: 5 });
  });

  it("제한 시간은 학년·난이도·문제 수에 맞춰 보여 주고, 켜면 그 시간으로 시작한다", async () => {
    await renderWithAuth(<HomeClient />);
    expect(screen.getByLabelText("제한 시간 5분")).toBeTruthy(); // 2학년 쉬움 10문제
    click("어려움");
    fireEvent.click(screen.getByLabelText("제한 시간 8분 20초"));
    click("수 세기와 비교 시작하기");
    expect(loadQuizConfig()).toMatchObject({ timed: true, timeLimitSeconds: 500 });
  });
});

describe("홈 — 이어 풀기", () => {
  /** 덧셈 3문제 중 answered문제를 풀고 나간 상태 */
  function leaveQuiz(answered: number, mode: "practice" | "wrong-notes" = "practice") {
    saveQuizProblems([{}, {}, {}] as Problem[]);
    saveQuizConfig({ topicId: "addition", grade: 2, difficulty: "easy", problemCount: 3, timed: false, mode });
    const attempts = Array.from({ length: answered }, () => ({}) as Attempt);
    const session = { id: "s", topicId: "addition", grade: 2, difficulty: "easy", problemCount: 3, attempts, startedAt: 0 } as const;
    saveQuizProgress({ session: { ...session, attempts }, streak: 0, secondsLeft: null });
  }
  const resume = () => screen.queryByRole("link", { name: "이어 풀기" });

  it("풀다가 나간 세트가 있으면 진행 상황과 버튼을 보여 준다", async () => {
    leaveQuiz(2);
    await renderWithAuth(<HomeClient />);
    expect(resume()?.getAttribute("href")).toBe("/quiz");
    expect(screen.getByText("덧셈 (2학년)")).toBeTruthy();
    expect(screen.getByText("3문제 중 2문제 풀었어요")).toBeTruthy();
  });

  it("앱을 닫았다 열어도(탭 저장소가 비어도) 이어 풀기가 남아 있다", async () => {
    leaveQuiz(2);
    sessionStorage.clear();
    await renderWithAuth(<HomeClient />);
    expect(resume()).toBeTruthy();
  });

  it("오답 노트 세트는 오답 노트라고 보여 준다", async () => {
    leaveQuiz(1, "wrong-notes");
    await renderWithAuth(<HomeClient />);
    expect(screen.getByText("오답 노트 다시 풀기")).toBeTruthy();
  });

  it("한 문제도 안 풀었거나 다른 아이가 풀던 세트면 보이지 않는다", async () => {
    leaveQuiz(0);
    await renderWithAuth(<HomeClient />);
    expect(resume()).toBeNull();
    cleanup();

    resetBrowser("형");
    leaveQuiz(2);
    loginWithName("동생");
    localStorage.removeItem("math-kids:local-children");
    localStorage.removeItem("math-kids:current-child");
    await renderWithAuth(<HomeClient />);
    expect(screen.getByText("오늘의 탐험")).toBeTruthy();
    expect(resume()).toBeNull();
  });
});

describe("홈 — 키보드", () => {
  it("영역 탭은 고른 탭만 Tab으로 들어오고, 화살표 키로 옮기면 지도도 바뀐다", async () => {
    await renderWithAuth(<HomeClient />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(tabs[0].id);

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    const selected = screen.getByRole("tab", { selected: true });
    expect(selected.textContent).toBe("규칙·관계");
    expect(document.activeElement).toBe(selected);
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(selected.id);

    fireEvent.keyDown(selected, { key: "End" });
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe("자료");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" }); // 끝에서 처음으로
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe("수와 연산");
  });
});

describe("홈 — 중고등 기술 트리", () => {
  it("중1을 고르면 트리·남색 화면·XP 표시로 바뀌고, 앞 단원을 안 한 단원은 시작할 수 없다", async () => {
    seed("growth", { snacks: 12, lastDay: null, streak: 0, equipped: null });
    await renderWithAuth(<HomeClient />);
    click(/학년 바꾸기/);
    click("중1");

    expect(screen.getByRole("list", { name: "단원 트리" })).toBeTruthy();
    expect(document.documentElement.dataset.theme).toBe("secondary");
    expect(screen.getByText(/XP 12/)).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "규칙·관계" }));
    click(/^일차방정식, 별 0개, 잠김/);
    const start = screen.getByRole("button", { name: /🔒 문자와 식에서 별 2개를 받으면 열려요/ }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
  });

  it("모든 단원이 잠긴 영역(처음 고른 중1 규칙·관계)은 오늘의 탐험이 앞 단원으로 안내한다", async () => {
    seed("practice-prefs", { grade: 7, topicId: "algebra-simplify", difficulty: "medium", problemCount: 10, timed: false });
    await renderWithAuth(<HomeClient />);
    expect(screen.getByText(/정수의 계산 10문제/)).toBeTruthy();
    click("출발 ▶");
    expect(loadQuizConfig()).toMatchObject({ topicId: "integer-ops", grade: 7 });
  });
});
