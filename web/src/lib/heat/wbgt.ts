// City WBGT estimate for `snapshot.wbgt`: Liljegren from weather plus solar geometry, always kind "estimated" here (observed WBGT is built elsewhere).
// Bands need an official scheme and none is wired yet (docs/BUILD_STATUS.md), so the band is "unclassified" and no numbers are invented.
import type { CitySnapshot } from "../data/types";
import { liljegrenWbgt } from "./liljegren";
import { directFraction, solarPosition } from "./solar";

export type WbgtBandScheme = {
  /** Official source URL and the date it was checked, shown in provenance. */
  source: string;
  checkedOn: string;
  /** Ascending. A value falls in the first band whose `upToC` is greater than it; last band has upToC = Infinity. */
  bands: ReadonlyArray<{ id: string; upToC: number }>;
};

export function bandWbgt(valueC: number, scheme: WbgtBandScheme | null): string {
  if (!scheme) return "unclassified";
  for (const b of scheme.bands) if (valueC < b.upToC) return b.id;
  return scheme.bands[scheme.bands.length - 1]?.id ?? "unclassified";
}

export type WbgtWeather = {
  at: Date;
  latDeg: number;
  lonDeg: number;
  tempC: number;
  rhPct: number;
  pressureHPa: number;
  /** 10 m wind, m/s. */
  wind10Ms: number;
  /** Global horizontal shortwave radiation, W/m2. */
  ghiWm2: number;
  directHorizontalWm2?: number;
  dniWm2?: number;
};

export const WBGT_METHOD = "liljegren/1";

/** Returns undefined when any required input is missing/non-finite or the solver fails: no number is invented. */
export function estimateWbgt(w: WbgtWeather, scheme: WbgtBandScheme | null = null): NonNullable<CitySnapshot["wbgt"]> | undefined {
  const required = [w.latDeg, w.lonDeg, w.tempC, w.rhPct, w.pressureHPa, w.wind10Ms, w.ghiWm2];
  if (!required.every(Number.isFinite)) return undefined;
  const { cossza } = solarPosition(w.at, w.latDeg, w.lonDeg);
  const fdir = directFraction({ ghiWm2: w.ghiWm2, directHorizontalWm2: w.directHorizontalWm2, dniWm2: w.dniWm2, cossza });
  const r = liljegrenWbgt({
    tempC: w.tempC,
    rhPct: w.rhPct,
    pressureHPa: w.pressureHPa,
    wind10Ms: w.wind10Ms,
    ssrdWm2: Math.max(0, w.ghiWm2),
    fdir,
    cossza,
  });
  if (r.sunC === null || r.shadeC === null) return undefined;
  const sunC = Math.round(r.sunC * 10) / 10;
  const shadeC = Math.round(r.shadeC * 10) / 10;
  return { sunC, shadeC, band: bandWbgt(sunC, scheme), method: WBGT_METHOD, kind: "estimated" };
}
