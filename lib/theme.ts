import type { Grade } from "@/types/problem";

/** 마지막으로 쓴 화면 색을 기억하는 키 (새로고침 때 첫 화면부터 같은 색을 쓰려고) */
export const THEME_STORAGE_KEY = "math-kids:theme";

/**
 * 페이지가 그려지기 전에 <head>에서 실행하는 짧은 스크립트.
 * 정적 배포라 서버가 아이의 학년을 모르므로, 마지막으로 쓴 색을 기기에 기억해 두었다가 바로 입힌다.
 * (없으면 초등 색 → 화면이 뜬 뒤 ThemeSync가 바로잡는다)
 */
export const THEME_BOOT_SCRIPT = `try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="secondary")document.documentElement.dataset.theme="secondary"}catch(e){}`;

/** 학년에 맞는 화면 색으로 바꾼다. 중고등(7학년 이상)은 차분한 남색, 초등은 기본 색. */
export function applyTheme(grade: Grade | null): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const secondary = grade !== null && grade >= 7;
  if (secondary) root.dataset.theme = "secondary";
  else delete root.dataset.theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, secondary ? "secondary" : "");
  } catch {
    // 저장이 막혀도 화면 색은 바뀐다
  }
}
