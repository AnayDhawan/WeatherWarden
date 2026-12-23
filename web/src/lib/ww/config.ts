/**
 * Reads cities/*.yaml and wards/*.yaml from web/generated/config/, on the server only.
 * No network calls and no reads outside web/. The folder is a copy of the repo's config/
 * made by `npm run sync` (scripts/sync.mjs); edit config/, not the copy.
 * WEATHERWARDEN_CONFIG_DIR points the loader at another folder, for tests.
 */
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

export type HazardEmphasis = "smoke" | "WBGT" | "cold season" | null;

export type City = {
  slug: string;
  name: string;
  country: string;
  /** ISO 3166-1 alpha-2. */
  country_code: string;
  wave: number;
  timezone: string;
  ward_unit: string;
  languages: string[];
  geo: { lat: number; lon: number; elevation_m: number; elevation_dem_m?: number };
  /** "metric" = degC and km/h, "us" = degF and mph. */
  default_units: "metric" | "us";
  /** Station search radius around geo, km. */
  station_radius_km: number;
  /** Radius that holds every official ward outline, km; the station radius stands in when absent. */
  extent_km?: number;
  theme: { scene_seed: number; tint: string | null; hazard_emphasis: HazardEmphasis };
  scene: {
    status: "proposed" | "confirmed";
    terrain: string;
    landmarks: string[];
    wind_thresholds: Record<string, number> | null;
  };
  /** Stub. Both lists are empty and the blend method is not final. See docs/DATA_SOURCES.md. */
  temperature_sources?: { local: string[]; global: string[]; blend: string };
};

export type Ward = {
  id: string;
  name: string;
  gid?: number;
  areas: string[];
  archetype: string;
};

export const TODO = "TODO";

export function configDir(): string {
  return process.env.WEATHERWARDEN_CONFIG_DIR || path.join(process.cwd(), "generated", "config");
}

function readYaml(file: string): Record<string, unknown> {
  const parsed: unknown = parse(fs.readFileSync(file, "utf-8"));
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${file}: expected a mapping at the top level`);
  }
  return parsed as Record<string, unknown>;
}

function need<T>(file: string, obj: Record<string, unknown>, key: string, type: "string" | "number" | "object"): T {
  const v = obj[key];
  if (v === undefined || v === null || typeof v !== type) {
    throw new Error(`${file}: "${key}" must be a ${type}`);
  }
  return v as T;
}

function toCity(file: string, raw: Record<string, unknown>): City {
  const theme = need<Record<string, unknown>>(file, raw, "theme", "object");
  const scene = need<Record<string, unknown>>(file, raw, "scene", "object");
  const landmarks = scene.landmarks;
  if (!Array.isArray(landmarks)) throw new Error(`${file}: scene.landmarks must be a list`);
  const languages = raw.languages;
  if (!Array.isArray(languages)) throw new Error(`${file}: languages must be a list`);
  const geo = need<Record<string, unknown>>(file, raw, "geo", "object");
  const units = need<string>(file, raw, "default_units", "string");
  if (units !== "metric" && units !== "us") throw new Error(`${file}: default_units must be "metric" or "us"`);
  return {
    slug: need<string>(file, raw, "slug", "string"),
    name: need<string>(file, raw, "name", "string"),
    country: need<string>(file, raw, "country", "string"),
    country_code: need<string>(file, raw, "country_code", "string"),
    wave: need<number>(file, raw, "wave", "number"),
    timezone: need<string>(file, raw, "timezone", "string"),
    ward_unit: need<string>(file, raw, "ward_unit", "string"),
    languages: languages.map(String),
    geo: {
      lat: need<number>(file, geo, "lat", "number"),
      lon: need<number>(file, geo, "lon", "number"),
      elevation_m: need<number>(file, geo, "elevation_m", "number"),
      elevation_dem_m: typeof geo.elevation_dem_m === "number" ? geo.elevation_dem_m : undefined,
    },
    default_units: units,
    station_radius_km: need<number>(file, raw, "station_radius_km", "number"),
    ...(typeof raw.extent_km === "number" ? { extent_km: raw.extent_km } : {}),
    theme: {
      scene_seed: need<number>(file, theme, "scene_seed", "number"),
      tint: (theme.tint as string | null) ?? null,
      hazard_emphasis: (theme.hazard_emphasis as HazardEmphasis) ?? null,
    },
    scene: {
      status: need<"proposed" | "confirmed">(file, scene, "status", "string"),
      terrain: need<string>(file, scene, "terrain", "string"),
      landmarks: landmarks.map(String),
      wind_thresholds: (scene.wind_thresholds as Record<string, number> | null) ?? null,
    },
    temperature_sources: toTemperatureSources(file, raw.temperature_sources),
  };
}

function toTemperatureSources(file: string, v: unknown): City["temperature_sources"] {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "object" || Array.isArray(v)) throw new Error(`${file}: temperature_sources must be a mapping`);
  const t = v as Record<string, unknown>;
  const list = (key: "local" | "global"): string[] => {
    const x = t[key];
    if (x === undefined || x === null) return [];
    if (!Array.isArray(x)) throw new Error(`${file}: temperature_sources.${key} must be a list`);
    return x.map(String);
  };
  return { local: list("local"), global: list("global"), blend: typeof t.blend === "string" ? t.blend : "mean" };
}

let cityCache: City[] | null = null;
let cityCacheDir = "";

/** All cities, ordered by scene_seed (the row order of the plan). */
export function loadCities(): City[] {
  const dir = path.join(configDir(), "cities");
  if (cityCache && cityCacheDir === dir) return cityCache;
  const cities = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".yaml"))
    .map((f) => {
      const file = path.join(dir, f);
      const city = toCity(file, readYaml(file));
      if (`${city.slug}.yaml` !== f) throw new Error(`${file}: slug "${city.slug}" does not match the file name`);
      return city;
    })
    .sort((a, b) => a.theme.scene_seed - b.theme.scene_seed);
  cityCache = cities;
  cityCacheDir = dir;
  return cities;
}

export function loadCity(slug: string): City | null {
  return loadCities().find((c) => c.slug === slug) ?? null;
}

/** The ward registry for a city, or [] when the city has none yet. */
export function loadWards(citySlug: string): Ward[] {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(citySlug)) return [];
  const file = path.join(configDir(), "wards", `${citySlug}.yaml`);
  if (!fs.existsSync(file)) return [];
  const raw = readYaml(file);
  const wards = raw.wards;
  if (!Array.isArray(wards)) throw new Error(`${file}: "wards" must be a list`);
  return wards.map((w) => {
    const row = w as Record<string, unknown>;
    return {
      id: need<string>(file, row, "id", "string"),
      name: need<string>(file, row, "name", "string"),
      gid: typeof row.gid === "number" ? row.gid : undefined,
      areas: Array.isArray(row.areas) ? row.areas.map(String) : [],
      archetype: need<string>(file, row, "archetype", "string"),
    };
  });
}

export function loadWard(citySlug: string, wardId: string): Ward | null {
  return loadWards(citySlug).find((w) => w.id === wardId) ?? null;
}

export type WardGeometry = { id: string; polygons: number[][][][] };

const geometryCache = new Map<string, WardGeometry[]>();

/** Simplified ward outlines for a city (config/wards/geometry/<slug>.json), or [] when the city has none. */
export function loadWardGeometry(citySlug: string): WardGeometry[] {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(citySlug)) return [];
  const file = path.join(configDir(), "wards", "geometry", `${citySlug}.json`);
  const hit = geometryCache.get(file);
  if (hit) return hit;
  if (!fs.existsSync(file)) return [];
  const raw = JSON.parse(fs.readFileSync(file, "utf-8")) as { features?: Array<{ properties?: { id?: unknown }; geometry?: { type?: unknown; coordinates?: unknown } }> };
  if (!Array.isArray(raw.features)) throw new Error(`${file}: "features" must be a list`);
  const out = raw.features.map((f) => {
    if (typeof f.properties?.id !== "string" || f.geometry?.type !== "MultiPolygon" || !Array.isArray(f.geometry.coordinates)) throw new Error(`${file}: every feature needs a string id and a MultiPolygon`);
    return { id: f.properties.id, polygons: f.geometry.coordinates as number[][][][] };
  });
  geometryCache.set(file, out);
  return out;
}

/** Group cities by wave, keeping the plan order inside each wave. */
export function citiesByWave(): Array<{ wave: number; cities: City[] }> {
  const waves = new Map<number, City[]>();
  for (const c of loadCities()) waves.set(c.wave, [...(waves.get(c.wave) ?? []), c]);
  return [...waves.entries()].sort((a, b) => a[0] - b[0]).map(([wave, cities]) => ({ wave, cities }));
}
