/** Schema and budget checks for a city scene (BUILD_PLAN P7 step 7). Returns problems; empty = pass. */
import { bake, LEAF1, SNOWTOK, T } from "./bake.ts";
import { parseHex } from "./color.ts";
import type { DrawnBaked, DrawnConfig } from "./drawn.ts";
import { validateCalendar } from "./season.ts";
import type { SceneAssets } from "./types.ts";

/** Distinct art-palette slots drawn by the static scene and sprites (flora variant colours not counted). */
export function artColourCount(a: SceneAssets): number {
  const b = bake(a);
  const used = new Set<number>();
  for (let i = 0; i < b.sky.length; i++) used.add(b.sky[i]);
  for (let i = 0; i < b.fore.length; i++) if (b.fore[i] !== T) used.add(b.fore[i]);
  for (const s of Object.values(b.sprites)) for (const f of s.frames) for (const v of f) if (v !== T && !(v >= LEAF1 && v <= SNOWTOK)) used.add(v);
  return used.size;
}

export const LIMITS = {
  landmark: { w: 48, h: 64 },
  filler: { w: 16, h: 40 },
  ambient: 4,
  frames: 4,
  /** Art palette size, flora variant colours not counted (BUILD_STATUS Q8). */
  artColours: 32,
};

export function validateAssets(a: SceneAssets): string[] {
  const p: string[] = [];
  const c = a.config;
  const W = c.width ?? 320;
  const H = c.height ?? 72;
  for (const prob of validateCalendar(c.seasons)) p.push(`calendar: ${prob}`);
  for (const [k, v] of Object.entries(c.palette)) {
    try {
      parseHex(v[0]);
      if (v[1]) parseHex(v[1]);
    } catch {
      p.push(`palette ${k}: bad colour`);
    }
  }
  for (const [k, v] of Object.entries(c.tint)) {
    try {
      parseHex(v![0]);
    } catch {
      p.push(`tint ${k}: bad colour`);
    }
  }
  if (c.ambient.length > LIMITS.ambient) p.push(`ambient: ${c.ambient.length} entries, max ${LIMITS.ambient}`);
  for (const am of c.ambient) {
    const s = a.sprites[am.sprite];
    if (!s) p.push(`ambient ${am.id}: sprite "${am.sprite}" missing`);
    else if (s.frames.length > LIMITS.frames) p.push(`ambient ${am.id}: ${s.frames.length} frames`);
  }
  for (const lm of c.landmarks) {
    const s = a.sprites[lm.sprite];
    if (!s) {
      p.push(`landmark sprite "${lm.sprite}" missing`);
      continue;
    }
    if (s.w > LIMITS.landmark.w || s.h > LIMITS.landmark.h) p.push(`landmark ${lm.sprite}: ${s.w}x${s.h} over ${LIMITS.landmark.w}x${LIMITS.landmark.h}`);
    if (lm.x < 0 || lm.x + s.w > W) p.push(`landmark ${lm.sprite}: x ${lm.x} outside 0..${W}`);
  }
  for (const f of c.flora) if (!a.sprites[f.sprite]) p.push(`flora sprite "${f.sprite}" missing`);
  if (c.skyline && c.skyline.maxH > LIMITS.filler.h) p.push(`skyline maxH ${c.skyline.maxH} over ${LIMITS.filler.h}`);
  if (c.skyline && c.skyline.maxW > LIMITS.filler.w) p.push(`skyline maxW ${c.skyline.maxW} over ${LIMITS.filler.w}`);
  if (!(c.wind.breeze < c.wind.windy && c.wind.windy < c.wind.gale)) p.push("wind thresholds must ascend");
  if (c.focusX < 0 || c.focusX > W) p.push("focusX outside the scene");
  if (c.horizonY <= 0 || c.horizonY >= c.terrain.groundY || c.terrain.groundY >= H) p.push("horizonY < groundY < height must hold");
  if (p.length) return p;
  // art palette size: slots that actually appear in the static scene and sprites
  try {
    const used = artColourCount(a);
    if (used > LIMITS.artColours) p.push(`art palette uses ${used} slots, max ${LIMITS.artColours}`);
  } catch (e) {
    p.push(`bake failed: ${(e as Error).message}`);
  }
  return p;
}

/** Limits for drawn 320 x 180 scenes. The 32-slot cap above fits the old 72-row strips; the illustrations use 39 to 115 colours. */
export const DRAWN_LIMITS = { artColours: 128, w: 320, h: 180 };

/** Schema and palette checks for a drawn scene (BUILD_PLAN P5-01, P7). Returns problems; empty = pass. */
export function validateDrawn(c: DrawnConfig, b: DrawnBaked): string[] {
  const p: string[] = [];
  const { w: W, h: H } = DRAWN_LIMITS;
  if (!c.id) p.push("config.id missing");
  if (!Number.isInteger(c.seed)) p.push("seed must be an integer");
  if (!c.tz) p.push("tz missing");
  if (c.focusX < 0 || c.focusX > W) p.push("focusX outside the scene");
  if (c.horizonY <= 0 || c.horizonY >= H) p.push("horizonY outside the scene");
  const inside = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H;
  for (const [i, s] of c.sun.entries()) if (!inside(s[0], s[1])) p.push(`sun cell ${i} outside the scene`);
  if (!inside(c.moon[0], c.moon[1])) p.push("moon cell outside the scene");
  else if (!b.sky[c.moon[1] * W + c.moon[0]]) p.push("moon cell is not on a sky cell");
  if (b.w !== W || b.h !== H) p.push(`scene is ${b.w}x${b.h}, expected ${W}x${H}`);
  if (b.colours.length > DRAWN_LIMITS.artColours) p.push(`art palette uses ${b.colours.length} colours, max ${DRAWN_LIMITS.artColours}`);
  return p;
}
