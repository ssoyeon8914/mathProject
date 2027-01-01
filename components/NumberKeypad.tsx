"use client";

export type ExtraKey = {
  label: string;
  ariaLabel: string;
  onPress: () => void;
};

type Props = {
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  /** 소수점(.)·음수(−)·다음 칸처럼 문제에 따라 붙는 키. 0 왼쪽부터 채운다. */
  extraKeys?: ExtraKey[];
  disabled?: boolean;
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

export function NumberKeypad({ onDigit, onBackspace, onClear, extraKeys = [], disabled = false }: Props) {
  const [first, second] = extraKeys;
  const clear = (
    <button type="button" disabled={disabled} onClick={onClear} className="keypad-btn keypad-btn-muted">
      전체 지우기
    </button>
  );
  const extra = (key: ExtraKey) => (
    <button
      type="button"
      disabled={disabled}
      onClick={key.onPress}
      className="keypad-btn keypad-btn-muted"
      aria-label={key.ariaLabel}
    >
      {key.label}
    </button>
  );

  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="숫자 자판">
      {KEYS.map((key) => (
        <button key={key} type="button" disabled={disabled} onClick={() => onDigit(key)} className="keypad-btn">
          {key}
        </button>
      ))}
      {first ? extra(first) : clear}
      <button type="button" disabled={disabled} onClick={() => onDigit("0")} className="keypad-btn">
        0
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onBackspace}
        className="keypad-btn keypad-btn-muted"
        aria-label="한 글자 지우기"
      >
        ⌫
      </button>
      {second && (
        <>
          {extra(second)}
          <div className="col-span-2 grid">{clear}</div>
        </>
      )}
    </div>
  );
}
