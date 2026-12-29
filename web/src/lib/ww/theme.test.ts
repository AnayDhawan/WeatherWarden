import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The store keeps the pick in module state, so each test loads a fresh copy of the module.
async function load() {
  vi.resetModules();
  return import("./theme");
}

function fakeDevice(light: boolean) {
  window.matchMedia = vi.fn().mockImplementation((q: string) => ({
    matches: q.includes("light") ? light : false,
    media: q,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-ww-scroll");
});

afterEach(() => {
  // jsdom has no matchMedia of its own, so removing ours puts it back as it was
  delete (window as unknown as { matchMedia?: unknown }).matchMedia;
});

describe("theme store", () => {
  it("starts on system, and system is night when the device says nothing", async () => {
    const t = await load();
    expect(t.getChoice()).toBe("system");
    expect(t.getTheme()).toBe("night");
    expect(t.getServerChoice()).toBe("system");
    expect(t.getServerTheme()).toBe("night");
  });

  it("system follows the device", async () => {
    fakeDevice(true);
    const t = await load();
    expect(t.systemTheme()).toBe("day");
    expect(t.getTheme()).toBe("day");
    fakeDevice(false);
    expect(t.systemTheme()).toBe("night");
  });

  it("a saved day or night pick wins over the device", async () => {
    fakeDevice(true);
    window.localStorage.setItem("ww-theme", "night");
    const t = await load();
    expect(t.getChoice()).toBe("night");
    expect(t.getTheme()).toBe("night");
  });

  it("an unknown stored value counts as system", async () => {
    window.localStorage.setItem("ww-theme", "purple");
    const t = await load();
    expect(t.getChoice()).toBe("system");
  });

  it("setChoice saves day and night, removes the entry for system, and tells the subscribers", async () => {
    const t = await load();
    const seen = vi.fn();
    const off = t.subscribeTheme(seen);
    t.setChoice("day");
    expect(window.localStorage.getItem("ww-theme")).toBe("day");
    expect(t.getTheme()).toBe("day");
    t.setChoice("night");
    expect(window.localStorage.getItem("ww-theme")).toBe("night");
    t.setChoice("system");
    expect(window.localStorage.getItem("ww-theme")).toBeNull();
    expect(seen).toHaveBeenCalledTimes(3);
    off();
    t.setChoice("day");
    expect(seen).toHaveBeenCalledTimes(3);
  });

  it("the pre-paint script sets the page theme from the saved pick, else from the device", async () => {
    const t = await load();
    const run = () => (0, eval)(t.THEME_PREPAINT);
    run();
    expect(document.documentElement.getAttribute("data-theme")).toBe("night");
    fakeDevice(true);
    run();
    expect(document.documentElement.getAttribute("data-theme")).toBe("day");
    window.localStorage.setItem("ww-theme", "night");
    run();
    expect(document.documentElement.getAttribute("data-theme")).toBe("night");
    // the script also fixes the shell it sits in, so it must read its parent
    expect(t.THEME_PREPAINT).toContain("parentElement");
  });

  it("the pre-paint script turns on the floating scrollbar, except on a touch-first device", async () => {
    const t = await load();
    const run = () => (0, eval)(t.THEME_PREPAINT);
    const flag = () => document.documentElement.getAttribute("data-ww-scroll");
    run();
    expect(flag()).toBe("custom");
    document.documentElement.removeAttribute("data-ww-scroll");
    window.matchMedia = vi.fn().mockImplementation((q: string) => ({
      matches: q.includes("coarse"),
      media: q,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    run();
    expect(flag()).toBeNull();
  });
});
