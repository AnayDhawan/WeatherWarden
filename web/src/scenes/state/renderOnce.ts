/** Render a preview state to pixels, headless. Used by contact sheets, posters and tests. */
import { SceneRenderer } from "../engine/render.ts";
import type { SceneAssets } from "../engine/types.ts";
import { SceneMachine } from "./machine.ts";
import { mockSnapshot, type PreviewState } from "./mock.ts";
import { WIND_BAND_NAMES } from "./mapping.ts";

export type RenderOpts = {
  state?: PreviewState;
  time?: "day" | "night";
  wind?: (typeof WIND_BAND_NAMES)[number];
  date?: { y: number; m: number; d: number };
  /** Simulated seconds before the capture, so particles and clouds have moved. */
  seconds?: number;
  mobile?: boolean;
  /** Live rules (snow-not-live downgrade) instead of preview rules. */
  live?: boolean;
  nowMs?: number;
};

const WIND_KMH = { calm: 4, breeze: 18, windy: 32, gale: 55 } as const;

export function renderOnce(assets: SceneAssets, o: RenderOpts = {}, renderer?: SceneRenderer): { renderer: SceneRenderer; machine: SceneMachine } {
  const cfg = assets.config;
  const nowMs = o.nowMs ?? Date.UTC(2026, 6, 15, 6, 0, 0);
  const m = new SceneMachine({ cfg, preview: !o.live, date: o.date, tod: (o.time ?? "day") === "day" ? 1 : 0 });
  m.push(
    mockSnapshot({ state: o.state ?? "clear", isDay: (o.time ?? "day") === "day", windKmh: o.wind ? WIND_KMH[o.wind] : undefined, nowMs, city: cfg.id, tz: cfg.tz }),
    nowMs,
  );
  const r = renderer ?? new SceneRenderer(assets, { mobile: o.mobile });
  const frames = Math.max(1, Math.round((o.seconds ?? 2) * 30));
  const dt = 1000 / 30;
  for (let i = 0; i < frames; i++) {
    const inp = m.tick(dt, nowMs + i * dt, 100_000 + i * dt);
    r.frame(m.fx, inp, dt);
  }
  return { renderer: r, machine: m };
}
