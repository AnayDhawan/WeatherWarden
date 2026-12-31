"use client";

import { useEffect, useState, type RefObject } from "react";

/** How close to the top edge of the window (px) the pointer has to get to bring the hidden home header in. */
export const PEEK_ZONE = 48;
/** How long (ms) the header stays after the pointer has left it, so a short slip does not hide the menu under the cursor. */
export const PEEK_HIDE_DELAY = 400;

/**
 * The home page hides its header at scroll 0 (the hero carries the logo). A mouse has no other way to reach the menus without scrolling first, so
 * moving the pointer into the top PEEK_ZONE px brings the header in, and it goes again PEEK_HIDE_DELAY ms after the pointer leaves it. The header
 * stays while the pointer is over it or focus is inside it (an open menu). Only a mouse peeks: a touch screen has no hover, and nothing depends on it.
 * Returns true while the header should be shown. `enabled` is false once the page has scrolled or on any other page.
 */
export function useHeaderPeek(enabled: boolean, header: RefObject<HTMLElement | null>): boolean {
  const [peek, setPeek] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window.matchMedia !== "function" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let timer = 0;
    const holds = () => {
      const el = header.current;
      return !!el && (el.matches(":hover") || el.contains(document.activeElement));
    };
    const hide = () => {
      timer = 0;
      if (!holds()) setPeek(false);
    };
    const later = () => {
      if (!timer) timer = window.setTimeout(hide, PEEK_HIDE_DELAY);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (e.clientY <= PEEK_ZONE) {
        window.clearTimeout(timer);
        timer = 0;
        setPeek(true);
      } else {
        later();
      }
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", later);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", later);
      window.clearTimeout(timer);
      setPeek(false);
    };
  }, [enabled, header]);

  return enabled && peek;
}
