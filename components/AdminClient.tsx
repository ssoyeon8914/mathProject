"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

type ManagedUser = { id: string; admin: boolean; note?: string; createdAt?: string; lastLogin?: string | null };
type Issued = { id: string; password: string; reset: boolean };

/** 사용자 관리 API. 실패하면 보여 줄 문장을 담아 던진다 */
async function api<T>(body?: { action: "add" | "reset" | "remove"; id: string; note?: string }): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/_api/users", {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body && JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new Error("인터넷에 연결되지 않았어요.");
  }
  if (res.status === 401) throw new Error("다시 로그인해 주세요.");
  const data = await res.json().catch(() => null);
  if (!data?.ok) throw new Error(data?.error ?? `요청이 실패했어요 (${res.status})`);
  return data as T;
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : "요청이 실패했어요.");
const day = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });

/** 새 비밀번호: 여기서 한 번만 보여 준다 */
function IssuedPassword({ issued, onClose }: { issued: Issued; onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(done);
    } catch {
      setCopied("복사가 안 돼요. 글자를 길게 눌러 복사해 주세요.");
    }
  }
  const message = [
    `수학탐험 ${issued.reset ? "비밀번호를 새로 드려요" : "계정이 만들어졌어요"}.`,
    `주소: ${location.origin}`,
    `아이디: ${issued.id}`,
    `임시 비밀번호: ${issued.password}`,
    "(아이폰 Safari: 공유 → 홈 화면에 추가 / 안드로이드 Chrome: ⋮ → 앱 설치)",
  ].join("\n");
  return (
    <section className="card-panel flex flex-col gap-2 ring-2 ring-brand" aria-label="임시 비밀번호">
      <h2 className="section-title" role="status">
        {issued.id} {issued.reset ? "비밀번호를 재발급했어요" : "계정을 만들었어요"}
      </h2>
      <p className="rounded-xl bg-surface px-3 py-2 font-mono text-lg font-bold break-all text-ink select-all">{issued.password}</p>
      <p className="text-xs text-ink/70">닫으면 다시 볼 수 없어요. 아이디와 비밀번호는 서로 다른 방법으로 보내는 게 안전해요.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => copy(message, "주소·아이디·비밀번호를 복사했어요.")} className="btn-primary px-3! py-1.5! text-sm">
          전달 문구 복사
        </button>
        <button type="button" onClick={() => copy(issued.password, "비밀번호를 복사했어요.")} className="btn-secondary px-3! py-1.5! text-sm">
          비밀번호만 복사
        </button>
        <button type="button" onClick={onClose} className="btn-secondary px-3! py-1.5! text-sm">
          닫기
        </button>
      </div>
      {copied && <p className="text-sm font-bold text-mint-strong" role="status">{copied}</p>}
    </section>
  );
}

function UserManager() {
  const [users, setUsers] = useState<ManagedUser[] | null>(null);
  const [max, setMax] = useState(0);
  const [id, setId] = useState("");
  const [note, setNote] = useState("");
  const [issued, setIssued] = useState<Issued | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      api<{ users: ManagedUser[]; max: number }>().then(
        (r) => {
          setUsers(r.users);
          setMax(r.max);
          setError(null);
        },
        (e) => setError(messageOf(e)),
      ),
    [],
  );
  useEffect(() => void load(), [load]);

  /** 바꾼 결과는 화면 목록에 바로 반영한다(KV 목록은 1분쯤 늦게 바뀔 수 있어 다시 읽지 않는다) */
  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  function add(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const r = await api<{ user: ManagedUser; password: string }>({ action: "add", id, note });
      setUsers((list) => [...(list ?? []), r.user]);
      setIssued({ id: r.user.id, password: r.password, reset: false });
      setId("");
      setNote("");
    });
  }

  function reset(user: ManagedUser) {
    if (!window.confirm(`${user.id} 비밀번호를 재발급할까요? 지금 비밀번호는 못 쓰고, 그 계정은 모든 기기에서 로그아웃돼요.`)) return;
    void run(async () => {
      const r = await api<{ password: string }>({ action: "reset", id: user.id });
      setIssued({ id: user.id, password: r.password, reset: true });
    });
  }

  function remove(user: ManagedUser) {
    if (!window.confirm(`${user.id} 계정을 삭제할까요? 더는 로그인할 수 없어요. 학습 기록은 남아서 같은 아이디로 다시 추가하면 이어져요.`)) return;
    void run(async () => {
      await api({ action: "remove", id: user.id });
      setUsers((list) => (list ?? []).filter((u) => u.id !== user.id));
      setIssued((i) => (i?.id === user.id ? null : i));
    });
  }

  const errorText = error && <p className="text-sm font-bold text-oops" role="alert">{error}</p>;
  if (!users) {
    return (
      <section className="card-panel flex flex-col items-start gap-2">
        {errorText || <p className="text-sm text-ink/70">불러오는 중…</p>}
        {error && (
          <button type="button" onClick={() => void load()} className="btn-secondary px-3! py-1.5! text-sm">
            다시 불러오기
          </button>
        )}
      </section>
    );
  }

  const input = "mt-1 w-full rounded-xl border-2 border-surface-line bg-white px-3 py-1.5 text-base";
  return (
    <>
      {issued && <IssuedPassword key={issued.password} issued={issued} onClose={() => setIssued(null)} />}

      <section className="card-panel" aria-label="새 사용자">
        <form onSubmit={add} className="flex flex-col gap-3">
          <h2 className="section-title">새 사용자</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold text-ink">
              아이디
              <input
                value={id}
                onChange={(e) => setId(e.target.value)}
                required
                maxLength={32}
                placeholder="예: minsu"
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
                className={input}
              />
            </label>
            <label className="text-sm font-bold text-ink">
              메모
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={30} placeholder="예: 민수네" autoComplete="off" className={input} />
            </label>
          </div>
          <p className="text-xs text-ink/70">영문 소문자·숫자·._- 3~32자. 만들면 임시 비밀번호가 한 번 나오고 바로 로그인할 수 있어요.</p>
          {errorText}
          <button type="submit" disabled={busy} className="btn-primary py-2! text-sm">
            사용자 추가
          </button>
        </form>
      </section>

      <section className="card-panel flex flex-col gap-2" aria-label="사용자 목록">
        <h2 className="section-title">
          사용자 {users.length}명 <span className="text-sm text-ink/70">/ 최대 {max}명</span>
        </h2>
        <ul className="flex flex-col gap-2">
          {users.map((u) => (
            <li key={u.id} className="flex items-center gap-2 rounded-2xl bg-surface p-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold break-all text-ink">{u.id}</p>
                <p className="text-xs text-ink/70">
                  {u.admin
                    ? "관리자 · 터미널에서만 바꿀 수 있어요"
                    : [u.note, u.createdAt && `${day(u.createdAt)} 추가`, u.lastLogin ? `최근 로그인 ${day(u.lastLogin)}` : "아직 로그인 안 함"]
                        .filter(Boolean)
                        .join(" · ")}
                </p>
              </div>
              {!u.admin && (
                <div className="flex shrink-0 gap-1">
                  <button type="button" disabled={busy} onClick={() => reset(u)} aria-label={`${u.id} 비밀번호 재발급`} className="btn-secondary px-2.5! py-1! text-xs">
                    재발급
                  </button>
                  <button type="button" disabled={busy} onClick={() => remove(u)} aria-label={`${u.id} 삭제`} className="px-2 py-1 text-xs font-bold text-ink/70 underline">
                    삭제
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink/70">재발급하거나 삭제하면 1분쯤 안에 그 사람의 기존 로그인이 풀려요. 학습 기록은 남아요.</p>
      </section>
    </>
  );
}

/** 사용자 관리 — 관리자만. 화면은 숨기기만 하고, 실제 권한은 서버(server/accounts.js)가 확인한다 */
export function AdminClient() {
  const { ready, mode, account } = useAuth();
  if (!ready) return <p className="py-16 text-center text-sm text-ink/70">불러오는 중…</p>;
  const blocked =
    mode === "local"
      ? "개발용 기기 저장 모드에서는 쓸 수 없어요. npm run dev:pages로 확인해 주세요."
      : !account?.admin
        ? "관리자만 볼 수 있어요."
        : mode === "offline"
          ? "인터넷이 연결되어야 쓸 수 있어요."
          : null;
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-8">
      <div className="flex items-center justify-between">
        <h1 className="section-title">사용자 관리</h1>
        <Link href="/profile" className="text-sm font-bold text-ink/70 underline">
          프로필로
        </Link>
      </div>
      {blocked ? <p className="card-panel text-sm text-ink">{blocked}</p> : <UserManager />}
    </div>
  );
}
