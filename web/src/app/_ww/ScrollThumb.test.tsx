import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ScrollThumb from "./ScrollThumb";

// jsdom has no layout, so the page, window and header sizes are set by hand.
function setPage(view: number, total: number, scrollY: number) {
  const root = document.documentElement;
  Object.defineProperty(root, "clientHeight", { configurable: true, value: view });
  Object.defineProperty(root, "scrollHeight", { configurable: true, value: total });
  Object.defineProperty(window, "scrollY", { configurable: true, value: scrollY });
}

/** A stand-in for the shell's header: only its test id, its class and its height matter to the bar. */
function addHeader(height: number, className = "ww-header") {
  const header = document.createElement("header");
  header.setAttribute("data-testid", "ww-header");
  header.className = className;
  Object.defineProperty(header, "offsetHeight", { configurable: true, value: height });
  document.body.appendChild(header);
  return header;
}

/** A stand-in for a page's hero art: only its data-ww-hero attribute and the bottom edge of its box matter to the bar. */
function addHero(bottom: number) {
  const hero = document.createElement("div");
  hero.setAttribute("data-ww-hero", "");
  const box = { bottom };
  hero.getBoundingClientRect = () => ({ ...box, top: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  document.body.appendChild(hero);
  return { hero, setBottom: (b: number) => void (box.bottom = b) };
}

const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));
const px = (value: string) => parseFloat(value);

afterEach(() => {
  vi.restoreAllMocks();
  document.body.querySelectorAll('[data-testid="ww-header"], [data-ww-hero]').forEach((n) => n.remove());
  Reflect.deleteProperty(window, "matchMedia");
});

describe("ScrollThumb", () => {
  it("is hidden when the page fits in the window", () => {
    setPage(800, 800, 0);
    const { getByTestId } = render(<ScrollThumb />);
    expect(getByTestId("scroll-track").hidden).toBe(true);
  });

  it("is as long as the share of the page in view and sits where the page is scrolled to", async () => {
    setPage(800, 3200, 0);
    const { getByTestId } = render(<ScrollThumb />);
    const thumb = getByTestId("scroll-thumb");
    expect(getByTestId("scroll-track").hidden).toBe(false);
    // 800 of 3200 is a quarter of the window
    expect(thumb.style.height).toBe("200px");
    expect(thumb.style.transform).toBe("translateY(0px)");
    setPage(800, 3200, 2400);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    await frame();
    // the end of the page puts the bar at the bottom of the window
    expect(thumb.style.transform).toBe("translateY(600px)");
  });

  it("never gets shorter than a thumb you can grab", () => {
    setPage(800, 400000, 0);
    const { getByTestId } = render(<ScrollThumb />);
    expect(getByTestId("scroll-thumb").style.height).toBe("48px");
  });

  it("is decoration for screen readers: they scroll with the page itself", () => {
    setPage(800, 3200, 0);
    const { getByTestId } = render(<ScrollThumb />);
    expect(getByTestId("scroll-track")).toHaveAttribute("aria-hidden", "true");
  });

  describe("hidden until the hero art has been scrolled past", () => {
    const scrollTo = async (y: number) => {
      setPage(800, 3200, y);
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
      await frame();
    };

    it("stays out of sight while the hero's bottom edge is below the header, then shows once the hero is under the header", async () => {
      addHeader(64);
      const { setBottom } = addHero(300);
      setPage(800, 3200, 0);
      const { getByTestId } = render(<ScrollThumb />);
      const track = getByTestId("scroll-track");
      expect(track).toHaveAttribute("data-hero", "1");
      // the hero's bottom edge is still 20 px below the header's
      setBottom(84);
      await scrollTo(216);
      expect(track).toHaveAttribute("data-hero", "1");
      // flush with the header's bottom edge: scrolled past
      setBottom(64);
      await scrollTo(236);
      expect(track).not.toHaveAttribute("data-hero");
      setBottom(-100);
      await scrollTo(400);
      expect(track).not.toHaveAttribute("data-hero");
    });

    it("hides again when the visitor scrolls back up to the hero", async () => {
      addHeader(64);
      const { setBottom } = addHero(-100);
      setPage(800, 3200, 400);
      const { getByTestId } = render(<ScrollThumb />);
      const track = getByTestId("scroll-track");
      expect(track).not.toHaveAttribute("data-hero");
      setBottom(250);
      await scrollTo(0);
      expect(track).toHaveAttribute("data-hero", "1");
    });

    it("counts from the top of the window while the home page's header is hidden", () => {
      addHeader(64, "ww-header ww-header--over");
      addHero(1012);
      setPage(800, 3200, 0);
      const { getByTestId } = render(<ScrollThumb />);
      expect(getByTestId("scroll-track")).toHaveAttribute("data-hero", "1");
    });

    it("shows as soon as the page scrolls on a page with no hero", () => {
      addHeader(64);
      setPage(800, 3200, 0);
      const { getByTestId } = render(<ScrollThumb />);
      expect(getByTestId("scroll-track")).not.toHaveAttribute("data-hero");
    });

    it("cannot be grabbed while it is hidden by the hero (the style sheet turns off its pointer events)", () => {
      const css = readFileSync(join(process.cwd(), "src", "app", "_ww", "ww.css"), "utf-8");
      expect(css).toMatch(/\.ww-scrolltrack\[data-hero\] \{[^}]*opacity: 0;[^}]*visibility: hidden;[^}]*pointer-events: none/);
    });
  });

  describe("under the header", () => {
    it("starts its track at the header's bottom edge, so the bar is never above it", async () => {
      addHeader(64);
      setPage(800, 3200, 0);
      const { getByTestId } = render(<ScrollThumb />);
      const track = getByTestId("scroll-track");
      const thumb = getByTestId("scroll-thumb");
      expect(track.style.top).toBe("64px");
      // the track is 736 px tall (800 less the header): a quarter of the page in view is 184 px of it
      expect(thumb.style.height).toBe("184px");
      expect(thumb.style.transform).toBe("translateY(0px)");
      for (const y of [0, 600, 1200, 2400]) {
        setPage(800, 3200, y);
        act(() => {
          window.dispatchEvent(new Event("scroll"));
        });
        await frame();
        const top = px(track.style.top) + px(/translateY\((.+)px\)/.exec(thumb.style.transform)![1]);
        expect(top, `at scrollY ${y}`).toBeGreaterThanOrEqual(64);
      }
    });

    it("ends flush with the bottom of the window at the end of the page", async () => {
      addHeader(64);
      setPage(800, 3200, 2400);
      const { getByTestId } = render(<ScrollThumb />);
      const thumb = getByTestId("scroll-thumb");
      const bottom = px(getByTestId("scroll-track").style.top) + px(/translateY\((.+)px\)/.exec(thumb.style.transform)![1]) + px(thumb.style.height);
      expect(bottom).toBe(800);
    });

    it("has nothing in its way while the home page's header is hidden, and moves down when the header slides in", async () => {
      const header = addHeader(64, "ww-header ww-header--over");
      setPage(800, 3200, 0);
      const { getByTestId } = render(<ScrollThumb />);
      const track = getByTestId("scroll-track");
      expect(track.style.top).toBe("0px");
      header.className = "ww-header";
      await act(async () => {
        await Promise.resolve();
        await frame();
      });
      expect(track.style.top).toBe("64px");
    });
  });

  describe("a click on the track", () => {
    it("pages down by a screen less 48 px when the click is below the bar", () => {
      addHeader(64);
      setPage(800, 3200, 0);
      const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
      const { getByTestId } = render(<ScrollThumb />);
      fireEvent.pointerDown(getByTestId("scroll-track"), { clientY: 700, button: 0 });
      expect(scrollBy).toHaveBeenCalledWith({ top: 752, behavior: "smooth" });
    });

    it("pages up when the click is above the bar", () => {
      addHeader(64);
      setPage(800, 3200, 2400);
      const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
      const { getByTestId } = render(<ScrollThumb />);
      fireEvent.pointerDown(getByTestId("scroll-track"), { clientY: 100, button: 0 });
      expect(scrollBy).toHaveBeenCalledWith({ top: -752, behavior: "smooth" });
    });

    it("jumps instead of gliding when the visitor asked for less motion", () => {
      setPage(800, 3200, 0);
      Object.defineProperty(window, "matchMedia", { configurable: true, value: (q: string) => ({ matches: q.includes("reduce"), media: q }) });
      const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
      const { getByTestId } = render(<ScrollThumb />);
      fireEvent.pointerDown(getByTestId("scroll-track"), { clientY: 700, button: 0 });
      expect(scrollBy).toHaveBeenCalledWith({ top: 752, behavior: "instant" });
    });
  });

  it("drags: the bar moves less than the page, by the ratio of page to track", () => {
    setPage(800, 3200, 0);
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    const { getByTestId } = render(<ScrollThumb />);
    const thumb = getByTestId("scroll-thumb");
    fireEvent.pointerDown(thumb, { clientY: 100, button: 0 });
    expect(thumb).toHaveAttribute("data-drag", "1");
    // 600 px of room for a 200 px bar on a 2400 px scroll: 4 px of page for every px of bar
    fireEvent.pointerMove(thumb, { clientY: 150 });
    expect(scrollTo).toHaveBeenCalledWith({ top: 200, behavior: "instant" });
    fireEvent.pointerUp(thumb);
    expect(thumb).not.toHaveAttribute("data-drag");
    // grabbing the bar is not a click on the track
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
