// @vitest-environment jsdom
/** 프로필 화면: 보호자 계정 · 아이 프로필(기본 학년) 테스트 */
import type { ReactNode } from "react";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileClient } from "@/components/ProfileClient";
import { HomeClient } from "@/components/HomeClient";
import { renderWithAuth, resetBrowser } from "@/test/screen-setup";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/profile" }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)));

beforeEach(() => resetBrowser("민수"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("아이 프로필 (기기 저장 모드)", () => {
  it("예전 프로필이 첫 아이로 보이고, 아이를 추가·바꾸기·고치기·지우기 한다", async () => {
    await renderWithAuth(<ProfileClient />);
    const list = () => screen.getByRole("region", { name: "아이 프로필" });
    expect(within(list()).getByText("민수")).toBeTruthy();

    const form = screen.getByRole("form", { name: "아이 추가" });
    fireEvent.change(within(form).getByLabelText("이름"), { target: { value: "지우" } });
    fireEvent.click(within(form).getByRole("radio", { name: "중1" }));
    fireEvent.click(within(form).getByRole("button", { name: "추가하기" }));
    await flush();
    expect(screen.getByText("지우를 중1로 추가했어요.")).toBeTruthy();
    expect(within(list()).getByText("기본 학년 중1")).toBeTruthy();

    fireEvent.click(within(list()).getByRole("button", { name: "이 아이로" }));
    expect(within(list()).getByText("기본 학년 중1 · 지금 쓰는 중")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "지우 고치기" }));
    fireEvent.click(within(screen.getByRole("form", { name: "지우 고치기" })).getByRole("radio", { name: "중2" }));
    fireEvent.click(screen.getByRole("button", { name: "저장" }));
    await flush();
    expect(within(list()).getByText(/기본 학년 중2/)).toBeTruthy();

    vi.stubGlobal("confirm", vi.fn(() => true));
    fireEvent.click(screen.getByRole("button", { name: "지우 지우기" }));
    await flush();
    expect(within(list()).queryByText("지우")).toBeNull();
  });

  it("지우기를 확인 창에서 취소하면 지우지 않는다", async () => {
    await renderWithAuth(<ProfileClient />);
    vi.stubGlobal("confirm", vi.fn(() => false));
    fireEvent.click(screen.getByRole("button", { name: "민수 지우기" }));
    await flush();
    expect(screen.getByText("민수")).toBeTruthy();
  });
});

describe("서버 모드(로그인 계정)", () => {
  const me = (admin = false) =>
    new Response(JSON.stringify({ ok: true, account: { id: "mom", name: "mom", admin } }), { status: 200, headers: { "Content-Type": "application/json" } });

  it("로그인 계정·로그아웃을 보여 주고, 사용자 관리는 관리자에게만 보인다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => me()));
    await renderWithAuth(<ProfileClient />);
    expect(screen.getByText("mom")).toBeTruthy();
    expect(screen.getByRole("link", { name: "로그아웃" }).getAttribute("href")).toBe("/_auth/logout");
    expect(screen.queryByRole("link", { name: /사용자 관리/ })).toBeNull();
    cleanup();
    vi.stubGlobal("fetch", vi.fn(async () => me(true)));
    await renderWithAuth(<ProfileClient />);
    expect(screen.getByRole("link", { name: /사용자 관리/ }).getAttribute("href")).toBe("/admin");
  });

  it("아이를 모두 지우면 홈이 추가를 안내한다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => me()));
    localStorage.setItem("math-kids:account:mom:children", "[]");
    await renderWithAuth(<HomeClient />);
    expect(screen.getByText("아이 프로필을 먼저 추가해 주세요")).toBeTruthy();
  });

  it("아이의 기본 학년으로 홈이 시작한다 (중1 → 기술 트리·남색 화면)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => me()));
    localStorage.setItem("math-kids:account:mom:children", JSON.stringify([{ id: "kid-7", name: "지우", grade: 7 }]));
    await renderWithAuth(<HomeClient />);
    expect(screen.getByText("중1")).toBeTruthy();
    expect(screen.getByRole("list", { name: "단원 트리" })).toBeTruthy();
    expect(document.documentElement.dataset.theme).toBe("secondary");
  });
});
