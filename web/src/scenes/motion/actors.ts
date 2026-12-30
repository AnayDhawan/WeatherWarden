// Actors for the city motion layer. Each factory returns an Actor: a closure over its own seeded data that draws one frame onto the context's pixels.
// Nothing here keeps state between frames. Positions are functions of the scene time, so a pause, a tab switch or a slow frame never makes anything jump.
import { hash2, noise1 } from "../engine/prng.ts";
import { K_WIN } from "../engine/drawn.ts";
import { WIN, parseHex } from "../../lib/sky/looks.ts";
import { BIRD, CLOUD_BODY, CLOUD_LIGHT, CLOUD_SHADE, DUST, FOAM, GLINT, MIST, SMOG, type Table } from "./palettes.ts";
import { blend, blit, dot, line, makePx, rgb, unpack, wrap, type Pal, type Rgb, type Sprite } from "./px.ts";
import type { Actor, MotionCtx } from "./runner.ts";
import {
  BIRD_FLAP_A,
  BIRD_FLAP_B,
  BIRD_SMALL_A,
  BIRD_SMALL_B,
  CLOUD_SPRITES,
  GLIDER_A,
  GLIDER_B,
  PLANE,
  PLANE_SMALL,
  type SpriteDef,
} from "./sprites.ts";

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const sat = (v: number): number => Math.max(0, Math.min(1, v));
const flipRows = (s: Sprite): Sprite => s.map((r) => r.split("").reverse().join(""));

// ------------------------------------------------------------------------------------------------ sky

/** Drifting clouds, drawn only on sky cells so the skyline always sits in front of them. */
export function clouds(o: { n: number; y: readonly [number, number]; speed: readonly [number, number]; seed: number; big?: boolean }): Actor {
  type Cl = { rows: Sprite; w: number; x0: number; y: number; v: number };
  const items: Cl[] = [];
  for (let i = 0; i < o.n; i++) {
    const h = (k: number): number => hash2(i, k, o.seed);
    const spr = CLOUD_SPRITES[Math.floor(h(1) * CLOUD_SPRITES.length)];
    const k = o.big && h(2) < 0.4 ? 2 : 1;
    const rows: string[] = [];
    spr.forEach((r, j) => {
      const tone = j <= Math.floor(spr.length * 0.34) ? "L" : j === spr.length - 1 ? "S" : "X";
      const row = r.replace(/X/g, tone);
      const rk = k === 2 ? row.replace(/./g, "$&$&") : row;
      for (let q = 0; q < k; q++) rows.push(rk);
    });
    const w = rows[0].length;
    items.push({ rows, w, x0: h(3) * 1000, y: Math.round(lerp(o.y[0], o.y[1], h(4))), v: lerp(o.speed[0], o.speed[1], h(5)) * (k === 2 ? 1.25 : 1) });
  }
  items.sort((a, b) => a.v - b.v);
  return (c) => {
    const pal: Pal = { L: rgb(c.table(CLOUD_LIGHT)), X: rgb(c.table(CLOUD_BODY)), S: rgb(c.table(CLOUD_SHADE)) };
    const W = c.px.w;
    for (const it of items) {
      const x = wrap(it.x0 + it.v * c.t, W + 2 * it.w) - it.w;
      blit(c.px, it.rows, x, it.y, pal, false, c.isSky);
    }
  };
}

/** Night: some stars twinkle, and now and then one shoots across the sky. */
export function stars(seed: number): Actor {
  return (c) => {
    if (c.nightW < 0.4) return;
    const s = c.baked.stars;
    const W = c.px.w;
    for (let i = 0; i < s.length; i += 3) {
      const x = s[i];
      const y = s[i + 1];
      const slot = Math.floor(c.t * 0.9 + hash2(i, 1, seed) * 9);
      if (hash2(i, slot, seed) > 0.22 * c.nightW) continue;
      const nb = c.lit[y * W + Math.min(W - 1, x + 2)];
      const here = c.lit[y * W + x];
      const [r, g, b] = unpack(here);
      const [r2, g2, b2] = unpack(nb);
      blend(c.px, x, y, [r2, g2, b2], 0.7 * Math.min(1, [r, g, b].reduce((a, v) => a + v, 0) > 330 ? 1 : 0));
    }
    if (c.nightW > 0.7) {
      const slot = Math.floor(c.t / 23);
      const u = (c.t - slot * 23) / 1.0;
      if (u >= 0 && u < 1 && hash2(slot, 5, seed) < 0.7) {
        const x0 = hash2(slot, 6, seed) * W * 0.7 + 20;
        const y0 = 4 + hash2(slot, 7, seed) * 30;
        for (let k = 0; k < 10; k++) {
          const px = x0 + u * 46 - k;
          const py = y0 + (u * 46 - k) * 0.42;
          if (c.isSky(Math.round(px), Math.round(py))) blend(c.px, px, py, [255, 255, 255], 1 - k * 0.09);
        }
      }
    }
  };
}

type FlockOpts = {
  y: readonly [number, number];
  /** Seconds between flocks (idle time between one leaving and the next arriving). */
  gap: readonly [number, number];
  speed: readonly [number, number];
  count: readonly [number, number];
  kind?: "flap" | "glide" | "small";
  dir?: 1 | -1 | 0;
  seed: number;
  chance?: number;
  /** Cells of V-spread between birds. */
  spread?: number;
};

/** A flock crossing the picture now and then, in a loose V. Daylight and twilight only. */
export function birds(o: FlockOpts): Actor {
  const [A, B]: [Sprite, Sprite] = o.kind === "glide" ? [GLIDER_A, GLIDER_B] : o.kind === "small" ? [BIRD_SMALL_A, BIRD_SMALL_B] : [BIRD_FLAP_A, BIRD_FLAP_B];
  const speed = lerp(o.speed[0], o.speed[1], hash2(1, 2, o.seed));
  const gap = lerp(o.gap[0], o.gap[1], hash2(3, 4, o.seed));
  const spread = o.spread ?? 7;
  const rate = o.kind === "glide" ? 1.6 : o.kind === "small" ? 6 : 4;
  return (c) => {
    if (c.dayW < 0.3) return;
    const W = c.px.w;
    const dur = (W + 80) / speed;
    const P = dur + gap;
    const slot = Math.floor(c.t / P);
    const within = c.t - slot * P;
    if (within > dur || hash2(slot, 9, o.seed) > (o.chance ?? 0.9)) return;
    const dir = o.dir === 0 || o.dir === undefined ? (hash2(slot, 10, o.seed) < 0.5 ? 1 : -1) : o.dir;
    const n = Math.round(lerp(o.count[0], o.count[1], hash2(slot, 11, o.seed)));
    const y0 = lerp(o.y[0], o.y[1], hash2(slot, 12, o.seed));
    const pal: Pal = { X: rgb(c.table(BIRD)) };
    const head = dir > 0 ? -40 + within * speed : W + 40 - within * speed;
    for (let b = 0; b < n; b++) {
      const rank = b === 0 ? 0 : Math.ceil(b / 2) * (b % 2 === 0 ? 1 : -1);
      const x = head - dir * Math.abs(rank) * spread * 0.9;
      const y = y0 + rank * 2.2 + Math.sin(c.t * 1.2 + b * 1.7) * 1.4;
      blit(c.px, Math.floor(c.t * rate + b * 0.6) % 2 === 0 ? A : B, x, y, pal);
    }
  };
}

/** Birds wheeling round a point: kites over a fort, pigeons round a monument, vultures over a ridge. */
export function circlers(o: { cx: number; cy: number; rx: number; ry: number; n: number; w: number; kind?: "glide" | "small" | "flap"; seed: number }): Actor {
  const [A, B]: [Sprite, Sprite] = o.kind === "glide" ? [GLIDER_A, GLIDER_B] : o.kind === "flap" ? [BIRD_FLAP_A, BIRD_FLAP_B] : [BIRD_SMALL_A, BIRD_SMALL_B];
  return (c) => {
    if (c.dayW < 0.3) return;
    const pal: Pal = { X: rgb(c.table(BIRD)) };
    for (let i = 0; i < o.n; i++) {
      const ph = hash2(i, 1, o.seed) * Math.PI * 2;
      const sp = o.w * (0.8 + 0.4 * hash2(i, 2, o.seed));
      const a = ph + c.t * sp;
      const rr = 0.55 + 0.45 * hash2(i, 3, o.seed);
      const x = o.cx + Math.cos(a) * o.rx * rr;
      const y = o.cy + Math.sin(a) * o.ry * rr + Math.sin(c.t * 0.7 + i) * 1.2;
      const slow = o.kind === "glide";
      // x = cx + cos(a) * rx, so the bird moves left while sin(a) is positive; a bird faces the way it flies
      const flip = Math.sin(a) > 0;
      const frame = slow ? (Math.sin(c.t * 0.9 + i * 2) > 0.3 ? B : A) : Math.floor(c.t * 5 + i) % 2 === 0 ? A : B;
      blit(c.px, flip ? flipRows(frame) : frame, x, y, pal);
    }
  };
}

export type PlaneOpts = {
  y: readonly [number, number];
  period: number;
  dur: number;
  offset: number;
  /** 1 flies left to right, -1 right to left. The sprite is mirrored to match, so the nose always leads. */
  dir: 1 | -1;
  seed: number;
  small?: boolean;
  trail?: boolean;
  chance?: number;
};

/** An aeroplane on screen: top-left cell, the rows it draws (mirrored to face the way it flies) and how far along its crossing it is. */
export type PlanePlaced = { x: number; y: number; w: number; rows: Sprite; facing: 1 | -1; def: SpriteDef; u: number };

/** Where a plane is at scene time t on a canvas W cells wide, or null while it is off stage. Pure, so the tests can follow it. */
export function placePlane(o: PlaneOpts, t: number, W: number): PlanePlaced | null {
  const tt = t + o.offset;
  const slot = Math.floor(tt / o.period);
  const within = tt - slot * o.period;
  if (within > o.dur || hash2(slot, 3, o.seed) > (o.chance ?? 1)) return null;
  const def: SpriteDef = o.small ? PLANE_SMALL : PLANE;
  const rows = o.dir > 0 ? def.rows : flipRows(def.rows);
  const u = within / o.dur;
  const w = rows[0].length;
  const x = o.dir > 0 ? -w + u * (W + 2 * w) : W + w - u * (W + 2 * w);
  const y = lerp(o.y[0], o.y[1], u) + (hash2(slot, 4, o.seed) - 0.5) * 6;
  return { x, y, w, rows, facing: o.dir, def, u };
}

/** An aeroplane crossing high up every so often: white body and a fading contrail by day, red and white lights at night. */
export function plane(o: PlaneOpts): Actor {
  return (c) => {
    const p = placePlane(o, c.t, c.px.w);
    if (!p) return;
    const { x, y, w, rows, def } = p;
    if (c.nightW > 0.55) {
      // lights only: a red beacon pulsing and white wing strobes
      if (Math.floor(c.t * 1.2) % 2 === 0) blend(c.px, x + w / 2, y + 1, [255, 70, 60], 1);
      if (Math.floor(c.t * 9) % 14 === 0) {
        blend(c.px, x, y + 1, [255, 255, 255], 1);
        blend(c.px, x + w - 1, y + 1, [255, 255, 255], 1);
      }
      return;
    }
    if (o.trail !== false && c.dayW > 0.45) {
      const col = c.table(FOAM);
      for (let k = 2; k < 38; k++) blend(c.px, x + w / 2 - o.dir * k, y + 1, col, 0.55 * (1 - k / 38));
    }
    blit(c.px, rows, x, y, c.pal(def));
  };
}

// ------------------------------------------------------------------------------------------------ light

/** Lit windows go out and come back: each window has its own slow switch, and more of them are on the later it gets. */
export function windows(seed: number): Actor {
  let idx: Int32Array | null = null;
  const off = parseHex(WIN);
  return (c) => {
    if (c.darkW < 0.25) return;
    if (!idx) {
      const list: number[] = [];
      const { cells, kind } = c.baked;
      for (let i = 0; i < cells.length; i++) if (kind[cells[i]] === K_WIN) list.push(i);
      idx = Int32Array.from(list);
    }
    const dark = c.col([off[0] * 0.55, off[1] * 0.55, off[2] * 0.6]);
    for (let k = 0; k < idx.length; k++) {
      const i = idx[k];
      const per = 16 + Math.floor(hash2(i, 1, seed) * 44);
      const slot = Math.floor((c.t + hash2(i, 2, seed) * per) / per);
      if (hash2(i, slot + 100, seed) < 0.17 * c.darkW) c.px.d[i] = dark;
    }
  };
}

/** A red aircraft-warning light on a mast or spire, pulsing after dark. */
export function beacon(o: { x: number; y: number; period?: number; phase?: number; color?: Rgb; always?: boolean }): Actor {
  const col = o.color ?? [255, 60, 50];
  return (c) => {
    if (!o.always && c.darkW < 0.35) return;
    const per = o.period ?? 2;
    const u = ((c.t + (o.phase ?? 0)) % per) / per;
    const a = u < 0.5 ? 1 : 0.15;
    dot(c.px, o.x, o.y, rgb(col));
    if (a > 0.5) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) blend(c.px, o.x + dx, o.y + dy, col, 0.35 * c.darkW + 0.1);
    else blend(c.px, o.x, o.y, [40, 20, 20], 0.55);
  };
}

/** A flame that flickers (a torch, a lamp). */
export function flame(o: { x: number; y: number; seed?: number }): Actor {
  return (c) => {
    const f = Math.floor(c.t * 11);
    const h = (k: number): number => hash2(f, k, o.seed ?? 1);
    const hot = rgb([255, 244, 168]);
    const mid = rgb([255, 178, 54]);
    const edge = rgb([236, 88, 36]);
    dot(c.px, o.x, o.y, hot);
    dot(c.px, o.x, o.y - 1, mid);
    if (h(1) < 0.8) dot(c.px, o.x, o.y - 2, mid);
    if (h(2) < 0.5) dot(c.px, o.x + (h(3) < 0.5 ? -1 : 1), o.y - 1, edge);
    if (h(4) < 0.35) dot(c.px, o.x, o.y - 3, edge);
  };
}

/** Real time on a clock face: hands from the wall clock in the given time zone. */
export function clockHands(o: { cx: number; cy: number; rm: number; rh: number; tz: string; color?: Rgb }): Actor {
  let fmt: Intl.DateTimeFormat | null = null;
  let lastSec = -1;
  let hm: [number, number] = [0, 0];
  return (c) => {
    const sec = Math.floor(c.now / 1000);
    if (sec !== lastSec) {
      lastSec = sec;
      try {
        fmt ??= new Intl.DateTimeFormat("en-GB", { timeZone: o.tz, hour: "numeric", minute: "numeric", hour12: false });
        const parts = fmt.formatToParts(new Date(c.now));
        const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 12;
        const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
        hm = [h, m];
      } catch {
        hm = [10, 10];
      }
    }
    const [h, m] = hm;
    const col = rgb(o.color ?? [34, 30, 40]);
    const am = (m / 60) * Math.PI * 2;
    const ah = ((h + m / 60) / 12) * Math.PI * 2;
    line(c.px, o.cx, o.cy, o.cx + Math.sin(am) * o.rm, o.cy - Math.cos(am) * o.rm, col);
    line(c.px, o.cx, o.cy, o.cx + Math.sin(ah) * o.rh, o.cy - Math.cos(ah) * o.rh, col);
  };
}

/** Bursts of fireworks over the water or the skyline, at night only. */
export function fireworks(o: { box: readonly [number, number, number, number]; period: number; seed: number; offset?: number; chance?: number }): Actor {
  const PAL: Rgb[] = [[255, 210, 90], [255, 110, 120], [120, 220, 255], [180, 140, 255], [140, 255, 170], [255, 255, 255]];
  return (c) => {
    if (c.nightW < 0.6) return;
    const tt = c.t + (o.offset ?? 0);
    const slot = Math.floor(tt / o.period);
    const u = tt - slot * o.period;
    if (hash2(slot, 1, o.seed) > (o.chance ?? 0.75)) return;
    const ox = lerp(o.box[0], o.box[2], hash2(slot, 2, o.seed));
    const oy = lerp(o.box[1], o.box[3], hash2(slot, 3, o.seed));
    const col = PAL[Math.floor(hash2(slot, 4, o.seed) * PAL.length)];
    const rise = 0.7;
    if (u < rise) {
      const k = u / rise;
      dot(c.px, ox, oy + (1 - k) * 34, rgb([255, 240, 200]));
      blend(c.px, ox, oy + (1 - k) * 34 + 2, [255, 200, 120], 0.5);
      return;
    }
    const e = u - rise;
    if (e > 1.9) return;
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash2(i, slot, o.seed) * 0.2;
      const sp = 14 + hash2(i, 5, o.seed + slot) * 9;
      const r = (sp * (1 - Math.exp(-e * 2.4))) / 2.4;
      const x = ox + Math.cos(a) * r;
      const y = oy + Math.sin(a) * r + 5 * e * e;
      blend(c.px, x, y, col, sat(1 - e / 1.9) * 0.95);
    }
  };
}

/** Sparkle over a structure for the first minutes of every hour after dark (the Eiffel Tower does this). */
export function sparkle(o: { box: readonly [number, number, number, number]; seed: number; secondsPerHour?: number; density?: number; color?: Rgb }): Actor {
  return (c) => {
    if (c.darkW < 0.45) return;
    const sec = (c.now / 1000) % 3600;
    if (sec > (o.secondsPerHour ?? 300)) return;
    const n = o.density ?? 70;
    const f = Math.floor(c.t * 14);
    for (let k = 0; k < n; k++) {
      const x = Math.round(lerp(o.box[0], o.box[2], hash2(k, f, o.seed)));
      const y = Math.round(lerp(o.box[1], o.box[3], hash2(k, f + 77, o.seed)));
      if (!c.isSky(x, y)) blend(c.px, x, y, o.color ?? [255, 244, 200], 0.9);
    }
  };
}

// ------------------------------------------------------------------------------------------------ water

/** Sparkles on the water, and slow dashes of ripple drifting across it. */
export function shimmer(o: { box: readonly [number, number, number, number]; density: number; seed: number; ripples?: number }): Actor {
  const [x0, y0, x1, y1] = o.box;
  return (c) => {
    const glint = c.table(GLINT);
    const f = Math.floor(c.t * 3.2);
    for (let k = 0; k < o.density; k++) {
      const x = Math.floor(lerp(x0, x1, hash2(k, f, o.seed)));
      const y = Math.floor(lerp(y0, y1, hash2(k + 400, f, o.seed)));
      if (!c.isWater(x, y)) continue;
      const a = 0.5 + 0.4 * hash2(k, f + 9, o.seed);
      blend(c.px, x, y, glint, a * (0.55 + 0.45 * c.dayW));
      if (hash2(k, f + 33, o.seed) < 0.35 && c.isWater(x + 1, y)) blend(c.px, x + 1, y, glint, a * 0.5);
    }
    const nr = o.ripples ?? 0;
    const foam = c.table(FOAM);
    for (let r = 0; r < nr; r++) {
      const y = Math.floor(lerp(y0, y1, hash2(r, 1, o.seed)));
      const len = 3 + Math.floor(hash2(r, 2, o.seed) * 5);
      const v = 1.2 + hash2(r, 3, o.seed) * 2.4;
      const xs = wrap(hash2(r, 4, o.seed) * (x1 - x0) + v * c.t, x1 - x0 + len * 2) + x0 - len;
      for (let i = 0; i < len; i++) if (c.isWater(Math.round(xs + i), y)) blend(c.px, xs + i, y, foam, 0.28);
    }
  };
}

export type Lane = {
  /** Polyline of anchor points: the sprite's bottom centre rides it, in cells. */
  pts: readonly (readonly [number, number])[];
  /** One sprite, or several to pick from (a different one each pass), or by depth (small far, large near). */
  sprites: SpriteDef | readonly SpriteDef[];
  by?: "vehicle" | "depth";
  /** Cells per second along the path. */
  speed: number;
  /** Vehicles on the lane at once. */
  count?: number;
  /** Idle seconds between passes. */
  gap?: number;
  offset?: number;
  seed?: number;
  /** Foam behind the stern. */
  wake?: boolean;
  /** Headlights and tail lights after dark. */
  lights?: boolean;
  /** Float up and down a cell now and then. */
  bob?: boolean;
  /** Draw only between these x cells (for a lane that passes behind something). */
  clip?: readonly [number, number];
  /** Whole-number enlargement of the sprite, for lanes nearer the viewer. */
  scale?: 1 | 2 | 3;
  /** Rectangles [x0, y0, x1, y1] the vehicle passes behind (headlands, trees, a foreground dome): nothing is drawn inside them. */
  hide?: readonly (readonly [number, number, number, number])[];
  /** Day colours of things standing in front of the lane (tree canopies, trunks): the vehicle is not drawn over those cells. */
  front?: readonly string[];
  /** What the vehicle rides on. Tests check every road, rail and water lane against the drawn surface under it. */
  on: "road" | "rail" | "water" | "air";
};

/** A lane with its path measured once. */
export type LanePrep = { l: Lane; len: number; segs: { x0: number; y0: number; dx: number; dy: number; d0: number; d: number }[]; defs: readonly SpriteDef[]; flipped: Map<SpriteDef, Sprite>; big: Map<SpriteDef, Sprite> };

/** One vehicle on screen: top-left cell, the rows it draws (scaled and mirrored), which way it faces, and which vehicle of the lane it is. */
export type Placed = { sx: number; sy: number; rows: Sprite; facing: 1 | -1; def: SpriteDef; v: number };

export function prepLane(l: Lane): LanePrep {
  const segs: LanePrep["segs"] = [];
  let d0 = 0;
  for (let i = 0; i + 1 < l.pts.length; i++) {
    const [ax, ay] = l.pts[i];
    const [bx, by] = l.pts[i + 1];
    const d = Math.hypot(bx - ax, by - ay);
    segs.push({ x0: ax, y0: ay, dx: bx - ax, dy: by - ay, d0, d });
    d0 += d;
  }
  return { l, len: d0, segs, defs: Array.isArray(l.sprites) ? (l.sprites as readonly SpriteDef[]) : [l.sprites as SpriteDef], flipped: new Map(), big: new Map() };
}

/** Seconds for one vehicle's pass plus its idle gap. */
export const laneCycle = (P: LanePrep): number => P.len / P.l.speed + (P.l.gap ?? 8);

/** True where the lane is hidden behind something (a hide rectangle). */
export const laneHidden = (l: Lane, x: number, y: number): boolean => !!l.hide?.some((r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]);

/** Where every vehicle of a lane is at scene time t. Pure: the actor draws these, and the tests check them against the drawn surface. */
export function placeLane(P: LanePrep, t: number): Placed[] {
  const { l, len } = P;
  const out: Placed[] = [];
  const count = l.count ?? 1;
  const cycle = laneCycle(P);
  for (let v = 0; v < count; v++) {
    const tt = t + (l.offset ?? 0) + (v * cycle) / count;
    const pass = Math.floor(tt / cycle);
    const d = (tt - pass * cycle) * l.speed;
    if (d > len) continue;
    const seg = P.segs.find((s) => d <= s.d0 + s.d) ?? P.segs[P.segs.length - 1];
    const k = seg.d > 0 ? (d - seg.d0) / seg.d : 0;
    const ax = seg.x0 + seg.dx * k;
    let ay = seg.y0 + seg.dy * k;
    if (l.clip && (ax < l.clip[0] || ax > l.clip[1])) continue;
    const facing = seg.dx >= 0 ? 1 : -1;
    const def = P.defs.length === 1 ? P.defs[0] : l.by === "depth" ? P.defs[Math.min(P.defs.length - 1, Math.floor((d / len) * P.defs.length))] : P.defs[Math.floor(hash2(v, pass, l.seed ?? 5) * P.defs.length)];
    let base = P.big.get(def);
    if (!base) {
      base = scaleRows(def.rows, l.scale ?? 1);
      P.big.set(def, base);
    }
    let rows = base;
    if (facing < 0) {
      let f = P.flipped.get(def);
      if (!f) {
        f = flipRows(base);
        P.flipped.set(def, f);
      }
      rows = f;
    }
    if (l.bob && Math.sin(t * 1.1 + v * 2.3 + (l.seed ?? 0)) > 0.78) ay -= 1;
    out.push({ sx: Math.round(ax - rows[0].length / 2), sy: Math.round(ay - rows.length + 1), rows, facing, def, v });
  }
  return out;
}

/** A sprite definition enlarged by a whole number of cells. */
export function big(d: SpriteDef, k: number): SpriteDef {
  return { rows: scaleRows(d.rows, k), pal: d.pal };
}

/** Enlarge a sprite by a whole number of cells. */
export function scaleRows(rows: Sprite, k: number): Sprite {
  if (k <= 1) return rows;
  const out: string[] = [];
  for (const r of rows) {
    const rk = r.replace(/./g, (ch) => ch.repeat(k));
    for (let q = 0; q < k; q++) out.push(rk);
  }
  return out;
}

/** Boats, cars, trams, trains and cable cars: vehicles riding polylines, flipped to face the way they go. */
export function lanes(list: readonly Lane[]): Actor {
  const prep = list.map(prepLane);
  prep.sort((a, b) => a.l.pts[0][1] - b.l.pts[0][1]);
  // colour ids of the things in front of each lane, found once in the baked scene
  let fronts: (Uint8Array | null)[] | null = null;
  return (c) => {
    fronts ??= prep.map(({ l }) => (l.front ? frontIds(c.baked.colours, l.front) : null));
    prep.forEach((P, i) => {
      const { l } = P;
      const front = fronts![i];
      const cells = c.baked.cells;
      const W = c.px.w;
      const visible = l.hide || front ? (x: number, y: number) => !laneHidden(l, x, y) && !(front && x >= 0 && x < W && y >= 0 && y < c.px.h && front[cells[y * W + x]]) : undefined;
      for (const { sx, sy, rows, facing, def } of placeLane(P, c.t)) {
        const w = rows[0].length;
        const h = rows.length;
        if (l.wake) {
          const foam = c.table(FOAM);
          for (let q = 1; q <= 9; q++) {
            const wx = sx + (facing > 0 ? -q : w - 1 + q);
            blend(c.px, wx, sy + h - 1, foam, 0.55 - q * 0.055);
            if (q % 3 === 0) blend(c.px, wx, sy + h, foam, 0.3 - q * 0.02);
          }
        }
        blit(c.px, rows, sx, sy, c.pal(def), false, visible);
        if (l.lights && c.darkW > 0.3) {
          const fx = facing > 0 ? sx + w : sx - 1;
          const bx = facing > 0 ? sx - 1 : sx + w;
          const y = sy + h - 2;
          const lamp = (x: number, col: Rgb, a: number): void => {
            if (!visible || visible(x, y)) blend(c.px, x, y, col, a);
          };
          lamp(fx, [255, 244, 190], 0.95 * c.darkW);
          lamp(fx + facing, [255, 244, 190], 0.45 * c.darkW);
          lamp(bx, [255, 54, 44], 0.9 * c.darkW);
        }
      }
    });
  };
}

/** 1 for each baked colour id listed in `hexes` (day colours, any case). */
export function frontIds(colours: readonly string[], hexes: readonly string[]): Uint8Array {
  const want = new Set(hexes.map((h) => h.toUpperCase()));
  return Uint8Array.from(colours, (c) => (want.has(c.toUpperCase()) ? 1 : 0));
}

// ------------------------------------------------------------------------------------------------ air

/** Wind: short faint streaks drifting across the sky, faster and denser the stronger the wind. */
export function wind(o: { n: number; y: readonly [number, number]; speed: number; seed: number; alpha?: number }): Actor {
  return (c) => {
    const col = c.table(MIST);
    const W = c.px.w;
    for (let i = 0; i < o.n; i++) {
      const h = (k: number): number => hash2(i, k, o.seed);
      const len = 3 + Math.floor(h(1) * 6);
      const v = o.speed * (0.6 + 0.8 * h(2));
      const x = wrap(h(3) * (W + 60) + v * c.t, W + 60) - 30;
      const y = Math.round(lerp(o.y[0], o.y[1], h(4)) + Math.sin(c.t * 0.6 + h(5) * 6) * 1.6);
      for (let k = 0; k < len; k++) {
        const xx = Math.round(x + k);
        if (c.isSky(xx, y)) blend(c.px, xx, y, col, (o.alpha ?? 0.3) * Math.sin(((k + 0.5) / len) * Math.PI));
      }
    }
  };
}

/** Drifting specks: dust, pollen, petals, ash, snow. */
export function specks(o: {
  n: number;
  box: readonly [number, number, number, number];
  vx: number;
  vy: number;
  color: Table;
  seed: number;
  alpha?: number;
  sway?: number;
  skyOnly?: boolean;
}): Actor {
  const [x0, y0, x1, y1] = o.box;
  return (c) => {
    const col = c.table(o.color);
    const w = x1 - x0;
    const h = y1 - y0;
    for (let i = 0; i < o.n; i++) {
      const s = hash2(i, 1, o.seed);
      const x = wrap(s * w + (o.vx * c.t) * (0.7 + 0.6 * hash2(i, 2, o.seed)) + Math.sin(c.t * 0.8 + i) * (o.sway ?? 2), w) + x0;
      const y = wrap(hash2(i, 3, o.seed) * h + o.vy * c.t * (0.7 + 0.6 * hash2(i, 4, o.seed)), h) + y0;
      if (o.skyOnly && !c.isSky(Math.round(x), Math.round(y))) continue;
      blend(c.px, x, y, col, o.alpha ?? 0.7);
    }
  };
}

/** A soft drifting layer over rows y0..y1: smog, mist, a fog bank. It tints what is behind it, so it works over the skyline as well as the sky. */
export function haze(o: { y: readonly [number, number]; color: Table; alpha: number; scale?: number; speed?: number; seed: number; fade?: "both" | "top" | "bottom" }): Actor {
  const [y0, y1] = o.y;
  const half = (y1 - y0) / 2;
  return (c) => {
    const col = c.table(o.color);
    const W = c.px.w;
    const sc = o.scale ?? 46;
    const v = o.speed ?? 3;
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(c.px.h, y1); y++) {
      const f = o.fade === "top" ? (y - y0) / (y1 - y0) : o.fade === "bottom" ? 1 - (y - y0) / (y1 - y0) : 1 - Math.abs(y - (y0 + half)) / half;
      if (f <= 0) continue;
      for (let x = 0; x < W; x++) {
        const n = noise1(x + c.t * v + y * 3.1, sc, o.seed) * 0.6 + noise1(x * 0.5 - c.t * v * 0.55 + y * 7, sc * 0.45, o.seed + 3) * 0.4;
        const a = o.alpha * f * Math.max(0, 0.55 + 0.6 * n);
        if (a > 0.012) blend(c.px, x, y, col, a);
      }
    }
  };
}

/** Dust and smog presets over the air, using the shared colour tables. */
export const AIR = { dust: DUST, mist: MIST, smog: SMOG } as const;

/** Northern or southern lights: slow green and violet curtains over the sky cells. Night only. */
export function aurora(o: { y: readonly [number, number]; seed: number }): Actor {
  return (c) => {
    if (c.nightW < 0.5) return;
    const W = c.px.w;
    for (let x = 0; x < W; x++) {
      const base = lerp(o.y[0], o.y[1], 0.5) + 9 * Math.sin(x * 0.035 + c.t * 0.22) + 5 * Math.sin(x * 0.09 - c.t * 0.35 + o.seed);
      const len = 8 + 14 * (0.5 + 0.5 * Math.sin(x * 0.07 + c.t * 0.5));
      for (let k = 0; k < len; k++) {
        const y = base - k;
        if (!c.isSky(x, Math.round(y))) continue;
        const a = (1 - k / len) * 0.42 * c.nightW;
        blend(c.px, x, y, k < len * 0.35 ? [120, 255, 190] : [170, 120, 255], a);
      }
    }
  };
}

/** Animals that walk a stretch of ground. Two frames, a slow pace. */
export function walkers(o: { frames: readonly [SpriteDef, SpriteDef]; y: number; x0: number; x1: number; speed: number; n: number; seed: number; yJitter?: number }): Actor {
  return (c) => {
    const span = o.x1 - o.x0;
    for (let i = 0; i < o.n; i++) {
      const v = o.speed * (0.7 + 0.6 * hash2(i, 2, o.seed));
      const u = wrap(hash2(i, 3, o.seed) * span + v * c.t, span * 2);
      const x = o.x0 + (u < span ? u : span * 2 - u);
      // walks right while u climbs to span, then back left: it faces the way it walks
      const facing = u < span ? 1 : -1;
      const def = Math.floor(c.t * 1.6 + i) % 2 === 0 ? o.frames[0] : o.frames[1];
      const rows = facing > 0 ? def.rows : flipRows(def.rows);
      blit(c.px, rows, x, o.y + Math.round((o.yJitter ?? 0) * (hash2(i, 4, o.seed) - 0.5)) - rows.length, c.pal(def));
    }
  };
}

export { makePx };
export type { MotionCtx };

/** Light reflected as broken vertical streaks in the water under lamps and floodlights. Dusk and night only. */
export function glimmer(o: { xs: readonly number[]; y0: number; y1: number; color?: Rgb; seed: number; spread?: number }): Actor {
  const col = o.color ?? [255, 226, 150];
  return (c) => {
    const k = c.darkW;
    if (k < 0.2) return;
    const f = Math.floor(c.t * 4);
    for (let i = 0; i < o.xs.length; i++) {
      for (let y = o.y0; y < o.y1; y++) {
        const t = (y - o.y0) / (o.y1 - o.y0);
        if (hash2(i * 97 + y, f, o.seed) > 0.78 - t * 0.3) continue;
        const dx = Math.round((hash2(y, f + i, o.seed) - 0.5) * (o.spread ?? 3) * (0.4 + t));
        const x = o.xs[i] + dx;
        if (!c.isWater(x, y)) continue;
        blend(c.px, x, y, col, (0.95 - t * 0.5) * k);
        if (hash2(y + 5, f, o.seed + i) < 0.5) blend(c.px, x, y + 1, col, (0.75 - t * 0.5) * k);
      }
    }
  };
}

/** Floodlight on a monument after dark: a warm wash over the building cells in a box, strongest at the foot and fading upward. */
export function uplight(o: { box: readonly [number, number, number, number]; color: Rgb; alpha: number }): Actor {
  const [x0, y0, x1, y1] = o.box;
  return (c) => {
    const k = c.darkW;
    if (k < 0.15) return;
    for (let y = Math.max(0, y0); y <= Math.min(c.px.h - 1, y1); y++) {
      const f = (y - y0) / Math.max(1, y1 - y0);
      const a = o.alpha * k * (0.25 + 0.75 * f * f);
      for (let x = Math.max(0, x0); x <= Math.min(c.px.w - 1, x1); x++) {
        if (c.isSky(x, y) || c.isWater(x, y)) continue;
        const e = Math.min(1, (x - x0) / 12, (x1 - x) / 12);
        blend(c.px, x, y, o.color, a * e);
      }
    }
  };
}

/** Pools of lamplight: a soft warm disc around each lamp head, laid over whatever is solid there. */
export function lampGlow(o: { pts: readonly (readonly [number, number])[]; r: number; color?: Rgb; alpha?: number }): Actor {
  const col = o.color ?? [255, 214, 130];
  return (c) => {
    const k = c.darkW;
    if (k < 0.2) return;
    const R = Math.ceil(o.r);
    for (const [px, py] of o.pts) {
      for (let dy = -R; dy <= R; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > o.r) continue;
          const x = px + dx;
          const y = py + dy;
          if (c.isSky(x, y) || c.isWater(x, y)) continue;
          blend(c.px, x, y, col, (o.alpha ?? 0.34) * k * (1 - d / o.r) ** 1.5);
        }
      }
    }
  };
}

/** Beams from a point sweeping the sky after dark (a laser show, a tower searchlight). */
export function searchlight(o: { x: number; y: number; n: number; len: number; speed: number; seed: number; color?: Rgb; arc?: number }): Actor {
  const col = o.color ?? [200, 255, 230];
  return (c) => {
    const k = c.nightW;
    if (k < 0.5) return;
    const arc = o.arc ?? 1.2;
    for (let b = 0; b < o.n; b++) {
      const ang = -Math.PI / 2 + Math.sin(c.t * o.speed + b * (Math.PI * 2) / o.n + o.seed) * arc;
      for (let r = 2; r < o.len; r++) {
        const x = o.x + Math.cos(ang) * r;
        const y = o.y + Math.sin(ang) * r;
        if (!c.isSky(Math.round(x), Math.round(y))) continue;
        blend(c.px, x, y, col, 0.42 * k * (1 - r / o.len));
      }
    }
  };
}

/** Smoke or steam rising from a funnel or chimney: puffs that grow pale, drift sideways and fade. */
export function plume(o: { x: number; y: number; drift: number; rise?: number; n?: number; color?: Table; alpha?: number; seed?: number }): Actor {
  const n = o.n ?? 9;
  return (c) => {
    const col = c.table(o.color ?? MIST);
    for (let i = 0; i < n; i++) {
      const life = 7;
      const u = ((c.t + (i * life) / n) % life) / life;
      const x = o.x + o.drift * u * 14 + Math.sin(u * 5 + i) * 1.4;
      const y = o.y - u * (o.rise ?? 12);
      const r = 0.9 + u * 3;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= r * r) blend(c.px, x + dx, y + dy, col, (o.alpha ?? 0.5) * (1 - u) * (1 - (dx * dx + dy * dy) / (r * r + 1) * 0.5));
    }
  };
}

/** Paper kites wandering the sky on strings anchored below the picture's lower edge. */
export function kites(o: { n: number; box: readonly [number, number, number, number]; anchorY: number; colors: readonly Rgb[]; seed: number; string?: boolean }): Actor {
  const [x0, y0, x1, y1] = o.box;
  return (c) => {
    if (c.dayW < 0.3) return;
    for (let i = 0; i < o.n; i++) {
      const h = (k: number): number => hash2(i, k, o.seed);
      const cx = lerp(x0, x1, h(1));
      const cy = lerp(y0, y1, h(2));
      const x = cx + Math.sin(c.t * (0.25 + h(3) * 0.3) + h(4) * 6) * (14 + h(5) * 14);
      const y = cy + Math.sin(c.t * (0.4 + h(6) * 0.3) + h(7) * 6) * (4 + h(8) * 5);
      const colr = o.colors[i % o.colors.length];
      if (o.string !== false) {
        const ax = x + (h(9) - 0.5) * 40;
        const sag = Math.sin(c.t * 1.3 + i) * 1.2;
        const steps = 22;
        for (let q = 1; q < steps; q++) {
          const u = q / steps;
          blend(c.px, x + (ax - x) * u + Math.sin(u * 3 + c.t) * sag, y + 2 + (o.anchorY - y) * u, [60, 60, 70], 0.22 * (1 - u * 0.6));
        }
      }
      for (let k = 0; k < 5; k++) blend(c.px, x + (k % 2 === 0 ? -1 : 1) * Math.sin(c.t * 5 + k), y + 4 + k, colr, 0.85 - k * 0.14);
      blit(c.px, ["  X  ", " XXX ", "XXXXX", " XXX ", "  X  "], x - 2, y - 2, { X: rgb(colr) });
    }
  };
}
