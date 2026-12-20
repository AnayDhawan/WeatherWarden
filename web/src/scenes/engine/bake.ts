// Bakes a city's static layers once (sky bands with ordered dither, far terrain, water, mid ground, skyline, landmarks) into palette-index maps.
// The renderer recolours them through a lookup table per frame. Pure and seeded: same assets, same bytes.
import { fbm1, hash2, mulberry32 } from "./prng.ts";
import { buildPalette, type Palette } from "./palette.ts";
import type { SceneAssets, Sprite } from "./types.ts";
import { DEFAULT_H, DEFAULT_W } from "./types.ts";

export const T = 255; // transparent
export const LEAF1 = 240;
export const LEAF2 = 241;
export const LEAF3 = 242;
export const WIN = 243;
export const SNOWTOK = 244;

export type RSprite = { w: number; h: number; frames: Uint8Array[]; /** Cells whose upper neighbour is empty, per frame 0. */ tops: Uint16Array };

export type FloraInstance = { sprite: RSprite; x: number; y: number; t: number; phase: number; flip: boolean; sway: boolean };

export type Baked = {
  w: number;
  h: number;
  pal: Palette;
  sky: Uint8Array;
  fore: Uint8Array;
  /** 0 far, 1 mid, 2 near, per fore cell. */
  layer: Uint8Array;
  /** Cells that can carry a snow cap, in seeded order. */
  roof: Uint32Array;
  /** 1 on roof-top cells (rain splashes there). */
  roofMask: Uint8Array;
  flora: FloraInstance[];
  water: { x0: number; x1: number; y0: number; y1: number } | null;
  /** 1 where a fore cell is water (wave rows move only these). */
  wmask: Uint8Array;
  stars: Uint16Array; // x,y pairs
  orb: { x: number; y: number };
  sprites: Record<string, RSprite>;
};

export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number) => (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

export function resolveSprite(s: Sprite, pal: Palette): RSprite {
  const map: Record<string, number> = {};
  for (const [ch, slot] of Object.entries(s.legend)) {
    if (slot === "leaf1") map[ch] = LEAF1;
    else if (slot === "leaf2") map[ch] = LEAF2;
    else if (slot === "leaf3") map[ch] = LEAF3;
    else if (slot === "win") map[ch] = WIN;
    else if (slot === "snow") map[ch] = SNOWTOK;
    else {
      const i = pal.index[slot];
      if (i === undefined) throw new Error(`sprite uses unknown palette slot "${slot}"`);
      map[ch] = i;
    }
  }
  const frames = s.frames.map((rows) => {
    const a = new Uint8Array(s.w * s.h).fill(T);
    rows.forEach((row, y) => {
      for (let x = 0; x < s.w; x++) {
        const ch = row[x];
        if (ch !== ".") a[y * s.w + x] = map[ch];
      }
    });
    return a;
  });
  const tops: number[] = [];
  const f0 = frames[0];
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      if (f0[y * s.w + x] !== T && (y === 0 || f0[(y - 1) * s.w + x] === T)) tops.push(y * s.w + x);
    }
  }
  return { w: s.w, h: s.h, frames, tops: Uint16Array.from(tops) };
}

export function bake(assets: SceneAssets): Baked {
  const { config } = assets;
  const W = config.width ?? DEFAULT_W;
  const H = config.height ?? DEFAULT_H;
  const pal = buildPalette(config);
  const ix = pal.index;
  const seed = config.seed;
  const rnd = mulberry32(seed);
  const sky = new Uint8Array(W * H);
  const fore = new Uint8Array(W * H).fill(T);
  const layer = new Uint8Array(W * H);
  const surf = new Uint8Array(W * H); // 1 = structure (can carry snow)
  const wmask = new Uint8Array(W * H);
  const hz = config.horizonY;
  const gy = config.terrain.groundY;

  // Sky: five bands, ordered dither between neighbours (brand hero style).
  const bands = [ix.sky0, ix.sky1, ix.sky2, ix.sky3, ix.sky4];
  for (let y = 0; y < H; y++) {
    const p = Math.min(1, y / Math.max(1, hz)) * 4;
    const b = Math.min(3, Math.floor(p));
    const f = p - b;
    for (let x = 0; x < W; x++) sky[y * W + x] = y >= hz ? bands[4] : f > bayer(x, y) ? bands[b + 1] : bands[b];
  }

  const set = (x: number, y: number, v: number, l: number) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    fore[y * W + x] = v;
    layer[y * W + x] = l;
  };

  const sprites: Record<string, RSprite> = {};
  for (const [name, s] of Object.entries(assets.sprites)) sprites[name] = resolveSprite(s, pal);

  // Far terrain: two ridges. Kind picks the profile.
  const kind = config.terrain.kind;
  const amp = config.terrain.amp;
  const per = Math.max(4, config.terrain.period);
  const ridge = (x: number, sd: number, a: number): number => {
    switch (kind) {
      case "flat":
      case "river":
        return Math.max(0, Math.round(a * 0.35 * (0.5 + 0.5 * fbm1(x, per * 2, sd))));
      case "desert": {
        const s = Math.abs(Math.sin((x / per) * Math.PI + sd)) * 0.6 + Math.abs(Math.sin((x / (per * 1.9)) * Math.PI + sd * 2)) * 0.4;
        return Math.round(a * s);
      }
      case "islands":
        return 0;
      default:
        return Math.max(0, Math.round(a * (0.5 + 0.5 * fbm1(x, per, sd))));
    }
  };
  const ridges = kind === "islands" ? [] : [ridge, ridge];
  ridges.forEach((fn, k) => {
    const sd = seed + 11 * (k + 1);
    for (let x = 0; x < W; x++) {
      const h1 = fn(x, sd, amp * (k === 0 ? 1 : 0.6));
      const top = hz - h1 - (k === 0 ? 0 : 0);
      for (let y = top; y <= hz; y++) set(x, y, k === 0 ? ix.far1 : ix.far2, 0);
    }
  });
  if (kind === "islands") {
    for (let i = 0; i < 7; i++) {
      const cx = Math.floor(rnd() * W);
      const rw = 6 + Math.floor(rnd() * 14);
      const rh = 2 + Math.floor(rnd() * Math.max(2, amp * 0.5));
      for (let x = -rw; x <= rw; x++) {
        const hh = Math.round(rh * Math.sqrt(Math.max(0, 1 - (x * x) / (rw * rw))));
        for (let y = hz - hh; y <= hz; y++) set(cx + x, y, i % 2 ? ix.far2 : ix.far1, 0);
      }
    }
  }

  // Land between horizon and ground: distant ground.
  for (let y = hz + 1; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const base = y < gy ? ix.dg : ix.g2;
      let v = base;
      if (y >= gy) {
        const r = hash2(x, y, seed);
        v = r < 0.09 ? ix.g1 : r > 0.93 ? ix.g3 : ix.g2;
        if (y === gy) v = ix.g3;
      }
      set(x, y, v, y < gy ? 1 : 2);
    }
  }
  for (const [by0, by1, slot] of config.terrain.bands ?? []) {
    const sv = ix[slot];
    if (sv === undefined) throw new Error(`terrain band uses unknown slot "${slot}"`);
    for (let y = by0; y <= by1; y++) for (let x = 0; x < W; x++) set(x, y, y === by0 ? ix.g3 : sv, 2);
  }

  // Water: replaces land inside the x-range, with a noisy shore, 3 tone rows, and highlight cells.
  let water: Baked["water"] = null;
  const wt = config.terrain.water;
  if (wt) {
    const y1 = wt.bottom ? H - 1 : gy - 1;
    water = { x0: wt.x0, x1: wt.x1, y0: wt.y, y1 };
    for (let y = wt.y; y <= y1; y++) {
      const edge0 = wt.x0 + Math.round(4 * fbm1(y * 3, 6, seed + 5));
      const edge1 = wt.x1 + Math.round(4 * fbm1(y * 3 + 100, 6, seed + 9));
      const t = (y - wt.y) / Math.max(1, y1 - wt.y);
      const tone = t < 0.33 ? ix.w1 : t < 0.7 ? ix.w2 : ix.w3;
      for (let x = Math.max(0, edge0); x < Math.min(W, edge1); x++) {
        let v = tone;
        if (hash2(x >> 1, y, seed + 21) < 0.07 + 0.05 * t && (y & 1) === 0) v = ix.wh;
        set(x, y, v, 1);
        wmask[y * W + x] = 1;
      }
    }
  }

  // Landmark spans (filler avoids them).
  const spans: Array<[number, number]> = [];
  for (const lm of config.landmarks) {
    const s = sprites[lm.sprite];
    if (!s) throw new Error(`landmark sprite "${lm.sprite}" missing`);
    spans.push([lm.x - 1, lm.x + s.w + 1]);
  }

  // Filler skyline.
  const sk = config.skyline;
  if (sk) {
    const [tShade, tMid, tLight] = sk.tones.map((n) => ix[n]);
    const base = sk.baseY ?? gy - 1;
    let x = sk.x0;
    while (x < sk.x1) {
      const bw = sk.minW + Math.floor(rnd() * (sk.maxW - sk.minW + 1));
      let bh = sk.minH + Math.floor(rnd() * (sk.maxH - sk.minH + 1));
      if (sk.bias) bh = Math.min(40, bh + Math.round(sk.bias.boost * Math.exp(-(((x - sk.bias.cx) / sk.bias.w) ** 2))));
      const skip = rnd() > sk.density;
      const clash = spans.some(([a, b]) => x < b && x + bw > a);
      if (skip || clash) {
        x += 2 + Math.floor(rnd() * 4);
        continue;
      }
      const roof = rnd();
      for (let yy = 0; yy < bh; yy++) {
        const y = base - yy;
        const stepped = roof < 0.3 && yy >= bh - 3;
        const inset = stepped ? 2 : 0;
        const spire = roof > 0.85 && yy >= bh - 4;
        for (let xx = inset; xx < bw - inset; xx++) {
          if (spire && xx !== (bw >> 1)) continue;
          let v = tMid;
          if (yy === bh - 1 || xx === inset) v = tLight;
          else if (xx === bw - inset - 1 || yy === 0) v = tShade;
          if (v === tMid && !spire && yy > 1 && yy < bh - 2 && xx > inset && xx < bw - inset - 1 && xx % 2 === 1 && yy % 2 === 0) {
            v = hash2(x + xx, y, seed + 31) < 0.62 ? ix.win : ix.winOff;
          }
          set(x + xx, y, v, sk.layer);
          surf[y * W + x + xx] = 1;
          wmask[y * W + x + xx] = 0;
        }
      }
      x += bw + (rnd() < 0.35 ? 0 : 1 + Math.floor(rnd() * 2));
    }
  }

  // Landmarks.
  for (const lm of config.landmarks) {
    const s = sprites[lm.sprite];
    const base = lm.y ?? gy - 1;
    const f = s.frames[0];
    for (let y = 0; y < s.h; y++) {
      for (let x = 0; x < s.w; x++) {
        let v = f[y * s.w + x];
        if (v === T) continue;
        if (v === WIN) v = lm.litAtNight !== false && hash2(lm.x + x, y, seed + 41) < 0.75 ? ix.win : ix.winOff;
        else if (v >= LEAF1 && v <= SNOWTOK) v = ix.g2;
        set(lm.x + x, base - s.h + 1 + y, v, lm.layer);
        surf[(base - s.h + 1 + y) * W + lm.x + x] = 1;
        wmask[(base - s.h + 1 + y) * W + lm.x + x] = 0;
      }
    }
  }

  // Roof cells: structure cells whose upper neighbour is not structure, in seeded order.
  const roofList: number[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (surf[i] && fore[i] !== T && (y === 0 || !surf[i - W])) roofList.push(i);
    }
  }
  for (let i = roofList.length - 1; i > 0; i--) {
    const j = Math.floor(hash2(i, 7, seed + 51) * (i + 1));
    [roofList[i], roofList[j]] = [roofList[j], roofList[i]];
  }

  // Flora instances (drawn per frame: variants and sway).
  const flora: FloraInstance[] = [];
  config.flora.forEach((ref, k) => {
    const s = sprites[ref.sprite];
    if (!s) throw new Error(`flora sprite "${ref.sprite}" missing`);
    for (let i = 0; i < ref.count; i++) {
      const x0 = ref.x0 ?? 0;
      const x1 = ref.x1 ?? W;
      const y0 = ref.y0 ?? gy + 2;
      const y1 = ref.y1 ?? H - 2;
      flora.push({
        sprite: s,
        x: Math.floor(x0 + hash2(i, k, seed + 61) * (x1 - x0)) - (s.w >> 1),
        y: Math.floor(y0 + hash2(i, k + 50, seed + 62) * Math.max(1, y1 - y0 + 1)),
        t: hash2(i, k + 90, seed + 63),
        phase: hash2(i, k + 120, seed + 64),
        flip: !!ref.flip && hash2(i, k, seed + 65) < 0.5,
        sway: ref.sway !== false,
      });
    }
  });
  flora.sort((a, b) => a.y - b.y);

  const stars: number[] = [];
  for (let i = 0; i < 70; i++) stars.push(Math.floor(rnd() * W), Math.floor(rnd() * Math.max(4, hz - 8)));

  return {
    w: W,
    h: H,
    pal,
    sky,
    fore,
    layer,
    roof: Uint32Array.from(roofList),
    roofMask: (() => {
      const m = new Uint8Array(W * H);
      for (const i of roofList) m[i] = 1;
      return m;
    })(),
    flora,
    water,
    wmask,
    stars: Uint16Array.from(stars),
    orb: config.orb ?? { x: Math.round(W * 0.82), y: 12 },
    sprites,
  };
}
