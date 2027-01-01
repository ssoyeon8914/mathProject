"use client";

import { useState } from "react";
import type { ProblemVisual as Visual } from "@/types/problem";

/** 사과 하나. 누르면 몇 번째로 셌는지 숫자가 뜬다. */
function Apple({ label, crossed = false, onTap }: { label?: number; crossed?: boolean; onTap?: () => void }) {
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={!onTap}
      className={`relative h-9 w-9 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ff8787,#e03131)] transition active:scale-95 ${
        crossed ? "opacity-35" : ""
      }`}
      aria-label={crossed ? "지운 사과" : label ? `${label}번째 사과` : "사과"}
    >
      <span className="absolute -top-1.5 left-[15px] h-2.5 w-1 rounded bg-[#7a4a1c]" aria-hidden />
      <span className="absolute -top-2 left-[18px] h-2 w-2.5 rounded-[0_8px_0_8px] bg-[#51cf66]" aria-hidden />
      {label !== undefined && (
        <span className="absolute inset-0 flex items-center justify-center font-[family-name:var(--font-display)] text-base text-white">
          {label}
        </span>
      )}
      {crossed && <span className="absolute inset-x-0 top-1/2 h-1 -rotate-45 rounded bg-ink" aria-hidden />}
    </button>
  );
}

/** 사과 그림: 눌러서 하나씩 세어 볼 수 있다 */
function Objects({ op, a, b }: { op: "+" | "−"; a: number; b: number }) {
  // 누른 사과의 순서(1, 2, 3…)
  const [counted, setCounted] = useState<number[]>([]);
  const tap = (i: number) =>
    setCounted((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  const labelOf = (i: number) => (counted.includes(i) ? counted.indexOf(i) + 1 : undefined);

  // 5개씩 한 줄(10칸 틀처럼)로 놓아 세기 쉽게 한다
  const group = "grid justify-items-center gap-1.5 rounded-2xl bg-oops-soft p-2.5";
  const cols = (n: number) => ({ gridTemplateColumns: `repeat(${Math.min(Math.max(n, 1), 5)}, auto)` });
  if (op === "+") {
    return (
      <div className="flex flex-col items-center gap-1.5">
        <div className={group} style={cols(a)}>
          {Array.from({ length: a }, (_, i) => (
            <Apple key={i} label={labelOf(i)} onTap={() => tap(i)} />
          ))}
        </div>
        <span className="font-[family-name:var(--font-display)] text-2xl leading-none text-ink/50">+</span>
        <div className={group} style={cols(b)}>
          {Array.from({ length: b }, (_, i) => (
            <Apple key={i} label={labelOf(a + i)} onTap={() => tap(a + i)} />
          ))}
        </div>
        <p className="text-xs font-bold text-ink/60">사과를 누르면 하나씩 셀 수 있어요</p>
      </div>
    );
  }
  // 빼기: a개 중 뒤의 b개를 지운 모습
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={group} style={cols(a)}>
        {Array.from({ length: a }, (_, i) =>
          i >= a - b ? <Apple key={i} crossed /> : <Apple key={i} label={labelOf(i)} onTap={() => tap(i)} />,
        )}
      </div>
      <p className="text-xs font-bold text-ink/60">
        {a}개 중 {b}개를 지웠어요. 남은 사과를 세어 봐요
      </p>
    </div>
  );
}

/** 곱셈: each개씩 groups묶음 */
function ArrayGroups({ each, groups }: { each: number; groups: number }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      {Array.from({ length: groups }, (_, g) => (
        <div key={g} className="flex gap-1 rounded-full bg-brand-soft px-2 py-1">
          {Array.from({ length: each }, (_, i) => (
            <span key={i} className="h-4 w-4 rounded-full bg-brand-bright" />
          ))}
        </div>
      ))}
      <p className="mt-1 text-xs font-bold text-ink/60">
        {each}개씩 {groups}묶음
      </p>
    </div>
  );
}

/** 분수 막대: 두 분수와 결과를 칸으로 */
function FractionBars({ op, den, a, b }: { op: "+" | "−"; den: number; a: number; b: number }) {
  const bar = (filled: (i: number) => string, label: string) => (
    <div className="flex items-center gap-2">
      <span className="w-12 text-right font-[family-name:var(--font-display)] text-lg text-ink">{label}</span>
      <div className="flex h-8 flex-1 overflow-hidden rounded-lg border-2 border-ink">
        {Array.from({ length: den }, (_, i) => (
          <span key={i} className={`flex-1 border-r-2 border-ink last:border-r-0 ${filled(i)}`} />
        ))}
      </div>
    </div>
  );
  const A = "bg-[#4dabf7]";
  const B = "bg-[#ffd43b]";
  return (
    <div className="flex w-full flex-col gap-2">
      {bar((i) => (i < a ? A : ""), `${a}/${den}`)}
      {bar((i) => (i < b ? B : ""), `${b}/${den}`)}
      {op === "+"
        ? bar((i) => (i < a ? A : i < a + b ? B : ""), "?")
        : bar((i) => (i < a - b ? A : i < a ? "bg-[repeating-linear-gradient(45deg,#fff,#fff_4px,#e5e7eb_4px,#e5e7eb_8px)]" : ""), "?")}
      <p className="text-xs font-bold text-ink/60">
        {op === "+" ? "색칠된 칸을 모두 세어 봐요" : `${a}칸에서 ${b}칸을 빼면 몇 칸이 남을까요?`} (한 칸 = 1/{den})
      </p>
    </div>
  );
}

/** 일차방정식 저울: 양쪽 무게가 같다 */
function Balance({ xCount, ones, right }: { xCount: number; ones: number; right: number }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex w-full items-end justify-between px-1">
        <div className="flex flex-wrap justify-center gap-1">
          {Array.from({ length: xCount }, (_, i) => (
            <span key={`x${i}`} className="flex h-8 w-9 items-center justify-center rounded-lg bg-[#7048e8] text-sm font-black text-white">
              x
            </span>
          ))}
          {Array.from({ length: ones }, (_, i) => (
            <span key={`o${i}`} className="flex h-8 w-5 items-center justify-center rounded-md bg-amber-400 text-xs font-black text-ink">
              1
            </span>
          ))}
        </div>
        <span className="flex h-8 min-w-12 items-center justify-center rounded-lg bg-ink/10 px-2 font-black text-ink">{right}</span>
      </div>
      <div className="mt-1 h-2 w-full rounded bg-ink" />
      <div className="h-10 w-2 bg-ink" />
      <div className="h-2 w-24 rounded bg-ink" />
      <p className="mt-2 text-xs font-bold text-ink/60">양쪽 무게가 같아요. 양쪽에서 똑같이 빼거나 나눠 봐요.</p>
    </div>
  );
}

export function ProblemVisual({ visual }: { visual: Visual }) {
  return (
    <div className="rounded-3xl bg-white p-4 shadow-[0_3px_0_var(--color-surface-line)]" aria-label="그림으로 보기">
      {visual.kind === "objects" && <Objects op={visual.op} a={visual.a} b={visual.b} />}
      {visual.kind === "array" && <ArrayGroups each={visual.each} groups={visual.groups} />}
      {visual.kind === "balance" && <Balance xCount={visual.xCount} ones={visual.ones} right={visual.right} />}
      {visual.kind === "fractionBars" && (
        <FractionBars op={visual.op} den={visual.den} a={visual.a} b={visual.b} />
      )}
    </div>
  );
}
