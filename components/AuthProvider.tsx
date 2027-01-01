"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { UserProfile } from "@/types/user";
import type { Grade } from "@/types/problem";
import { useHydrated } from "@/lib/use-hydrated";
import { setCurrentUser } from "@/lib/auth";
import { migrateLegacyStorageIfNeeded } from "@/lib/storage";
import {
  addChild as addChildTo,
  getCurrentChildId,
  loadMe,
  profileIdOf,
  removeChild as removeChildFrom,
  setCurrentChildId,
  toProfile,
  updateChild as updateChildIn,
  type Account,
  type AccountMode,
  type Child,
  type Me,
  type Result,
} from "@/lib/account";

export type ChildView = Child & { profileId: string };

type AuthContextValue = {
  /** 계정·아이 목록을 불러왔는지 */
  ready: boolean;
  /** 지금 고른 아이(기록 저장·기본 학년의 기준). 아이가 한 명도 없으면 null */
  user: UserProfile | null;
  mode: AccountMode;
  account: Account | null;
  profiles: ChildView[];
  selectChild: (id: string) => void;
  addChild: (name: string, grade: Grade) => Promise<Result>;
  updateChild: (id: string, patch: Partial<Pick<Child, "name" | "grade">>) => Promise<Result>;
  removeChild: (id: string) => Promise<Result>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const [me, setMe] = useState<Me | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const apply = useCallback((next: Me) => {
    setMe(next);
    const saved = getCurrentChildId();
    const child = next.children.find((c) => c.id === saved) ?? next.children[0] ?? null;
    setCurrentId(child?.id ?? null);
    if (child) {
      setCurrentChildId(child.id);
      // 기존 기록 저장 코드(lib/storage)가 쓰는 "현재 사용자" 자리에 고른 아이를 넣는다
      setCurrentUser(toProfile(child, next.mode));
    }
  }, []);

  const reload = useCallback(async () => {
    const outcome = await loadMe();
    if ("redirect" in outcome) {
      window.location.assign(outcome.redirect); // 로그인·비밀번호 변경 화면으로
      return;
    }
    apply(outcome);
  }, [apply]);

  useEffect(() => {
    if (!hydrated) return;
    migrateLegacyStorageIfNeeded();
    let cancelled = false;
    void loadMe().then((outcome) => {
      if (cancelled) return;
      if ("redirect" in outcome) window.location.assign(outcome.redirect); // 로그인·비밀번호 변경 화면으로
      else apply(outcome);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, apply]);

  const selectChild = useCallback(
    (id: string) => {
      const child = me?.children.find((c) => c.id === id);
      if (!me || !child) return;
      setCurrentId(id);
      setCurrentChildId(id);
      setCurrentUser(toProfile(child, me.mode));
    },
    [me],
  );

  const addChild = useCallback(
    async (name: string, grade: Grade) => {
      if (!me) return { ok: false as const, error: "잠시 뒤에 다시 해 보세요." };
      const r = await addChildTo(me.mode, name, grade);
      if (r.ok) {
        // 처음 추가한 아이는 바로 고른다
        if (r.child && me.children.length === 0) setCurrentChildId(r.child.id);
        await reload();
      }
      return r.ok ? { ok: true as const } : r;
    },
    [me, reload],
  );

  const updateChild = useCallback(
    async (id: string, patch: Partial<Pick<Child, "name" | "grade">>) => {
      if (!me) return { ok: false as const, error: "잠시 뒤에 다시 해 보세요." };
      const r = await updateChildIn(me.mode, id, patch);
      if (r.ok) await reload();
      return r;
    },
    [me, reload],
  );

  const removeChild = useCallback(
    async (id: string) => {
      const child = me?.children.find((c) => c.id === id);
      if (!me || !child) return { ok: false as const, error: "없는 프로필이에요." };
      const r = await removeChildFrom(me.mode, child);
      if (r.ok) await reload();
      return r;
    },
    [me, reload],
  );

  const value = useMemo<AuthContextValue>(() => {
    const mode = me?.mode ?? "local";
    const profiles = (me?.children ?? []).map((c) => ({ ...c, profileId: profileIdOf(c, mode) }));
    const current = me?.children.find((c) => c.id === currentId) ?? null;
    return {
      ready: hydrated && me !== null,
      user: current ? toProfile(current, mode) : null,
      mode,
      account: me?.account ?? null,
      profiles,
      selectChild,
      addChild,
      updateChild,
      removeChild,
    };
  }, [hydrated, me, currentId, selectChild, addChild, updateChild, removeChild]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
