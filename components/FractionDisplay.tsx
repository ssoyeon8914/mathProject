"use client";

type Props = {
  numerator: string;
  denominator: string;
  activePart: "num" | "den";
  onSelectPart: (part: "num" | "den") => void;
};

export function FractionDisplay({
  numerator,
  denominator,
  activePart,
  onSelectPart,
}: Props) {
  return (
    <div className="flex flex-col items-center gap-1" aria-label="분수 입력">
      <button
        type="button"
        onClick={() => onSelectPart("num")}
        className={`min-w-[4.5rem] rounded-xl px-4 py-2 text-3xl font-bold tabular-nums transition ${
          activePart === "num"
            ? "bg-brand text-white ring-4 ring-brand-line"
            : "bg-white text-ink ring-2 ring-surface-line"
        }`}
        aria-pressed={activePart === "num"}
        aria-label="분자"
      >
        {numerator || "?"}
      </button>
      <div className="h-1 w-20 rounded-full bg-ink" />
      <button
        type="button"
        onClick={() => onSelectPart("den")}
        className={`min-w-[4.5rem] rounded-xl px-4 py-2 text-3xl font-bold tabular-nums transition ${
          activePart === "den"
            ? "bg-brand text-white ring-4 ring-brand-line"
            : "bg-white text-ink ring-2 ring-surface-line"
        }`}
        aria-pressed={activePart === "den"}
        aria-label="분모"
      >
        {denominator || "?"}
      </button>
    </div>
  );
}
