/**
 * 탭·라디오처럼 "하나만 고르는" 묶음의 화살표 키 이동 (WAI-ARIA 권장 동작).
 * ←/↑ 이전, →/↓ 다음(끝에서 처음으로), Home 처음, End 끝. 해당 키가 아니면 null.
 */
export function rovingIndex(key: string, index: number, length: number): number | null {
  if (length === 0) return null;
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return (index + 1) % length;
    case "ArrowLeft":
    case "ArrowUp":
      return (index - 1 + length) % length;
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
}
