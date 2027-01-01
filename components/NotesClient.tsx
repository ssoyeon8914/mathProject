"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { ProblemVisual, needsPicture } from "@/components/ProblemVisual";
import { getTopicById } from "@/lib/curriculum/topics";
import { saveQuizConfig, saveQuizProblems } from "@/lib/quiz-state";
import {
  getWrongNotes,
  removeWrongNote,
} from "@/lib/storage";
import { displayUserAnswer } from "@/lib/problems/utils";
import type { WrongNoteItem } from "@/types/problem";

export function NotesClient() {
  const router = useRouter();
  const { user, ready } = useAuth();
  // 삭제 후 저장소를 다시 읽게 하는 카운터
  const [version, setVersion] = useState(0);
  const notes = useMemo<WrongNoteItem[]>(() => {
    void version;
    return ready && user ? getWrongNotes() : [];
  }, [ready, user, version]);

  function refresh() {
    setVersion((v) => v + 1);
  }

  function retryAll() {
    if (notes.length === 0) return;
    saveQuizProblems([]);
    saveQuizConfig({
      topicId: notes[0].topicId,
      grade: 1,
      difficulty: "easy",
      problemCount: notes.length,
      timed: false,
      mode: "wrong-notes",
      wrongNoteIds: notes.map((n) => n.id),
    });
    router.push("/quiz");
  }

  function retryOne(note: WrongNoteItem) {
    saveQuizProblems([]);
    saveQuizConfig({
      topicId: note.topicId,
      grade: 1,
      difficulty: "easy",
      problemCount: 1,
      timed: false,
      mode: "wrong-notes",
      wrongNoteIds: [note.id],
    });
    router.push("/quiz");
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col lg:max-w-5xl gap-6 px-4 py-8">
      <section className="card-panel">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold text-ink">
          오답 노트
        </h1>
        <p className="mt-2 text-sm text-ink/70">
          틀렸던 문제를 모아 두었어요. 다시 풀면 노트에서 사라져요.
        </p>
        {notes.length > 0 && (
          <button type="button" onClick={retryAll} className="btn-primary mt-4">
            오답 {notes.length}문제 다시 풀기
          </button>
        )}
      </section>

      {!ready ? (
        <p className="py-12 text-center text-sm text-ink/70">불러오는 중…</p>
      ) : notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-brand-line bg-white/60 px-6 py-12 text-center text-ink/70">
          아직 오답이 없어요. 연습을 시작해 볼까요?
        </div>
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => {
            const topic = getTopicById(note.topicId);
            return (
              <li key={note.id} className="card-panel">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-brand-strong">
                      {topic?.name ?? note.topicId}
                    </p>
                    <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold whitespace-pre-line text-ink">
                      {note.prompt}
                    </p>
                    {note.visual && needsPicture(note.visual) && (
                      <div className="mt-2 max-w-xs">
                        <ProblemVisual visual={note.visual} />
                      </div>
                    )}
                    <p className="mt-2 text-sm text-ink/80">
                      그때 답: {displayUserAnswer(note.userAnswer, note.inputType)} · 정답: {note.displayAnswer}
                    </p>
                    <p className="mt-1 text-sm text-brand-strong/70">{note.explanation}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => retryOne(note)}
                      className="btn-primary px-4 py-2 text-sm"
                    >
                      다시 풀기
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeWrongNote(note.id);
                        refresh();
                      }}
                      className="btn-secondary px-4 py-2 text-sm"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
