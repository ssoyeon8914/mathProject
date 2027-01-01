// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProgressBar } from "@/components/ProgressBar";

afterEach(() => cleanup());

function bar(total: number, results: boolean[] = [true, false]) {
  render(<ProgressBar results={results} total={total} current={results.length} />);
  return screen.getByRole("progressbar");
}

describe("진행 막대", () => {
  it("문제 수만큼 칸을 그리고 맞음·틀림·지금을 색으로 나눈다", () => {
    const el = bar(10);
    const cells = [...el.children];
    expect(cells).toHaveLength(10);
    expect(cells[0].className).toContain("bg-mint");
    expect(cells[1].className).toContain("bg-oops");
    expect(cells[2].className).toContain("bg-ink");
    expect(el.getAttribute("aria-label")).toBe("10문제 중 2문제 풀었어요. 맞힌 문제 1개");
  });

  it("문제가 많으면 칸 간격을 줄이거나 없애서 막대가 사라지지 않게 한다", () => {
    expect(bar(20).className).toContain("gap-1");
    cleanup();
    expect(bar(40).className).toContain("gap-px");
    cleanup();
    const many = bar(100);
    expect(many.className).not.toMatch(/gap-/);
    expect(many.children).toHaveLength(100);
  });
});
