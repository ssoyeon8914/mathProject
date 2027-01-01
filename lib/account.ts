/**
 * 보호자 계정 · 아이 프로필 (1단계: 계정·프로필은 서버, 기록은 기기)
 *
 * 세 가지 모드
 * - server : 배포 사이트. /_api/me 로 계정과 아이 목록을 받고, 추가·수정·삭제도 서버에 한다.
 * - offline: 서버 모드인데 인터넷이 없을 때. 마지막으로 받은 목록으로 쓰고, 바꾸기는 막는다.
 * - local  : 서버(Functions)가 없는 곳(npm run dev, 테스트). 같은 화면을 기기 저장소로 돌린다.
 *
 * 기록(성적·오답·간식 등)은 기존처럼 기기에 `math-kids:{프로필 id}:*` 로 아이별로 저장된다.
 */
import type { Grade } from "@/types/problem";
import type { UserProfile } from "@/types/user";

export type Account = { id: string; name: string; role: "parent" | "admin"; emergency?: boolean };
export type Child = { id: string; name: string; grade: Grade };
export type AccountMode = "server" | "offline" | "local";
export type Me = { mode: AccountMode; account: Account | null; children: Child[] };
export type Result = { ok: true } | { ok: false; error: string };

const CACHE_KEY = "math-kids:account-cache";
const LOCAL_CHILDREN_KEY = "math-kids:local-children";
const CURRENT_CHILD_KEY = "math-kids:current-child";
const LEGACY_CURRENT_USER = "math-kids:current-user";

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

/** 기록 저장 키에 쓰는 프로필 id: 서버 아이는 child-접두어, 기기(local) 아이는 그대로(예전 게스트·이름 프로필 id 유지) */
export function profileIdOf(child: Child, mode: AccountMode): string {
  return mode === "local" ? child.id : `child-${child.id}`;
}

export function toProfile(child: Child, mode: AccountMode): UserProfile {
  return { id: profileIdOf(child, mode), displayName: child.name, mode: "named", grade: child.grade, createdAt: 0, lastSeenAt: Date.now() };
}

export function getCurrentChildId(): string | null {
  return read<string | null>(CURRENT_CHILD_KEY, null);
}
export function setCurrentChildId(id: string): void {
  write(CURRENT_CHILD_KEY, id);
}

/** 로그아웃 때 이 기기에 남긴 계정 정보를 지운다(기록은 남긴다) */
export function forgetAccount(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // 무시
  }
}

// ── 기기(local) 모드 ──────────────────────────────────────────

/** 예전 버전의 현재 사용자(게스트·이름 프로필)를 아이 프로필로 옮긴다. id를 그대로 써서 기록이 이어진다 */
function localChildren(): Child[] {
  const saved = read<Child[] | null>(LOCAL_CHILDREN_KEY, null);
  if (saved) return saved;
  const legacy = read<(UserProfile & { grade?: Grade }) | null>(LEGACY_CURRENT_USER, null);
  const prefsGrade = legacy ? read<{ grade?: Grade } | null>(`math-kids:${legacy.id}:practice-prefs`, null)?.grade : undefined;
  const first: Child = legacy
    ? { id: legacy.id, name: legacy.mode === "guest" ? "나" : legacy.displayName, grade: legacy.grade ?? prefsGrade ?? 2 }
    : { id: `local-${Date.now().toString(36)}`, name: "나", grade: 2 };
  write(LOCAL_CHILDREN_KEY, [first]);
  return [first];
}

// ── 불러오기 ─────────────────────────────────────────────────

type LoadOutcome = Me | { redirect: string };

/** 계정·아이 목록을 불러온다. 로그인이 필요하면 이동할 주소를 돌려준다 */
export async function loadMe(): Promise<LoadOutcome> {
  let res: Response;
  try {
    res = await fetch("/_api/me", { headers: { Accept: "application/json" }, credentials: "same-origin", cache: "no-store" });
  } catch {
    // 인터넷이 없거나(배포 사이트) 주소를 못 부르는 환경(테스트)
    const cached = read<Me | null>(CACHE_KEY, null);
    return cached ? { ...cached, mode: "offline" } : { mode: "local", account: null, children: localChildren() };
  }
  if (res.status === 401) return { redirect: `/_auth/login?next=${encodeURIComponent(location.pathname + location.search)}` };
  if (res.status === 403) return { redirect: "/_auth/password" };
  const data = res.ok && (res.headers.get("Content-Type") || "").includes("application/json") ? await res.json().catch(() => null) : null;
  if (!data?.ok) {
    // Functions가 없는 곳(npm run dev 등): 기기 저장 모드
    return { mode: "local", account: null, children: localChildren() };
  }
  const me: Me = {
    mode: "server",
    account: data.account,
    children: (data.children as Child[]).map((c) => ({ id: c.id, name: c.name, grade: c.grade })),
  };
  write(CACHE_KEY, me);
  return me;
}

// ── 바꾸기 ───────────────────────────────────────────────────

async function send(path: string, method: string, body?: unknown): Promise<Result & { data?: Record<string, unknown> }> {
  try {
    const res = await fetch(path, {
      method,
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      credentials: "same-origin",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok && data.ok ? { ok: true, data } : { ok: false, error: data.error || "저장하지 못했어요. 다시 해 보세요." };
  } catch {
    return { ok: false, error: "인터넷 연결이 필요해요." };
  }
}

export async function addChild(mode: AccountMode, name: string, grade: Grade): Promise<Result & { child?: Child }> {
  if (mode === "offline") return { ok: false, error: "인터넷에 연결되면 추가할 수 있어요." };
  if (mode === "local") {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) return { ok: false, error: "이름을 입력해 주세요." };
    if (clean.length > 12) return { ok: false, error: "이름은 12자까지 쓸 수 있어요." };
    const child: Child = { id: `local-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, name: clean, grade };
    write(LOCAL_CHILDREN_KEY, [...localChildren(), child]);
    return { ok: true, child };
  }
  const r = await send("/_api/children", "POST", { name, grade });
  return r.ok ? { ok: true, child: r.data?.child as Child } : r;
}

export async function updateChild(mode: AccountMode, id: string, patch: Partial<Pick<Child, "name" | "grade">>): Promise<Result> {
  if (mode === "offline") return { ok: false, error: "인터넷에 연결되면 바꿀 수 있어요." };
  if (mode === "local") {
    const list = localChildren();
    if (patch.name !== undefined && !patch.name.trim()) return { ok: false, error: "이름을 입력해 주세요." };
    write(LOCAL_CHILDREN_KEY, list.map((c) => (c.id === id ? { ...c, ...patch, name: (patch.name ?? c.name).trim() } : c)));
    return { ok: true };
  }
  return send(`/_api/children/${id}`, "PATCH", patch);
}

/** 아이 프로필을 지우고, 이 기기에 있는 그 아이의 기록도 지운다 */
export async function removeChild(mode: AccountMode, child: Child): Promise<Result> {
  if (mode === "offline") return { ok: false, error: "인터넷에 연결되면 지울 수 있어요." };
  if (mode === "local") write(LOCAL_CHILDREN_KEY, localChildren().filter((c) => c.id !== child.id));
  else {
    const r = await send(`/_api/children/${child.id}`, "DELETE");
    if (!r.ok) return r;
  }
  const profileId = profileIdOf(child, mode);
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(`math-kids:${profileId}:`)) localStorage.removeItem(key);
  } catch {
    // 무시
  }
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
}
