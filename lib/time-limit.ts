import type { Difficulty, Grade } from "@/types/problem";

/** 학년 묶음별 문제당 제한 시간(초). upTo: 이 학년까지 (7~9 중학교, 10~12 고등학교) */
const SECONDS: { upTo: Grade; perProblem: Record<Difficulty, number> }[] = [
  { upTo: 2, perProblem: { easy: 30, medium: 40, hard: 50 } },
  { upTo: 4, perProblem: { easy: 30, medium: 45, hard: 60 } },
  { upTo: 6, perProblem: { easy: 45, medium: 60, hard: 75 } },
  { upTo: 9, perProblem: { easy: 45, medium: 60, hard: 90 } },
  { upTo: 10, perProblem: { easy: 60, medium: 90, hard: 120 } },
  { upTo: 12, perProblem: { easy: 60, medium: 90, hard: 150 } },
];

/** 한 세트 전체의 제한 시간(초). 문제마다 끊지 않고 합쳐서 잰다. */
export function timeLimitSeconds(grade: Grade, difficulty: Difficulty, problemCount: number): number {
  return SECONDS.find((s) => grade <= s.upTo)!.perProblem[difficulty] * problemCount;
}

/** 500 → "8분 20초" */
export function timeLimitLabel(seconds: number): string {
  const rest = seconds % 60;
  return [seconds >= 60 && `${Math.floor(seconds / 60)}분`, rest > 0 && `${rest}초`].filter(Boolean).join(" ");
}
