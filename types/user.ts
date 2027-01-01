import type { Grade } from "@/types/problem";

export type UserMode = "guest" | "named";

export interface UserProfile {
  /** Stable local id, e.g. guest-k3f9a2 or named-a1b2c3 */
  id: string;
  displayName: string;
  mode: UserMode;
  createdAt: number;
  lastSeenAt: number;
  /** 기본 학년(아이 프로필). 홈이 시작하는 학년·대시보드·화면 색의 기준이 된다 */
  grade?: Grade;
}

export const DISPLAY_NAME_MIN = 1;
export const DISPLAY_NAME_MAX = 12;
