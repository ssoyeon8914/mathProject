"use client";

import type { ReactNode } from "react";
import type { MapNode, Stars } from "@/lib/adventure";

export function StarRow({ stars, className = "" }: { stars: Stars; className?: string }) {
  return (
    <span className={`tracking-wider ${className}`} aria-label={`별 ${stars}개`}>
      <span className="text-amber-400" aria-hidden>
        {"★".repeat(stars)}
      </span>
      <span className="text-ink/15" aria-hidden>
        {"★".repeat(3 - stars)}
      </span>
    </span>
  );
}

/** 정거장 가로 위치(%). 지그재그로 내려가며 길을 만든다. */
const X_PATTERN = [24, 72, 48, 20, 70, 44];
const ROW = 104; // 정거장 사이 세로 간격(px)
const TOP = 74; // 첫 정거장 위 "지금 여기!" 깃발이 지도 밖으로 잘리지 않게

type Props = {
  nodes: MapNode[];
  selectedId: string;
  onSelect: (topicId: string) => void;
  /** "지금 여기" 옆에 함께 서 있는 캐릭터 (성장 장치) */
  companion?: ReactNode;
  /** map: 초등 탐험 지도 · tree: 중고등 기술 트리 (같은 데이터, 다른 모양) */
  variant?: "map" | "tree";
};

/**
 * 탐험 지도: 단원을 위에서 아래로 이어지는 정거장으로 보여 준다.
 * 별 2개 이상은 초록(잘함), "지금 여기"는 주황, 나머지는 흰색.
 */
export function AdventureMap({ nodes, selectedId, onSelect, companion, variant = "map" }: Props) {
  if (variant === "tree") return <SkillTree nodes={nodes} selectedId={selectedId} onSelect={onSelect} />;
  const points = nodes.map((_, i) => ({ x: X_PATTERN[i % X_PATTERN.length], y: TOP + i * ROW }));
  const height = TOP + (nodes.length - 1) * ROW + 86;
  // 정거장끼리 부드러운 곡선으로 잇는다 (x는 %, y는 px이므로 viewBox 가로를 100으로 둔다)
  const path = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = points[i - 1];
      const mid = (prev.y + p.y) / 2;
      return `C ${prev.x} ${mid}, ${p.x} ${mid}, ${p.x} ${p.y}`;
    })
    .join(" ");

  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-surface to-brand-soft/60 shadow-[0_4px_0_var(--color-surface-line)]"
      style={{ height }}
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          d={path}
          fill="none"
          stroke="white"
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray="1 20"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <ol className="absolute inset-0" aria-label="탐험 지도">
        {nodes.map((node, i) => {
          const { x, y } = points[i];
          const done = node.stars >= 2;
          const selected = node.topic.id === selectedId;
          return (
            <li key={node.topic.id} className="absolute w-28 -translate-x-1/2 text-center" style={{ left: `${x}%`, top: y - 34 }}>
              {node.isCurrent && (
                // 고른 정거장 테두리(4px + 간격 2px)와 떠 있는 움직임(5px)이 닿지 않게 위로 띄우고, 항상 위에 그린다
                <span className="absolute -top-9 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-ink px-2 py-0.5 text-[11px] font-bold whitespace-nowrap text-white">
                  지금 여기!
                </span>
              )}
              <button
                type="button"
                onClick={() => onSelect(node.topic.id)}
                aria-pressed={selected}
                aria-label={`${node.topic.name}, 별 ${node.stars}개${node.isCurrent ? ", 지금 여기" : ""}`}
                className={`mx-auto flex h-[68px] w-[68px] items-center justify-center rounded-full font-[family-name:var(--font-display)] text-2xl transition active:translate-y-1 ${
                  done
                    ? "bg-mint-strong text-white shadow-[0_5px_0_#05634a]"
                    : node.isCurrent
                      ? "bg-brand text-white shadow-[0_5px_0_var(--color-brand-shadow)]"
                      : "bg-white text-ink/70 shadow-[0_5px_0_var(--color-surface-line)]"
                } ${selected ? "ring-4 ring-ink/80 ring-offset-2 ring-offset-transparent" : ""} ${
                  node.isCurrent ? "motion-safe:animate-[bob_1.6s_ease-in-out_infinite]" : ""
                }`}
              >
                {node.topic.symbol}
              </button>
              <span className="mt-2 inline-block rounded-lg bg-white/90 px-1.5 text-xs font-bold text-ink">
                {node.topic.name}
              </span>
              <StarRow stars={node.stars} className="block text-xs" />
            </li>
          );
        })}
      </ol>

      {companion &&
        (() => {
          const i = nodes.findIndex((n) => n.isCurrent);
          if (i < 0) return null;
          const { x, y } = points[i];
          // 정거장 반대쪽(가운데 쪽)에 선다
          const side = x > 50 ? -1 : 1;
          return (
            <div
              className="pointer-events-none absolute -translate-x-1/2"
              style={{ left: `calc(${x}% + ${side * 66}px)`, top: y - 30 }}
              aria-hidden
            >
              {companion}
            </div>
          );
        })()}
    </div>
  );
}

/** 중고등 기술 트리: 단원 카드를 위에서 아래로 잇고, 앞 단원을 안 했으면 잠근다 */
function SkillTree({ nodes, selectedId, onSelect }: Pick<Props, "nodes" | "selectedId" | "onSelect">) {
  return (
    <ol className="relative flex flex-col gap-3 rounded-3xl bg-white p-4 shadow-[0_4px_0_var(--color-surface-line)]" aria-label="단원 트리">
      <span className="absolute top-8 bottom-8 left-[2.6rem] w-0.5 bg-surface-line" aria-hidden />
      {nodes.map((node) => {
        const selected = node.topic.id === selectedId;
        const status = node.locked
          ? `🔒 ${node.lockedBy.map((t) => t.name).join(", ")} 먼저`
          : node.progress.total === 0
            ? node.isCurrent
              ? "지금 할 차례"
              : "아직 안 함"
            : `정답률 ${node.progress.percent}% · ${node.progress.sessions}번`;
        return (
          <li key={node.topic.id} className="relative">
            <button
              type="button"
              onClick={() => onSelect(node.topic.id)}
              aria-pressed={selected}
              aria-label={`${node.topic.name}, 별 ${node.stars}개${node.locked ? ", 잠김" : ""}${node.isCurrent ? ", 지금 할 차례" : ""}`}
              className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${
                selected ? "border-brand bg-brand-soft" : node.isCurrent ? "border-brand/50 bg-white" : "border-surface-line bg-white"
              } ${node.locked ? "opacity-55" : ""}`}
            >
              <span
                className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold ${
                  node.stars >= 2 ? "bg-mint-strong text-white" : node.isCurrent ? "bg-brand text-white" : "bg-surface text-ink/70"
                }`}
              >
                {node.topic.symbol}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-ink">{node.topic.name}</span>
                <span className="block text-xs text-ink/70">{status}</span>
              </span>
              <StarRow stars={node.stars} className="shrink-0 text-sm" />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
