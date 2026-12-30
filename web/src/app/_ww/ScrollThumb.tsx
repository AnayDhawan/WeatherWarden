"use client";
// The page scrollbar as a bar that floats over the page. A native scrollbar always reserves a strip beside the page and paints it with the
// page background, so it can never be see-through (a white strip beside a night hero). When the prepaint script turns on
// html[data-ww-scroll="custom"], the native bar is hidden and this gray, rounded bar takes its place.
// It behaves like the native one: the track runs from the bottom edge of the header (never over the nav) to the bottom of the window,
// the bar's length is the share of the page in view, you can drag the bar, and a click on the track pages up or down by one screen.
// Wheel, keys, touch and find-in-page still scroll the page as before. Phones keep their own overlay scrollbar.
// The bar stays out of sight while the page's hero art is on screen: any element with data-ww-hero is the hero, and the bar fades in once the
// hero's bottom edge has gone up under the header (and out again if the visitor scrolls back up to it). A page with no hero shows the bar as soon as it scrolls.
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const MIN_HEIGHT = 48;

export default function ScrollThumb() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  // a page change swaps the hero (or removes it) without any scroll or resize the bar would notice, so the effect below hands it a nudge
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    refresh.current();
  }, [pathname]);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>('[data-testid="ww-header"]');
    let frame = 0;
    let drag: { y: number; scroll: number } | null = null;
    // where the bar is, in window pixels: from `inset` (the header's bottom edge) down, `offset` into the track, `length` long
    let inset = 0;
    let offset = 0;
    let length = MIN_HEIGHT;

    // size and place the bar: its length is the share of the page you can see (of the track), its position the share you have scrolled
    const place = () => {
      frame = 0;
      const view = root.clientHeight;
      const total = root.scrollHeight;
      if (total <= view + 1) {
        track.hidden = true;
        return;
      }
      track.hidden = false;
      // the home page's header is hidden at the top (ww-header--over): then nothing is in the way. On a phone the header's first row scrolls away
      // (WwShell shifts it up), so what is in the way is where its bottom edge really is; without layout (a test) the header's height is used.
      if (header && !header.classList.contains("ww-header--over")) {
        const box = header.getBoundingClientRect();
        inset = box.height > 0 ? Math.max(0, Math.round(box.bottom)) : header.offsetHeight;
      } else inset = 0;
      // the hero is on screen until its bottom edge is above the header's bottom edge; then the bar shows
      const hero = document.querySelector("[data-ww-hero]");
      if (hero && hero.getBoundingClientRect().bottom > inset) track.dataset.hero = "1";
      else delete track.dataset.hero;
      const room = Math.max(0, view - inset);
      length = Math.min(room, Math.max(MIN_HEIGHT, (room * view) / total));
      offset = Math.max(0, Math.min(room - length, (window.scrollY / (total - view)) * (room - length)));
      track.style.top = `${inset}px`;
      thumb.style.height = `${length}px`;
      thumb.style.transform = `translateY(${offset}px)`;
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    refresh.current = queue;

    const down = (e: PointerEvent) => {
      // the primary button, a finger or a pen; a right click is left to the browser
      if (e.button > 0) return;
      e.preventDefault();
      if (e.target === thumb) {
        thumb.setPointerCapture?.(e.pointerId);
        drag = { y: e.clientY, scroll: window.scrollY };
        thumb.dataset.drag = "1";
        return;
      }
      // a click on the empty track: one screen toward it, less a little overlap so you keep your place
      const view = root.clientHeight;
      const above = e.clientY < inset + offset;
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
      window.scrollBy({ top: (above ? -1 : 1) * Math.max(0, view - MIN_HEIGHT), behavior: reduced ? "instant" : "smooth" });
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const room = root.clientHeight - inset - length;
      if (room <= 0) return;
      // the bar moves less than the page does: page distance per pixel of bar
      const ratio = (root.scrollHeight - root.clientHeight) / room;
      window.scrollTo({ top: drag.scroll + (e.clientY - drag.y) * ratio, behavior: "instant" });
    };
    const up = () => {
      drag = null;
      delete thumb.dataset.drag;
    };

    place();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    track.addEventListener("pointerdown", down);
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", up);
    thumb.addEventListener("pointercancel", up);
    // the page grows when pictures and sections load, and the header changes height with its menus; follow both
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(queue);
    observer?.observe(document.body);
    if (header) observer?.observe(header);
    // the home page's header slides in on the first scroll: its class changes, its height does not
    const classes = typeof MutationObserver === "undefined" || !header ? null : new MutationObserver(queue);
    if (header) classes?.observe(header, { attributes: true, attributeFilter: ["class"] });

    return () => {
      refresh.current = () => {};
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      track.removeEventListener("pointerdown", down);
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("pointerup", up);
      thumb.removeEventListener("pointercancel", up);
      observer?.disconnect();
      classes?.disconnect();
    };
  }, []);

  return (
    <div ref={trackRef} className="ww-scrolltrack" data-testid="scroll-track" aria-hidden="true" hidden>
      <div ref={thumbRef} className="ww-scrollthumb" data-testid="scroll-thumb" />
    </div>
  );
}
