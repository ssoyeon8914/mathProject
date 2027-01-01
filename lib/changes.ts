/** 기록이 바뀌었다는 신호와 이 기기의 id. 저장 코드(storage·growth·account)와 동기화(sync)를 이어 준다 */

export const CHANGED_EVENT = "math-kids:changed";
const DEVICE_KEY = "math-kids:device-id";

/** 동기화할 기록을 저장한 뒤에 부른다 */
export function markChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent?.(new Event(CHANGED_EVENT));
}

/** 이 브라우저의 id. 간식을 기기마다 따로 세는 데만 쓴다 */
export function deviceId(): string {
  try {
    const saved = localStorage.getItem(DEVICE_KEY);
    if (saved) return saved;
    const id = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(DEVICE_KEY, id);
    return id;
  } catch {
    return "old";
  }
}
