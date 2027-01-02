"use client";

type Props = {
  /** 계산용 기호로 넣는다: 숫자, x, y, +, -, (, ), ., /, ^2 */
  onInsert: (token: string) => void;
  onBackspace: () => void;
  onClear: () => void;
};

/** [보이는 글자, 넣는 기호, 읽어 줄 이름] */
const ROWS: [string, string, string][][] = [
  [["7", "7", "7"], ["8", "8", "8"], ["9", "9", "9"], ["x", "x", "x"], ["y", "y", "y"]],
  [["4", "4", "4"], ["5", "5", "5"], ["6", "6", "6"], ["+", "+", "더하기"], ["−", "-", "빼기"]],
  [["1", "1", "1"], ["2", "2", "2"], ["3", "3", "3"], ["(", "(", "여는 괄호"], [")", ")", "닫는 괄호"]],
  [["0", "0", "0"], [".", ".", "소수점"], ["x²", "^2", "제곱"], ["÷", "/", "나누기"]],
];

/** 중고등 "식" 자판: 숫자 + 문자(x, y) + 연산 기호 + 괄호 */
export function ExpressionKeypad({ onInsert, onBackspace, onClear }: Props) {
  return (
    <div className="expression-keys grid grid-cols-5 gap-1.5" role="group" aria-label="식 자판">
      {ROWS.flat().map(([label, token, name]) => (
        <button
          key={label}
          type="button"
          onClick={() => onInsert(token)}
          aria-label={name}
          className={`keypad-btn min-h-[3rem] text-xl ${
            /^[xy]$/.test(token) ? "!bg-brand-soft !text-brand-strong" : /[0-9.]/.test(token) ? "" : "keypad-btn-muted"
          }`}
        >
          {label}
        </button>
      ))}
      <button type="button" onClick={onBackspace} className="keypad-btn keypad-btn-muted min-h-[3rem]" aria-label="한 글자 지우기">
        ⌫
      </button>
      <button type="button" onClick={onClear} className="keypad-btn keypad-btn-muted key-clear col-span-5 min-h-[2.5rem] text-sm">
        전체 지우기
      </button>
    </div>
  );
}
