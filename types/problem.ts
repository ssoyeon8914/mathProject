import type { Reward } from "@/types/growth";

export type Difficulty = "easy" | "medium" | "hard";
/** 1~6 초등, 7~9 중학교(중1~중3), 10~12 고등학교(고1~고3) */
export type Grade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
/** number: 수(음수·소수 포함) · fraction: 분수 · expression: 문자식(x, y) */
export type InputType = "number" | "fraction" | "expression";

export type PromptLayout = "equation" | "story";

/** 문제를 그림으로 함께 보여 줄 때의 그림 종류 */
export type ProblemVisual =
  /** 사과 그림: 더하기는 두 묶음, 빼기는 a개 중 b개를 지운 모습 */
  | { kind: "objects"; op: "+" | "−"; a: number; b: number }
  /** 곱셈 묶음: each개씩 groups묶음 */
  | { kind: "array"; each: number; groups: number }
  /** 분수 막대: 분모가 같은 두 분수의 덧셈·뺄셈 */
  | { kind: "fractionBars"; op: "+" | "−"; den: number; a: number; b: number }
  /** 일차방정식 저울: 왼쪽 x 블록 xCount개 + 1 블록 ones개 = 오른쪽 right */
  | { kind: "balance"; xCount: number; ones: number; right: number };

/** 2022 개정 교육과정 4개 영역 */
export type Area = "number" | "relation" | "geometry" | "data";

export interface Problem {
  id: string;
  topicId: string;
  prompt: string;
  /** Normalized canonical answer for grading */
  answer: string;
  displayAnswer: string;
  explanation: string;
  inputType: InputType;
  /** Longer text prompts (문장제·도형 설명 등) use story layout */
  promptLayout?: PromptLayout;
  /** 숫자 입력 시 소수점 키를 노출할지 여부 */
  allowDecimalInput?: boolean;
  /** 숫자 입력 시 음수(−) 키를 노출할지 여부 (중등 문제용) */
  allowNegativeInput?: boolean;
  /** 풀이를 한 단계씩 나눈 것. 있으면 피드백에서 번호 목록으로, 없으면 explanation을 보여 준다. */
  steps?: string[];
  /** 문제와 함께 보여 줄 그림 */
  visual?: ProblemVisual;
  /** 보기 고르기(저학년): 있으면 자판 대신 큰 보기 버튼으로 답한다 */
  choices?: string[];
}

export interface Attempt {
  problemId: string;
  topicId: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  displayAnswer: string;
  isCorrect: boolean;
  explanation: string;
  answeredAt: number;
  inputType: InputType;
  promptLayout?: PromptLayout;
  allowDecimalInput?: boolean;
  allowNegativeInput?: boolean;
  steps?: string[];
  visual?: ProblemVisual;
  choices?: string[];
}

export interface QuizSession {
  id: string;
  topicId: string;
  grade: Grade;
  difficulty: Difficulty;
  problemCount: number;
  attempts: Attempt[];
  startedAt: number;
  finishedAt?: number;
  timed?: boolean;
  timeLimitSeconds?: number;
  /** 오답 노트 재도전 세션이면 "wrong-notes" (성적 기록에서 제외) */
  mode?: "practice" | "wrong-notes";
  /** 세트를 끝내고 받은 간식 보상 (결과 화면에서 보여 준다) */
  reward?: Reward;
}

export interface TopicDefinition {
  id: string;
  name: string;
  description: string;
  grades: Grade[];
  /** 2022 개정 교육과정 영역 */
  area: Area;
  /** Relative difficulty baseline within the curriculum */
  defaultDifficulty: Difficulty;
  /** 탐험 지도 정거장에 쓰는 짧은 기호 (1~3글자) */
  symbol: string;
  /** 먼저 해 두면 좋은 유형(앞 단원). 지도 안내와 중고등 기술 트리에 쓴다. */
  requires?: string[];
}

export interface ScoreRecord {
  id: string;
  topicId: string;
  grade: Grade;
  difficulty: Difficulty;
  correct: number;
  total: number;
  percent: number;
  finishedAt: number;
  /** Local user id that owns this record */
  userId?: string;
}

export interface WrongNoteItem {
  id: string;
  topicId: string;
  prompt: string;
  correctAnswer: string;
  displayAnswer: string;
  explanation: string;
  userAnswer: string;
  inputType: InputType;
  promptLayout?: PromptLayout;
  allowDecimalInput?: boolean;
  allowNegativeInput?: boolean;
  steps?: string[];
  visual?: ProblemVisual;
  choices?: string[];
  savedAt: number;
  resolved: boolean;
}
