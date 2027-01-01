type Props = {
  /** 지금까지 푼 문제의 정답 여부 (순서대로) */
  results: boolean[];
  total: number;
  /** 지금 푸는 문제 번호 (0부터) */
  current: number;
};

/** 문제 수만큼 칸을 나눠 맞음(초록)·틀림(빨강)·지금(검정)·남음(회색)을 보여 준다. */
export function ProgressBar({ results, total, current }: Props) {
  const correct = results.filter(Boolean).length;
  return (
    <div
      className="flex gap-1"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={results.length}
      aria-label={`${total}문제 중 ${results.length}문제 풀었어요. 맞힌 문제 ${correct}개`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-2 flex-1 rounded-full transition-colors ${
            i < results.length
              ? results[i]
                ? "bg-mint"
                : "bg-oops"
              : i === current
                ? "bg-ink"
                : "bg-ink/10"
          }`}
        />
      ))}
    </div>
  );
}
