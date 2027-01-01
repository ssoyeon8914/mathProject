type Props = {
  /** 지금까지 푼 문제의 정답 여부 (순서대로) */
  results: boolean[];
  total: number;
  /** 지금 푸는 문제 번호 (0부터) */
  current: number;
};

/** 칸 사이를 띄우는 문제 수 한도. 그보다 많으면 간격 때문에 칸이 사라지므로(예: 100문제 = 간격만 396px) 붙여 그린다. */
const GAP_MAX = 20;
const THIN_GAP_MAX = 50;

/**
 * 문제 수만큼 칸을 나눠 맞음(초록)·틀림(빨강)·지금(검정)·남음(회색)을 보여 준다.
 * 문제가 많으면(오답 노트 모두 다시 풀기는 최대 100문제) 칸 간격을 줄이거나 없애서 막대가 늘 보이게 한다.
 */
export function ProgressBar({ results, total, current }: Props) {
  const correct = results.filter(Boolean).length;
  return (
    <div
      className={`flex ${
        total <= GAP_MAX ? "gap-1" : total <= THIN_GAP_MAX ? "gap-px" : "overflow-hidden rounded-full"
      }`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={results.length}
      aria-label={`${total}문제 중 ${results.length}문제 풀었어요. 맞힌 문제 ${correct}개`}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-2 min-w-0 flex-1 transition-colors ${total <= THIN_GAP_MAX ? "rounded-full" : ""} ${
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
