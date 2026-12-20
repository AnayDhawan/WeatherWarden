/** Seeded randomness: same seed, same scene on every load (P5-03). */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stateless hash of two ints and a seed to 0..1. */
export function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** 1D value noise in -1..1, lattice every `period` cells. */
export function noise1(x: number, period: number, seed: number): number {
  const u = x / period;
  const i = Math.floor(u);
  const f = smooth(u - i);
  const a = hash2(i, 0, seed) * 2 - 1;
  const b = hash2(i + 1, 0, seed) * 2 - 1;
  return a + (b - a) * f;
}

/** Two octaves of value noise, roughly -1..1. */
export function fbm1(x: number, period: number, seed: number): number {
  return noise1(x, period, seed) * 0.7 + noise1(x * 2.1 + 17, period, seed + 7) * 0.3;
}

export const smoothstep = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
