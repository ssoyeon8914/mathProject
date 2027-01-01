"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { Kongi } from "@/components/Kongi";
import { ITEMS, equipItem, getGrowth, levelProgress } from "@/lib/growth";
import { useSecondaryTheme } from "@/lib/use-secondary-theme";

/** 옷장: 콩이의 레벨·간식을 보고, 열린 아이템을 입힌다 */
export function ClosetClient() {
  const { user, ready } = useAuth();
  const secondary = useSecondaryTheme();
  // 아이템을 바꾼 뒤 저장소를 다시 읽게 하는 카운터
  const [version, setVersion] = useState(0);
  const growth = useMemo(() => {
    void version;
    return ready && user ? getGrowth() : null;
  }, [ready, user, version]);

  if (!growth) {
    return <p className="py-16 text-center text-sm text-ink/70">불러오는 중…</p>;
  }

  const { level, toNext, ratio } = levelProgress(growth.snacks);

  // 중고등: 캐릭터·꾸미기 대신 레벨 배지와 XP만 보여 준다
  if (secondary) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-8">
        <section className="card-panel flex flex-col items-center gap-3 text-center">
          <h1 className="section-title self-start">레벨</h1>
          <div className="flex h-28 w-28 flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-brand-bright to-brand-strong text-white shadow-[0_5px_0_var(--color-brand-shadow)]">
            <span className="text-xs font-bold text-white">LEVEL</span>
            <span className="text-5xl font-black leading-none">{level}</span>
          </div>
          <p className="text-sm text-ink/70">
            XP {growth.snacks}
            {growth.streak > 1 && ` · 🔥 ${growth.streak}일 연속`}
          </p>
          <LevelBar ratio={ratio} label={`다음 레벨까지 XP ${toNext}`} />
          <p className="text-xs text-ink/70">맞힌 문제 하나에 XP 1, 날마다 이어서 풀면 보너스를 받아요.</p>
        </section>
        <Link href="/" className="btn-primary text-center text-lg">
          문제 풀러 가기
        </Link>
      </div>
    );
  }

  function wear(id: string | null) {
    if (equipItem(id)) setVersion((v) => v + 1);
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-4 pb-8 md:max-w-2xl lg:grid lg:max-w-5xl lg:grid-cols-2">
      <section className="card-panel flex flex-col items-center gap-3 bg-gradient-to-b from-brand-soft to-white pt-10 text-center">
        <Kongi size={140} equipped={growth.equipped} mood="happy" />
        <div>
          <p className="font-[family-name:var(--font-display)] text-3xl text-ink">콩이 Lv.{level}</p>
          <p className="text-sm text-ink/70">
            간식 🍪 {growth.snacks}개{growth.streak > 1 && ` · 🔥 ${growth.streak}일 연속`}
          </p>
        </div>
        <LevelBar ratio={ratio} label={`다음 레벨까지 간식 ${toNext}개`} />
        <p className="text-xs text-ink/70">문제를 맞히면 하나에 간식 1개, 날마다 이어서 풀면 보너스를 받아요.</p>
      </section>

      <section className="card-panel">
        <div className="flex items-center justify-between">
          <h1 className="section-title">옷장</h1>
          {growth.equipped && (
            <button type="button" onClick={() => wear(null)} className="text-sm font-bold text-ink/70 underline">
              벗기기
            </button>
          )}
        </div>
        <ul className="mt-3 grid grid-cols-4 gap-2">
          {ITEMS.map((item) => {
            const open = item.level <= level;
            const on = growth.equipped === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => wear(on ? null : item.id)}
                  aria-pressed={on}
                  className={`flex w-full flex-col items-center gap-1 rounded-2xl p-2 text-xs font-bold ${
                    on
                      ? "bg-brand-soft text-brand-strong ring-4 ring-brand"
                      : open
                        ? "bg-surface text-ink shadow-[0_3px_0_var(--color-surface-line)]"
                        : "bg-ink/5 text-ink/40"
                  }`}
                >
                  <span className={`text-3xl ${open ? "" : "opacity-30 grayscale"}`} aria-hidden>
                    {item.emoji}
                  </span>
                  {open ? item.name : `Lv.${item.level}`}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <Link href="/" className="btn-primary text-center text-lg lg:col-span-2 lg:w-96 lg:justify-self-center">
        간식 모으러 가기
      </Link>
    </div>
  );
}

function LevelBar({ ratio, label }: { ratio: number; label: string }) {
  const percent = Math.round(ratio * 100);
  return (
    <div className="w-full">
      <div
        className="h-3 overflow-hidden rounded-full bg-brand-line"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={label}
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-xs font-bold text-ink/70">{label}</p>
    </div>
  );
}
