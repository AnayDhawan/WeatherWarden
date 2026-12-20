"use client";
// A drawn city scene on a canvas: the city's draw program is imported lazily after first paint (requestIdleCallback), baked once, and lit by the
// sun at the city's own clock; it re-lights about once a minute. Once painted, the city comes alive: its motion program (boats, traffic, birds, planes,
// clouds, lit windows) is imported after the first paint and run at 20 fps. The loop pauses while the tab is hidden or the canvas is off screen, and the
// scene stays a still picture when the animations setting is off, under reduced motion, save-data or low memory (setting auto), a frozen moment (`at`), a forced look (`look`) or `animate={false}`; if frames
// run slow it drops back to the still on its own.
// Time of day comes from the sun only (lib/sky), never from the site theme. The canvas is decorative (aria-hidden); the caption says what it shows.
import { useEffect, useRef, useState } from "react";
import { useSettings } from "../../lib/settings/browser";
import type { LookName } from "../../lib/sky/looks.ts";
import { chooseTier, TierMonitor } from "../engine/tier.ts";
import { cropLeft } from "./crop.ts";

export type DrawnSceneProps = {
  slug: string;
  lat: number;
  lon: number;
  /** Freeze the moment (ISO UTC). Left out, the scene follows the real clock and re-lights every minute. */
  at?: string;
  /** Force one of the four looks (preview). Wins over `at`. */
  look?: LookName;
  /** Run the motion layer (default on). A frozen moment or a forced look is always still. */
  animate?: boolean;
  className?: string;
};

const MINUTE = 60_000;
const FRAME_MS = 50; // 20 fps

type Nav = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

export default function DrawnScene({ slug, lat, lon, at, look, animate = true, className }: DrawnSceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [moving, setMoving] = useState(false);
  const animations = useSettings().animations;

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let raf = 0;
    let onVis: (() => void) | null = null;
    const start = async () => {
      const canvas = ref.current;
      if (!canvas || /jsdom/i.test(navigator.userAgent)) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const [cities, engine] = await Promise.all([import("../cities/index.ts"), import("../engine/drawn.ts")]);
      const scene = await cities.loadDrawnScene(slug);
      if (!scene || cancelled) return;
      const baked = engine.bakeDrawn(scene);
      const out = new Uint32Array(baked.w * baked.h);
      const img = new ImageData(new Uint8ClampedArray(out.buffer as ArrayBuffer), baked.w, baked.h);
      const lookNow = () => (look ? engine.pureLook(scene.config, look) : engine.lookAtTime(scene.config, at ? new Date(at) : new Date(), lat, lon));
      let motion: import("../motion/runner.ts").MotionScene | null = null;
      const paint = () => {
        const l = lookNow();
        if (motion) {
          motion.setLook(l);
          return;
        }
        engine.renderDrawn(baked, l, scene.config.moon, out);
        ctx.putImageData(img, 0, 0);
      };
      paint();
      // centre the city's focus column in a narrow window, clamped so no blank edge shows; follows the box size
      const focus = scene.config.focusX / baked.w;
      const box = canvas.parentElement;
      const place = () => {
        if (box) canvas.style.left = `${cropLeft(box.clientWidth, canvas.clientWidth, focus)}px`;
      };
      place();
      if (box && typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(place);
        ro.observe(box);
      }
      setReady(true);
      if (!look && !at) {
        timer = setInterval(() => {
          if (!document.hidden) paint();
        }, MINUTE);
      }
      // the motion layer: still when the visitor or the device asks for calm
      const nav = navigator as Nav;
      // `?still=1` on any page freezes the motion layer, for checks that compare two frames (web/scripts/shots.mjs)
      const still = new URLSearchParams(window.location.search).get("still") === "1";
      const tier = chooseTier(still ? "off" : animations, {
        reducedMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
        saveData: nav.connection?.saveData === true,
        deviceMemory: nav.deviceMemory,
      });
      if (!animate || look || at || tier !== "standard") return;
      const [runner, programs] = await Promise.all([import("../motion/runner.ts"), import("../motion/programs.ts")]);
      if (cancelled) return;
      const m = new runner.MotionScene(baked, scene.config, programs.programFor(slug));
      m.setLook(lookNow());
      motion = m;
      const monitor = new TierMonitor(24, 40);
      const t0 = performance.now();
      let last = 0;
      let visible = true;
      const stop = () => {
        cancelAnimationFrame(raf);
        raf = 0;
        motion = null;
        setMoving(false);
        engine.renderDrawn(baked, lookNow(), scene.config.moon, out);
        ctx.putImageData(img, 0, 0);
      };
      const tick = (ts: number) => {
        raf = requestAnimationFrame(tick);
        if (document.hidden || !visible || ts - last < FRAME_MS) return;
        last = ts;
        const s0 = performance.now();
        out.set(m.frame((ts - t0) / 1000));
        ctx.putImageData(img, 0, 0);
        if (monitor.push(performance.now() - s0)) stop();
      };
      if (typeof IntersectionObserver !== "undefined") {
        io = new IntersectionObserver((e) => {
          visible = e[e.length - 1]?.isIntersecting ?? true;
        });
        io.observe(canvas);
      }
      setMoving(true);
      raf = requestAnimationFrame(tick);
      onVis = () => {
        if (!document.hidden) last = 0;
      };
      document.addEventListener("visibilitychange", onVis);
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (n: number) => void };
    const idle = typeof w.requestIdleCallback === "function";
    const h = idle ? w.requestIdleCallback!(() => void start()) : window.setTimeout(() => void start(), 100);
    return () => {
      cancelled = true;
      if (idle) w.cancelIdleCallback?.(h);
      else window.clearTimeout(h);
      if (timer) clearInterval(timer);
      ro?.disconnect();
      io?.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (onVis) document.removeEventListener("visibilitychange", onVis);
      setReady(false);
      setMoving(false);
    };
  }, [slug, lat, lon, at, look, animate, animations]);

  return <canvas ref={ref} className={`ww-drawn${className ? ` ${className}` : ""}`} width={320} height={180} aria-hidden="true" data-testid="drawn-scene" data-ready={ready ? "1" : "0"} data-motion={moving ? "1" : "0"} />;
}
