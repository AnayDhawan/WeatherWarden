"use client";
// City scene hero. Server markup is a poster image (the LCP element), a hidden canvas and a caption; after first paint the canvas mounts and animates.
// No data call here: the page passes a snapshot, and optionally a `poll` function that returns a fresh one.
import { useEffect, useMemo, useRef, useState } from "react";
import type { CitySnapshot } from "../../lib/data/types.ts";
import { SceneLoop, type LoopEnv } from "../engine/loop.ts";
import { SceneRenderer } from "../engine/render.ts";
import { chooseTier, type Animations } from "../engine/tier.ts";
import { CELL_PX, DEFAULT_H, DEFAULT_W, type SceneAssets } from "../engine/types.ts";
import { describeScene } from "../state/mapping.ts";
import { SceneMachine } from "../state/machine.ts";
import { SnapshotPoller } from "../state/poller.ts";
import "./scene.css";

export type SceneViewProps = {
  slug: string;
  cityName: string;
  snapshot: CitySnapshot;
  /** Subset of the scene config the caption needs on the server (weatherBias, wind). */
  cfg: Pick<SceneAssets["config"], "weatherBias" | "wind" | "focusX">;
  /** Preview mode: always labelled "preview", never live. */
  preview?: boolean;
  /** Preview overrides. */
  previewDate?: { y: number; m: number; d: number };
  previewTod?: number;
  animations?: Animations;
  /** Returns a fresh snapshot; polled every 10 min while visible. */
  poll?: () => Promise<CitySnapshot>;
  /** Wider banner crop (ward pages). */
  banner?: boolean;
};

const browserEnv = (): LoopEnv => ({
  wall: () => Date.now(),
  perf: () => performance.now(),
  raf: (cb) => requestAnimationFrame(cb),
  caf: (id) => cancelAnimationFrame(id),
});

export default function SceneView(p: SceneViewProps) {
  const [snap, setSnap] = useState<CitySnapshot>(p.snapshot);
  const [live, setLive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const figRef = useRef<HTMLElement>(null);
  const machineRef = useRef<SceneMachine | null>(null);
  const cfgFull = p.cfg;

  // adopt a new snapshot prop during render (no effect, no extra paint)
  const [propSnap, setPropSnap] = useState(p.snapshot);
  if (p.snapshot !== propSnap) {
    setPropSnap(p.snapshot);
    setSnap(p.snapshot);
  }

  const desc = useMemo(() => describeScene(snap, cfgFull, !!p.preview), [snap, cfgFull, p.preview]);
  const day = p.previewTod !== undefined ? p.previewTod >= 0.5 : snap.now.isDay;

  // push each new snapshot into the machine in the same render pass as the caption
  useEffect(() => {
    machineRef.current?.push(snap, Date.now());
  }, [snap]);

  useEffect(() => {
    let cancelled = false;
    let loop: SceneLoop | null = null;
    let io: IntersectionObserver | null = null;
    let poller: SnapshotPoller | null = null;
    const cleanups: Array<() => void> = [];

    const start = async () => {
      const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
      const tier = chooseTier(p.animations ?? "auto", {
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        saveData: !!nav.connection?.saveData,
        deviceMemory: nav.deviceMemory,
      });
      if (tier === "lite") return;
      const res = await fetch(`/scenes/${p.slug}/scene.json`);
      if (!res.ok || cancelled) return;
      const assets = (await res.json()) as SceneAssets;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (cancelled || !canvas || !ctx) return;
      const mobile = matchMedia("(max-width: 700px)").matches;
      const renderer = new SceneRenderer(assets, { mobile, tier: "standard" });
      const machine = new SceneMachine({ cfg: assets.config, preview: !!p.preview, date: p.previewDate, tod: p.previewTod });
      machine.push(snap, Date.now());
      machineRef.current = machine;
      const img = new ImageData(new Uint8ClampedArray(renderer.out.buffer as ArrayBuffer), renderer.w, renderer.h);
      loop = new SceneLoop(renderer, machine, () => ctx.putImageData(img, 0, 0), browserEnv());
      loop.onTier = (t) => {
        if (t === "lite") setLive(false);
      };
      loop.step(33, performance.now()); // first frame before the canvas fades in
      setLive(true);
      loop.start();

      const onVis = () => {
        loop?.setDocHidden(document.hidden);
        poller?.setHidden(document.hidden);
      };
      document.addEventListener("visibilitychange", onVis);
      cleanups.push(() => document.removeEventListener("visibilitychange", onVis));
      const onFocus = () => poller?.focus();
      window.addEventListener("focus", onFocus);
      cleanups.push(() => window.removeEventListener("focus", onFocus));
      if (figRef.current && "IntersectionObserver" in window) {
        io = new IntersectionObserver((e) => loop?.setInView(e[e.length - 1].isIntersecting));
        io.observe(figRef.current);
      }
      if (p.poll && !p.preview) {
        poller = new SnapshotPoller(p.poll, setSnap, {
          now: () => Date.now(),
          setTimeout: (cb, ms) => window.setTimeout(cb, ms),
          clearTimeout: (id) => window.clearTimeout(id),
        });
        poller.setHidden(document.hidden);
        poller.start();
        cleanups.push(() => poller?.stop());
      }
    };

    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (n: number) => void };
    const useIdle = typeof w.requestIdleCallback === "function";
    const h = useIdle ? w.requestIdleCallback!(() => void start()) : window.setTimeout(() => void start(), 200);
    return () => {
      cancelled = true;
      if (useIdle) w.cancelIdleCallback?.(h);
      else window.clearTimeout(h);
      loop?.stop();
      io?.disconnect();
      cleanups.forEach((f) => f());
      machineRef.current = null;
      setLive(false);
    };
    // The scene is created once per city and settings; snapshots flow through the effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.slug, p.animations, p.preview, p.previewDate?.y, p.previewDate?.m, p.previewDate?.d, p.previewTod]);

  const W = DEFAULT_W;
  const H = DEFAULT_H;
  return (
    <figure
      ref={figRef}
      className={`ww-scene${p.banner ? " ww-scene--banner" : ""}`}
      data-live={live ? "1" : "0"}
      data-testid="scene"
      style={{ ["--focus" as string]: cfgFull.focusX, ["--cell" as string]: `${CELL_PX}px` }}
    >
      <div className="ww-scene__stage">
        {/* The poster is the LCP element. It is decorative: the caption says what the scene shows. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ww-scene__poster" src={`/scenes/${p.slug}/poster-${day ? "day" : "night"}.png`} width={W} height={H} alt="" aria-hidden="true" fetchPriority="high" decoding="async" />
        <canvas ref={canvasRef} className="ww-scene__canvas" width={W} height={H} aria-hidden="true" />
      </div>
      {p.preview ? <span className="ww-scene__badge">preview</span> : null}
      <figcaption className="ww-scene__caption">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/brand/product/weather-icons/${desc.icon}.svg`} alt="" width={28} height={28} />
        <span data-testid="scene-text">
          {p.cityName}: {desc.text}
        </span>
      </figcaption>
    </figure>
  );
}
