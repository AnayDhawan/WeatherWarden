// Adjusts station values to the city reference elevation with a constant lapse rate (default 6.5 K/km, ICAO standard)
// when the height difference is over 50 m. The adjustment goes in `note` for provenance.
export const LAPSE_K_PER_KM = 6.5;
export const ELEVATION_THRESHOLD_M = 50;

export type ElevationAdjustment = {
  valueC: number;
  adjusted: boolean;
  /** Provenance note when something happened (adjustment, or unknown elevation). */
  note?: string;
};

export function adjustForElevation(
  stationValueC: number,
  stationElevM: number | undefined,
  cityElevM: number,
  opts: { lapseKPerKm?: number; thresholdM?: number } = {},
): ElevationAdjustment {
  const lapse = opts.lapseKPerKm ?? LAPSE_K_PER_KM;
  const threshold = opts.thresholdM ?? ELEVATION_THRESHOLD_M;
  if (stationElevM === undefined || !Number.isFinite(stationElevM)) {
    return { valueC: stationValueC, adjusted: false, note: "station elevation unknown, no lapse-rate adjustment" };
  }
  const dz = stationElevM - cityElevM; // positive: station is higher than the city reference
  if (Math.abs(dz) <= threshold) return { valueC: stationValueC, adjusted: false };
  const valueC = stationValueC + (lapse * dz) / 1000;
  return {
    valueC,
    adjusted: true,
    note: `lapse-rate adjustment ${lapse} K/km, station ${stationElevM} m to city ${cityElevM} m (${dz > 0 ? "+" : ""}${((lapse * dz) / 1000).toFixed(2)} C)`,
  };
}
