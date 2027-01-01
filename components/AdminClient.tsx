"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

type AccountRow = {
  id: string;
  name: string;
  role: "parent" | "admin";
  status: "active" | "suspended";
  must_change: number;
  temp_expires: number | null;
  created_at: number;
  last_login_at: number | null;
  locked_until: number | null;
  children: number;
};

const date = (t: number | null) => (t ? new Date(t * 1000).toLocaleDateString("ko-KR") : "—");

async function call(path: string, method = "GET", body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    credentials: "same-origin",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.error || "처리하지 못했어요.");
  return data;
}

/** 관리자: 보호자 계정 발급·초기 비밀번호 재발급·정지·삭제 */
export function AdminClient() {
  const { ready, mode, account } = useAuth();
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  // 초기 비밀번호는 한 번만 보여 준다
  const [issued, setIssued] = useState<{ id: string; password: string; expiresAt: number } | null>(null);
  const [form, setForm] = useState({ id: "", name: "", role: "parent" });

  const load = useCallback(async () => {
    try {
      setAccounts((await call("/_api/admin/accounts")).accounts);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (!(ready && mode === "server" && account?.role === "admin")) return;
    let cancelled = false;
    call("/_api/admin/accounts")
      .then((data) => !cancelled && setAccounts(data.accounts))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [ready, mode, account]);

  async function run(action: () => Promise<{ id?: string; tempPassword?: string; expiresAt?: number } | void>) {
    setError(null);
    try {
      const r = await action();
      if (r && r.tempPassword && r.id) setIssued({ id: r.id, password: r.tempPassword, expiresAt: r.expiresAt ?? 0 });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      const r = await call("/_api/admin/accounts", "POST", form);
      setForm({ id: "", name: "", role: "parent" });
      return r;
    });
  }

  if (!ready) return <p className="py-16 text-center text-sm text-ink/70">불러오는 중…</p>;
  if (mode !== "server" || account?.role !== "admin") {
    return <p className="py-16 text-center text-sm text-ink/70">배포한 사이트에서 관리자 계정으로 로그인하면 쓸 수 있어요.</p>;
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pt-4 pb-8">
      <section className="card-panel flex flex-col gap-3">
        <h1 className="section-title">보호자 계정 발급</h1>
        <p className="text-sm text-ink/70">
          초기 비밀번호는 한 번만 보여요(7일 유효). 아이디와 비밀번호는 서로 다른 방법으로 전달하세요. 처음 로그인하면 비밀번호를 바꿔야 해요.
        </p>
        <form onSubmit={create} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]" aria-label="계정 발급">
          <input
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
            placeholder="아이디 (영문 소문자·숫자)"
            aria-label="아이디"
            autoCapitalize="off"
            spellCheck={false}
            className="rounded-xl border-2 border-surface-line px-3 py-2"
          />
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="보호자 이름"
            aria-label="보호자 이름"
            className="rounded-xl border-2 border-surface-line px-3 py-2"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            aria-label="권한"
            className="rounded-xl border-2 border-surface-line px-2 py-2"
          >
            <option value="parent">보호자</option>
            <option value="admin">관리자</option>
          </select>
          <button type="submit" className="btn-primary px-4 py-2">발급</button>
        </form>
        {issued && (
          <div className="rounded-2xl bg-mint-soft p-3 text-sm text-ink" role="status">
            <b>{issued.id}</b> 초기 비밀번호: <code className="rounded bg-white px-2 py-0.5 text-base font-bold">{issued.password}</code>
            <span className="text-ink/70"> ({date(issued.expiresAt)}까지)</span>
            <button type="button" onClick={() => setIssued(null)} className="ml-2 font-bold underline">닫기</button>
          </div>
        )}
        {error && <p className="text-sm font-bold text-oops" role="alert">{error}</p>}
      </section>

      <section className="card-panel">
        <h2 className="section-title">계정 목록</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-ink/70">
              <tr>
                <th className="py-2 pr-2">아이디</th>
                <th className="py-2 pr-2">이름</th>
                <th className="py-2 pr-2">상태</th>
                <th className="py-2 pr-2">아이</th>
                <th className="py-2 pr-2">마지막 로그인</th>
                <th className="py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="border-t border-surface-line align-top">
                  <td className="py-2 pr-2 font-bold">
                    {a.id}
                    {a.role === "admin" && <span className="ml-1 rounded bg-ink px-1 text-xs text-white">관리자</span>}
                  </td>
                  <td className="py-2 pr-2">{a.name}</td>
                  <td className="py-2 pr-2">
                    {a.status === "suspended" ? "정지" : a.must_change ? "첫 로그인 전" : "사용 중"}
                  </td>
                  <td className="py-2 pr-2">{a.children}명</td>
                  <td className="py-2 pr-2">{date(a.last_login_at)}</td>
                  <td className="py-2">
                    {a.id === account.id ? (
                      <span className="text-ink/70">나</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        <button type="button" className="btn-secondary px-2 py-1 text-xs" onClick={() => run(() => call(`/_api/admin/accounts/${a.id}/reset`, "POST"))}>
                          비밀번호 재발급
                        </button>
                        <button
                          type="button"
                          className="btn-secondary px-2 py-1 text-xs"
                          onClick={() => run(() => call(`/_api/admin/accounts/${a.id}/status`, "POST", { status: a.status === "active" ? "suspended" : "active" }))}
                        >
                          {a.status === "active" ? "정지" : "다시 쓰기"}
                        </button>
                        <button
                          type="button"
                          className="px-2 py-1 text-xs font-bold text-oops underline"
                          onClick={() => {
                            if (window.confirm(`${a.id} 계정과 아이 프로필 ${a.children}명을 지울까요? 되돌릴 수 없어요.`)) {
                              void run(() => call(`/_api/admin/accounts/${a.id}`, "DELETE"));
                            }
                          }}
                        >
                          삭제
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {accounts.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-ink/70">아직 발급한 계정이 없어요.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
