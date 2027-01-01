import type {
  Attempt,
  Difficulty,
  Grade,
  QuizSession,
  ScoreRecord,
  WrongNoteItem,
} from "@/types/problem";
import { ensureCurrentUser, getCurrentUser } from "@/lib/auth";
import { markChanged } from "@/lib/changes";
import { MAX_NOTES, MAX_SCORES, problemKey } from "@/lib/merge";

const LEGACY_SCORES_KEY = "math-kids:scores";
const LEGACY_WRONG_NOTES_KEY = "math-kids:wrong-notes";
const LEGACY_LAST_SESSION_KEY = "math-kids:last-session";
const MIGRATION_FLAG = "math-kids:migrated-v1";

/** 프로필별로 남기는 최근 성적 세트 수. 대시보드 통계도 이 범위로 계산된다. */
export const MAX_SCORE_RECORDS = MAX_SCORES;

function canUseStorage(): boolean {
  // 저장이 막힌 브라우저에서는 localStorage에 접근만 해도 예외가 난다.
  try {
    return typeof window !== "undefined" && typeof localStorage !== "undefined";
  } catch {
    return false;
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 꽉 찼거나 저장이 막힌 경우: 기록은 못 남겨도 화면은 계속 동작하게 둔다.
  }
}

function activeUserId(): string {
  const user = getCurrentUser() ?? ensureCurrentUser();
  return user.id;
}

function scoresKey(userId = activeUserId()): string {
  return `math-kids:${userId}:scores`;
}

function wrongNotesKey(userId = activeUserId()): string {
  return `math-kids:${userId}:wrong-notes`;
}

function lastSessionKey(userId = activeUserId()): string {
  return `math-kids:${userId}:last-session`;
}

function practicePrefsKey(userId = activeUserId()): string {
  return `math-kids:${userId}:practice-prefs`;
}

/** Move pre-auth global data into the first user's scoped keys once. */
export function migrateLegacyStorageIfNeeded(): void {
  if (!canUseStorage()) return;
  if (readJson<number>(MIGRATION_FLAG, 0) === 1) return;

  const user = ensureCurrentUser();
  const legacyScores = readJson<ScoreRecord[]>(LEGACY_SCORES_KEY, []);
  const legacyNotes = readJson<WrongNoteItem[]>(LEGACY_WRONG_NOTES_KEY, []);
  const legacySession = readJson<QuizSession | null>(LEGACY_LAST_SESSION_KEY, null);

  if (legacyScores.length > 0 && readJson(scoresKey(user.id), []).length === 0) {
    writeJson(scoresKey(user.id), legacyScores);
  }
  if (legacyNotes.length > 0 && readJson(wrongNotesKey(user.id), []).length === 0) {
    writeJson(wrongNotesKey(user.id), legacyNotes);
  }
  if (legacySession && !readJson(lastSessionKey(user.id), null)) {
    writeJson(lastSessionKey(user.id), legacySession);
  }

  writeJson(MIGRATION_FLAG, 1);
}

export function getScoreHistory(): ScoreRecord[] {
  migrateLegacyStorageIfNeeded();
  return readJson<ScoreRecord[]>(scoresKey(), []);
}

export function saveScoreRecord(record: ScoreRecord): void {
  migrateLegacyStorageIfNeeded();
  const user = ensureCurrentUser();
  const existing = getScoreHistory();
  const withUser: ScoreRecord = { ...record, userId: user.id };
  writeJson(scoresKey(), [withUser, ...existing].slice(0, MAX_SCORE_RECORDS));
  markChanged();
}

export function getWrongNotes(): WrongNoteItem[] {
  migrateLegacyStorageIfNeeded();
  return readJson<WrongNoteItem[]>(wrongNotesKey(), []).filter((n) => !n.resolved);
}

export function getAllWrongNotes(): WrongNoteItem[] {
  migrateLegacyStorageIfNeeded();
  return readJson<WrongNoteItem[]>(wrongNotesKey(), []);
}

export function addWrongNotesFromAttempts(attempts: Attempt[]): void {
  migrateLegacyStorageIfNeeded();
  const wrong = attempts.filter((a) => !a.isCorrect);
  if (wrong.length === 0) return;

  const existing = getAllWrongNotes();
  const additions: WrongNoteItem[] = wrong.map((a) => ({
    id: `wn-${a.problemId}-${a.answeredAt}`,
    topicId: a.topicId,
    prompt: a.prompt,
    correctAnswer: a.correctAnswer,
    displayAnswer: a.displayAnswer,
    explanation: a.explanation,
    userAnswer: a.userAnswer,
    inputType: a.inputType,
    promptLayout: a.promptLayout,
    allowDecimalInput: a.allowDecimalInput,
    allowNegativeInput: a.allowNegativeInput,
    steps: a.steps,
    visual: a.visual,
    choices: a.choices,
    savedAt: a.answeredAt,
    resolved: false,
  }));

  // 같은 문제를 또 틀리면 노트를 하나 더 쌓지 않고, 아직 안 푼 이전 노트를 최신 것으로 바꾼다.
  const latest = new Map<string, WrongNoteItem>();
  for (const note of additions) latest.set(problemKey(note), note);
  const kept = existing.filter((n) => n.resolved || !latest.has(problemKey(n)));
  // 개수를 넘으면 이미 푼(해결된) 노트부터 버려서, 아직 안 푼 오답이 밀려나지 않게 한다.
  const ordered = [
    ...latest.values(),
    ...kept.filter((n) => !n.resolved),
    ...kept.filter((n) => n.resolved),
  ];
  writeJson(wrongNotesKey(), ordered.slice(0, MAX_NOTES));
  markChanged();
}

export function markWrongNoteResolved(id: string): void {
  const notes = getAllWrongNotes().map((n) =>
    n.id === id ? { ...n, resolved: true } : n,
  );
  writeJson(wrongNotesKey(), notes);
  markChanged();
}

/** 노트에서 지운다. 목록에서 빼 버리면 다른 기기의 기록과 합칠 때 되살아나므로 해결한 것으로 남긴다 */
export function removeWrongNote(id: string): void {
  markWrongNoteResolved(id);
}

export function saveLastSession(session: QuizSession): void {
  migrateLegacyStorageIfNeeded();
  writeJson(lastSessionKey(), session);
}

export function getLastSession(): QuizSession | null {
  migrateLegacyStorageIfNeeded();
  return readJson<QuizSession | null>(lastSessionKey(), null);
}

export function clearLastSession(): void {
  if (!canUseStorage()) return;
  try {
    localStorage.removeItem(lastSessionKey());
  } catch {
    // 무시
  }
}

/**
 * 채점 분모. 시간 제한으로 끝나 못 푼 문제도 오답으로 셈하도록
 * 푼 문제 수가 아니라 출제 문제 수를 쓴다.
 */
export function getSessionTotal(session: QuizSession): number {
  return Math.max(session.problemCount, session.attempts.length);
}

export function buildScoreFromSession(session: QuizSession): ScoreRecord {
  const correct = session.attempts.filter((a) => a.isCorrect).length;
  const total = getSessionTotal(session);
  const user = getCurrentUser();
  return {
    id: session.id,
    topicId: session.topicId,
    grade: session.grade,
    difficulty: session.difficulty,
    correct,
    total,
    percent: total === 0 ? 0 : Math.round((correct / total) * 100),
    finishedAt: session.finishedAt ?? Date.now(),
    userId: user?.id,
  };
}

/** 홈 화면에서 마지막으로 고른 연습 설정. 다음에 들어왔을 때 그대로 보여 준다. */
export type PracticePrefs = {
  grade: Grade;
  topicId: string;
  difficulty: Difficulty;
  problemCount: number;
  timed: boolean;
};

export function getPracticePrefs(): PracticePrefs | null {
  return readJson<PracticePrefs | null>(practicePrefsKey(), null);
}

export function savePracticePrefs(prefs: PracticePrefs): void {
  writeJson(practicePrefsKey(), prefs);
}

/**
 * 아이의 학년: 아이 프로필의 기본 학년이 늘 우선(보호자가 정한 학년).
 * 기본 학년이 없는 예전 프로필은 홈에서 마지막으로 고른 학년 → 가장 최근에 푼 세트의 학년.
 */
export function getLearnerGrade(): Grade | null {
  return getCurrentUser()?.grade ?? getPracticePrefs()?.grade ?? getScoreHistory()[0]?.grade ?? null;
}
