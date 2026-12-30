"use client";
// Two small things for the hero, both decorative and neither a link (issue 102):
//  - a quiet chevron at the bottom of the first screen, so the page reads as continuing. It nudges down once in three steps, then rests.
//    With reduced motion or ?still=1 it never moves.
//  - a mouse pointer that reaches the top 48 px of the window at scroll position 0 brings the hidden header into view; it slides out again
//    a moment after the pointer leaves the header. The header itself is WwShell's; this only sets data-peek on it (styled in home.css).
//    Touch has no pointer to move up there, so nothing here depends on hover. Keyboard users still get the header with Tab.
import { useEffect, useRef } from "react";
import "./home.css";

const EDGE_PX = 48;
const HIDE_AFTER_MS = 400;

export default function HeroCue() {
  const cue = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || new URLSearchParams(window.location.search).get("still") === "1";
    if (!calm && cue.current) cue.current.dataset.nudge = "1";

    const header = document.querySelector<HTMLElement>("[data-testid=ww-header]");
    if (!header) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hide = () => {
      clearTimeout(timer);
      delete header.dataset.peek;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      // once the page has scrolled the header is solid and always there
      if (window.scrollY > 0) {
        if (header.dataset.peek) hide();
        return;
      }
      const overHeader = header.dataset.peek && e.clientY <= header.getBoundingClientRect().bottom;
      if (e.clientY <= EDGE_PX || overHeader) {
        clearTimeout(timer);
        header.dataset.peek = "1";
      } else if (header.dataset.peek && !header.contains(document.activeElement)) {
        clearTimeout(timer);
        timer = setTimeout(() => delete header.dataset.peek, HIDE_AFTER_MS);
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", hide);
      hide();
    };
  }, []);

  return (
    <span ref={cue} className="ww-herocue" aria-hidden="true" data-testid="hero-cue">
      {/* a pixel chevron, 7 by 4 squares */}
      <svg viewBox="0 0 7 4" width="28" height="16" fill="currentColor" shapeRendering="crispEdges">
        <path d="M0 0h2v1H0zM5 0h2v1H5zM1 1h2v1H1zM4 1h2v1H4zM2 2h3v1H2zM3 3h1v1H3z" />
      </svg>
    </span>
  );
}
