// Pixel buffer helpers shared by the live hero and the city motion layer. A Px is a w x h grid of packed ABGR (little-endian RGBA) cells.
// Every call clips to the grid, so an actor that drifts off an edge never throws and never wraps.
import { pack } from "../engine/color.ts";

export type Rgb = readonly [number, number, number];
export type Px = { w: number; h: number; d: Uint32Array };

export const makePx = (w: number, h: number): Px => ({ w, h, d: new Uint32Array(w * h) });
export const rgb = (c: Rgb): number => pack(c[0], c[1], c[2]);

export function dot(p: Px, x: number, y: number, c: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (x >= 0 && x < p.w && y >= 0 && y < p.h) p.d[y * p.w + x] = c;
}

export function rect(p: Px, x: number, y: number, w: number, h: number, c: number): void {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(p.w, Math.round(x + w));
  const y1 = Math.min(p.h, Math.round(y + h));
  for (let j = y0; j < y1; j++) p.d.fill(c, j * p.w + x0, j * p.w + Math.max(x0, x1));
}

/** Filled disc (centre cell cx, cy; radius r in cells). */
export function disc(p: Px, cx: number, cy: number, r: number, c: number): void {
  const r2 = r * r + 0.25;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) dot(p, x, y, c);
    }
  }
}

/** Blend `c` over the cell at weight a (0..1). */
export function blend(p: Px, x: number, y: number, c: Rgb, a: number): void {
  x = Math.round(x);
  y = Math.round(y);
  if (a <= 0 || x < 0 || x >= p.w || y < 0 || y >= p.h) return;
  const i = y * p.w + x;
  const o = p.d[i];
  const r = o & 255;
  const g = (o >> 8) & 255;
  const b = (o >> 16) & 255;
  p.d[i] = pack(r + (c[0] - r) * a, g + (c[1] - g) * a, b + (c[2] - b) * a);
}

/** A sprite: rows of characters, each mapped to a colour by `pal`; space and '.' are transparent. */
export type Sprite = readonly string[];
export type Pal = Readonly<Record<string, number>>;

export function blit(p: Px, s: Sprite, x: number, y: number, pal: Pal, flip = false, mask?: (x: number, y: number) => boolean): void {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < s.length; j++) {
    const row = s[j];
    for (let i = 0; i < row.length; i++) {
      const ch = row[flip ? row.length - 1 - i : i];
      if (ch === " " || ch === ".") continue;
      const col = pal[ch];
      if (col === undefined) continue;
      const px = x + i;
      const py = y + j;
      if (px < 0 || px >= p.w || py < 0 || py >= p.h) continue;
      if (mask && !mask(px, py)) continue;
      p.d[py * p.w + px] = col;
    }
  }
}

/** Mix two colours. */
export const mix3 = (a: Rgb, b: Rgb, t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Positive modulo, for wrapping drifting actors. */
export const wrap = (v: number, m: number): number => ((v % m) + m) % m;

/** Straight line between two cells (Bresenham). */
export function line(p: Px, x0: number, y0: number, x1: number, y1: number, c: number): void {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let i = 0; i < 4096; i++) {
    dot(p, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/** Unpack a packed cell to its colour. */
export const unpack = (v: number): [number, number, number] => [v & 255, (v >> 8) & 255, (v >> 16) & 255];
