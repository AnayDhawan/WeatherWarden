// Snapshot service: guarded adapters -> builder -> validator -> SWR cache. Server only, everything external is injected.
// A failing source is dropped and noted in provenance. If nothing can be built the last good snapshot is served until `staleMs`, then "no live data".
import { createGuard } from "../cache/guard";
import { createResultCache } from "../cache/results";
import { createSwrCache } from "../cache/swr";
import { adapterIdsFor } from "../sources/stations";
import { ADAPTERS } from "../sources";
import type { AdapterResult, CitySnapshot, CityQuery, Provenance } from "../types";
import { buildProvenance, buildSnapshot, type BuildResult } from "./build";
import { validateSnapshot } from "./validate";
import type { BuildAqOptionsLite } from "./settings";

/** A snapshot is fresh this long, then served as the last good one until STALE_MS. */
export const FRESH_MS = 10 * 60_000;
export const STALE_MS = 60 * 60_000;

export type ServiceDeps = {
  fetch: typeof fetch;
  now?: () => Date;
  /** Only the variables the registry names are ever read from here. */
  env: Readonly<Record<string, string | undefined>>;
  /** Resolve a city slug to its query, or null for an unknown slug. */
  city: (slug: string) => CityQuery | null;
  freshMs?: number;
  staleMs?: number;
  /** How long a good Open-Meteo result is reused. Its models change hourly at most. Default 45 min: under the 60 min stale limit, so a failed refresh still has a last good snapshot. */
  modelTtlMs?: number;
  guard?: ReturnType<typeof createGuard>;
};

export class NoLiveData extends Error {
  constructor(
    public reason: string,
    public provenance: Provenance[]
  ) {
    super(`no live data: ${reason}`);
  }
}

export type ServiceResult =
  | { status: "ok"; snapshot: CitySnapshot; cache: { state: "miss" | "fresh" | "stale"; ageMs: number }; diagnostics: BuildResult["diagnostics"] }
  | { status: "no-live-data"; reason: string; provenance: Provenance[] }
  | { status: "unknown-city" };

export function createCitySnapshotService(deps: ServiceDeps) {
  const nowMs = () => (deps.now ? deps.now().getTime() : Date.now());
  const nowDate = () => (deps.now ? deps.now() : new Date());
  const guard = deps.guard ?? createGuard({ now: nowMs });
  const models = createResultCache({ now: nowMs, ttlMs: deps.modelTtlMs ?? 45 * 60_000 });
  const cache = createSwrCache<{ snapshot: CitySnapshot; diagnostics: BuildResult["diagnostics"]; dataAt: number }>({
    now: nowMs,
    dataAtOf: (v) => v.dataAt,
    freshMs: deps.freshMs ?? FRESH_MS,
    staleMs: deps.staleMs ?? STALE_MS,
  });

  async function load(slug: string, q: CityQuery, aq?: BuildAqOptionsLite) {
    const ids = adapterIdsFor(slug).filter((id) => ADAPTERS[id]);
    const ctx = { fetch: deps.fetch, now: nowDate, env: deps.env };
    const results: AdapterResult[] = await Promise.all(
      ids.map((id) => {
        const guarded = guard.wrap(ADAPTERS[id].adapter, ADAPTERS[id].cost(slug));
        return (ADAPTERS[id].adapter.meta.kind === "model" ? models.wrap(guarded) : guarded).fetch(q, ctx);
      })
    );
    const built = buildSnapshot({ now: nowDate(), city: { slug, tz: q.tz, lat: q.lat, lon: q.lon, elevM: q.elevM, radiusKm: q.radiusKm }, results, aq });
    if (!built.snapshot) throw new NoLiveData(built.reason ?? "unknown", buildProvenance(results));
    const v = validateSnapshot(built.snapshot);
    if (!v.ok) throw new NoLiveData(`invalid snapshot: ${v.errors.slice(0, 3).join("; ")}`, buildProvenance(results));
    const fetched = results.filter((r) => r.ok).map((r) => Date.parse(r.fetchedAt));
    return { snapshot: v.value, diagnostics: built.diagnostics, dataAt: Math.min(...fetched) };
  }

  return {
    guard,
    cache,
    async get(slug: string, aq?: BuildAqOptionsLite): Promise<ServiceResult> {
      const q = deps.city(slug);
      if (!q) return { status: "unknown-city" };
      try {
        const r = await cache.get(`${slug}|${aq?.source ?? ""}|${aq?.local ?? ""}`, () => load(slug, q, aq));
        return { status: "ok", snapshot: r.value.snapshot, cache: { state: r.state, ageMs: r.ageMs }, diagnostics: r.value.diagnostics };
      } catch (e) {
        if (e instanceof NoLiveData) return { status: "no-live-data", reason: e.reason, provenance: e.provenance };
        return { status: "no-live-data", reason: e instanceof Error ? e.message : "unknown error", provenance: [] };
      }
    },
  };
}
