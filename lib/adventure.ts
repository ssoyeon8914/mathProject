import { AREAS, getTopicById, getTopicsForGrade, isSecondary } from "@/lib/curriculum/topics";
import { buildTopicProgress, type TopicProgress } from "@/lib/dashboard";
import type { Area, Grade, ScoreRecord, TopicDefinition, WrongNoteItem } from "@/types/problem";

export type Stars = 0 | 1 | 2 | 3;

export type MapNode = {
  topic: TopicDefinition;
  stars: Stars;
  progress: TopicProgress;
  /** 지도에서 "지금 여기!"로 표시할 정거장 */
  isCurrent: boolean;
  /** 중고등 기술 트리: 앞 단원(중고등 유형)의 별이 2개가 안 되면 잠근다 */
  locked: boolean;
  /** 잠근 이유가 된 앞 단원 */
  lockedBy: TopicDefinition[];
};

/** 별 3개를 받으려면 이 문제 수 이상을 풀어야 한다 (한 세트만 잘 풀고 끝나지 않게) */
const MIN_PROBLEMS_FOR_THREE_STARS = 20;

/**
 * 숙련도를 별 0~3개로 나타낸다.
 * 0: 안 해 봄 · 1: 해 봤지만 약함 · 2: 연습 중/잘함 · 3: 잘함을 충분히 보여 줌
 */
export function topicStars(progress: TopicProgress): Stars {
  if (progress.total === 0) return 0;
  if (progress.level === "weak") return 1;
  if (progress.level === "strong" && progress.total >= MIN_PROBLEMS_FOR_THREE_STARS) return 3;
  return 2;
}

/** 그 학년에 유형이 있는 영역만 (지도 위쪽 탭) */
export function areasForGrade(grade: Grade): Area[] {
  const topics = getTopicsForGrade(grade);
  return AREAS.map((a) => a.id).filter((id) => topics.some((t) => t.area === id));
}

/**
 * 학년·영역의 탐험 지도 정거장. 순서는 교육과정 목록(topics.ts) 순서다.
 * 별은 그 학년에서 푼 기록으로만 센다. (1학년 덧셈 기록이 3학년 덧셈 별이 되지 않게)
 * "지금 여기"는 잠기지 않은 정거장 중 아직 별 2개가 안 된 첫 정거장, 다 됐으면 마지막 열린 정거장이다.
 */
export function buildAdventurePath(
  grade: Grade,
  area: Area,
  scores: ScoreRecord[],
  wrongNotes: WrongNoteItem[],
): MapNode[] {
  const progressById = new Map(
    buildTopicProgress(
      scores.filter((s) => s.grade === grade),
      wrongNotes,
    ).map((p) => [p.topicId, p]),
  );
  const isLocked = lockChecker(scores, wrongNotes);
  const nodes: MapNode[] = getTopicsForGrade(grade)
    .filter((t) => t.area === area)
    .map((topic) => {
      const progress = progressById.get(topic.id)!;
      const lockedBy = isLocked(topic.id, grade);
      return { topic, progress, stars: topicStars(progress), isCurrent: false, locked: lockedBy.length > 0, lockedBy };
    });
  const open = nodes.filter((n) => !n.locked);
  const current = open.find((n) => n.stars < 2) ?? open[open.length - 1];
  if (current) current.isCurrent = true;
  return nodes;
}

/**
 * 잠금 판단기. 홈 기술 트리와 진도 대시보드가 같은 규칙을 쓴다.
 * - 초등은 잠그지 않는다(안내만).
 * - 중고등은 중고등 앞 단원의 별이 2개가 안 되면 잠근다.
 *   앞 단원은 다른 학년(예: 중1 일차방정식 → 중2 연립방정식)일 수 있어 모든 학년 기록으로 본다.
 * 돌려주는 함수는 잠근 이유가 된 앞 단원 목록을 준다(비어 있으면 열림).
 */
export function lockChecker(
  scores: ScoreRecord[],
  wrongNotes: WrongNoteItem[],
): (topicId: string, grade: Grade) => TopicDefinition[] {
  const anyGradeStars = new Map(buildTopicProgress(scores, wrongNotes).map((p) => [p.topicId, topicStars(p)]));
  return (topicId, grade) =>
    isSecondary(grade)
      ? prerequisitesOf(topicId).filter(
          (t) => t.grades.every((g) => isSecondary(g)) && (anyGradeStars.get(t.id) ?? 0) < 2,
        )
      : [];
}

/** 먼저 해 두면 좋은 유형(앞 단원) */
export function prerequisitesOf(topicId: string): TopicDefinition[] {
  return (getTopicById(topicId)?.requires ?? [])
    .map((id) => getTopicById(id))
    .filter((t): t is TopicDefinition => Boolean(t));
}
