// Sky for a place and a moment: sun altitude, time-of-day word, and banded sky colours.
// Altitude comes from the NOAA solar maths in lib/heat/solar.ts, so polar day and polar night work.
// The bands are the same ten-band arrays the scene engine uses (lib/sky/looks.ts), so the swap from poster to scene never flashes.
import { mixBands, phaseMix, SKY, type LookMix } from "./looks";
import { dayExtremesDeg, sunAt } from "./sun";

export { sunAltitudeDeg } from "./sun";
export { phaseMix } from "./looks";

export type SkyPhase = "night" | "dawn" | "day" | "dusk";

/** `up`: the sun does not set today (polar day). `down`: the sun does not rise today (polar night). */
export type PolarDay = "up" | "down" | null;

export type Sky = {
  altitudeDeg: number;
  /** Set only at the poles, where the clock phase words (dawn, dusk) would be wrong. */
  polar: PolarDay;
  phase: SkyPhase;
  rising: boolean;
  /** Weights of the four looks (night, dawn, day, dusk). They sum to 1. */
  mix: LookMix;
  /** Sky colours as hex, top of the sky first, horizon last. */
  bands: string[];
};

// The word follows the everyday meaning: night below civil twilight (-6), dawn or dusk from there to sunrise or sunset, day while the sun is up.
// Sunrise and sunset are at -0.833 (refraction plus the sun's radius), the standard almanac value. An earlier +8 made the whole of a
// Stockholm December "dawn" or "dusk", because the sun never climbs past 7.3 there. The sky colours keep their own gradual mix (looks.ts).
export const NIGHT_BELOW_DEG = -6;
export const DAY_ABOVE_DEG = -0.833;

/** Number of hard-edged bands in the poster. */
export const BAND_COUNT = SKY.length;

export function skyPhase(altitudeDeg: number, rising: boolean): SkyPhase {
  if (altitudeDeg < NIGHT_BELOW_DEG) return "night";
  if (altitudeDeg >= DAY_ABOVE_DEG) return "day";
  return rising ? "dawn" : "dusk";
}

/** The sky at `at` for a place. Rising or setting is found by looking ten minutes ahead. */
export function skyAt(at: Date, lat: number, lon: number): Sky {
  const { altitudeDeg, rising } = sunAt(at, lat, lon);
  const mix = phaseMix(altitudeDeg, rising);
  const { maxDeg, minDeg } = dayExtremesDeg(at, lat, lon);
  const polar: PolarDay = minDeg > 0 ? "up" : maxDeg < 0 ? "down" : null;
  return { altitudeDeg, polar, rising, phase: skyPhase(altitudeDeg, rising), mix, bands: mixBands(mix) };
}

/** A CSS linear-gradient with hard stops, one per band, so the sky reads as pixel bands. */
export function skyGradient(bands: string[]): string {
  const step = 100 / bands.length;
  const stops = bands.map((c, i) => `${c} ${(i * step).toFixed(3)}% ${((i + 1) * step).toFixed(3)}%`);
  return `linear-gradient(to bottom, ${stops.join(", ")})`;
}

/**
 * The one-line text equivalent of the scene. At the poles it says what the sun is doing instead of dawn or dusk:
 * while the sun stays up all day it never says dusk or dawn, and while it stays down it never says day.
 */
export function skyText(cityName: string, phase: SkyPhase, polar: PolarDay = null): string {
  // the same wording on every city page, so the reader knows why the picture is dark or light (the city's clock, not the site theme)
  const head = `Scene shows local time in ${cityName}:`;
  if (polar === "up") return `${head} polar day, the sun stays up`;
  if (polar === "down") return `${head} polar night, the sun stays below the horizon`;
  return `${head} ${phase}`;
}
