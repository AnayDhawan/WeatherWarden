// Reference stations per city from config/stations/<slug>.yaml (copied by `npm run sync`). Server only.
// Station `type` is never guessed: "airport" only where the official record says so, else "unclassified".
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { configDir } from "../ww/config";
import { distanceKm } from "./fusion/temp-now";

export type StationType = "airport" | "urban" | "rural" | "unclassified";
const TYPES: readonly StationType[] = ["airport", "urban", "rural", "unclassified"];

export type StationRef = {
  id: string;
  /** Source id (adapter) that serves this station. */
  source: string;
  name: string;
  type: StationType;
  lat: number;
  lon: number;
  /** Undefined when the official feed does not publish station height. */
  elevM?: number;
  /** Distance from the city reference point, km, as written in the config (a test recomputes it). */
  centreKm?: number;
  /** Date the entry was checked against its source (YYYY-MM-DD). */
  checked: string;
  /** Official URL the entry was taken from. */
  from: string;
};

export function parseStations(slug: string, text: string): StationRef[] {
  const doc = parse(text) as { city?: unknown; stations?: unknown } | null;
  if (!doc || doc.city !== slug) throw new Error(`stations/${slug}.yaml: "city" must be "${slug}"`);
  if (!Array.isArray(doc.stations)) throw new Error(`stations/${slug}.yaml: "stations" must be a list`);
  const seen = new Set<string>();
  return doc.stations.map((raw, i) => {
    const r = raw as Record<string, unknown>;
    const where = `stations/${slug}.yaml entry ${i}`;
    const str = (k: string) => {
      const v = r[k];
      if (v instanceof Date) return v.toISOString().slice(0, 10);
      if (typeof v === "number") return String(v);
      if (typeof v !== "string" || v.trim() === "") throw new Error(`${where}: "${k}" must be a non-empty string`);
      return v;
    };
    const num = (k: string, lo: number, hi: number) => {
      const v = r[k];
      if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) throw new Error(`${where}: "${k}" must be a number in ${lo}..${hi}`);
      return v;
    };
    const type = str("type") as StationType;
    if (!TYPES.includes(type)) throw new Error(`${where}: "type" must be one of ${TYPES.join(", ")}`);
    const id = str("id");
    if (seen.has(id)) throw new Error(`${where}: duplicate id ${id}`);
    seen.add(id);
    const elev = r.elev_m;
    if (elev !== null && elev !== undefined && (typeof elev !== "number" || !Number.isFinite(elev))) throw new Error(`${where}: "elev_m" must be a number or null`);
    return {
      id,
      source: str("source"),
      name: str("name"),
      type,
      lat: num("lat", -90, 90),
      lon: num("lon", -180, 180),
      elevM: typeof elev === "number" ? elev : undefined,
      centreKm: typeof r.centre_km === "number" ? r.centre_km : undefined,
      checked: str("checked"),
      from: str("from"),
    };
  });
}

/** Stations of a city, or [] when the city has no file. */
export function loadStations(slug: string): StationRef[] {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return [];
  const file = path.join(configDir(), "stations", `${slug}.yaml`);
  if (!fs.existsSync(file)) return [];
  return parseStations(slug, fs.readFileSync(file, "utf-8"));
}

export function stationsByDistance(list: readonly StationRef[], lat: number, lon: number): Array<StationRef & { distanceKm: number }> {
  return list
    .map((s) => ({ ...s, distanceKm: distanceKm(lat, lon, s.lat, s.lon) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
