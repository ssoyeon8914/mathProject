// @vitest-environment jsdom
/** "앱으로 설치하기" (PWA) 화면 테스트 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InstallApp } from "@/components/InstallApp";
import { initPwa, resetPwaForTest } from "@/lib/pwa";

/** 크롬이 보내는 설치 이벤트를 흉내 낸다 */
function fireInstallPrompt(outcome: "accepted" | "dismissed" = "accepted") {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome }),
  });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

const setUserAgent = (ua: string) => Object.defineProperty(navigator, "userAgent", { value: ua, configurable: true });

beforeEach(() => {
  localStorage.clear();
  resetPwaForTest();
  setUserAgent("Mozilla/5.0 (Windows NT 10.0) Chrome/140");
  initPwa();
});
afterEach(() => cleanup());

describe("앱으로 설치하기", () => {
  it("설치 이벤트가 오기 전에는 배너가 없고, 오면 버튼이 생기며 브라우저 설치 창을 띄운다(한 번 쓰면 배너가 사라짐)", async () => {
    render(<InstallApp variant="banner" />);
    expect(screen.queryByRole("button", { name: "앱으로 설치하기" })).toBeNull();

    const event = fireInstallPrompt("dismissed");
    expect(event.defaultPrevented).toBe(true); // 브라우저 기본 안내 대신 앱 안 버튼
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "앱으로 설치하기" }));
    });
    expect(event.prompt).toHaveBeenCalled();
    expect(screen.queryByLabelText("앱으로 설치하기")).toBeNull();
  });

  it("프로필 카드에서 설치하면 결과를 알려 준다", async () => {
    render(<InstallApp variant="card" />);
    fireInstallPrompt("accepted");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "앱으로 설치하기" }));
    });
    expect(screen.getByText("설치했어요! 홈 화면에서 열어 보세요.")).toBeTruthy();
  });

  it("배너를 닫으면 다음에도 보이지 않는다", () => {
    const { unmount } = render(<InstallApp variant="banner" />);
    fireInstallPrompt();
    fireEvent.click(screen.getByRole("button", { name: "설치 안내 닫기" }));
    expect(screen.queryByRole("button", { name: "앱으로 설치하기" })).toBeNull();
    unmount();
    render(<InstallApp variant="banner" />);
    expect(screen.queryByLabelText("앱으로 설치하기")).toBeNull();
  });

  it("아이폰·아이패드는 설치 창 대신 공유 메뉴로 안내한다", () => {
    setUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1");
    render(<InstallApp variant="card" />);
    expect(screen.getByText("공유 버튼(□↑)")).toBeTruthy();
    expect(screen.getByText("홈 화면에 추가")).toBeTruthy();
  });

  it("설치가 끝나면 카드가 '앱으로 쓰고 있어요'로 바뀐다", () => {
    render(<InstallApp variant="card" />);
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.getByText(/홈 화면 앱으로 쓰고 있어요/)).toBeTruthy();
  });
});
