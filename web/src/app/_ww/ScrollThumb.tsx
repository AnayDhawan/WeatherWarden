"use client";
// The page scrollbar as a bar that floats over the page. A native scrollbar always reserves a strip beside the page and paints it with the
// page background, so it can never be see-through (a white strip beside a night hero). When the prepaint script turns on
// html[data-ww-scroll="custom"], the native bar is hidden and this gray, rounded bar takes its place: it shows where you are, and you can drag it.
// Wheel, keys, touch and find-in-page still scroll the page as before. Phones keep their own overlay scrollbar.
import { useEffect, useRef } from "react";

const MIN_HEIGHT = 48;

export default function ScrollThumb() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    let frame = 0;
    let drag: { y: number; scroll: number } | null = null;

    // size and place the bar: its length is the share of the page you can see, its position the share you have scrolled
    const place = () => {
      frame = 0;
      const view = root.clientHeight;
      const total = root.scrollHeight;
      if (total <= view + 1) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      const length = Math.max(MIN_HEIGHT, (view * view) / total);
      const top = (window.scrollY / (total - view)) * (view - length);
      el.style.height = `${length}px`;
      el.style.transform = `translateY(${Math.max(0, Math.min(view - length, top))}px)`;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };

    const down = (e: PointerEvent) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      drag = { y: e.clientY, scroll: window.scrollY };
      el.dataset.drag = "1";
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const view = root.clientHeight;
      const room = view - el.offsetHeight;
      if (room <= 0) return;
      // the bar moves less than the page does: page distance per pixel of bar
      const ratio = (root.scrollHeight - view) / room;
      window.scrollTo({ top: drag.scroll + (e.clientY - drag.y) * ratio, behavior: "instant" });
    };
    const up = () => {
      drag = null;
      delete el.dataset.drag;
    };

    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    // the page grows when pictures and sections load; follow it
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(queue);
    observer?.observe(document.body);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      observer?.disconnect();
    };
  }, []);

  return <div ref={ref} className="ww-scrollthumb" data-testid="scroll-thumb" aria-hidden="true" hidden />;
}
