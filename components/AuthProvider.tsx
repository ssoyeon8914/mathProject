"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { UserProfile } from "@/types/user";
import { useHydrated } from "@/lib/use-hydrated";
import {
  continueAsGuest,
  ensureCurrentUser,
  getRecentProfiles,
  loginWithName,
  setCurrentUser,
  touchCurrentUser,
} from "@/lib/auth";
import { migrateLegacyStorageIfNeeded } from "@/lib/storage";

type AuthContextValue = {
  user: UserProfile | null;
  ready: boolean;
  recentProfiles: UserProfile[];
  refresh: () => void;
  signInWithName: (name: string) => { ok: boolean; error?: string };
  switchToGuest: () => UserProfile;
  selectProfile: (profile: UserProfile) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const ready = useHydrated();
  // 저장소를 바꾼 뒤 다시 읽게 하는 카운터
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const { user, recentProfiles } = useMemo(() => {
    void version;
    if (!ready) return { user: null, recentProfiles: [] as UserProfile[] };
    migrateLegacyStorageIfNeeded();
    return { user: ensureCurrentUser(), recentProfiles: getRecentProfiles() };
  }, [ready, version]);

  // 접속 시각 갱신은 화면에 바로 쓰이지 않으므로 렌더링 밖에서 한 번만 한다.
  useEffect(() => {
    if (ready) touchCurrentUser();
  }, [ready]);

  const signInWithName = useCallback(
    (name: string) => {
      const result = loginWithName(name);
      if (result.ok) bump();
      return { ok: result.ok, error: result.error };
    },
    [bump],
  );

  const switchToGuest = useCallback(() => {
    const guest = continueAsGuest();
    bump();
    return guest;
  }, [bump]);

  const selectProfile = useCallback(
    (profile: UserProfile) => {
      setCurrentUser(profile);
      bump();
    },
    [bump],
  );

  const refresh = bump;

  const value = useMemo(
    () => ({
      user,
      ready,
      recentProfiles,
      refresh,
      signInWithName,
      switchToGuest,
      selectProfile,
    }),
    [user, ready, recentProfiles, refresh, signInWithName, switchToGuest, selectProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
