// @vitest-environment jsdom
/** 진도 대시보드 화면 테스트 */
import type { ReactNode } from "react";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardClient } from "@/components/DashboardClient";
import { getTopicsForGrade, TOPICS } from "@/lib/curriculum/topics";
import { loadQuizConfig } from "@/lib/quiz-state";
import { renderWithAuth, resetBrowser, score, seed } from "@/test/screen-setup";

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/dashboard" }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

beforeEach(() => {
  resetBrowser();
  router.push.mockClear();
});
afterEach(() => cleanup());

/** "유형별 진도" 칸 */
const progressSection = () => screen.getByRole("heading", { name: "유형별 진도" }).closest("section") as HTMLElement;

describe("진도 대시보드", () => {
  it("아이의 학년 유형으로 진도를 세고, 학년 선택으로 전체도 볼 수 있다", async () => {
    seed("practice-prefs", { grade: 3, topicId: "addition", difficulty: "easy", problemCount: 10, timed: false });
    seed("scores", [score("addition", 3, 9)]);
    await renderWithAuth(<DashboardClient />);

    const total3 = getTopicsForGrade(3).length;
    expect(screen.getByText("3학년 유형 진도")).toBeTruthy();
    expect(screen.getByText(`1/${total3}`)).toBeTruthy();

    fireEvent.change(screen.getByRole("combobox", { name: "학년" }), { target: { value: "all" } });
    expect(screen.getByText(`1/${TOPICS.length}`)).toBeTruthy();
  });

  it("약한 유형을 보여 주고, '연습'은 쉬움·그 학년으로 시작한다", async () => {
    seed("practice-prefs", { grade: 3, topicId: "addition", difficulty: "medium", problemCount: 10, timed: false });
    seed("scores", [score("division", 3, 2), score("division", 3, 3)]);
    await renderWithAuth(<DashboardClient />);

    const weak = screen.getByRole("heading", { name: "약한 유형" }).closest("section") as HTMLElement;
    const row = within(weak).getByText("나눗셈").closest("li") as HTMLElement;
    fireEvent.click(within(row).getByRole("button", { name: "연습" }));
    expect(loadQuizConfig()).toMatchObject({ topicId: "division", grade: 3, difficulty: "easy", mode: "practice" });
    expect(router.push).toHaveBeenCalledWith("/quiz");
  });

  it("중고등 앞 단원을 안 했으면 홈 트리와 같이 잠가서 시작할 수 없다", async () => {
    seed("practice-prefs", { grade: 8, topicId: "simultaneous", difficulty: "medium", problemCount: 10, timed: false });
    await renderWithAuth(<DashboardClient />);

    expect(screen.getByText("중2 유형 진도")).toBeTruthy();
    const rows = within(progressSection()).getAllByRole("listitem");
    const locked = rows.filter((row) => within(row).queryByText(/일차함수|연립일차방정식/));
    expect(locked).toHaveLength(2);
    for (const row of locked) {
      expect(within(row).getByText(/🔒 일차방정식 먼저/)).toBeTruthy();
      const button = within(row).getByRole("button", { name: "🔒" }) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
    }
  });
});
