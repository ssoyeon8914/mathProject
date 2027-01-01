import { getCurrentUser } from "@/lib/auth";
import type { Difficulty, Grade, Problem, QuizSession } from "@/types/problem";

const QUIZ_SESSION_KEY = "math-kids:quiz-session";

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
};

/**
 * 풀던 세트(설정·문제·진행)는 앱을 닫아도 이어 풀 수 있게 localStorage에, 아이마다 따로 둔다.
 * 키가 `math-kids:{아이 id}:`로 시작해 아이를 지울 때 함께 지워진다. 기기 간 동기화는 하지 않는다.
 * 결과 화면용 세션은 이 탭에서만 쓰므로 sessionStorage에 둔다.
 */
const runKey = (name: "quiz-config" | "quiz-problems" | "quiz-progress") =>
  `math-kids:${getCurrentUser()?.id ?? "guest"}:${name}`;
const storageOf = (key: string) => (key === QUIZ_SESSION_KEY ? sessionStorage : localStorage);

/**
 * 저장소를 못 쓰는 환경(저장 공간 초과, 저장 차단)에서도 한 번의 풀이는 끝까지
 * 진행되도록 메모리에 같은 값을 둔다. 화면 이동은 클라이언트 라우팅이라 메모리가 유지된다.
 */
const memory = new Map<string, string>();

function writeItem(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try {
    storageOf(key).setItem(key, raw);
  } catch {
    // 메모리 값으로 계속 진행한다. 저장소에 남은 옛 값을 대신 읽지 않게 지운다.
    removeStored(key);
  }
}

function readItem<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = storageOf(key).getItem(key);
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

function removeStored(key: string): void {
  try {
    storageOf(key).removeItem(key);
  } catch {
    // 무시
  }
}

function removeItem(key: string): void {
  memory.delete(key);
  if (typeof window !== "undefined") removeStored(key);
}

export function saveQuizConfig(config: QuizConfig): void {
  writeItem(runKey("quiz-config"), config);
}

export function loadQuizConfig(): QuizConfig | null {
  return readItem<QuizConfig>(runKey("quiz-config"));
}

export function saveQuizProblems(problems: Problem[]): void {
  writeItem(runKey("quiz-problems"), problems);
  // 문제 세트가 바뀌면 이전 진행 상황은 맞지 않으므로 지운다.
  removeItem(runKey("quiz-progress"));
}

export function loadQuizProblems(): Problem[] | null {
  return readItem<Problem[]>(runKey("quiz-problems"));
}

export function saveQuizSession(session: QuizSession): void {
  writeItem(QUIZ_SESSION_KEY, session);
}

export function loadQuizSession(): QuizSession | null {
  return readItem<QuizSession>(QUIZ_SESSION_KEY);
}

export function saveQuizProgress(progress: QuizProgress): void {
  writeItem(runKey("quiz-progress"), progress);
}

export function loadQuizProgress(): QuizProgress | null {
  const progress = readItem<QuizProgress>(runKey("quiz-progress"));
  // 다른 탭에서 새 세트를 시작했으면 문제와 진행이 어긋날 수 있다. 그때는 처음부터 푼다.
  const problems = loadQuizProblems() ?? [];
  return progress?.session.attempts.every((a, i) => a.problemId === problems[i]?.id) ? progress : null;
}

/**
 * 지금 고른 아이가 풀다가 나간 세트 (한 문제 이상 답한 것만). 없으면 null.
 */
export function loadUnfinishedRun(): { config: QuizConfig; answered: number; total: number } | null {
  const config = loadQuizConfig();
  const total = loadQuizProblems()?.length ?? 0;
  const answered = loadQuizProgress()?.session.attempts.length ?? 0;
  if (!config || total === 0 || answered === 0) return null;
  return { config, answered, total };
}

/**
 * 세트를 마치면 설정·문제를 지운다. 결과 화면에서 뒤로 가기로 /quiz에 돌아와도
 * 같은 세트가 다시 시작돼 성적이 중복 저장되지 않게 한다. (결과 화면용 세션은 남긴다)
 */
export function clearQuizRun(): void {
  removeItem(runKey("quiz-config"));
  removeItem(runKey("quiz-problems"));
  removeItem(runKey("quiz-progress"));
}
