import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ScrollThumb from "./ScrollThumb";

// jsdom has no layout, so the page and window sizes are set by hand.
function setPage(view: number, total: number, scrollY: number) {
  const root = document.documentElement;
  Object.defineProperty(root, "clientHeight", { configurable: true, value: view });
  Object.defineProperty(root, "scrollHeight", { configurable: true, value: total });
  Object.defineProperty(window, "scrollY", { configurable: true, value: scrollY });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ScrollThumb", () => {
  it("is hidden when the page fits in the window", () => {
    setPage(800, 800, 0);
    const { getByTestId } = render(<ScrollThumb />);
    expect(getByTestId("scroll-thumb").hidden).toBe(true);
  });

  it("is as long as the share of the page in view and sits where the page is scrolled to", () => {
    setPage(800, 3200, 0);
    const { getByTestId } = render(<ScrollThumb />);
    const thumb = getByTestId("scroll-thumb");
    expect(thumb.hidden).toBe(false);
    // 800 of 3200 is a quarter of the window
    expect(thumb.style.height).toBe("200px");
    expect(thumb.style.transform).toBe("translateY(0px)");
    setPage(800, 3200, 2400);
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    return new Promise<void>((done) =>
      requestAnimationFrame(() => {
        // the end of the page puts the bar at the bottom of the window
        expect(thumb.style.transform).toBe("translateY(600px)");
        done();
      }),
    );
  });

  it("never gets shorter than a thumb you can grab", () => {
    setPage(800, 400000, 0);
    const { getByTestId } = render(<ScrollThumb />);
    expect(getByTestId("scroll-thumb").style.height).toBe("48px");
  });

  it("is decoration for screen readers: they scroll with the page itself", () => {
    setPage(800, 3200, 0);
    const { getByTestId } = render(<ScrollThumb />);
    expect(getByTestId("scroll-thumb")).toHaveAttribute("aria-hidden", "true");
  });
});
