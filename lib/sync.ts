/**
 * 기기 간 동기화: 로그인 계정의 기록(서버 KV의 JSON 하나)과 이 기기 기록을 합친다.
 *
 * - 화면은 늘 기기 저장소만 읽고 쓴다. 그래서 인터넷이 없어도 그대로 풀 수 있다.
 * - 앱을 열 때·다시 볼 때·인터넷이 연결될 때·기록이 바뀌고 3초 뒤: 받기 → 합치기(lib/merge.js) → 달라졌으면 올리기.
 * - 아직 아무것도 안 한 기본 프로필("나")은 올리지 않는다. 두 기기에서 동시에 처음 로그인해도 "나"가 둘이 되지 않게 한다.
 * - 늘 전체를 비교하므로 "아직 못 올린 기록" 표시가 필요 없다. 올리지 못했으면 다음 번에 저절로 올라간다.
 * - 이 기기에서 마지막으로 고른 설정(practice-prefs)과 마지막 세션은 동기화하지 않는다.
 */
import { useSyncExternalStore } from "react";
import { deletedKey, childrenKey, getCurrentChildId, setCurrentChildId, type Child } from "@/lib/account";
import { CHANGED_EVENT, deviceId } from "@/lib/changes";
import type { Growth } from "@/lib/growth";
import { mergeState, stable, VERSION } from "@/lib/merge";
import type { ScoreRecord, WrongNoteItem } from "@/types/problem";

const API = "/_api/progress";
const REQUEST_EVENT = "math-kids:sync-now";
const PUSH_DELAY_MS = 3000;
const TIMEOUT_MS = 10_000;
/** 브라우저가 keepalive 요청에 허용하는 크기(64KB)보다 조금 작게 */
const KEEPALIVE_MAX = 60_000;

type ChildRecord = { scores: ScoreRecord[]; notes: WrongNoteItem[]; growth: Growth | null };
export type SyncDoc = { version: number; children: Child[]; deleted: Record<string, number>; records: Record<string, ChildRecord> };

/** off: 서버에 기록 저장소가 없음 · login: 다시 로그인해야 함 */
export type SyncStatus = { state: "idle" | "syncing" | "ok" | "offline" | "error" | "login" | "off"; at: number | null };

// ── 상태 (프로필 화면에 보여 준다) ─────────────────────────────

const IDLE: SyncStatus = { state: "idle", at: null };
let status = IDLE;
const listeners = new Set<() => void>();
function setStatus(state: SyncStatus["state"]) {
  status = { state, at: state === "ok" ? Date.now() : status.at };
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribe, () => status, () => IDLE);
}

// ── 기기 저장소 ↔ 기록 문서 ────────────────────────────────────

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
const recordKey = (childId: string, name: string) => `math-kids:${childId}:${name}`;
const syncedKey = (accountId: string) => `math-kids:account:${accountId}:synced`;

/** 이 기기에서 이 계정을 한 번이라도 동기화했는지 */
export function hasSynced(accountId: string): boolean {
  return Boolean(read<boolean | "waiting">(syncedKey(accountId), false));
}
/** 이 기기의 아이가 서버의 아이와 이어졌는지. 서버에 아직 아이가 없었으면 "waiting"으로 두고 다음에 잇는다 */
const isLinked = (accountId: string) => read<boolean | "waiting">(syncedKey(accountId), false) === true;

function readRecord(childId: string): ChildRecord {
  const growth = read<Growth | null>(recordKey(childId, "growth"), null);
  return {
    scores: read<ScoreRecord[]>(recordKey(childId, "scores"), []),
    notes: read<WrongNoteItem[]>(recordKey(childId, "wrong-notes"), []),
    // 동기화 전부터 있던 간식은 이 기기에서 번 것으로 센다
    growth: growth && !growth.by ? { ...growth, by: { [deviceId()]: growth.snacks } } : growth,
  };
}

export function snapshot(accountId: string): SyncDoc {
  const children = read<Child[]>(childrenKey({ id: accountId }), []);
  return {
    version: VERSION,
    children,
    deleted: read<Record<string, number>>(deletedKey(accountId), {}),
    records: Object.fromEntries(children.map((c) => [c.id, readRecord(c.id)])),
  };
}

function removeRecords(childId: string) {
  for (const key of Object.keys(localStorage)) if (key.startsWith(`math-kids:${childId}:`)) localStorage.removeItem(key);
}

/** 이름·학년을 정하지도, 문제를 풀지도 않은 기본 프로필인지 */
function isUntouched(child: Child): boolean {
  const { scores, notes, growth } = readRecord(child.id);
  return child.name === "나" && !child.updatedAt && scores.length === 0 && notes.length === 0 && !growth;
}
const isSolving = (child: Child) => localStorage.getItem(recordKey(child.id, "quiz-problems")) !== null;

/** 서버에 없는 기본 프로필 중 아직 올리지 않을 것: 하나뿐인 빈 "나", 첫 세트를 푸는 중인 "나" */
function heldBack(remote: SyncDoc | null, children: Child[]): Child | undefined {
  return children.find((c) => isUntouched(c) && (children.length === 1 || isSolving(c)) && !remote?.children.some((r) => r.id === c.id));
}

/**
 * 아직 서버와 잇지 않은 기기: 기기마다 따로 만든 아이 프로필을 서버의 같은 아이와 잇는다.
 * - 아무것도 안 한 기본 프로필("나")은 서버에 아이가 있으면 버린다(첫 세트를 푸는 중이면 둔다).
 * - 이름이 같으면 같은 아이로 본다. 기본 이름 "나"는 형제일 수도 있어 학년까지 같을 때만 잇는다.
 */
function adopt(accountId: string, remote: SyncDoc) {
  if (remote.children.length === 0) return;
  const key = childrenKey({ id: accountId });
  const local = read<Child[]>(key, []);
  const taken = new Set(local.map((c) => c.id));
  const next: Child[] = [];
  for (const child of local) {
    if (remote.children.some((c) => c.id === child.id)) {
      next.push(child);
      continue;
    }
    const twin = remote.children.find((c) => !taken.has(c.id) && c.name === child.name && (c.name !== "나" || c.grade === child.grade));
    if (!twin) {
      if (isUntouched(child) && !isSolving(child)) removeRecords(child.id);
      else next.push(child);
      continue;
    }
    taken.add(twin.id);
    for (const old of Object.keys(localStorage)) {
      if (!old.startsWith(`math-kids:${child.id}:`)) continue;
      localStorage.setItem(recordKey(twin.id, old.slice(`math-kids:${child.id}:`.length)), localStorage.getItem(old)!);
      localStorage.removeItem(old);
    }
    if (getCurrentChildId() === child.id) setCurrentChildId(twin.id);
    next.push(twin);
  }
  write(key, next);
}

/** 서버 기록을 이 기기 기록과 합쳐 저장한다. 중간에 끊기지 않게 한 번에(동기 코드로) 처리한다. upload: 서버에 있어야 할 기록 */
export function applyRemote(accountId: string, remote: SyncDoc | null): { upload: SyncDoc; changed: boolean } {
  const before = snapshot(accountId);
  if (remote && !isLinked(accountId)) adopt(accountId, remote);
  const local = snapshot(accountId);
  const merged = mergeState(remote, local) as SyncDoc;
  const changed = stable(before) !== stable(merged);
  if (changed) {
    for (const { id } of merged.children) {
      const r = merged.records[id];
      const old = Object.hasOwn(local.records, id) ? local.records[id] : null;
      if (stable(old?.scores) !== stable(r.scores)) write(recordKey(id, "scores"), r.scores);
      if (stable(old?.notes) !== stable(r.notes)) write(recordKey(id, "wrong-notes"), r.notes);
      if (r.growth) write(recordKey(id, "growth"), r.growth);
    }
    write(deletedKey(accountId), merged.deleted);
    // 아이 목록은 기록을 다 쓴 뒤에 바꾼다(저장 공간이 모자라 중간에 멈춰도 기록 없는 아이가 보이지 않게)
    write(childrenKey({ id: accountId }), merged.children);
    for (const c of local.children) if (c.id in merged.deleted) removeRecords(c.id);
  }
  const held = heldBack(remote, local.children);
  write(syncedKey(accountId), remote?.children.length && !held ? true : "waiting");
  const upload = held ? (mergeState(remote, { ...local, children: local.children.filter((c) => c !== held) }) as SyncDoc) : merged;
  return { upload, changed };
}

// ── 서버와 주고받기 ──────────────────────────────────────────

class SyncError extends Error {
  constructor(readonly state: SyncStatus["state"]) {
    super(state);
  }
}

async function request(accountId: string, init: RequestInit = {}): Promise<SyncDoc | null> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API, { credentials: "same-origin", cache: "no-store", signal: abort.signal, ...init });
    if (res.status === 401 || res.status === 409) throw new SyncError("login");
    if (res.status === 503) throw new SyncError("off");
    const data = res.ok ? await res.json() : null;
    if (!data?.ok || data.state === undefined) throw new SyncError("error");
    if (data.account !== accountId) throw new SyncError("login"); // 다른 탭에서 계정을 바꿔 로그인했다
    return data.state;
  } finally {
    clearTimeout(timer);
  }
}

function putInit(accountId: string, state: SyncDoc): RequestInit & { body: string } {
  return { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ account: accountId, state }) };
}

async function syncOnce(accountId: string): Promise<boolean> {
  setStatus("syncing");
  try {
    const remote = await request(accountId);
    const first = applyRemote(accountId, remote);
    let changed = first.changed;
    const nothing = !remote && first.upload.children.length === 0;
    if (!nothing && stable(remote) !== stable(first.upload)) {
      // 그사이 다른 기기가 올린 것까지 합쳐진 결과를 받는다
      changed = applyRemote(accountId, await request(accountId, putInit(accountId, first.upload))).changed || changed;
    }
    setStatus("ok");
    return changed;
  } catch (e) {
    setStatus(e instanceof SyncError ? e.state : navigator.onLine ? "error" : "offline");
    // 받은 기록을 저장하다 실패했을 수도 있으므로 화면은 저장소를 다시 읽게 한다
    return true;
  }
}

let queue: Promise<unknown> = Promise.resolve();
/** 한 번에 하나씩 동기화한다. 이 기기 기록이 바뀌었을 수 있으면 true. 실패해도 던지지 않는다 */
export function syncNow(accountId: string): Promise<boolean> {
  const run = queue.then(() => syncOnce(accountId));
  queue = run;
  return run;
}

/** "지금 동기화" 버튼: 켜져 있는 자동 동기화에게 바로 하라고 알린다 */
export function requestSync(): void {
  window.dispatchEvent(new Event(REQUEST_EVENT));
}

/** 자동 동기화를 시작한다. 이 기기 기록이 바뀌면 onChange를 부른다. 멈추는 함수를 돌려준다 */
export function startSync(accountId: string, onChange: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const sync = () => {
    clearTimeout(timer);
    timer = undefined;
    void syncNow(accountId).then((changed) => {
      if (changed && !stopped) onChange();
    });
  };
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(sync, PUSH_DELAY_MS);
  };
  const visibility = () => {
    if (document.visibilityState === "visible") return sync();
    // 앱을 바로 닫는 경우: 아직 안 올린 것이 있으면 지금 올린다(실패해도 다음에 열 때 올라간다)
    // 아직 서버와 잇지 않았으면 받기부터 해야 하므로 다음에 열 때 올린다
    if (!timer || !isLinked(accountId)) return;
    clearTimeout(timer);
    timer = undefined;
    const init = putInit(accountId, snapshot(accountId));
    const keepalive = new Blob([init.body]).size < KEEPALIVE_MAX;
    void fetch(API, { ...init, credentials: "same-origin", keepalive }).catch(() => undefined);
  };
  window.addEventListener(CHANGED_EVENT, later);
  window.addEventListener(REQUEST_EVENT, sync);
  window.addEventListener("online", sync);
  document.addEventListener("visibilitychange", visibility);
  sync();
  return () => {
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener(CHANGED_EVENT, later);
    window.removeEventListener(REQUEST_EVENT, sync);
    window.removeEventListener("online", sync);
    document.removeEventListener("visibilitychange", visibility);
  };
}
