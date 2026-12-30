import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * 서버 렌더·첫 하이드레이션에서는 false, 그 뒤 클라이언트에서는 true.
 * localStorage/sessionStorage를 읽는 값은 이 값이 true일 때만 계산해야
 * 하이드레이션 불일치가 나지 않는다.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
