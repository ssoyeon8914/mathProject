import { getCurrentUser } from "@/lib/auth";
import type { Difficulty, Grade, Problem, QuizSession } from "@/types/problem";

const QUIZ_CONFIG_KEY = "math-kids:quiz-config";
const QUIZ_PROBLEMS_KEY = "math-kids:quiz-problems";
const QUIZ_SESSION_KEY = "math-kids:quiz-session";
const QUIZ_PROGRESS_KEY = "math-kids:quiz-progress";

/** 풀이 도중 새로고침해도 이어 풀 수 있게 남기는 진행 상황 */
export type QuizProgress = {
  session: QuizSession;
  streak: number;
  secondsLeft: number | null;
};

export type QuizConfig = {
  topicId: string;
  grade: Grade;
  difficulty: Difficulty;
  problemCount: number;
  timed: boolean;
  timeLimitSeconds?: number;
  /** When replaying wrong notes */
  mode?: "practice" | "wrong-notes";
  wrongNoteIds?: string[];
  /** 이 세트를 시작한 아이 프로필 (저장할 때 채운다) */
  userId?: string;
};

/**
 * sessionStorage를 못 쓰는 환경(저장 공간 초과, 저장 차단)에서도 한 번의 풀이는 끝까지
 * 진행되도록 메모리에 같은 값을 둔다. 화면 이동은 클라이언트 라우팅이라 메모리가 유지된다.
 */
const memory = new Map<string, string>();

function writeItem(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    sessionStorage.setItem(key, raw);
  } catch {
    // 메모리 값으로 계속 진행한다.
  }
}

function readItem<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(key);
  } catch {
    // 저장이 막힌 경우 메모리 값을 쓴다.
  }
  raw ??= memory.get(key) ?? null;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function removeItem(key: string): void {
  memory.delete(key);
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // 무시
  }
}

export function saveQuizConfig(config: QuizConfig): void {
  writeItem(QUIZ_CONFIG_KEY, { ...config, userId: getCurrentUser()?.id });
}

export function loadQuizConfig(): QuizConfig | null {
  return readItem<QuizConfig>(QUIZ_CONFIG_KEY);
}

export function saveQuizProblems(problems: Problem[]): void {
  writeItem(QUIZ_PROBLEMS_KEY, problems);
  // 문제 세트가 바뀌면 이전 진행 상황은 맞지 않으므로 지운다.
  removeItem(QUIZ_PROGRESS_KEY);
}

export function loadQuizProblems(): Problem[] | null {
  return readItem<Problem[]>(QUIZ_PROBLEMS_KEY);
}

export function saveQuizSession(session: QuizSession): void {
  writeItem(QUIZ_SESSION_KEY, session);
}

export function loadQuizSession(): QuizSession | null {
  return readItem<QuizSession>(QUIZ_SESSION_KEY);
}

export function saveQuizProgress(progress: QuizProgress): void {
  writeItem(QUIZ_PROGRESS_KEY, progress);
}

export function loadQuizProgress(): QuizProgress | null {
  return readItem<QuizProgress>(QUIZ_PROGRESS_KEY);
}

/**
 * 이 아이가 풀다가 나간 세트 (한 문제 이상 답한 것만). 없으면 null.
 * 형제가 이어 풀어 기록이 섞이지 않게, 시작한 아이가 다르면 돌려주지 않는다.
 */
export function loadUnfinishedRun(userId: string): { config: QuizConfig; answered: number; total: number } | null {
  const config = loadQuizConfig();
  const total = loadQuizProblems()?.length ?? 0;
  const answered = loadQuizProgress()?.session.attempts.length ?? 0;
  if (!config || config.userId !== userId || total === 0 || answered === 0) return null;
  return { config, answered, total };
}

/**
 * 세트를 마치면 설정·문제를 지운다. 결과 화면에서 뒤로 가기로 /quiz에 돌아와도
 * 같은 세트가 다시 시작돼 성적이 중복 저장되지 않게 한다. (결과 화면용 세션은 남긴다)
 */
export function clearQuizRun(): void {
  removeItem(QUIZ_CONFIG_KEY);
  removeItem(QUIZ_PROBLEMS_KEY);
  removeItem(QUIZ_PROGRESS_KEY);
}
