// The sun for a place and a moment, from the NOAA maths in lib/heat/solar.ts. No sunrise or sunset times: altitude only, so polar day and night work.
import { solarPosition } from "../heat/solar.ts";

export type SunState = {
  /** Height above the horizon in degrees (geometric, no refraction). Negative is below. */
  altitudeDeg: number;
  /** True while the altitude is growing (checked ten minutes ahead). */
  rising: boolean;
  /** The day's highest altitude at this latitude, in degrees. Below zero in polar night. */
  noonAltitudeDeg: number;
};

/** Sun height above the horizon in degrees (geometric, no refraction). Negative is below. */
export function sunAltitudeDeg(at: Date, lat: number, lon: number): number {
  const sinAlt = Math.min(1, Math.max(-1, solarPosition(at, lat, lon).cossza));
  return (Math.asin(sinAlt) * 180) / Math.PI;
}

/** The highest altitude the sun reaches on the day of `at` (solar noon): 90 minus the distance between latitude and declination. */
export function noonAltitudeDeg(at: Date, lat: number, lon: number): number {
  const decl = solarPosition(at, lat, lon).declinationDeg;
  return 90 - Math.abs(lat - decl);
}

export function sunAt(at: Date, lat: number, lon: number): SunState {
  const altitudeDeg = sunAltitudeDeg(at, lat, lon);
  const later = sunAltitudeDeg(new Date(at.getTime() + 10 * 60_000), lat, lon);
  return { altitudeDeg, rising: later > altitudeDeg, noonAltitudeDeg: noonAltitudeDeg(at, lat, lon) };
}

/**
 * The day's highest and lowest sun altitude at a place, from the solar declination of that day (geometric, no refraction).
 * Highest = 90 minus the distance between latitude and declination; lowest is the same at the opposite side of the Earth.
 * Above zero for the lowest means the sun never sets that day; below zero for the highest means it never rises.
 */
export function dayExtremesDeg(at: Date, lat: number, lon: number): { maxDeg: number; minDeg: number } {
  const decl = solarPosition(at, lat, lon).declinationDeg;
  return { maxDeg: 90 - Math.abs(lat - decl), minDeg: Math.abs(lat + decl) - 90 };
}
