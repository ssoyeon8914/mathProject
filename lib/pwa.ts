"use client";

import { useSyncExternalStore } from "react";

/**
 * PWA(홈 화면 설치·오프라인) 설정.
 * - 서비스 워커(public/sw.js)는 배포된 빌드에서만 등록한다(개발 서버에서는 캐시가 방해된다).
 * - 브라우저의 설치 이벤트(beforeinstallprompt)는 화면이 뜨기 전에 올 수 있어 여기서 한 번만 받아 둔다.
 * - 설치해서 쓰면 브라우저에 "저장소를 지우지 말아 달라"(storage.persist)고 요청한다.
 *   기록이 모두 브라우저에만 있으므로 지워지지 않게 하는 것이 PWA를 쓰는 가장 큰 이유다.
 */

/** 크롬·엣지·안드로이드가 주는 설치 이벤트 (표준 타입에 아직 없음) */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installedNow = false;
let version = 0;
let initialized = false;
const listeners = new Set<() => void>();

function emit() {
  version++;
  listeners.forEach((listener) => listener());
}

/** 홈 화면에서 연 앱(설치한 상태)인지 */
export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    installedNow ||
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** 아이폰·아이패드(설치 이벤트가 없어 "공유 → 홈 화면에 추가"로 안내해야 함) */
export function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** 기록이 지워지지 않게 브라우저에 요청한다 (설치해서 쓸 때만: 그냥 방문에서 묻는 브라우저도 있어서) */
function requestPersistentStorage() {
  void navigator.storage?.persist?.().catch(() => undefined);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then((registration) => {
      // 처음 연 페이지의 파일은 서비스 워커가 맡기 전에 받았으므로 저장해 달라고 알려 준다
      const urls = [location.href, ...performance.getEntriesByType("resource").map((entry) => entry.name)];
      registration.active?.postMessage({ type: "CACHE_URLS", urls });
      // 서비스 워커가 로그인 전에 설치됐다면 그때 못 받은 페이지를 지금(로그인한 상태로) 받아 둔다
      registration.active?.postMessage({ type: "PRECACHE" });
    })
    .catch(() => undefined);
}

/** 앱이 뜰 때 한 번 부른다 (components/PwaSetup.tsx) */
export function initPwa(): void {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // 브라우저 기본 안내 대신 앱 안의 "앱으로 설치하기" 버튼을 쓴다
    deferredPrompt = event as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installedNow = true;
    requestPersistentStorage();
    emit();
  });
  if (isStandalone()) requestPersistentStorage();
  if (process.env.NODE_ENV === "production") registerServiceWorker();
}

/** 설치 창을 띄운다. 띄울 수 없으면 "unavailable" */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const prompt = deferredPrompt;
  if (!prompt) return "unavailable";
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  deferredPrompt = null; // 설치 창은 한 번만 쓸 수 있다
  emit();
  return outcome;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export type InstallState = {
  /** 이미 홈 화면 앱으로 쓰는 중 */
  standalone: boolean;
  /** 설치 창을 바로 띄울 수 있음 (크롬·엣지·안드로이드) */
  canPrompt: boolean;
  /** 아이폰·아이패드: 공유 메뉴로 설치 안내 */
  ios: boolean;
};

/** 화면에서 설치 상태를 읽는다. 서버 HTML(정적 빌드)에서는 아무것도 할 수 없는 상태로 본다. */
export function useInstallState(): InstallState {
  // 서버 HTML과 첫 그리기(hydration)에서는 -1 → 같은 화면을 그리고, 그다음에 실제 상태로 다시 그린다
  const snapshot = useSyncExternalStore(subscribe, () => version, () => -1);
  if (snapshot === -1 || typeof window === "undefined") return { standalone: false, canPrompt: false, ios: false };
  return { standalone: isStandalone(), canPrompt: deferredPrompt !== null, ios: isIos() };
}

/** 테스트용: 모듈 상태를 처음으로 되돌린다 */
export function resetPwaForTest(): void {
  deferredPrompt = null;
  installedNow = false;
  initialized = false;
  version = 0;
  listeners.clear();
}
