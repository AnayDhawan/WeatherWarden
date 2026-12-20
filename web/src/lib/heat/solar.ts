// Solar geometry for WBGT: cosine of the solar zenith angle from time and place (NOAA GML solar calculator, after Meeus), good to about 0.01 degree.
// Not used by the scene, which reads sunrise and sunset from the snapshot.

const RAD = Math.PI / 180;

export type SolarPosition = {
  /** Cosine of the solar zenith angle (negative below the horizon). */
  cossza: number;
  /** Solar declination, degrees. */
  declinationDeg: number;
  /** Equation of time, minutes. */
  equationOfTimeMin: number;
};

/** Julian day number for a UTC instant. */
function julianDay(d: Date): number {
  return d.getTime() / 86400000 + 2440587.5;
}

export function solarPosition(at: Date, latDeg: number, lonDeg: number): SolarPosition {
  const jd = julianDay(at);
  const t = (jd - 2451545.0) / 36525.0;
  const l0 = (((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360) + 360) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c =
    Math.sin(m * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m * RAD) * 0.000289;
  const trueLong = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const appLong = trueLong - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const meanObliq = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const obliq = meanObliq + 0.00256 * Math.cos(omega * RAD);
  const decl = Math.asin(Math.sin(obliq * RAD) * Math.sin(appLong * RAD));
  const y = Math.tan((obliq * RAD) / 2) ** 2;
  const eqTime =
    4 *
    (1 / RAD) *
    (y * Math.sin(2 * l0 * RAD) -
      2 * e * Math.sin(m * RAD) +
      4 * e * y * Math.sin(m * RAD) * Math.cos(2 * l0 * RAD) -
      0.5 * y * y * Math.sin(4 * l0 * RAD) -
      1.25 * e * e * Math.sin(2 * m * RAD));
  const minutesUtc = at.getUTCHours() * 60 + at.getUTCMinutes() + at.getUTCSeconds() / 60;
  const trueSolarTime = (((minutesUtc + eqTime + 4 * lonDeg) % 1440) + 1440) % 1440;
  const hourAngle = trueSolarTime / 4 - 180;
  const cos =
    Math.sin(latDeg * RAD) * Math.sin(decl) + Math.cos(latDeg * RAD) * Math.cos(decl) * Math.cos(hourAngle * RAD);
  return { cossza: cos, declinationDeg: decl / RAD, equationOfTimeMin: eqTime };
}

/** Direct-beam fraction of global horizontal radiation, clamped to 0-1 (0 with no sunlight). If only DNI is available pass it with cossza. */
export function directFraction(input: { ghiWm2: number; directHorizontalWm2?: number; dniWm2?: number; cossza: number }): number {
  if (!(input.ghiWm2 > 0)) return 0;
  const direct =
    input.directHorizontalWm2 !== undefined
      ? input.directHorizontalWm2
      : input.dniWm2 !== undefined
        ? input.dniWm2 * Math.max(0, input.cossza)
        : 0;
  return Math.min(1, Math.max(0, direct / input.ghiWm2));
}
