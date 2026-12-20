// Palette: named slots with a day and a night colour. Everything drawn is an index into this list, so day/night, weather tints and seasons are lookup-table swaps.
// Base colours mix the four brand colours; the season accents (autumn gold, blossom pink, dry grass) are the one extension (BUILD_STATUS Q7).
import { lum, nightOf, parseHex, toHex } from "./color.ts";
import type { FloraVariant, SceneConfig } from "./types.ts";

type Def = [string, string?];

export const DEFAULT_SLOTS: Record<string, Def> = {
  sky0: ["#1396A8", "#0B1220"],
  sky1: ["#3FB2BE", "#0F1B2C"],
  sky2: ["#74C8D0", "#12293A"],
  sky3: ["#A8DDE0", "#163A47"],
  sky4: ["#D2EEEC", "#1B4A55"],
  orb: ["#FAFAFA", "#E6EEF0"],
  orbHalo: ["#E8F6F6", "#2A5560"],
  star: ["#FAFAFA", "#FAFAFA"],
  cloud1: ["#FAFAFA", "#4A6672"],
  cloud2: ["#CFE6E8", "#2F4756"],
  far1: ["#7FC8CC", "#1B4651"],
  far2: ["#5FB4BB", "#153A44"],
  fog: ["#E4EFEF", "#3A5560"],
  rain: ["#E6F6FA", "#A9D3DF"],
  snow: ["#FAFAFA", "#DCEBEF"],
  dust: ["#E8D9A8", "#6E6440"],
  ol: ["#1A3A44", "#070B12"],
  b1: ["#3F8F99", "#10303A"],
  b2: ["#5FB0B8", "#16404D"],
  b3: ["#9DD0D4", "#215260"],
  win: ["#CFE9EE", "#FAFAFA"],
  winOff: ["#5FB0B8", "#0F2530"],
  dg: ["#3A9C86", "#10312F"],
  g1: ["#1C9A52", "#0B2A22"],
  g2: ["#22C55E", "#0F3A2A"],
  g3: ["#5FDB8F", "#165038"],
  road: ["#3B5A63", "#0B1A22"],
  w1: ["#2BB3C0", "#0E3340"],
  w2: ["#1B9FAE", "#0B2A36"],
  w3: ["#0E8798", "#081F2A"],
  wh: ["#BFEFF2", "#2E6B7A"],
  tr: ["#1A4D3A", "#0B1F1B"],
};

/** Flora variant colours: light, mid, dark. Night derived. */
export const VARIANT_COLORS: Record<Exclude<FloraVariant, "bare">, [string, string, string]> = {
  leafy: ["#7BE0A0", "#2BC464", "#1A8F4A"],
  lush: ["#5BE08A", "#1FB656", "#0F7A3B"],
  turning: ["#F2C14E", "#D9822B", "#9A4A22"],
  blossom: ["#FFD6E8", "#F59BC3", "#C4608F"],
  dry: ["#D9C46A", "#B39A3E", "#7A6A2A"],
};

export const VARIANT_NAMES = Object.keys(VARIANT_COLORS) as Array<Exclude<FloraVariant, "bare">>;

export type Palette = {
  n: number;
  names: string[];
  index: Record<string, number>;
  /** n*3 floats each. */
  day: Float32Array;
  night: Float32Array;
  /** Per season profile: recoloured day and night colours (n*3). */
  seasonDay: Float32Array[];
  seasonNight: Float32Array[];
  /** Slot indices of [light, mid, dark] per flora variant. */
  leaf: Record<string, [number, number, number]>;
};

function build(config: SceneConfig): { names: string[]; defs: Def[] } {
  const slots: Record<string, Def> = { ...DEFAULT_SLOTS };
  for (const v of VARIANT_NAMES) {
    VARIANT_COLORS[v].forEach((hex, i) => (slots[`${v}${i + 1}`] = [hex]));
  }
  for (const [k, v] of Object.entries(config.palette)) slots[k] = v;
  const names = Object.keys(slots);
  return { names, defs: names.map((n) => slots[n]) };
}

export function buildPalette(config: SceneConfig): Palette {
  const { names, defs } = build(config);
  const n = names.length;
  const index: Record<string, number> = {};
  names.forEach((nm, i) => (index[nm] = i));
  const day = new Float32Array(n * 3);
  const night = new Float32Array(n * 3);
  defs.forEach(([d, ni], i) => {
    const a = parseHex(d);
    const b = parseHex(ni ?? nightOf(d));
    for (let c = 0; c < 3; c++) {
      day[i * 3 + c] = a[c];
      night[i * 3 + c] = b[c];
    }
  });
  const seasonDay: Float32Array[] = [];
  const seasonNight: Float32Array[] = [];
  for (const s of config.seasons) {
    const sd = new Float32Array(day);
    const sn = new Float32Array(night);
    for (const [slot, [target, amt]] of Object.entries(s.slots ?? {})) {
      const i = index[slot];
      if (i === undefined) throw new Error(`season "${s.id}" recolours unknown slot "${slot}"`);
      const t = parseHex(target);
      const ld = lum(day[i * 3], day[i * 3 + 1], day[i * 3 + 2]);
      const ln = lum(night[i * 3], night[i * 3 + 1], night[i * 3 + 2]);
      const kn = Math.max(0.05, Math.min(1, ln / Math.max(ld, 1)));
      for (let c = 0; c < 3; c++) {
        sd[i * 3 + c] = day[i * 3 + c] + (t[c] - day[i * 3 + c]) * amt;
        sn[i * 3 + c] = night[i * 3 + c] + (t[c] * kn - night[i * 3 + c]) * amt;
      }
    }
    seasonDay.push(sd);
    seasonNight.push(sn);
  }
  if (seasonDay.length === 0) {
    seasonDay.push(day);
    seasonNight.push(night);
  }
  const leaf: Record<string, [number, number, number]> = {};
  for (const v of VARIANT_NAMES) leaf[v] = [index[`${v}1`], index[`${v}2`], index[`${v}3`]];
  return { n, names, index, day, night, seasonDay, seasonNight, leaf };
}

/** Hex of a slot, for sheets and tests. */
export function slotHex(p: Palette, name: string, night = false): string {
  const i = p.index[name];
  const a = night ? p.night : p.day;
  return toHex(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
}
