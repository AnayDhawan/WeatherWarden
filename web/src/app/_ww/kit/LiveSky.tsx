"use client";
// The home page's sky: a pixel canvas lit by the sun where the visitor is (IP place from /api/where, else the device's clock offset).
// It follows the real time of day, never the dark/light switch: the switch changes the page, not the weather outside.
// Still when the animations setting is off, or on auto with reduced motion or Save-Data; paused while hidden or scrolled away; decorative, so aria-hidden.
import { useEffect, useRef } from "react";
import { useSettings } from "@/lib/settings/browser";
import { skyAt } from "@/lib/sky/sky";
import { sunAt } from "@/lib/sky/sun";
import { fallbackPlace, renderHero } from "@/scenes/hero/liveSky";
import { makePx, type Px } from "@/scenes/motion/px";

const CELL = 4; // CSS pixels per grid cell
const FRAME_MS = 50; // 20 fps

export default function LiveSky({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const animations = useSettings().animations;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || /jsdom/i.test(navigator.userAgent)) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || conn?.saveData === true;
    const still = animations === "off" || (animations === "auto" && calm);
    let place = fallbackPlace(new Date().getTimezoneOffset());
    let alive = true;
    let visible = true;
    let raf = 0;
    let last = 0;
    let t = 0;
    let px: Px = makePx(1, 1);
    let img: ImageData | null = null;
    let sky = skyAt(new Date(), place.lat, place.lon);
    let noon = sunAt(new Date(), place.lat, place.lon).noonAltitudeDeg;

    const light = () => {
      const now = new Date();
      sky = skyAt(now, place.lat, place.lon);
      noon = sunAt(now, place.lat, place.lon).noonAltitudeDeg;
      canvas.dataset.phase = sky.phase;
    };
    const paint = () => {
      if (!img) return;
      renderHero(px, { cols: px.w, rows: px.h, t, bands: sky.bands, mix: sky.mix, altitudeDeg: sky.altitudeDeg, rising: sky.rising, noonDeg: noon });
      ctx.putImageData(img, 0, 0);
    };
    const size = () => {
      const cols = Math.max(24, Math.ceil(canvas.clientWidth / CELL));
      const rows = Math.max(24, Math.ceil(canvas.clientHeight / CELL));
      if (cols === px.w && rows === px.h) return;
      canvas.width = cols;
      canvas.height = rows;
      px = makePx(cols, rows);
      img = new ImageData(new Uint8ClampedArray(px.d.buffer as ArrayBuffer), cols, rows);
      paint();
    };
    const tick = (ts: number) => {
      raf = 0;
      if (!alive || !visible || document.hidden) return;
      if (last === 0) last = ts;
      if (ts - last >= FRAME_MS) {
        t += Math.min(0.25, (ts - last) / 1000);
        last = ts;
        paint();
      }
      raf = requestAnimationFrame(tick);
    };
    const go = () => {
      if (still || raf || !alive || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    light();
    size();
    paint();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : null;
    ro?.observe(canvas);
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? true; if (visible) go(); }) : null;
    io?.observe(canvas);
    const onVis = () => go();
    document.addEventListener("visibilitychange", onVis);
    const minute = window.setInterval(() => { light(); if (still) paint(); }, 60_000);
    go();

    // the IP place, once, after first paint; any failure keeps the clock-offset place
    fetch("/api/where", { cache: "no-store" })
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((j: { lat?: unknown; lon?: unknown } | null) => {
        if (!alive || !j || typeof j.lat !== "number" || typeof j.lon !== "number") return;
        place = { lat: j.lat, lon: j.lon };
        light();
        if (still) paint();
      })
      .catch(() => {});

    return () => {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      window.clearInterval(minute);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [animations]);

  return <canvas ref={ref} className={className} aria-hidden="true" data-testid="live-sky" />;
}
