import { useRef } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PEEK_HIDE_DELAY, PEEK_ZONE, useHeaderPeek } from "./useHeaderPeek";

function Probe({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const peek = useHeaderPeek(enabled, ref);
  return (
    <header ref={ref} data-testid="header" data-peek={peek ? "1" : "0"}>
      <button type="button">menu</button>
    </header>
  );
}

const move = (clientY: number, pointerType = "mouse") => {
  // jsdom has no PointerEvent constructor, so a plain event carries the two fields the hook reads
  const e = new Event("pointermove", { bubbles: true }) as Event & { clientY: number; pointerType: string };
  e.clientY = clientY;
  e.pointerType = pointerType;
  act(() => {
    document.dispatchEvent(e);
  });
};

const state = (getByTestId: (id: string) => HTMLElement) => getByTestId("header").getAttribute("data-peek");

function pointer(fine: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: fine && q.includes("hover: hover"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }));
}

describe("useHeaderPeek", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    pointer(true);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows the header when a mouse reaches the top edge and hides it after the delay once the pointer leaves", () => {
    const { getByTestId } = render(<Probe enabled />);
    expect(state(getByTestId)).toBe("0");
    move(PEEK_ZONE + 1);
    expect(state(getByTestId)).toBe("0");
    move(PEEK_ZONE);
    expect(state(getByTestId)).toBe("1");
    move(300);
    expect(state(getByTestId)).toBe("1");
    act(() => {
      vi.advanceTimersByTime(PEEK_HIDE_DELAY + 1);
    });
    expect(state(getByTestId)).toBe("0");
  });

  it("returning to the top edge before the delay ends keeps the header", () => {
    const { getByTestId } = render(<Probe enabled />);
    move(10);
    move(300);
    act(() => {
      vi.advanceTimersByTime(PEEK_HIDE_DELAY - 50);
    });
    move(5);
    act(() => {
      vi.advanceTimersByTime(PEEK_HIDE_DELAY * 2);
    });
    expect(state(getByTestId)).toBe("1");
  });

  it("keeps the header while focus is inside it (an open menu)", () => {
    const { getByTestId, getByText } = render(<Probe enabled />);
    move(10);
    act(() => getByText("menu").focus());
    move(400);
    act(() => {
      vi.advanceTimersByTime(PEEK_HIDE_DELAY + 1);
    });
    expect(state(getByTestId)).toBe("1");
    act(() => getByText("menu").blur());
    move(400);
    act(() => {
      vi.advanceTimersByTime(PEEK_HIDE_DELAY + 1);
    });
    expect(state(getByTestId)).toBe("0");
  });

  it("ignores touch and pen, and a device without a fine pointer", () => {
    const touch = render(<Probe enabled />);
    move(5, "touch");
    move(5, "pen");
    expect(state(touch.getByTestId)).toBe("0");
    touch.unmount();
    pointer(false);
    const coarse = render(<Probe enabled />);
    move(5);
    expect(state(coarse.getByTestId)).toBe("0");
  });

  it("does nothing once the page has scrolled, and gives the header back when it is turned off", () => {
    const { getByTestId, rerender } = render(<Probe enabled />);
    move(5);
    expect(state(getByTestId)).toBe("1");
    rerender(<Probe enabled={false} />);
    expect(state(getByTestId)).toBe("0");
    move(5);
    expect(state(getByTestId)).toBe("0");
    fireEvent.mouseLeave(document.documentElement);
    expect(state(getByTestId)).toBe("0");
  });
});
