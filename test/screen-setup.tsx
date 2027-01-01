/**
 * 화면 테스트 공용 준비물. 각 테스트 파일은 맨 위에 `// @vitest-environment jsdom`을 쓰고,
 * next/navigation·next/link 가짜는 파일마다 vi.mock으로 건다(vi.mock은 파일 단위로만 동작).
 */
import type { ReactNode } from "react";
import { act, render } from "@testing-library/react";
import { AuthProvider } from "@/components/AuthProvider";
import { loginWithName } from "@/lib/auth";
import { clearQuizRun } from "@/lib/quiz-state";

/** 저장소를 비우고 이름 프로필로 로그인한 상태에서 시작한다 */
export function resetBrowser(name = "테스트") {
  localStorage.clear();
  sessionStorage.clear();
  clearQuizRun();
  delete document.documentElement.dataset.theme;
  loginWithName(name);
  // jsdom에 없는 브라우저 기능
  Element.prototype.scrollIntoView = () => {};
  globalThis.requestAnimationFrame ??= (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0);
}

/** 계정·아이 목록을 불러올 때까지 기다린다(테스트는 서버가 없어 기기 저장 모드로 뜬다) */
export async function renderWithAuth(ui: ReactNode) {
  const result = render(<AuthProvider>{ui}</AuthProvider>);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return result;
}

/** 현재 사용자 저장소에 값을 넣는다 (예: practice-prefs, growth, scores) */
export function seed(key: "practice-prefs" | "growth" | "scores", value: unknown) {
  const user = JSON.parse(localStorage.getItem("math-kids:current-user")!) as { id: string };
  localStorage.setItem(`math-kids:${user.id}:${key}`, JSON.stringify(value));
}

export function score(topicId: string, grade: number, correct: number, total = 10) {
  return {
    id: `s-${topicId}-${Math.random().toString(36).slice(2, 7)}`,
    topicId,
    grade,
    difficulty: "easy",
    correct,
    total,
    percent: Math.round((correct / total) * 100),
    finishedAt: Date.now(),
  };
}
