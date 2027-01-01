// @vitest-environment jsdom
/** 옷장(초등) · 레벨(중고등) 화면 테스트 */
import type { ReactNode } from "react";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClosetClient } from "@/components/ClosetClient";
import { getGrowth } from "@/lib/growth";
import { renderWithAuth, resetBrowser, seed } from "@/test/screen-setup";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/closet" }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

beforeEach(() => {
  resetBrowser();
  seed("growth", { snacks: 34, lastDay: null, streak: 3, equipped: null });
});
afterEach(() => cleanup());

describe("옷장", () => {
  it("레벨·간식을 보여 주고, 열린 아이템만 입히고 벗길 수 있다", async () => {
    await renderWithAuth(<ClosetClient />);
    expect(screen.getByText("콩이 Lv.3")).toBeTruthy();
    expect(screen.getByText("다음 레벨까지 간식 26개")).toBeTruthy();

    const glasses = screen.getByRole("button", { name: /Lv\.4/ }) as HTMLButtonElement;
    expect(glasses.disabled).toBe(true); // 안경은 Lv.4부터

    fireEvent.click(screen.getByRole("button", { name: /모자/ }));
    expect(getGrowth().equipped).toBe("cap");
    expect(screen.getByRole("img", { name: "모자를 쓴 콩이" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "벗기기" }));
    expect(getGrowth().equipped).toBeNull();
  });

  it("중고등 화면에서는 캐릭터·아이템 대신 레벨 배지와 XP만 보여 준다", async () => {
    document.documentElement.dataset.theme = "secondary";
    await renderWithAuth(<ClosetClient />);
    expect(screen.getByRole("heading", { name: "레벨" })).toBeTruthy();
    expect(screen.getByText("LEVEL")).toBeTruthy();
    expect(screen.getByText(/XP 34/)).toBeTruthy();
    expect(screen.queryByRole("img", { name: /콩이/ })).toBeNull();
    expect(screen.queryByRole("heading", { name: "옷장" })).toBeNull();
  });
});
