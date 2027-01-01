/**
 * 로그인 계정 · 아이 프로필
 *
 * 정해 둔 5명 이내만 쓰는 앱이다. 계정은 Cloudflare Secret(USERS)에 있고,
 * 아이 프로필(이름·기본 학년)과 기록은 이 기기에 저장한 뒤(계정마다 따로) 서버와 합친다(lib/sync.ts).
 *
 * 세 가지 모드
 * - server : 배포 사이트. /_api/me 로 로그인한 계정을 확인한다.
 * - offline: 배포 사이트인데 인터넷이 없을 때. 마지막으로 확인한 계정으로 쓴다.
 * - local  : 서버(Functions)가 없는 곳(npm run dev, 테스트). 로그인 없이 기기 저장만 쓴다.
 */
import { markChanged } from "@/lib/changes";
import type { Grade } from "@/types/problem";
import type { UserProfile } from "@/types/user";

/** admin: 사용자 관리 화면을 쓸 수 있는지(실제 확인은 서버가 한다) */
export type Account = { id: string; name: string; admin?: boolean };
/** updatedAt: 이름·학년을 마지막으로 바꾼 시각(기기 간 합치기용) */
export type Child = { id: string; name: string; grade: Grade; updatedAt?: number };
export type AccountMode = "server" | "offline" | "local";
export type Me = { mode: AccountMode; account: Account | null; children: Child[] };
export type Result = { ok: true } | { ok: false; error: string };

const CACHE_KEY = "math-kids:account-cache";
const LOCAL_CHILDREN_KEY = "math-kids:local-children";
const CURRENT_CHILD_KEY = "math-kids:current-child";
const LEGACY_CURRENT_USER = "math-kids:current-user";
const NAME_MAX = 12;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장이 막혀도 이번 화면은 계속 쓴다
  }
}

/** 아이 목록을 두는 키: 로그인 계정마다 따로(한 기기를 두 계정이 써도 섞이지 않게) */
export function childrenKey(account: Pick<Account, "id"> | null): string {
  return account ? `math-kids:account:${account.id}:children` : LOCAL_CHILDREN_KEY;
}

/** 지운 아이 id와 시각: 다른 기기와 합칠 때 되살아나지 않게 남긴다 */
export function deletedKey(accountId: string): string {
  return `math-kids:account:${accountId}:deleted`;
}

/** 기록 저장 키에 쓰는 프로필 id (math-kids:{id}:scores 등) */
export function profileIdOf(child: Child): string {
  return child.id;
}

export function toProfile(child: Child): UserProfile {
  return { id: profileIdOf(child), displayName: child.name, mode: "named", grade: child.grade, createdAt: 0, lastSeenAt: Date.now() };
}

export function getCurrentChildId(): string | null {
  return read<string | null>(CURRENT_CHILD_KEY, null);
}
export function setCurrentChildId(id: string): void {
  write(CURRENT_CHILD_KEY, id);
}

/** 로그아웃 때 이 기기에 남긴 계정 확인 정보를 지운다(아이 프로필·기록은 남긴다) */
export function forgetAccount(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // 무시
  }
}

/**
 * 아이 목록. 처음이면 예전 버전의 현재 사용자(게스트·이름 프로필)를 첫 아이로 옮긴다.
 * id를 그대로 써서 그 기록이 이어진다.
 */
export function loadChildren(account: Account | null): Child[] {
  const key = childrenKey(account);
  const saved = read<Child[] | null>(key, null);
  if (saved) return saved;
  const current = read<(UserProfile & { grade?: Grade }) | null>(LEGACY_CURRENT_USER, null);
  // 이 기기를 쓰던 다른 계정의 아이는 가져오지 않는다(남의 기록이 이 계정으로 올라가지 않게)
  const legacy = current && !belongsToOtherAccount(current.id, key) ? current : null;
  const prefsGrade = legacy ? read<{ grade?: Grade } | null>(`math-kids:${legacy.id}:practice-prefs`, null)?.grade : undefined;
  const first: Child = legacy
    ? { id: legacy.id, name: legacy.mode === "guest" ? "나" : legacy.displayName, grade: legacy.grade ?? prefsGrade ?? 2 }
    : { id: newChildId(), name: "나", grade: 2 };
  write(key, [first]);
  return [first];
}

function belongsToOtherAccount(childId: string, ownKey: string): boolean {
  try {
    return Object.keys(localStorage)
      .filter((k) => k !== ownKey && /^math-kids:account:.+:children$/.test(k))
      .some((k) => read<Child[]>(k, []).some((c) => c.id === childId));
  } catch {
    return false;
  }
}

function newChildId(): string {
  return `kid-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// ── 불러오기 ─────────────────────────────────────────────────

type LoadOutcome = Me | { redirect: string };

/** 로그인 계정과 아이 목록을 불러온다. 로그인이 필요하면 이동할 주소를 돌려준다 */
export async function loadMe(): Promise<LoadOutcome> {
  let res: Response;
  try {
    res = await fetch("/_api/me", { headers: { Accept: "application/json" }, credentials: "same-origin", cache: "no-store" });
  } catch {
    // 인터넷이 없거나(배포 사이트) 주소를 못 부르는 환경(테스트)
    const cached = read<Account | null>(CACHE_KEY, null);
    return cached
      ? { mode: "offline", account: cached, children: loadChildren(cached) }
      : { mode: "local", account: null, children: loadChildren(null) };
  }
  if (res.status === 401) return { redirect: `/_auth/login?next=${encodeURIComponent(location.pathname + location.search)}` };
  const data = res.ok && (res.headers.get("Content-Type") || "").includes("application/json") ? await res.json().catch(() => null) : null;
  if (!data?.ok) {
    // 서버가 잠시 고장 났을 때(5xx) 로그인한 아이 대신 기기 저장 모드의 아이로 바뀌지 않게 한다
    const cached = res.status >= 500 ? read<Account | null>(CACHE_KEY, null) : null;
    if (cached) return { mode: "offline", account: cached, children: loadChildren(cached) };
    // Functions가 없는 곳(npm run dev 등): 기기 저장 모드
    return { mode: "local", account: null, children: loadChildren(null) };
  }
  const account: Account = { id: data.account.id, name: data.account.name ?? data.account.id, admin: Boolean(data.account.admin) };
  write(CACHE_KEY, account);
  return { mode: "server", account, children: loadChildren(account) };
}

// ── 바꾸기 (이 기기에 저장. 서버와는 lib/sync.ts가 합친다) ─────────────────────────────

function cleanName(raw: string): { name: string } | { error: string } {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) return { error: "이름을 입력해 주세요." };
  if (name.length > NAME_MAX) return { error: `이름은 ${NAME_MAX}자까지 쓸 수 있어요.` };
  return { name };
}

export function addChild(account: Account | null, name: string, grade: Grade): Result & { child?: Child } {
  const clean = cleanName(name);
  if ("error" in clean) return { ok: false, error: clean.error };
  const list = loadChildren(account);
  if (list.length >= 8) return { ok: false, error: "아이는 8명까지 추가할 수 있어요." };
  const child: Child = { id: newChildId(), name: clean.name, grade, updatedAt: Date.now() };
  write(childrenKey(account), [...list, child]);
  markChanged();
  return { ok: true, child };
}

export function updateChild(account: Account | null, id: string, patch: Partial<Pick<Child, "name" | "grade">>): Result {
  const list = loadChildren(account);
  let name: string | undefined;
  if (patch.name !== undefined) {
    const clean = cleanName(patch.name);
    if ("error" in clean) return { ok: false, error: clean.error };
    name = clean.name;
  }
  write(childrenKey(account), list.map((c) => (c.id === id ? { ...c, ...patch, ...(name ? { name } : {}), updatedAt: Date.now() } : c)));
  markChanged();
  return { ok: true };
}

/** 아이 프로필과 그 아이의 기록을 지운다. 로그인 계정이면 다른 기기에서도 지워진다 */
export function removeChild(account: Account | null, child: Child): Result {
  write(childrenKey(account), loadChildren(account).filter((c) => c.id !== child.id));
  if (account) write(deletedKey(account.id), { ...read<Record<string, number>>(deletedKey(account.id), {}), [child.id]: Date.now() });
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(`math-kids:${profileIdOf(child)}:`)) localStorage.removeItem(key);
  } catch {
    // 무시
  }
  markChanged();
  return { ok: true };
}

// ── 예전 기록 가져오기 ────────────────────────────────────────

const RECORD_KEYS = ["scores", "wrong-notes", "last-session", "practice-prefs", "growth"] as const;

export type LegacyProfile = { id: string; label: string; sets: number };

/** 이 기기에 예전 버전(게스트·이름 프로필)으로 남은 기록 중, 지금 아이 프로필이 아닌 것 */
export function legacyProfiles(currentIds: string[]): LegacyProfile[] {
  const users = read<UserProfile[]>("math-kids:users", []);
  return users
    .filter((u) => !currentIds.includes(u.id))
    .map((u) => ({
      id: u.id,
      label: u.mode === "guest" ? `게스트 ${u.id.split("-").pop()?.slice(0, 6)}` : u.displayName,
      sets: read<unknown[]>(`math-kids:${u.id}:scores`, []).length,
      notes: read<unknown[]>(`math-kids:${u.id}:wrong-notes`, []).length,
    }))
    .filter((u) => u.sets > 0 || u.notes > 0)
    .map(({ id, label, sets }) => ({ id, label, sets }));
}

/** 예전 프로필의 기록을 아이 프로필로 옮긴다(아이에게 이미 있는 기록은 덮지 않고 합친다) */
export function importLegacy(fromId: string, toProfileId: string): void {
  for (const key of RECORD_KEYS) {
    const from = read<unknown>(`math-kids:${fromId}:${key}`, null);
    if (from === null) continue;
    const to = read<unknown>(`math-kids:${toProfileId}:${key}`, null);
    if (Array.isArray(from) && Array.isArray(to)) write(`math-kids:${toProfileId}:${key}`, [...to, ...from]);
    else if (to === null) write(`math-kids:${toProfileId}:${key}`, from);
  }
  // 옮긴 예전 프로필은 목록에서 뺀다(기록 원본은 남겨 둔다)
  write("math-kids:users", read<UserProfile[]>("math-kids:users", []).filter((u) => u.id !== fromId));
  markChanged();
}
