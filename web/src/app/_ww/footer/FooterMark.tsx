"use client";
// The wordmark set across the footer and cut by a hairline (the footer's link grid starts on it). Its letters are barely lighter than the ground;
// a soft light finds their edges where the pointer is, and rests in the middle when there is no pointer. After Zephium's footer mark.
// Like the call to action above it, it belongs to the home page only.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { WORDMARK } from "@/lib/ww/wordmark";

/** How far the light moves toward the pointer each frame: it follows a little behind it and stops when it arrives. */
const EASE = 0.16;

export default function FooterMark() {
  const ref = useRef<HTMLDivElement>(null);
  const onHome = usePathname() === "/";

  useEffect(() => {
    const art = ref.current;
    const light = art?.querySelector("svg:last-child");
    // a fine pointer follows the light; a touch screen and reduced motion get the light at rest (CSS: 50% across, 45% down)
    if (!art || !light || !window.matchMedia?.("(pointer: fine)")?.matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const zone = art.closest("footer") ?? art;
    const aim = { x: 0, y: 0 };
    const now = { x: Number.NaN, y: 0 };
    let frame = 0;
    const step = () => {
      now.x += (aim.x - now.x) * EASE;
      now.y += (aim.y - now.y) * EASE;
      art.style.setProperty("--x", `${now.x.toFixed(1)}px`);
      art.style.setProperty("--y", `${now.y.toFixed(1)}px`);
      frame = Math.abs(aim.x - now.x) + Math.abs(aim.y - now.y) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    const move = (event: Event) => {
      const pointer = event as PointerEvent;
      const box = light.getBoundingClientRect();
      aim.x = pointer.clientX - box.left;
      aim.y = pointer.clientY - box.top;
      if (Number.isNaN(now.x)) {
        // the first move starts from where the light was resting
        now.x = box.width / 2;
        now.y = box.height * 0.45;
      }
      if (!frame) frame = requestAnimationFrame(step);
    };
    zone.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      zone.removeEventListener("pointermove", move);
    };
  }, [onHome]);

  if (!onHome) return null;
  return (
    <div className="ww-footer__mark" aria-hidden="true" data-testid="footer-mark">
      <div ref={ref} className="ww-footer__markart">
        <svg viewBox={WORDMARK.viewBox} className="ww-footer__letters" focusable="false">
          <defs>
            <linearGradient id="ww-footer-mark-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--ww-fg)", stopOpacity: 0.1 }} />
              <stop offset="1" style={{ stopColor: "var(--ww-fg)", stopOpacity: 0.04 }} />
            </linearGradient>
          </defs>
          {WORDMARK.parts.map((p) => (
            <path key={p.transform} transform={p.transform} fill="url(#ww-footer-mark-fill)" d={p.d} />
          ))}
        </svg>
        <svg viewBox={WORDMARK.viewBox} className="ww-footer__light" focusable="false">
          {WORDMARK.parts.map((p) => (
            <path key={p.transform} className="ww-footer__lit" transform={p.transform} vectorEffect="non-scaling-stroke" d={p.d} />
          ))}
        </svg>
      </div>
    </div>
  );
}
