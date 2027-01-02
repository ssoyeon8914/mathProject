import type { SpaceFigure, TriangleFigure, VectorFigure } from "@/lib/figure";
import type { Graph } from "@/lib/graph";
import type { Reward } from "@/types/growth";

export type Difficulty = "easy" | "medium" | "hard";
/** 1~6 초등, 7~9 중학교(중1~중3), 10~12 고등학교(고1~고3) */
export type Grade = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
/** number: 수(음수·소수 포함) · fraction: 분수 · expression: 문자식(x, y) · choice: 글자 보기 고르기(choices 필수) */
export type InputType = "number" | "fraction" | "expression" | "choice";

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
  | { kind: "balance"; xCount: number; ones: number; right: number }
  /** 시계 */
  | { kind: "clock"; hour: number; minute: number }
  /** 수 모형: 백 모형·십 모형·낱개 */
  | { kind: "blocks"; hundreds: number; tens: number; ones: number }
  /** 길이 비교: 칸으로 나눈 띠 */
  | { kind: "lengths"; items: LabeledValue[] }
  /** 자로 재기: from 눈금부터 to 눈금까지 놓인 연필 (cm) */
  | { kind: "ruler"; from: number; to: number }
  /**
   * dots: ○ 그래프 · histogram: 붙어 있는 막대(도수분포) · pictograph: 그림그래프(큰 그림 10, 작은 그림 1)
   * bars: 막대그래프 · line: 꺾은선그래프(step은 눈금 한 칸의 크기) · band: 띠그래프(값은 %)
   */
  | { kind: "chart"; style: "dots" | "histogram" | "pictograph" | "bars" | "line" | "band"; items: LabeledValue[]; unit?: string; step?: number }
  /** 똑같이 나눈 회전판: 칸마다 색 이름 */
  | { kind: "spinner"; sectors: string[] }
  /** ㄱ자 도형: 큰 직사각형의 오른쪽 위에서 cutWidth × cutHeight를 잘라 낸 모양 (cm) */
  | { kind: "lShape"; width: number; height: number; cutWidth: number; cutHeight: number }
  /** 좌표평면(−6~6): 점 하나와, 있으면 원점을 지나는 직선 y = slope·x */
  | { kind: "plane"; x: number; y: number; label: string; slope?: number }
  /** 평행선과 한 직선: given은 주어진 각, x는 동위각·엇각·같은 쪽 안쪽 각 */
  | { kind: "parallel"; given: number; x: "corresponding" | "alternate" | "interior" }
  /** 평행선 사이에서 꺾인 선: 꺾인 곳의 각이 x */
  | { kind: "zigzag"; a: number; b: number }
  /** 이등변삼각형: 꼭지각과 두 밑각에 적을 글 */
  | { kind: "isosceles"; apexAngle: number; apex: string; base: string }
  /** 직각삼각형: 밑변·높이와 세 변에 적을 글, 있으면 꼭짓점 이름(직각·오른쪽 아래·위) */
  | { kind: "rightTriangle"; width: number; height: number; labels: { width: string; height: string; hypotenuse: string }; corners?: { right: string; acute: string; top: string } }
  /** 좌표평면(−6~6)의 이차함수 y = a(x − h)² + k. mark가 있으면 그래프 위의 점 P */
  | { kind: "parabola"; a: number; h: number; k: number; mark?: { x: number; y: number } }
  /** 원의 현: 현의 반(half)과 중심에서 현까지의 거리(gap), 적을 글 */
  | { kind: "chord"; half: number; gap: number; labels: { radius: string; gap: string; chord: string } }
  /** 호 AB에 대한 원주각(angle)과 중심각, 적을 글 */
  | { kind: "inscribed"; angle: number; labels: { center: string; edge: string } }
  /** 상자그림 (0~20) */
  | { kind: "boxPlot"; min: number; q1: number; median: number; q3: number; max: number }
  /** 산점도: 국어(x)·영어(y) 점수 1~10점 */
  | { kind: "scatter"; dots: { x: number; y: number }[] }
  /** 이름을 붙인 행렬들 */
  | { kind: "matrix"; items: { name: string; rows: number[][] }[] }
  /** 함수의 그래프·이차곡선 */
  | ({ kind: "graph" } & Graph)
  /** 삼각형 ABC와 주어진 변·각 */
  | ({ kind: "triangle" } & TriangleFigure)
  /** 평면벡터 */
  | ({ kind: "vectors" } & VectorFigure)
  /** 공간좌표·공간도형 */
  | ({ kind: "space" } & SpaceFigure);

export type LabeledValue = { label: string; value: number };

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
  /** 보기 고르기(저학년·글자 답): 있으면 자판 대신 큰 보기 버튼으로 답한다 */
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
