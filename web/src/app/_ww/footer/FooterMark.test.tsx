import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import FooterMark from "./FooterMark";

const nav = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

/** jsdom has no media queries: say which of them match. */
function media(on: string[]) {
  Object.defineProperty(window, "matchMedia", { configurable: true, value: (q: string) => ({ matches: on.some((m) => q.includes(m)), media: q }) });
}

/** The mark listens on its footer, so it is rendered inside one. */
function renderInFooter() {
  const footer = document.createElement("footer");
  document.body.appendChild(footer);
  const view = render(<FooterMark />, { container: footer.appendChild(document.createElement("div")) });
  return { footer, ...view };
}

beforeEach(() => {
  nav.path = "/";
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
});

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(window, "matchMedia");
  document.body.querySelectorAll("footer").forEach((n) => n.remove());
});

describe("FooterMark", () => {
  it("belongs to the home page only: nothing is drawn anywhere else", () => {
    media([]);
    nav.path = "/about";
    const { queryByTestId } = renderInFooter();
    expect(queryByTestId("footer-mark")).toBeNull();
  });

  it("draws the wordmark twice, a faint fill and a lit outline, and is hidden from screen readers", () => {
    media([]);
    const { getByTestId, container } = renderInFooter();
    expect(getByTestId("footer-mark")).toHaveAttribute("aria-hidden", "true");
    const svgs = container.querySelectorAll("svg");
    expect(svgs).toHaveLength(2);
    // the two words, once per layer
    expect(svgs[0].querySelectorAll("path")).toHaveLength(2);
    expect(svgs[1].querySelectorAll(".ww-footer__lit")).toHaveLength(2);
  });

  it("with a fine pointer the light eases toward the pointer, and stops when it arrives", () => {
    media(["pointer: fine"]);
    const { footer, container } = renderInFooter();
    const art = container.querySelector<HTMLElement>(".ww-footer__markart")!;
    expect(art.style.getPropertyValue("--x")).toBe("");
    act(() => {
      footer.dispatchEvent(new MouseEvent("pointermove", { clientX: 400, clientY: 40, bubbles: true }));
    });
    // jsdom boxes are 0 x 0, so the light starts at 0 and the pointer is at 400, 40
    act(() => {
      vi.advanceTimersByTime(16);
    });
    const first = parseFloat(art.style.getPropertyValue("--x"));
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(400);
    act(() => {
      vi.advanceTimersByTime(16 * 120);
    });
    expect(parseFloat(art.style.getPropertyValue("--x"))).toBeGreaterThan(399);
    expect(parseFloat(art.style.getPropertyValue("--y"))).toBeGreaterThan(39);
  });

  it("rests where the stylesheet puts it when the visitor asked for less motion", () => {
    media(["pointer: fine", "prefers-reduced-motion"]);
    const { footer, container } = renderInFooter();
    act(() => {
      footer.dispatchEvent(new MouseEvent("pointermove", { clientX: 400, clientY: 40, bubbles: true }));
      vi.advanceTimersByTime(16 * 20);
    });
    expect(container.querySelector<HTMLElement>(".ww-footer__markart")!.style.getPropertyValue("--x")).toBe("");
  });

  it("does not follow a touch screen either", () => {
    media([]);
    const { footer, container } = renderInFooter();
    act(() => {
      footer.dispatchEvent(new MouseEvent("pointermove", { clientX: 400, clientY: 40, bubbles: true }));
      vi.advanceTimersByTime(16 * 20);
    });
    expect(container.querySelector<HTMLElement>(".ww-footer__markart")!.style.getPropertyValue("--x")).toBe("");
  });
});
