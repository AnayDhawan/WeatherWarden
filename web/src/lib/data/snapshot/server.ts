// Server-side singleton for the snapshot service. Only env vars named in the source registry are copied from process.env,
// and no client component may import this (a test enforces it).
import { SOURCES } from "../registry/sources";
import { cityQuery } from "../cityQuery";
import { loadCity } from "../../ww/config";
import { createCitySnapshotService } from "./service";

let service: ReturnType<typeof createCitySnapshotService> | null = null;

export function getSnapshotService() {
  if (!service) {
    const env: Record<string, string | undefined> = {};
    for (const name of new Set(SOURCES.flatMap((s) => s.envVars))) env[name] = process.env[name];
    env.WW_NEA_MIN_GAP_MS = process.env.WW_NEA_MIN_GAP_MS;
    service = createCitySnapshotService({
      fetch: (...a) => globalThis.fetch(...a),
      env,
      city: (slug) => (loadCity(slug) ? cityQuery(slug) : null),
    });
  }
  return service;
}
