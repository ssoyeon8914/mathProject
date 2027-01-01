"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth, type ChildView } from "@/components/AuthProvider";
import { InstallApp } from "@/components/InstallApp";
import { forgetAccount, importLegacy, legacyProfiles } from "@/lib/account";
import { requestSync, useSyncStatus, type SyncStatus } from "@/lib/sync";
import { GRADES, gradeLabel } from "@/lib/curriculum/topics";
import { josa } from "@/lib/problems/utils";
import type { Grade } from "@/types/problem";

/** 학년 고르기 (1~6학년, 중1·중2 …) */
function GradePicker({ value, onChange, label }: { value: Grade; onChange: (g: Grade) => void; label: string }) {
  return (
    <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label={label}>
      {GRADES.map((g) => (
        <button
          key={g}
          type="button"
          role="radio"
          aria-checked={value === g}
          onClick={() => onChange(g)}
          className={`rounded-xl py-2 text-sm font-bold ${
            value === g ? "bg-ink text-white" : "bg-white text-ink shadow-[0_2px_0_var(--color-surface-line)]"
          }`}
        >
          {gradeLabel(g)}
        </button>
      ))}
    </div>
  );
}

const SYNC_TEXT: Record<SyncStatus["state"], string> = {
  idle: "기록 동기화를 준비하고 있어요.",
  syncing: "기록을 동기화하고 있어요…",
  ok: "기록이 동기화됐어요.",
  offline: "인터넷이 연결되면 기록을 동기화해요.",
  error: "동기화하지 못했어요. 기록은 이 기기에 있고, 나중에 다시 해 볼게요.",
  login: "동기화하려면 다시 로그인해 주세요.",
  off: "동기화가 아직 설정되지 않아 기록을 이 기기에만 저장해요.",
};

/** 기기 간 동기화 상태와 "지금 동기화" */
function SyncRow() {
  const { state, at } = useSyncStatus();
  return (
    <div className="flex items-center justify-between gap-2 rounded-2xl bg-surface p-3">
      <p className="text-sm text-ink" role="status">
        {SYNC_TEXT[state]}
        {at && <span className="text-ink/70"> 마지막 {new Date(at).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" })}</span>}
      </p>
      {state === "login" ? (
        <a href="/_auth/login" className="btn-secondary shrink-0 px-3 py-1.5 text-sm">로그인</a>
      ) : (
        <button
          type="button"
          disabled={state === "syncing"}
          onClick={requestSync}
          className="btn-secondary shrink-0 px-3 py-1.5 text-sm"
        >
          지금 동기화
        </button>
      )}
    </div>
  );
}

/** 아이 한 명: 고르기·이름과 기본 학년 바꾸기·지우기 */
function ChildRow({ child, current }: { child: ChildView; current: boolean }) {
  const { selectChild, updateChild, removeChild } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(child.name);
  const [grade, setGrade] = useState<Grade>(child.grade);
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const r = await updateChild(child.id, { name, grade });
    if (r.ok) setEditing(false);
    else setError(r.error);
  }

  async function remove() {
    // 지우면 되돌릴 수 없으므로 이름을 넣어 한 번 더 묻는다
    if (!window.confirm(`${child.name} 프로필과 기록(성적·오답 노트·간식)을 지울까요? 같은 계정을 쓰는 다른 기기에서도 지워지고, 되돌릴 수 없어요.`)) return;
    const r = await removeChild(child.id);
    if (!r.ok) setError(r.error);
  }

  if (editing) {
    return (
      <li className="rounded-2xl bg-surface p-3">
        <form onSubmit={save} className="flex flex-col gap-3" aria-label={`${child.name} 고치기`}>
          <label className="text-sm font-bold text-ink">
            이름
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={12}
              className="mt-1 w-full rounded-xl border-2 border-surface-line bg-white px-3 py-2 text-base"
            />
          </label>
          <GradePicker value={grade} onChange={setGrade} label={`${child.name} 기본 학년`} />
          {error && <p className="text-sm font-bold text-oops" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1 py-2">저장</button>
            <button type="button" onClick={() => setEditing(false)} className="btn-secondary flex-1 py-2">취소</button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`flex items-center gap-3 rounded-2xl p-3 ${current ? "bg-brand-soft ring-2 ring-brand" : "bg-surface"}`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand font-[family-name:var(--font-display)] text-lg text-white">
        {child.name.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">{child.name}</p>
        <p className="text-sm text-ink/70">
          기본 학년 {gradeLabel(child.grade)}
          {current && " · 지금 쓰는 중"}
        </p>
        {error && <p className="text-sm font-bold text-oops" role="alert">{error}</p>}
      </div>
      <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
        {!current && (
          <button type="button" onClick={() => selectChild(child.id)} className="btn-primary px-3 py-1.5 text-sm">
            이 아이로
          </button>
        )}
        <button type="button" onClick={() => setEditing(true)} className="btn-secondary px-3 py-1.5 text-sm" aria-label={`${child.name} 고치기`}>
          고치기
        </button>
        <button type="button" onClick={remove} className="px-2 py-1 text-sm font-bold text-ink/70 underline" aria-label={`${child.name} 지우기`}>
          지우기
        </button>
      </div>
    </li>
  );
}

export function ProfileClient() {
  const { ready, user, mode, account, profiles, addChild } = useAuth();
  const sync = useSyncStatus();
  const [name, setName] = useState("");
  const [grade, setGrade] = useState<Grade>(user?.grade ?? 2);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [imported, setImported] = useState(0);

  // 예전 버전(게스트·이름 프로필)으로 이 기기에 남은 기록
  const legacy = useMemo(() => {
    void imported;
    return ready ? legacyProfiles(profiles.map((p) => p.profileId)) : [];
  }, [ready, profiles, imported]);

  async function add(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const r = await addChild(name, grade);
    if (!r.ok) return setError(r.error);
    setMessage(`${josa(name.trim(), "을/를")} ${josa(gradeLabel(grade), "으로/로")} 추가했어요.`);
    setName("");
  }

  if (!ready) return <p className="py-16 text-center text-sm text-ink/70">불러오는 중…</p>;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-8 md:max-w-2xl lg:grid lg:max-w-5xl lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:items-start">
      {/* 로그인 계정 */}
      <section className="card-panel flex flex-col gap-2" aria-label="로그인 계정">
        <h1 className="section-title">로그인 계정</h1>
        {mode === "local" ? (
          <p className="text-sm text-ink/70">
            개발용 기기 저장 모드예요. 배포한 사이트에서는 관리자에게 받은 계정으로 로그인해서 써요.
          </p>
        ) : (
          <>
            <p className="text-sm text-ink">
              <b>{account?.id}</b> 계정으로 로그인했어요.
            </p>
            {mode === "offline" && sync.state !== "ok" && <p className="text-sm font-bold text-oops">인터넷이 연결되지 않아 마지막으로 확인한 계정으로 쓰고 있어요.</p>}
            <SyncRow />
            {account?.admin ? (
              <Link href="/admin" className="btn-secondary justify-between px-3 py-2 text-sm">
                사용자 관리 <span aria-hidden>›</span>
              </Link>
            ) : (
              <p className="text-sm text-ink/70">비밀번호를 바꾸거나 계정을 추가하려면 관리자에게 말해 주세요.</p>
            )}
            <a href="/_auth/logout" onClick={forgetAccount} className="btn-secondary self-start px-3 py-1.5 text-sm">
              로그아웃
            </a>
          </>
        )}
      </section>

      {/* 아이 프로필 */}
      <section className="card-panel flex flex-col gap-3 lg:col-start-2 lg:row-span-3 lg:row-start-1" aria-label="아이 프로필">
        <h2 className="section-title">아이 프로필</h2>
        <p className="text-sm text-ink/70">
          아이마다 기본 학년을 정하면 홈·진도·화면 색이 그 학년으로 시작해요. 같은 계정으로 로그인한 기기끼리 아이 프로필과 기록이 이어져요.
        </p>
        {profiles.length === 0 ? (
          <p className="rounded-2xl bg-surface p-3 text-sm font-bold text-ink">아직 아이 프로필이 없어요. 아래에서 추가해 주세요.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {profiles.map((child) => (
              <ChildRow key={`${child.id}-${child.name}-${child.grade}`} child={child} current={user?.id === child.profileId} />
            ))}
          </ul>
        )}

        <form onSubmit={add} className="mt-2 flex flex-col gap-3 rounded-2xl border-2 border-dashed border-surface-line p-3" aria-label="아이 추가">
          <h3 className="text-base font-bold text-ink">아이 추가</h3>
          <label className="text-sm font-bold text-ink">
            이름
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 민수"
              maxLength={12}
              className="mt-1 w-full rounded-xl border-2 border-surface-line bg-white px-3 py-2 text-base"
            />
          </label>
          <div>
            <p className="mb-1 text-sm font-bold text-ink">기본 학년</p>
            <GradePicker value={grade} onChange={setGrade} label="새 아이 기본 학년" />
          </div>
          {error && <p className="text-sm font-bold text-oops" role="alert">{error}</p>}
          {message && <p className="text-sm font-bold text-mint-strong" role="status">{message}</p>}
          <button type="submit" className="btn-primary">
            추가하기
          </button>
        </form>
      </section>

      {/* 예전 기록 가져오기 */}
      {legacy.length > 0 && user && (
        <section className="card-panel flex flex-col gap-2" aria-label="이 기기의 예전 기록">
          <h2 className="section-title">이 기기의 예전 기록</h2>
          <p className="text-sm text-ink/70">
            로그인 전에 쓰던 프로필의 기록이 남아 있어요. 지금 고른 아이(<b className="text-ink">{user.displayName}</b>)에게 옮길 수 있어요.
          </p>
          <ul className="flex flex-col gap-2">
            {legacy.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 rounded-2xl bg-surface p-3">
                <span className="text-sm text-ink">
                  <b>{l.label}</b> <span className="text-ink/70">· 성적 {l.sets}세트</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    importLegacy(l.id, user.id);
                    setImported((n) => n + 1);
                    setMessage(`${l.label}의 기록을 ${user.displayName}에게 옮겼어요.`);
                  }}
                  className="btn-secondary px-3 py-1.5 text-sm"
                >
                  옮기기
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <InstallApp variant="card" />
    </div>
  );
}
