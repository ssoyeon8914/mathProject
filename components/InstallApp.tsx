"use client";

import { useState, useSyncExternalStore } from "react";
import { promptInstall, useInstallState } from "@/lib/pwa";

const DISMISS_KEY = "math-kids:install-banner-dismissed";

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/** 아이폰·아이패드는 설치 창이 없어서 공유 메뉴로 안내한다 */
function IosSteps() {
  return (
    <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm text-ink/70">
      <li>
        사파리 아래쪽의 <b className="text-ink">공유 버튼(□↑)</b>을 눌러요.
      </li>
      <li>
        <b className="text-ink">홈 화면에 추가</b>를 골라요.
      </li>
    </ol>
  );
}

/**
 * "앱으로 설치하기"
 * - banner: 홈 화면 위쪽. 설치할 수 있을 때만 보이고, 닫으면 다시 안 보인다.
 *   설치 창은 한 번만 띄울 수 있어서, 띄우고 나면(설치하든 안 하든) 배너도 사라진다.
 * - card: 프로필 화면. 설치 상태와 방법을 늘 보여 준다.
 */
export function InstallApp({ variant }: { variant: "banner" | "card" }) {
  const { standalone, canPrompt, ios } = useInstallState();
  const storedDismissed = useSyncExternalStore(
    () => () => {},
    readDismissed,
    () => true,
  );
  const [dismissed, setDismissed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function install() {
    const outcome = await promptInstall();
    setMessage(outcome === "accepted" ? "설치했어요! 홈 화면에서 열어 보세요." : outcome === "dismissed" ? "다음에 설치해도 돼요." : null);
  }

  if (variant === "banner") {
    if (standalone || storedDismissed || dismissed || !(canPrompt || ios)) return null;
    return (
      <section className="flex items-start gap-3 rounded-2xl bg-white p-3 shadow-[0_3px_0_var(--color-surface-line)]" aria-label="앱으로 설치하기">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 배포라 이미지 최적화를 쓰지 않는다 */}
        <img src="/icons/icon-192.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink">홈 화면에 설치하면 앱처럼 열리고, 인터넷이 없어도 풀 수 있어요</p>
          {canPrompt ? (
            <button type="button" onClick={install} className="btn-primary mt-2 px-3 py-1.5 text-sm">
              앱으로 설치하기
            </button>
          ) : (
            <IosSteps />
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem(DISMISS_KEY, "1");
            } catch {
              // 저장이 막혀도 이번에는 닫힌다
            }
          }}
          className="shrink-0 rounded-lg px-2 py-1 text-sm font-bold text-ink/70 hover:text-ink"
          aria-label="설치 안내 닫기"
        >
          ✕
        </button>
      </section>
    );
  }

  return (
    <section className="card-panel flex flex-col gap-2" aria-label="앱으로 설치하기">
      <h2 className="section-title">앱으로 설치하기</h2>
      {standalone ? (
        <p className="text-sm font-bold text-mint-strong">✓ 홈 화면 앱으로 쓰고 있어요. 기록이 지워지지 않게 보관돼요.</p>
      ) : (
        <>
          <p className="text-sm text-ink/70">
            홈 화면에 설치하면 주소창 없이 앱처럼 열리고, 인터넷이 없어도 풀 수 있어요. 아이폰·아이패드는 설치해 두면 한동안
            안 열어도 기록이 지워지지 않아요.
          </p>
          {canPrompt ? (
            <button type="button" onClick={install} className="btn-primary self-start">
              앱으로 설치하기
            </button>
          ) : ios ? (
            <IosSteps />
          ) : (
            <p className="text-sm text-ink/70">이 브라우저에서는 주소창 오른쪽의 설치 아이콘이나 메뉴의 &ldquo;앱 설치&rdquo;로 설치할 수 있어요.</p>
          )}
          {message && <p className="text-sm font-bold text-ink/70">{message}</p>}
        </>
      )}
    </section>
  );
}
