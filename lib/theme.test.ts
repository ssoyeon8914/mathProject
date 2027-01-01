import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { THEME_BOOT_SCRIPT, THEME_STORAGE_KEY, applyTheme } from "@/lib/theme";

let data: Map<string, string>;
let root: { dataset: Record<string, string> };

beforeEach(() => {
  data = new Map();
  root = { dataset: {} };
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  });
  vi.stubGlobal("document", { documentElement: root });
});
afterEach(() => vi.unstubAllGlobals());

/** 브라우저가 <head>에서 실행하는 것처럼 스크립트를 돌린다 */
const boot = () => new Function(THEME_BOOT_SCRIPT)();

describe("theme", () => {
  it("applies and remembers the secondary theme for grade 7+", () => {
    applyTheme(8);
    expect(root.dataset.theme).toBe("secondary");
    expect(data.get(THEME_STORAGE_KEY)).toBe("secondary");
    applyTheme(3);
    expect(root.dataset.theme).toBeUndefined();
    expect(data.get(THEME_STORAGE_KEY)).toBe("");
  });

  it("boot script restores the remembered theme before the page paints", () => {
    data.set(THEME_STORAGE_KEY, "secondary");
    boot();
    expect(root.dataset.theme).toBe("secondary");
  });

  it("boot script leaves the elementary theme alone and never throws", () => {
    boot();
    expect(root.dataset.theme).toBeUndefined();
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
    });
    expect(boot).not.toThrow();
  });
});
