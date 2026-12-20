// Feels-like: NWS heat index (Rothfusz, applies when the simple estimate averaged with air temperature reaches 80 F), NWS wind chill (T <= 10 C, V >= 4.8 km/h),
// else air temperature. Ported by hand from ECMWF thermofeel; formula URLs are in docs/DATA_SOURCES.md.

const cToF = (c: number) => (c * 9) / 5 + 32;
const fToC = (f: number) => ((f - 32) * 5) / 9;

/** NWS heat index in degrees C. rhPct 0-100. Returns air temperature at or below 40 F. */
export function heatIndexC(tempC: number, rhPct: number): number {
  const t = cToF(tempC);
  const rh = rhPct;
  if (t <= 40) return tempC;
  const a = 0.5 * (t + 61.0 + (t - 68.0) * 1.2 + rh * 0.094);
  const warm = (a + t) / 2 >= 80;
  let hi = a;
  if (warm) {
    const rh2 = rh * rh;
    const t2 = t * t;
    hi =
      -42.379 +
      2.04901523 * t +
      10.14333127 * rh -
      0.22475541 * t * rh -
      6.83783e-3 * t2 -
      5.481717e-2 * rh2 +
      1.22874e-3 * t2 * rh +
      8.5282e-4 * t * rh2 -
      1.99e-6 * t2 * rh2;
    if (t >= 80 && t <= 112 && rh < 13) hi -= ((13 - rh) / 4) * Math.sqrt(Math.max(17 - Math.abs(t - 95), 0) / 17);
    if (t >= 80 && t <= 87 && rh > 85) hi += 0.02 * (rh - 85) * (87 - t);
  }
  return fToC(hi);
}

/** Raw wind chill formula in degrees C, no validity check. windKmh at 10 m. */
export function windChillRawC(tempC: number, windKmh: number): number {
  const v = windKmh ** 0.16;
  return 13.12 + 0.6215 * tempC - 11.37 * v + 0.3965 * tempC * v;
}

/** Wind chill in degrees C inside its validity range, otherwise the air temperature. */
export function windChillC(tempC: number, windKmh: number): number {
  return tempC <= 10 && windKmh >= 4.8 ? windChillRawC(tempC, windKmh) : tempC;
}

export type FeelsLike = { feelsC: number; kind: "heat-index" | "wind-chill" | "air-temp" };

/** Feels-like with the standard that produced it. rhPct may be undefined (heat index then skipped). */
export function feelsLike(tempC: number, rhPct: number | undefined, windKmh: number): FeelsLike {
  if (tempC <= 10 && windKmh >= 4.8) return { feelsC: windChillRawC(tempC, windKmh), kind: "wind-chill" };
  if (rhPct !== undefined && cToF(tempC) >= 80) {
    return { feelsC: heatIndexC(tempC, rhPct), kind: "heat-index" };
  }
  return { feelsC: tempC, kind: "air-temp" };
}
