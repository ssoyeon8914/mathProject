import { expect, it } from "vitest";
import { GRADES } from "@/lib/curriculum/topics";
import { timeLimitLabel, timeLimitSeconds } from "@/lib/time-limit";

it("학년·난이도별 문제당 시간이 정한 표와 같다", () => {
  const table = GRADES.map((g) => (["easy", "medium", "hard"] as const).map((d) => timeLimitSeconds(g, d, 1)));
  expect(table).toEqual([
    [30, 40, 50],
    [30, 40, 50],
    [30, 45, 60],
    [30, 45, 60],
    [45, 60, 75],
    [45, 60, 75],
    [45, 60, 90],
    [45, 60, 90],
    [45, 60, 90],
    [60, 90, 120],
    [60, 90, 150],
    [60, 90, 150],
  ]);
});

it("전체 시간은 문제 수만큼 늘고, 분·초로 읽어 준다", () => {
  expect(timeLimitLabel(timeLimitSeconds(2, "hard", 10))).toBe("8분 20초");
  expect(timeLimitLabel(timeLimitSeconds(12, "hard", 10))).toBe("25분");
  expect(timeLimitLabel(45)).toBe("45초");
});
