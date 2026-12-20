// Drawn scenes: a city's draw program runs once at load into a 320 x 180 grid of colour ids (the "bake"), and a frame is that grid lit by a look.
// A look is four weights (night, dawn, day, dusk) from the sun's altitude plus an optional sun cell. Nothing is stored per look: night, dawn and dusk
// are a palette function of the day colours (lib/sky/looks.ts), exactly as in the reference programs (illus2.py: tod_image).
// Pure and seeded: same program, same bytes. No DOM, no images.
import { Canvas, H, UNSET, W } from "../draw/canvas.ts";
import { edgeGuard } from "../draw/guard.ts";
import { Rng } from "../draw/rng.ts";
import {
  FACE,
  FACE_LIT,
  GLOW,
  LOOKS,
  mixBands,
  mixLooks,
  parseHex,
  phaseMix,
  SEE,
  SEE_BAND,
  SKY,
  SKY_TOD,
  sunCell,
  TINT,
  toHex,
  WIN,
  WIN_LIT,
  type Cell,
  type LookMix,
  type LookName,
  pureMix,
} from "../../lib/sky/looks.ts";
import { sunAt } from "../../lib/sky/sun.ts";
import { pack } from "./color.ts";

export type DrawnConfig = {
  /** City slug, equal to the folder name and to config/cities/<slug>.yaml. */
  id: string;
  seed: number;
  tz: string;
  /** Cell column the mobile crop centres on. */
  focusX: number;
  /** Row where the sky meets the land or water (used by tests and the mobile crop). */
  horizonY: number;
  /** Sun cell at dawn, day and dusk: drawing data, not astronomy. The sun moves on a quadratic through them. */
  sun: readonly [Cell, Cell, Cell];
  /** Crescent moon cell. */
  moon: Cell;
};

export type DrawnScene = {
  config: DrawnConfig;
  draw: (c: Canvas) => void;
};

/** What a colour means to the look. */
export const K_PLAIN = 0;
export const K_SKY = 1;
export const K_SEE = 2;
export const K_WIN = 3;
export const K_FACE = 4;
export const K_GLOW = 5;

export type DrawnBaked = {
  w: number;
  h: number;
  /** Colour id to "#RRGGBB" (the day look). */
  colours: string[];
  kind: Uint8Array;
  /** Sky band 0..9 for K_SKY colours, else -1. */
  band: Int8Array;
  /** Colour id per cell. */
  cells: Uint8Array;
  /** 1 on sky cells (sky bands and see-through), where sun, moon and stars may draw. */
  sky: Uint8Array;
  /** Seeded night stars on sky cells: x, y, 0 white or 1 pale blue. */
  stars: Uint16Array;
  /** Cells the edge guard darkened. */
  guarded: number;
};

const UP = (s: string) => s.toUpperCase();

/** Run a draw program and bake it. */
export function bakeDrawn(scene: DrawnScene): DrawnBaked {
  const c = new Canvas();
  scene.draw(c);
  const guarded = edgeGuard(c);
  // the Python canvas starts black; anything left unpainted is black
  let black = -1;
  const cells = new Uint8Array(W * H);
  const remap = new Map<number, number>();
  const colours: string[] = [];
  const idOf = (hex: string): number => {
    const u = UP(hex);
    let v = colours.indexOf(u);
    if (v < 0) {
      v = colours.length;
      colours.push(u);
    }
    return v;
  };
  for (let i = 0; i < W * H; i++) {
    const src = c.cells[i];
    if (src === UNSET) {
      if (black < 0) black = idOf("#000000");
      cells[i] = black;
      continue;
    }
    let v = remap.get(src);
    if (v === undefined) {
      v = idOf(c.table[src]);
      remap.set(src, v);
    }
    cells[i] = v;
  }
  if (colours.length > 255) throw new Error(`${scene.config.id}: ${colours.length} colours, more than a Uint8 can index`);
  const n = colours.length;
  const kind = new Uint8Array(n);
  const band = new Int8Array(n).fill(-1);
  const skyUp = SKY.map(UP);
  colours.forEach((hex, i) => {
    const b = skyUp.indexOf(hex);
    if (b >= 0) {
      kind[i] = K_SKY;
      band[i] = b;
    } else if (hex === UP(SEE)) kind[i] = K_SEE;
    else if (hex === UP(WIN)) kind[i] = K_WIN;
    else if (hex === UP(FACE)) kind[i] = K_FACE;
    else if (hex === UP(GLOW)) kind[i] = K_GLOW;
  });
  const sky = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) sky[i] = kind[cells[i]] === K_SKY || kind[cells[i]] === K_SEE ? 1 : 0;
  // stars: 70 seeded draws, rows 0 to 70, kept where the cell is sky; the colour is drawn only for those
  const rnd = new Rng(scene.config.seed + 9);
  const stars: number[] = [];
  for (let k = 0; k < 70; k++) {
    const x = rnd.randint(0, W - 1);
    const y = rnd.randint(0, 70);
    if (sky[y * W + x]) stars.push(x, y, rnd.random() < 0.5 ? 0 : 1);
  }
  return { w: W, h: H, colours, kind, band, cells, sky, stars: Uint16Array.from(stars), guarded };
}

/** A frame's lighting: weights of the four looks and the sun cell (null while the sun is below -2 degrees). */
export type DrawnLook = { mix: LookMix; sun: [number, number] | null };

const tint = (rgb: readonly [number, number, number], look: LookName): [number, number, number] => {
  const t = TINT[look];
  return [0, 1, 2].map((k) => Math.max(0, Math.min(255, Math.trunc(rgb[k] * t[k])))) as [number, number, number];
};

/** Packed colour of every baked colour under a mix of looks. */
export function lightColours(b: DrawnBaked, mix: LookMix): Uint32Array {
  const out = new Uint32Array(b.colours.length);
  b.colours.forEach((hex, i) => {
    let c: [number, number, number];
    switch (b.kind[i]) {
      case K_SKY:
        c = mixLooks(mix, (l) => parseHex(SKY_TOD[l][b.band[i]]));
        break;
      case K_SEE:
        c = mixLooks(mix, (l) => parseHex(SKY_TOD[l][SEE_BAND]));
        break;
      case K_WIN:
        c = mixLooks(mix, (l) => parseHex(WIN_LIT[l]));
        break;
      case K_FACE:
        c = mixLooks(mix, (l) => parseHex(l === "day" ? FACE : FACE_LIT));
        break;
      case K_GLOW:
        c = parseHex(GLOW);
        break;
      default: {
        const p = parseHex(hex);
        c = mixLooks(mix, (l) => tint(p, l));
      }
    }
    out[i] = pack(c[0], c[1], c[2]);
  });
  return out;
}

const hexPack = (hex: string): number => {
  const [r, g, b] = parseHex(hex);
  return pack(r, g, b);
};

const lerpHex = (a: string, b: string, t: number): string => {
  const x = parseHex(a);
  const y = parseHex(b);
  return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
};

/** Disc on sky cells only: core within r, halo within r + 2 (continuous distance, as in the reference). */
function skyDisc(b: DrawnBaked, out: Uint32Array, cx: number, cy: number, r: number, core: number, halo: number | null): void {
  for (let y = cy - r - 2; y < cy + r + 3; y++) {
    for (let x = cx - r - 2; x < cx + r + 3; x++) {
      if (x < 0 || x >= W || y < 0 || y >= H || !b.sky[y * W + x]) continue;
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r) out[y * W + x] = core;
      else if (halo !== null && d <= r + 2) out[y * W + x] = halo;
    }
  }
}

/** Light the baked scene. `out` is reused when given (W * H). */
export function renderDrawn(b: DrawnBaked, look: DrawnLook, moon: Cell, out: Uint32Array = new Uint32Array(W * H)): Uint32Array {
  const lut = lightColours(b, look.mix);
  for (let i = 0; i < W * H; i++) out[i] = lut[b.cells[i]];
  if (look.mix.night > 0.5) {
    const white = hexPack("#FFFFFF");
    const blue = hexPack("#9FC4E6");
    for (let i = 0; i < b.stars.length; i += 3) out[b.stars[i + 1] * W + b.stars[i]] = b.stars[i + 2] === 0 ? white : blue;
    const [mx, my] = moon;
    skyDisc(b, out, mx, my, 6, hexPack("#F4F1E6"), hexPack("#9FB8D8"));
    const cut = hexPack(mixBands(look.mix)[2]);
    for (let y = my - 6; y <= my + 6; y++) {
      for (let x = mx - 6; x <= mx + 6; x++) {
        if (x >= 0 && x < W && y >= 0 && y < H && b.sky[y * W + x] && Math.hypot(x - mx - 3, y - my) <= 5.5) out[y * W + x] = cut;
      }
    }
  }
  if (look.sun) {
    const core = hexPack(lerpHex("#FFF6C8", "#FFD08A", look.mix.dusk));
    const halo = hexPack(lerpHex("#FFE3B0", "#FFFFFF", look.mix.day));
    skyDisc(b, out, look.sun[0], look.sun[1], 7, core, halo);
  }
  return out;
}

/** The look for a pure named look, with that look's sun cell (dawn, day, dusk) and none at night. For previews and sheets. */
export function pureLook(config: DrawnConfig, name: LookName): DrawnLook {
  const sun = name === "dawn" ? config.sun[0] : name === "day" ? config.sun[1] : name === "dusk" ? config.sun[2] : null;
  return { mix: pureMix(name), sun: sun ? [sun[0], sun[1]] : null };
}

/** The look for a real instant at a place: weights from the sun's altitude, sun cell from the altitude and the day's highest altitude. */
export function lookAtTime(config: DrawnConfig, at: Date, lat: number, lon: number): DrawnLook {
  const s = sunAt(at, lat, lon);
  return { mix: phaseMix(s.altitudeDeg, s.rising), sun: sunCell(config.sun, s.altitudeDeg, s.noonAltitudeDeg, s.rising) };
}

export { LOOKS };
