"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Kongi } from "@/components/Kongi";
import { getGrowth, levelOf } from "@/lib/growth";
import { useAuth } from "@/components/AuthProvider";
import { AdventureMap, StarRow } from "@/components/AdventureMap";
import { areasForGrade, buildAdventurePath, prerequisitesOf, topicStars } from "@/lib/adventure";
import { GRADES, getTopicById, getTopicsForGrade, gradeLabel, isSecondary } from "@/lib/curriculum/topics";
import { applyTheme } from "@/lib/theme";
import { rovingIndex } from "@/lib/roving";
import { InstallApp } from "@/components/InstallApp";
import { buildTopicProgress } from "@/lib/dashboard";
import { DEFAULT_PROBLEM_COUNT } from "@/lib/session";
import { timeLimitLabel, timeLimitSeconds } from "@/lib/time-limit";
import { loadUnfinishedRun, saveQuizConfig, saveQuizProblems } from "@/lib/quiz-state";
import {
  getPracticePrefs,
  getScoreHistory,
  getWrongNotes,
  savePracticePrefs,
  type PracticePrefs,
} from "@/lib/storage";
import type { Area, Difficulty, Grade } from "@/types/problem";

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: "easy", label: "쉬움" },
  { id: "medium", label: "보통" },
  { id: "hard", label: "어려움" },
];

const COUNTS = [5, 10, 15, 20];

/** 휴대폰 한 줄에 네 탭이 들어가도록 줄인 영역 이름 */
const AREA_TAB_LABEL: Record<Area, string> = {
  number: "수와 연산",
  relation: "규칙·관계",
  geometry: "도형·측정",
  data: "자료",
};

export function HomeClient() {
  const router = useRouter();
  const { user, ready } = useAuth();
  // 이 프로필이 마지막으로 고른 설정(학년·유형·난이도 등)을 기본값으로 보여 준다.
  const saved = useMemo(() => (ready && user ? getPracticePrefs() : null), [ready, user]);
  const records = useMemo(
    () => (ready && user ? { scores: getScoreHistory(), notes: getWrongNotes() } : { scores: [], notes: [] }),
    [ready, user],
  );
  const [picked, setPicked] = useState<Partial<PracticePrefs> & { area?: Area }>({});
  const [gradeOpen, setGradeOpen] = useState(false);
  const growth = useMemo(() => (ready && user ? getGrowth() : null), [ready, user]);
  // 풀다가 나간 세트 (있으면 맨 위에 이어 풀기)
  const unfinished = useMemo(() => (ready && user ? loadUnfinishedRun() : null), [ready, user]);
  const panelRef = useRef<HTMLElement>(null);

  // 기본 학년(아이 프로필)이 늘 우선. 홈에서 다른 학년을 고르면 그때만 적용된다
  const grade: Grade = picked.grade ?? user?.grade ?? saved?.grade ?? 2;
  const difficulty: Difficulty = picked.difficulty ?? saved?.difficulty ?? "easy";
  const problemCount = picked.problemCount ?? saved?.problemCount ?? DEFAULT_PROBLEM_COUNT;
  const timed = picked.timed ?? saved?.timed ?? false;

  const gradeTopics = getTopicsForGrade(grade);
  const secondary = isSecondary(grade);
  const areas = areasForGrade(grade);
  const wantedTopic = gradeTopics.find((t) => t.id === (picked.topicId ?? saved?.topicId));
  const area: Area = picked.area ?? wantedTopic?.area ?? areas[0];
  const nodes = buildAdventurePath(grade, area, records.scores, records.notes);
  const currentNode = nodes.find((n) => n.isCurrent) ?? nodes[0];
  // 고른 정거장(없거나 다른 영역이면 "지금 여기" 정거장)
  const selected = nodes.find((n) => n.topic.id === (picked.topicId ?? saved?.topicId)) ?? currentNode;

  // 고른 학년이 중고등이면 차분한 화면 색
  useEffect(() => {
    if (ready) applyTheme(grade);
  }, [grade, ready]);

  function pick(next: Partial<PracticePrefs> & { area?: Area }) {
    setPicked((prev) => ({ ...prev, ...next }));
  }

  function selectTopic(topicId: string) {
    pick({ topicId });
    // 휴대폰에서는 지도 아래 설정 칸이 화면 밖에 있으므로 보이게 내려 준다.
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  function startQuiz(topicId: string, atGrade: Grade = grade) {
    savePracticePrefs({ grade: atGrade, topicId, difficulty, problemCount, timed });
    saveQuizProblems([]);
    saveQuizConfig({
      topicId,
      grade: atGrade,
      difficulty,
      problemCount,
      timed,
      timeLimitSeconds: timed ? timeLimitSeconds(atGrade, difficulty, problemCount) : undefined,
      mode: "practice",
    });
    router.push("/quiz");
  }

  // 앞 단원 안내용: 이 학년 기록 기준 별
  const starsById = useMemo(() => {
    const progress = buildTopicProgress(
      records.scores.filter((s) => s.grade === grade),
      records.notes,
    );
    return new Map(progress.map((p) => [p.topicId, topicStars(p)]));
  }, [records, grade]);

  // 보호자 계정에 아이 프로필이 아직 없으면 먼저 추가하게 한다
  if (ready && !user) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-8 pb-8">
        <section className="card-panel flex flex-col items-start gap-3">
          <h1 className="section-title">아이 프로필을 먼저 추가해 주세요</h1>
          <p className="text-sm text-ink/70">아이 이름과 기본 학년을 정하면 그 학년의 탐험 지도로 시작해요.</p>
          <Link href="/profile" className="btn-primary">
            아이 추가하러 가기
          </Link>
        </section>
      </div>
    );
  }

  if (!currentNode || !selected) return null;
  // 기술 트리가 모두 잠겨 있으면(예: 중2를 처음 고름) 잠근 앞 단원부터 하게 한다
  const todayTopic = currentNode.locked && currentNode.lockedBy[0] ? currentNode.lockedBy[0] : currentNode.topic;
  const todayGrade: Grade = todayTopic.grades.includes(grade) ? grade : todayTopic.grades[todayTopic.grades.length - 1];
  const prereqs = prerequisitesOf(selected.topic.id);

  return (
    // 넓은 화면(lg: 태블릿 가로·웹)은 2단: 왼쪽 지도, 오른쪽 오늘의 탐험·설정. 읽는 순서는 휴대폰과 같다
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-8 md:max-w-2xl lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_auto_1fr] lg:items-start">
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
        {/* 프로필·학년 */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setGradeOpen((v) => !v)}
            aria-expanded={gradeOpen}
            className="flex items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1 text-sm font-bold shadow-[0_3px_0_var(--color-surface-line)]"
          >
            <span className="flex h-8 items-center justify-center rounded-full bg-brand px-2.5 font-[family-name:var(--font-display)] text-base text-white">
              {gradeLabel(grade)}
            </span>
            학년 바꾸기
            <span className="text-ink/65">{gradeOpen ? "▴" : "▾"}</span>
          </button>
          {growth && (
            <Link
              href="/closet"
              className="flex items-center gap-1.5 rounded-full bg-white py-1 pr-3 pl-2 text-sm font-bold shadow-[0_3px_0_var(--color-surface-line)]"
              aria-label={`콩이 레벨 ${levelOf(growth.snacks)}, 간식 ${growth.snacks}개. 옷장으로 가기`}
            >
              {!secondary && <Kongi size={26} equipped={growth.equipped} />}
              Lv.{levelOf(growth.snacks)} · {secondary ? `XP ${growth.snacks}` : `🍪 ${growth.snacks}`}
            </Link>
          )}
        </div>

        {gradeOpen && (
          <div className="grid grid-cols-4 gap-1.5 lg:grid-cols-6" role="group" aria-label="학년 선택">
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  pick({ grade: g, topicId: undefined, area: undefined });
                  setGradeOpen(false);
                }}
                aria-pressed={grade === g}
                className={`rounded-xl py-2 text-sm font-bold ${
                  grade === g ? "bg-ink text-white" : "bg-white text-ink shadow-[0_2px_0_var(--color-surface-line)]"
                }`}
              >
                {gradeLabel(g)}
              </button>
            ))}
          </div>
        )}

        {unfinished && (
          <section
            className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_3px_0_var(--color-surface-line)]"
            aria-label="풀던 문제"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">
                {unfinished.config.mode === "wrong-notes"
                  ? "오답 노트 다시 풀기"
                  : `${getTopicById(unfinished.config.topicId)?.name ?? "연습"} (${gradeLabel(unfinished.config.grade)})`}
              </p>
              <p className="text-xs text-ink/70">
                {unfinished.total}문제 중 {unfinished.answered}문제 풀었어요
              </p>
            </div>
            <Link href="/quiz" className="btn-primary ml-auto shrink-0 px-3 py-1.5 text-sm">
              이어 풀기
            </Link>
          </section>
        )}

        <InstallApp variant="banner" />
      </div>

      {/* 오늘의 탐험: 지금 여기 정거장을 바로 시작 */}
      <section className="flex items-center gap-3 rounded-3xl bg-gradient-to-br lg:col-start-2 lg:row-start-2 from-brand to-brand-strong p-4 text-white shadow-[0_5px_0_var(--color-brand-shadow)]">
        <div className="min-w-0">
          <p className="text-xs font-bold text-white">오늘의 탐험</p>
          <p className="truncate font-[family-name:var(--font-display)] text-2xl">
            {todayTopic.name} {problemCount}문제
            {todayGrade !== grade && <span className="ml-1 text-base">({gradeLabel(todayGrade)})</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={() => startQuiz(todayTopic.id, todayGrade)}
          className="ml-auto shrink-0 rounded-2xl bg-white px-4 py-2.5 font-[family-name:var(--font-display)] text-lg text-brand-strong shadow-[0_3px_0_var(--color-brand-line)] active:translate-y-0.5"
        >
          출발 ▶
        </button>
      </section>

      <div className="flex min-w-0 flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-2">
        {/* 영역 탭 */}
        <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="영역">
          {areas.map((id) => {
            return (
              <button
                key={id}
                id={`area-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={area === id}
                aria-controls="area-panel"
                // 고른 탭만 Tab 키로 들어오고, 탭끼리는 화살표 키로 옮긴다
                tabIndex={area === id ? 0 : -1}
                onClick={() => pick({ area: id, topicId: undefined })}
                onKeyDown={(event) => {
                  const next = rovingIndex(event.key, areas.indexOf(id), areas.length);
                  if (next === null) return;
                  event.preventDefault();
                  pick({ area: areas[next], topicId: undefined });
                  document.getElementById(`area-tab-${areas[next]}`)?.focus();
                }}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ${
                  area === id ? "bg-ink text-white" : "bg-white/80 text-ink/70"
                }`}
              >
                {AREA_TAB_LABEL[id]}
              </button>
            );
          })}
        </div>

        <div role="tabpanel" id="area-panel" aria-labelledby={`area-tab-${area}`}>
          <AdventureMap
            nodes={nodes}
            selectedId={selected.topic.id}
            onSelect={selectTopic}
            variant={secondary ? "tree" : "map"}
            companion={growth && !secondary ? <Kongi size={46} equipped={growth.equipped} mood="cheer" /> : null}
          />
        </div>
      </div>

      {/* 고른 정거장: 설정하고 시작 */}
      <section ref={panelRef} className="card-panel scroll-mb-24 lg:sticky lg:top-4 lg:col-start-2 lg:row-start-3" aria-label={`${selected.topic.name} 설정`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl text-ink">{selected.topic.name}</h2>
            <p className="mt-0.5 text-sm text-ink/70">{selected.topic.description}</p>
          </div>
          <StarRow stars={selected.stars} className="shrink-0 text-xl" />
        </div>
        <p className="mt-2 text-sm font-bold text-ink/70">
          {selected.progress.total === 0
            ? `아직 안 풀어 본 ${secondary ? "단원" : "정거장"}이에요.`
            : `${gradeLabel(grade)} 정답률 ${selected.progress.percent}% · ${selected.progress.sessions}번 풀었어요`}
        </p>
        {prereqs.length > 0 && (
          <p className="mt-1 text-sm text-ink/70">
            먼저 해 두면 좋아요:{" "}
            {prereqs.map((t, i) => (
              <span key={t.id}>
                {i > 0 && ", "}
                <b className="text-ink">{t.name}</b>
                {starsById.has(t.id) && <StarRow stars={starsById.get(t.id)!} className="ml-1 text-xs" />}
              </span>
            ))}
          </p>
        )}

        <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-surface p-1" role="group" aria-label="난이도">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => pick({ difficulty: d.id })}
              aria-pressed={difficulty === d.id}
              className={`rounded-xl py-2 text-sm font-bold ${
                difficulty === d.id ? "bg-white text-ink shadow-[0_2px_0_var(--color-surface-line)]" : "text-ink/70"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5" role="group" aria-label="문제 수">
            {COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => pick({ problemCount: n })}
                aria-pressed={problemCount === n}
                className={`rounded-full px-3 py-1.5 text-sm font-bold ${
                  problemCount === n ? "bg-ink text-white" : "bg-white text-ink/70 ring-2 ring-surface-line"
                }`}
              >
                {n}문제
              </button>
            ))}
          </div>
          <label className="ml-auto flex items-center gap-2 text-sm font-bold text-ink/80">
            <input
              type="checkbox"
              checked={timed}
              onChange={(e) => pick({ timed: e.target.checked })}
              className="h-4 w-4 accent-brand"
            />
            제한 시간 {timeLimitLabel(timeLimitSeconds(grade, difficulty, problemCount))}
          </label>
        </div>

        <button
          type="button"
          onClick={() => startQuiz(selected.topic.id)}
          disabled={selected.locked}
          className="btn-primary mt-4 w-full text-lg"
        >
          {selected.locked
            ? `🔒 ${selected.lockedBy.map((t) => t.name).join(", ")}에서 별 2개를 받으면 열려요`
            : `${selected.topic.name} 시작하기`}
        </button>
      </section>
    </div>
  );
}
