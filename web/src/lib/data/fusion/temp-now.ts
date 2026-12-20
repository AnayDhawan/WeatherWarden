// "Now" temperature: median of the newest QC-passed record per station in the city radius, each adjusted to the city elevation.
// Same station from two sources (< 0.3 km apart) collapses to one. 2+ stations: `obs-median/1`; one: `obs-single/1` with `single-station`.
// A model value only fills a gap, labelled `modelled`. Nothing at all: no number. Pure.
import { adjustForElevation } from "../elevation";
import { qcPassed, QC_REJECT_FLAGS } from "../qc/temp";
import type { Observation } from "../types";
import { storeTempC } from "../units";
import { DISAGREE_SPREAD_C, sourceSpread, sourcesDisagree } from "./temp-uncertainty";

export type NowTempContext = {
  now: Date;
  city: { lat: number; lon: number; elevM: number; radiusKm: number };
  /** Model analysis or nowcast used only when no station passes. */
  model?: { source: string; value: number; validAt: string };
  /** Two records closer than this are treated as one physical station. Default 0.3 km. */
  colocatedKm?: number;
  disagreeSpreadC?: number;
};

export type NowTempResult = {
  /** Undefined when there is no data. */
  tempC: number | undefined;
  /** Number of independent stations (or 1 for a model fill, 0 for none). */
  n: number;
  spreadC: number;
  ageMin: number;
  method: string;
  kind: "observed" | "modelled" | "none";
  flags: string[];
  /** Provenance notes (elevation adjustments, collapsed stations). */
  notes: string[];
  used: Array<{ source: string; stationId: string; valueC: number; distanceKm: number }>;
  excluded: Array<{ source: string; stationId: string; reason: string }>;
};

/** Great-circle distance, km (haversine, mean Earth radius 6371 km). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const ageMin = (now: Date, iso: string) => Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 60000));

export function fuseNowTemperature(input: readonly Observation[], ctx: NowTempContext): NowTempResult {
  const colocatedKm = ctx.colocatedKm ?? 0.3;
  const flags: string[] = [];
  const notes: string[] = [];
  const excluded: NowTempResult["excluded"] = [];

  // newest temp record per station, QC and radius applied
  const newest = new Map<string, Observation>();
  for (const ob of input) {
    if (ob.variable !== "temp_c") continue;
    const k = `${ob.source}|${ob.stationId}`;
    const prev = newest.get(k);
    if (!prev || Date.parse(ob.validAt) > Date.parse(prev.validAt)) newest.set(k, ob);
  }
  type Cand = { ob: Observation; km: number; valueC: number; note?: string };
  const cands: Cand[] = [];
  for (const ob of newest.values()) {
    if (!qcPassed(ob)) {
      excluded.push({ source: ob.source, stationId: ob.stationId, reason: ob.flags.find((f) => (QC_REJECT_FLAGS as readonly string[]).includes(f)) ?? "qc" });
      continue;
    }
    const km = distanceKm(ctx.city.lat, ctx.city.lon, ob.lat, ob.lon);
    if (km > ctx.city.radiusKm) {
      excluded.push({ source: ob.source, stationId: ob.stationId, reason: "outside-radius" });
      continue;
    }
    const adj = adjustForElevation(ob.value, ob.elevM, ctx.city.elevM);
    cands.push({ ob, km, valueC: adj.valueC, note: adj.adjusted ? `${ob.source}/${ob.stationId}: ${adj.note}` : undefined });
  }

  // collapse co-located records (nearest to the centre wins)
  cands.sort((a, b) => a.km - b.km);
  const kept: Cand[] = [];
  for (const c of cands) {
    const twin = kept.find((k) => distanceKm(k.ob.lat, k.ob.lon, c.ob.lat, c.ob.lon) < colocatedKm && k.ob.source !== c.ob.source);
    if (twin) {
      if (!flags.includes("colocated-collapsed")) flags.push("colocated-collapsed");
      notes.push(`${c.ob.source}/${c.ob.stationId} is the same site as ${twin.ob.source}/${twin.ob.stationId}, counted once`);
      excluded.push({ source: c.ob.source, stationId: c.ob.stationId, reason: "colocated" });
      continue;
    }
    kept.push(c);
  }

  if (kept.length > 0) {
    const values = kept.map((c) => c.valueC);
    const spread = sourceSpread(values)!;
    for (const c of kept) if (c.note) notes.push(c.note);
    if (kept.some((c) => c.note)) flags.push("elevation-adjusted");
    if (kept.length === 1) flags.push("single-station");
    if (sourcesDisagree(spread.spreadC, ctx.disagreeSpreadC ?? DISAGREE_SPREAD_C)) flags.push("sources-disagree");
    return {
      tempC: storeTempC(median(values)),
      n: kept.length,
      spreadC: storeTempC(spread.spreadC),
      ageMin: Math.min(...kept.map((c) => ageMin(ctx.now, c.ob.validAt))),
      method: kept.length === 1 ? "obs-single/1" : "obs-median/1",
      kind: "observed",
      flags,
      notes,
      used: kept.map((c) => ({ source: c.ob.source, stationId: c.ob.stationId, valueC: c.valueC, distanceKm: Math.round(c.km * 10) / 10 })),
      excluded,
    };
  }

  if (ctx.model && Number.isFinite(ctx.model.value)) {
    return {
      tempC: storeTempC(ctx.model.value),
      n: 1,
      spreadC: 0,
      ageMin: ageMin(ctx.now, ctx.model.validAt),
      method: `model-fill/${ctx.model.source}`,
      kind: "modelled",
      flags: [...flags, "modelled"],
      notes,
      used: [],
      excluded,
    };
  }

  return { tempC: undefined, n: 0, spreadC: 0, ageMin: 0, method: "none", kind: "none", flags: [...flags, "no-data"], notes, used: [], excluded };
}
