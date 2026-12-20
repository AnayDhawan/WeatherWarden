// The four looks of a scene (night, dawn, day, dusk) and the weights that mix them from the sun's altitude.
// Pure data and maths, no imports, so the CSS poster (lib/sky/sky.ts), the scene engine and the Node scripts all use the same numbers.
// Colour values are the ones the approved illustrations were drawn with (design/scenes/illustrations/source/illus.py and illus2.py).

export type LookName = "night" | "dawn" | "day" | "dusk";
export const LOOKS: readonly LookName[] = ["night", "dawn", "day", "dusk"];

/** Weights of the four looks. They sum to 1. */
export type LookMix = { night: number; dawn: number; day: number; dusk: number };

/** Ten sky bands, top first, for the day look. */
export const SKY: readonly string[] = ["#0E6F80", "#117C8E", "#178B9D", "#1F9AAC", "#3BB0BF", "#62C4CF", "#8DD6DD", "#B2E3E7", "#D0EEF0", "#E6F7F7"];

export const SKY_TOD: Record<LookName, readonly string[]> = {
  night: ["#050B1A", "#071226", "#0A1A33", "#0D2240", "#112B4D", "#16355A", "#1B3F66", "#214973", "#27527E", "#2D5B88"],
  dawn: ["#1F2F5B", "#34427A", "#5A5C94", "#8D6C9F", "#C77F9A", "#EE9A8A", "#F8B987", "#FCD7A0", "#FDE6BE", "#FFF1D6"],
  day: SKY,
  dusk: ["#16264F", "#2A3568", "#4D3F7A", "#7B4A80", "#B05A7B", "#D9706D", "#EF8F5F", "#F7B070", "#FBD08E", "#FDE5B2"],
};

/** Per-channel multiplier applied to every ordinary colour. */
export const TINT: Record<LookName, readonly [number, number, number]> = {
  night: [0.34, 0.42, 0.7],
  dawn: [1.0, 0.86, 0.84],
  day: [1, 1, 1],
  dusk: [1.0, 0.78, 0.66],
};

// Special colours the drawing programs paint with. They are matched by value.
/** Windows: dark by day, lit warm at dusk and night, a little paler at dawn. */
export const WIN = "#2B1810";
export const WIN_LIT: Record<LookName, string> = { night: "#FFD36B", dawn: "#F2B866", day: WIN, dusk: "#FFD36B" };
/** Sky seen through openings: takes the sky colour of band 8 of 10 in every look. */
export const SEE = "#CBEEF0";
export const SEE_BAND = 7;
/** Clock faces: cream by day, lit at every other time. */
export const FACE = "#F4EFE1";
export const FACE_LIT = "#FFE9A0";
/** Flames and other light sources: never tinted. */
export const GLOW = "#FFD36C";

export const NIGHT_BELOW_DEG = -12;
export const FULL_TWILIGHT_DEG = -2;
export const FULL_DAY_DEG = 10;

const smooth = (x: number): number => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * Weights of the four looks for a sun altitude (degrees) and direction.
 * At or below -12 it is night; from -12 to -2 night mixes into twilight; from -2 to +10 twilight mixes into day;
 * above +10 it is day. Twilight is dawn when the sun is rising and dusk when it is setting.
 * Nothing here uses sunrise or sunset times, so polar day and polar night work.
 */
export function phaseMix(altitudeDeg: number, rising: boolean): LookMix {
  const m: LookMix = { night: 0, dawn: 0, day: 0, dusk: 0 };
  const twilight: LookName = rising ? "dawn" : "dusk";
  if (altitudeDeg <= NIGHT_BELOW_DEG) {
    m.night = 1;
  } else if (altitudeDeg < FULL_TWILIGHT_DEG) {
    const t = smooth((altitudeDeg - NIGHT_BELOW_DEG) / (FULL_TWILIGHT_DEG - NIGHT_BELOW_DEG));
    m.night = 1 - t;
    m[twilight] = t;
  } else if (altitudeDeg < FULL_DAY_DEG) {
    const t = smooth((altitudeDeg - FULL_TWILIGHT_DEG) / (FULL_DAY_DEG - FULL_TWILIGHT_DEG));
    m[twilight] = 1 - t;
    m.day = t;
  } else {
    m.day = 1;
  }
  return m;
}

/** A pure look as a mix, for previews and sheets. */
export function pureMix(look: LookName): LookMix {
  return { night: look === "night" ? 1 : 0, dawn: look === "dawn" ? 1 : 0, day: look === "day" ? 1 : 0, dusk: look === "dusk" ? 1 : 0 };
}

export function parseHex(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

/** Weighted mix of one colour per look. */
export function mixLooks(mix: LookMix, pick: (look: LookName) => readonly [number, number, number]): [number, number, number] {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const l of LOOKS) {
    const w = mix[l];
    if (w === 0) continue;
    const c = pick(l);
    r += c[0] * w;
    g += c[1] * w;
    b += c[2] * w;
  }
  return [r, g, b];
}

/** The ten sky bands for a mix, as hex, top first. */
export function mixBands(mix: LookMix): string[] {
  const out: string[] = [];
  for (let i = 0; i < SKY.length; i++) {
    const c = mixLooks(mix, (l) => parseHex(SKY_TOD[l][i]));
    out.push(toHex(c[0], c[1], c[2]));
  }
  return out;
}

export type Cell = readonly [number, number];

/** A quadratic through the three cells: u = 0 is the first, 0.5 the second, 1 the third. */
export function sunCurve(cells: readonly [Cell, Cell, Cell], u: number): [number, number] {
  const a = 2 * (u - 0.5) * (u - 1);
  const b = -4 * u * (u - 1);
  const c = 2 * u * (u - 0.5);
  return [cells[0][0] * a + cells[1][0] * b + cells[2][0] * c, cells[0][1] * a + cells[1][1] * b + cells[2][1] * c];
}

/**
 * Where the sun disc sits, or null when it is not drawn (altitude -2 degrees or lower).
 * u runs 0 to 0.5 from the dawn cell to the day cell while rising and 1 back to 0.5 while setting,
 * scaled so that the day's highest altitude lands on the day cell.
 */
export function sunCell(cells: readonly [Cell, Cell, Cell], altitudeDeg: number, noonAltitudeDeg: number, rising: boolean): [number, number] | null {
  if (altitudeDeg <= FULL_TWILIGHT_DEG) return null;
  const f = Math.min(1, Math.max(0, (altitudeDeg - FULL_TWILIGHT_DEG) / Math.max(1e-6, noonAltitudeDeg - FULL_TWILIGHT_DEG)));
  const u = rising ? 0.5 * f : 1 - 0.5 * f;
  const p = sunCurve(cells, u);
  return [Math.round(p[0]), Math.round(p[1])];
}
