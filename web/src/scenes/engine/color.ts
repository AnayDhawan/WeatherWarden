/** Colour helpers. Colours are 0..255 floats in Float32Array triples while mixing, packed ABGR for ImageData. */

export function parseHex(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`bad colour "${hex}"`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

export const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export const mixHex = (a: string, b: string, t: number): string => {
  const x = parseHex(a);
  const y = parseHex(b);
  return toHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
};

/** Pack to little-endian RGBA (ABGR in a Uint32) with full alpha. */
export const pack = (r: number, g: number, b: number): number =>
  ((255 << 24) | ((b + 0.5) << 16 & 0xff0000) | ((g + 0.5) << 8 & 0xff00) | ((r + 0.5) & 255)) >>> 0;

/** Night colour derived from a day colour: darker, pulled toward the brand charcoal, a little cooler. */
export function nightOf(dayHex: string): string {
  const [r, g, b] = parseHex(dayHex);
  const k = 0.42;
  const c = [0x11, 0x18, 0x27];
  return toHex((r * k + c[0] * 0.65) * 0.85, (g * k + c[1] * 0.65) * 0.9, (b * k + c[2] * 0.65) * 1.0);
}

/** WCAG relative luminance (0..1) of sRGB 0..255. */
export function relLum(r: number, g: number, b: number): number {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(l1: number, l2: number): number {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}
