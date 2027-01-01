import type { UserMode, UserProfile } from "@/types/user";
import { DISPLAY_NAME_MAX, DISPLAY_NAME_MIN } from "@/types/user";

const CURRENT_USER_KEY = "math-kids:current-user";
const USERS_KEY = "math-kids:users";

function canUseStorage(): boolean {
  // 저장이 막힌 브라우저에서는 localStorage에 접근만 해도 예외가 난다.
  try {
    return typeof window !== "undefined" && typeof localStorage !== "undefined";
  } catch {
    return false;
  }
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 꽉 찼거나 저장이 막힌 경우: 기록은 못 남겨도 화면은 계속 동작하게 둔다.
  }
}

/** Short random token for local ids */
export function createLocalToken(length = 6): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function createUserId(mode: UserMode): string {
  return `${mode}-${createLocalToken(8)}`;
}

export function validateDisplayName(raw: string): {
  ok: boolean;
  value: string;
  error?: string;
} {
  const value = raw.trim().replace(/\s+/g, " ");
  if (value.length < DISPLAY_NAME_MIN) {
    return { ok: false, value, error: "이름을 입력해 주세요." };
  }
  if (value.length > DISPLAY_NAME_MAX) {
    return {
      ok: false,
      value,
      error: `이름은 ${DISPLAY_NAME_MAX}자까지 쓸 수 있어요.`,
    };
  }
  return { ok: true, value };
}

function listUsers(): UserProfile[] {
  return readJson<UserProfile[]>(USERS_KEY, []);
}

function saveUsers(users: UserProfile[]): void {
  writeJson(USERS_KEY, users);
}

function upsertUser(profile: UserProfile): void {
  const users = listUsers();
  const index = users.findIndex((u) => u.id === profile.id);
  if (index >= 0) users[index] = profile;
  else users.push(profile);
  saveUsers(users);
}

export function getCurrentUser(): UserProfile | null {
  return readJson<UserProfile | null>(CURRENT_USER_KEY, null);
}

export function setCurrentUser(profile: UserProfile): void {
  const next = { ...profile, lastSeenAt: Date.now() };
  writeJson(CURRENT_USER_KEY, next);
  upsertUser(next);
}

export function createGuestProfile(): UserProfile {
  const now = Date.now();
  return {
    id: createUserId("guest"),
    displayName: "게스트",
    mode: "guest",
    createdAt: now,
    lastSeenAt: now,
  };
}

/**
 * Ensure a current user exists. First visit → create guest.
 * Returns the active profile.
 * 렌더링 중에도 불리므로, 이미 사용자가 있으면 저장소에 쓰지 않는다(여러 번 불러도 같은 결과).
 */
export function ensureCurrentUser(): UserProfile {
  const existing = getCurrentUser();
  if (existing) return existing;
  const guest = createGuestProfile();
  setCurrentUser(guest);
  return guest;
}

/** 현재 사용자의 마지막 접속 시각을 갱신한다. 렌더링이 아니라 effect에서 부른다. */
export function touchCurrentUser(): void {
  const existing = getCurrentUser();
  if (existing) setCurrentUser(existing);
}

/**
 * 성적·오답 노트·마지막 세션 중 하나라도 남아 있으면 기록이 있는 프로필로 본다.
 * (키 이름은 lib/storage.ts와 같다. storage가 auth를 불러 쓰므로 여기서는 직접 읽는다.)
 */
function hasRecords(userId: string): boolean {
  return (
    readJson<unknown[]>(`math-kids:${userId}:scores`, []).length > 0 ||
    readJson<unknown[]>(`math-kids:${userId}:wrong-notes`, []).length > 0 ||
    readJson<unknown>(`math-kids:${userId}:last-session`, null) !== null
  );
}

function isEmptyGuest(profile: UserProfile): boolean {
  return profile.mode === "guest" && !hasRecords(profile.id);
}

/**
 * 게스트로 바꾼다. 기록이 없는 게스트가 이미 있으면 새로 만들지 않고 그 게스트를 다시 쓴다.
 * (누를 때마다 빈 게스트가 쌓여 최근 프로필 목록을 밀어내지 않게 한다.)
 */
export function continueAsGuest(): UserProfile {
  const empty = listUsers()
    .filter(isEmptyGuest)
    .sort((a, b) => b.lastSeenAt - a.lastSeenAt)[0];
  const guest = empty ?? createGuestProfile();
  setCurrentUser(guest);
  return guest;
}

/**
 * Simple named login: nickname only, no password.
 * Reuses an existing named profile with the same display name when present.
 */
export function loginWithName(rawName: string): {
  ok: boolean;
  profile?: UserProfile;
  error?: string;
} {
  const validated = validateDisplayName(rawName);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const users = listUsers();
  const reused = users.find(
    (u) => u.mode === "named" && u.displayName === validated.value,
  );

  const now = Date.now();
  const profile: UserProfile = reused
    ? { ...reused, lastSeenAt: now }
    : {
        id: createUserId("named"),
        displayName: validated.value,
        mode: "named",
        createdAt: now,
        lastSeenAt: now,
      };

  setCurrentUser(profile);
  return { ok: true, profile };
}

/**
 * 최근에 쓴 프로필(이름·게스트 모두). 새 게스트를 만든 뒤에도 이전 게스트 기록으로 돌아갈 수 있게
 * 게스트도 목록에 넣는다. 단, 기록이 없는 게스트는 지금 쓰는 게스트가 아니면 뺀다.
 */
export function getRecentProfiles(limit = 6): UserProfile[] {
  const currentId = getCurrentUser()?.id;
  return listUsers()
    .filter((p) => p.id === currentId || !isEmptyGuest(p))
    .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
    .slice(0, limit);
}

/** 목록에 보일 이름. 게스트는 모두 "게스트"라서 짧은 ID를 붙여 구분한다. */
export function profileLabel(profile: UserProfile): string {
  return profile.mode === "guest"
    ? `게스트 ${shortUserId(profile.id)}`
    : profile.displayName;
}

export function shortUserId(id: string): string {
  const parts = id.split("-");
  return parts.length > 1 ? parts[parts.length - 1].slice(0, 6) : id.slice(0, 6);
}
