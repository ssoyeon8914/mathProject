/** 꾸미기 아이템 (레벨이 되면 열린다) */
export type Item = { id: string; name: string; emoji: string; level: number };

/** 세트 하나를 끝내고 받은 보상 */
export type Reward = {
  /** 맞힌 문제로 받은 간식 */
  earned: number;
  /** 오늘 첫 세트 연속 출석 보너스 */
  bonus: number;
  streak: number;
  levelBefore: number;
  levelAfter: number;
  /** 이번에 새로 열린 아이템 */
  newItems: Item[];
};
