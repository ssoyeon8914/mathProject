import type { Grade } from "@/types/problem";

/** 학년에 맞는 화면 색으로 바꾼다. 중고등(7학년 이상)은 차분한 남색, 초등은 기본 색. */
export function applyTheme(grade: Grade | null): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (grade !== null && grade >= 7) root.dataset.theme = "secondary";
  else delete root.dataset.theme;
}
