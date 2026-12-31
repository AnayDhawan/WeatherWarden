// An experimental spatial field, not a measured ward temperature.
// Use the original observations for every point. Neither a point estimate nor an
// area estimate is an Observation; neither may be recycled as a sensor reading.
import type { Observation } from "../types";
import { estimateSpatialTemperature, type SpatialTarget, type SpatialOptions, type SpatialResult } from "./temp-spatial";

export type AreaSample = SpatialTarget & { areaWeight: number };
export type AreaTemperature = {
  basis: "modelled-area-sample";
  validAt: string;
  tempC: number | null;
  /** Fraction of caller-supplied quadrature area supported by the station hull. */
  supportedFraction: number;
  status: "estimated" | "insufficient-support";
  /** Effective weights of the ORIGINAL observations, never independent estimates. */
  used: SpatialResult["used"];
  /** A point interval cannot be reused as a calibrated spatial-average interval. */
  interval: null;
};

/**
 * Average a caller-defined quadrature of an area. The caller must supply a
 * verified boundary, representative samples/elevations and actual area weights.
 * This doesn't certify those inputs or any accuracy. No partial-area renormalization:
 * a missing cell cannot silently turn a partly supported area into a ward value.
 */
export function estimateAreaTemperature(
  samples: readonly AreaSample[], observations: readonly Observation[], options: SpatialOptions,
): AreaTemperature {
  if (!samples.length || samples.some(s => !Number.isFinite(s.areaWeight) || s.areaWeight <= 0))
    throw new Error("invalid area quadrature weights");
  const keys = samples.map(s => JSON.stringify([s.lat, s.lon]));
  if (new Set(keys).size !== samples.length) throw new Error("duplicate area sample");
  const total = samples.reduce((n, s) => n + s.areaWeight, 0);
  if (!Number.isFinite(total)) throw new Error("invalid total area weight");
  const points = samples.map(s => estimateSpatialTemperature(s, observations, options));
  const supported = samples.reduce((n, s, i) => n + (points[i].tempC === null ? 0 : s.areaWeight), 0);
  const base = { basis: "modelled-area-sample" as const, validAt: options.validAt,
    supportedFraction: supported / total, interval: null };
  if (points.some(p => p.tempC === null)) return { ...base, status: "insufficient-support", tempC: null, used: [] };
  const effective = new Map<string, SpatialResult["used"][number]>();
  let tempC = 0;
  points.forEach((point, i) => {
    const fraction = samples[i].areaWeight / total;
    tempC += fraction * point.tempC!;
    for (const u of point.used) {
      const key = JSON.stringify([u.source, u.stationId]);
      const prev = effective.get(key);
      effective.set(key, { source: u.source, stationId: u.stationId, weight: (prev?.weight ?? 0) + fraction * u.weight });
    }
  });
  return { ...base, status: "estimated", tempC, used: [...effective.values()] };
}
