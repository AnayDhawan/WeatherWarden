// The home page's live sky: a pixel grid drawn from the sun's real altitude at the visitor's place. Stars at night, a sun or moon on its arc,
// drifting clouds, a bird flock by day, fireflies at dusk, and a strip of grass that sways. Pure and seeded: the same params give the same cells.
// The site theme never reaches this file. Night here means the sun is down where the visitor is.
import { hash2, noise1 } from "../engine/prng.ts";
import { mixLooks, parseHex, type LookMix } from "../../lib/sky/looks.ts";
import { blend, blit, disc, dot, makePx, rect, rgb, wrap, type Pal, type Px, type Rgb, type Sprite } from "../motion/px.ts";
import { CLOUD_SPRITES } from "../motion/sprites.ts";
import { BIRD, CLOUD_BODY, CLOUD_LIGHT, CLOUD_SHADE, type Table } from "../motion/palettes.ts";

export type HeroParams = {
  /** Grid size in cells. */
  cols: number;
  rows: number;
  /** Seconds of scene time. */
  t: number;
  /** Ten sky colours, top first (Sky.bands). */
  bands: readonly string[];
  /** Weights of night, dawn, day, dusk (Sky.mix). */
  mix: LookMix;
  altitudeDeg: number;
  rising: boolean;
  /** The day's highest sun altitude at this place. */
  noonDeg: number;
  seed?: number;
};

const by = (mix: LookMix, t: Table): Rgb => mixLooks(mix, (l) => t[l]);

const HILL: Table = { night: [18, 30, 54], dawn: [112, 140, 150], day: [104, 176, 168], dusk: [88, 90, 128] };
const GRASS_HI: Table = { night: [30, 78, 62], dawn: [92, 168, 96], day: [118, 214, 92], dusk: [92, 156, 104] };
const GRASS_MID: Table = { night: [18, 52, 44], dawn: [58, 128, 80], day: [62, 172, 70], dusk: [58, 118, 84] };
const GRASS_LO: Table = { night: [11, 34, 32], dawn: [40, 92, 64], day: [40, 128, 56], dusk: [40, 84, 66] };
const SUN_CORE: Table = { night: [255, 246, 200], dawn: [255, 214, 168], day: [255, 248, 208], dusk: [255, 196, 140] };
const SUN_HALO: Table = { night: [255, 236, 190], dawn: [255, 232, 198], day: [255, 255, 240], dusk: [255, 220, 176] };

const CLOUDS = CLOUD_SPRITES;
export const BIRD_UP: Sprite = ["X...X", ".X.X.", "..X.."];
export const BIRD_DOWN: Sprite = ["..X..", ".XXX.", "X...X"];

const FLOWERS: readonly Rgb[] = [[255, 232, 120], [255, 255, 255], [255, 150, 180], [150, 190, 255]];
const sat = (v: number): number => Math.max(0, Math.min(1, v));

/** Fill `px` (cols x rows) with one frame. */
export function renderHero(px: Px, p: HeroParams): void {
  const { w: cols, h: rows } = px;
  if (cols < 8 || rows < 8) return;
  const seed = p.seed ?? 7;
  const t = p.t;
  const groundTop = Math.round(rows * 0.89);
  // sky: ten hard bands
  const nb = p.bands.length;
  const bandPx = p.bands.map((b) => rgb(parseHex(b)));
  for (let y = 0; y < groundTop + 6 && y < rows; y++) px.d.fill(bandPx[Math.min(nb - 1, Math.floor((y / groundTop) * nb))], y * cols, y * cols + cols);
  const bandAt = (y: number): Rgb => parseHex(p.bands[Math.min(nb - 1, Math.max(0, Math.floor((Math.min(y, groundTop) / groundTop) * nb)))]);

  const dayW = p.mix.day + 0.6 * (p.mix.dawn + p.mix.dusk);
  const starW = sat(p.mix.night + 0.35 * (p.mix.dawn + p.mix.dusk));

  // stars: seeded by index, fade in by weight, twinkle, a few crosses
  const nStars = Math.max(24, Math.round((cols * rows) / 700));
  for (let i = 0; i < nStars; i++) {
    if (hash2(i, 3, seed) > starW) continue;
    const x = Math.floor(hash2(i, 1, seed) * cols);
    const y = Math.floor(hash2(i, 2, seed) * groundTop * 0.82);
    const tw = 0.55 + 0.45 * Math.sin(t * (0.8 + hash2(i, 4, seed) * 2.2) + hash2(i, 5, seed) * 6.28);
    const c = rgb([200 + 55 * tw, 210 + 45 * tw, 230 + 25 * tw]);
    dot(px, x, y, c);
    if (hash2(i, 6, seed) < 0.1 && tw > 0.5) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(px, x + dx, y + dy, rgb([150, 165, 205]));
    }
  }
  // a shooting star every ~19 s at night
  if (p.mix.night > 0.6) {
    const slot = Math.floor(t / 19);
    const u = (t - slot * 19) / 1.1;
    if (u >= 0 && u < 1 && hash2(slot, 9, seed) < 0.75) {
      const x0 = hash2(slot, 10, seed) * cols * 0.6;
      const y0 = hash2(slot, 11, seed) * groundTop * 0.3;
      for (let k = 0; k < 9; k++) dot(px, x0 + (u * 36 - k) * 1.0, y0 + (u * 36 - k) * 0.45, rgb([255 - k * 18, 255 - k * 14, 255 - k * 8]));
    }
  }

  // sun on its arc, moon at night
  const R = Math.max(3, Math.round(rows * 0.038));
  if (p.altitudeDeg > -3) {
    const u = sat(p.altitudeDeg / Math.max(1, p.noonDeg));
    const fx = p.rising ? 0.1 + 0.4 * u : 0.9 - 0.4 * u;
    const cx = fx * cols;
    const cy = groundTop - 2 - u * groundTop * 0.7;
    disc(px, cx, cy, R + 2, rgb(by(p.mix, SUN_HALO)));
    disc(px, cx, cy, R, rgb(by(p.mix, SUN_CORE)));
  }
  if (p.mix.night > 0.3) {
    const cx = cols * (0.8 + 0.03 * Math.sin(t / 70));
    const cy = groundTop * 0.2;
    disc(px, cx, cy, R, rgb([244, 241, 230]));
    const cut = bandAt(cy);
    disc(px, cx + R * 0.55, cy - R * 0.1, R * 0.86, rgb(cut));
  }

  // clouds, three depths
  const nc = Math.max(4, Math.min(9, Math.round(cols / 70)));
  const cl = by(p.mix, CLOUD_LIGHT);
  const cb = by(p.mix, CLOUD_BODY);
  const cs = by(p.mix, CLOUD_SHADE);
  const order = Array.from({ length: nc }, (_, i) => i).sort((a, b) => (a % 3) - (b % 3));
  for (const i of order) {
    const layer = i % 3;
    const spr = CLOUDS[Math.floor(hash2(i, 20, seed) * CLOUDS.length)];
    const k = layer === 2 ? 2 : 1;
    const cw = spr[0].length * k;
    const speed = [1.1, 1.9, 3.1][layer] * (0.8 + 0.4 * hash2(i, 21, seed));
    const x = wrap(hash2(i, 22, seed) * (cols + 2 * cw) + speed * t, cols + 2 * cw) - cw;
    const y = Math.round(groundTop * (0.05 + 0.5 * hash2(i, 23, seed)));
    const pal: Pal = { X: rgb(cb), L: rgb(cl), S: rgb(cs) };
    const rowsN = spr.length;
    for (let j = 0; j < rowsN; j++) {
      const tone = j <= Math.floor(rowsN * 0.34) ? "L" : j === rowsN - 1 ? "S" : "X";
      const row = spr[j].replace(/X/g, tone);
      const rowK = k === 2 ? row.replace(/./g, "$&$&") : row;
      for (let kk = 0; kk < k; kk++) blit(px, [rowK], x, y + j * k + kk, pal);
    }
  }

  // birds by day: one flock crosses every ~38 s
  if (dayW > 0.3) {
    const P = 38;
    const slot = Math.floor(t / P);
    if (hash2(slot, 30, seed) < 0.85) {
      const u = (t - slot * P) / P;
      const dir = hash2(slot, 31, seed) < 0.5 ? 1 : -1;
      const n = 3 + Math.floor(hash2(slot, 32, seed) * 3);
      const y0 = groundTop * (0.14 + 0.3 * hash2(slot, 33, seed));
      const pal: Pal = { X: rgb(by(p.mix, BIRD)) };
      for (let b = 0; b < n; b++) {
        const off = (b - (n - 1) / 2) * 8;
        const x = dir > 0 ? -20 + u * (cols + 40) + Math.abs(off) * -0.8 * dir : cols + 20 - u * (cols + 40) - Math.abs(off) * 0.8 * dir;
        const y = y0 + Math.abs(off) * 0.5 + Math.sin(t * 1.3 + b) * 1.5;
        blit(px, Math.floor(t * 3.5 + b) % 2 === 0 ? BIRD_UP : BIRD_DOWN, x, y, pal);
      }
    }
  }

  // far hills, then the grass
  const hill = rgb(by(p.mix, HILL));
  for (let x = 0; x < cols; x++) {
    const ridge = Math.round(groundTop - 5 + 3.2 * noise1(x, 38, seed) + 1.6 * noise1(x, 13, seed + 1));
    rect(px, x, ridge, 1, rows - ridge, hill);
  }
  const hi = rgb(by(p.mix, GRASS_HI));
  const mid = rgb(by(p.mix, GRASS_MID));
  const lo = rgb(by(p.mix, GRASS_LO));
  const gTop = groundTop + 3;
  rect(px, 0, gTop, cols, rows - gTop, mid);
  rect(px, 0, gTop + Math.max(2, Math.round((rows - gTop) * 0.55)), cols, rows, lo);
  const flowerSeason = dayW + 0.4 * starW;
  for (let x = 0; x < cols; x++) {
    const hgt = 2 + Math.floor(hash2(x, 40, seed) * Math.min(8, (rows - gTop) * 0.7));
    const sway = Math.sin(t * 1.7 + x * 0.21 + Math.sin(t * 0.4) * 2) * (hgt > 4 ? 1.4 : 0.8);
    for (let j = 0; j < hgt; j++) {
      const tipK = j / hgt;
      const dx = Math.round(sway * tipK * tipK);
      dot(px, x + dx, gTop - j, j >= hgt - 2 ? hi : mid);
    }
    if (hash2(x, 41, seed) < 0.05 * flowerSeason) {
      const fc = FLOWERS[Math.floor(hash2(x, 42, seed) * FLOWERS.length)];
      const dim = sat(0.35 + dayW * 0.65);
      dot(px, x + Math.round(sway * 0.9), gTop - hgt - 1, rgb([fc[0] * dim, fc[1] * dim, fc[2] * dim]));
    }
  }

  // fireflies over the grass at dusk and night
  const ffW = sat(p.mix.night + 0.8 * (p.mix.dusk + p.mix.dawn));
  if (ffW > 0.15) {
    const n = Math.round((cols / 28) * ffW);
    for (let i = 0; i < n; i++) {
      const x = hash2(i, 50, seed) * cols + 7 * Math.sin(t * 0.5 + i * 2.1);
      const y = groundTop - 2 - hash2(i, 51, seed) * 14 + 3 * Math.sin(t * 0.7 + i);
      const a = sat(0.5 + 0.7 * Math.sin(t * 1.9 + i * 1.3));
      blend(px, x, y, [255, 236, 120], a);
      if (a > 0.7) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) blend(px, x + dx, y + dy, [255, 236, 120], 0.25);
    }
  }
}

/** Convenience for tests and the first paint: a fresh grid. */
export function heroFrame(p: HeroParams): Px {
  const px = makePx(p.cols, p.rows);
  renderHero(px, p);
  return px;
}

/** Where to compute the sky when the server could not say: longitude from the device's UTC offset, a mid latitude. */
export function fallbackPlace(utcOffsetMinutesBehind: number): { lat: number; lon: number } {
  return { lat: 25, lon: (-utcOffsetMinutesBehind / 60) * 15 };
}

