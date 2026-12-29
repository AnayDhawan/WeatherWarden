"use client";
// Rises a block into place the first time it scrolls into view (a short stepped slide and fade, in the pixel style).
// Only blocks that start below the fold are hidden, and only after the page has loaded, so without script, with reduced motion
// or with `?still=1` (the frozen-motion switch the checks use) everything is simply there. It touches the DOM attribute directly,
// so React never re-renders and the server markup is never different from the client's.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import "./home.css";

export default function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || new URLSearchParams(window.location.search).get("still") === "1";
    if (calm || el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    el.dataset.reveal = "hide";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.reveal = "seen";
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.reveal;
    };
  }, []);

  return (
    <div ref={ref} className={`ww-reveal${className ? ` ${className}` : ""}`} style={delay ? ({ "--d": `${delay}s` } as CSSProperties) : undefined}>
      {children}
    </div>
  );
}
