"use client";

export type FractionPart = "whole" | "num" | "den";

type Props = {
  /** 대분수 칸. undefined면 자연수 칸을 보이지 않는다. */
  whole?: string;
  numerator: string;
  denominator: string;
  activePart: FractionPart;
  onSelectPart: (part: FractionPart) => void;
  /** 휴대폰에서 낮게 그린다 */
  compact?: boolean;
};

function Box({
  value,
  label,
  active,
  onClick,
  large = false,
  compact = false,
}: {
  value: string;
  label: string;
  active: boolean;
  onClick: () => void;
  large?: boolean;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-[4.5rem] rounded-2xl px-4 font-[family-name:var(--font-display)] tabular-nums transition ${
        large ? "py-4 text-5xl" : "py-1.5 text-4xl"
      } ${compact ? "max-sm:py-1 max-sm:text-2xl" : ""} ${active ? "bg-brand-soft text-brand-strong ring-4 ring-brand" : "bg-surface text-ink ring-2 ring-surface-line"}`}
      aria-pressed={active}
      aria-label={label}
    >
      {value || <span className="text-ink/25">?</span>}
    </button>
  );
}

/** 분수 모양 입력 칸 (대분수면 왼쪽에 자연수 칸) */
export function FractionDisplay({ whole, numerator, denominator, activePart, onSelectPart, compact }: Props) {
  return (
    <div className="flex items-center gap-3" aria-label="분수 입력">
      {whole !== undefined && (
        <Box value={whole} label="자연수" active={activePart === "whole"} onClick={() => onSelectPart("whole")} large compact={compact} />
      )}
      <div className="flex flex-col items-center gap-1.5">
        <Box value={numerator} label="분자" active={activePart === "num"} onClick={() => onSelectPart("num")} compact={compact} />
        <div className="h-1 w-20 rounded-full bg-ink" />
        <Box value={denominator} label="분모" active={activePart === "den"} onClick={() => onSelectPart("den")} compact={compact} />
      </div>
    </div>
  );
}
