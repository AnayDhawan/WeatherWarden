// City data for pages, server only. Until live keys and a scheduler exist, pages read the snapshot service fed by the recorded
// fixture replay (lib/data/sources/testing.ts) at the recording's own clock. No keys are passed, so keyed sources are skipped and
// their synthetic fixtures are never shown. A city with no recorded fixtures gets "no live data".
import fs from "node:fs";
import path from "node:path";
import { cityQuery } from "../data/cityQuery";
import { FIXTURE_DIR, replayFetch } from "../data/sources/testing";
import { createCitySnapshotService } from "../data/snapshot/service";
import type { CitySnapshot, Provenance } from "../data/types";
import { loadCity } from "./config";
import { localIndexFor } from "./localIndex";

export { localIndexFor };

export type CityData =
  | {
      status: "ok";
      snapshot: CitySnapshot;
      /** The air quality block per source setting: "blend" plus every source that answered. */
      aqBySource: Record<string, CitySnapshot["aq"]>;
      /** The clock the page reads the data against (ISO UTC). */
      clock: string;
      /** True while pages show the recorded replay, not live data. */
      replay: boolean;
    }
  | { status: "no-live-data"; reason: string; provenance: Provenance[]; clock: string; replay: boolean };

export const RECORDED_AT: string = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso;

/** A snapshot service over the fixture replay. `wrap` lets the /design drills break some sources on purpose. */
export function replayService(wrap?: (f: typeof fetch) => typeof fetch) {
  const replay = replayFetch();
  return createCitySnapshotService({
    fetch: wrap ? wrap(replay.fetch) : replay.fetch,
    now: () => new Date(RECORDED_AT),
    env: { WW_NEA_MIN_GAP_MS: "0" },
    city: (s) => (loadCity(s) ? cityQuery(s) : null),
  });
}

// One service per city, not one for the build: a service keeps one circuit breaker per source, and the replay clock never moves, so
// the cities with no recordings (their Open-Meteo calls fail) opened the breaker for every city built after them and the four
// anchor cities showed "no live data" in the built site (#4).
const services = new Map<string, ReturnType<typeof replayService>>();
function serviceFor(slug: string) {
  let svc = services.get(slug);
  if (!svc) services.set(slug, (svc = replayService()));
  return svc;
}

export async function loadCityData(slug: string, svc = serviceFor(slug)): Promise<CityData> {
  const local = localIndexFor(slug);
  const r = await svc.get(slug, local ? { local } : undefined);
  if (r.status === "unknown-city") throw new Error(`unknown city: ${slug}`);
  if (r.status === "no-live-data") return { status: "no-live-data", reason: r.reason, provenance: r.provenance, clock: RECORDED_AT, replay: true };
  const aqBySource: Record<string, CitySnapshot["aq"]> = { blend: r.snapshot.aq };
  for (const p of r.snapshot.provenance) {
    if (!p.ok || !p.role.includes("aq")) continue;
    const one = await svc.get(slug, { source: p.id, ...(local ? { local } : {}) });
    if (one.status === "ok") aqBySource[p.id] = one.snapshot.aq;
  }
  return { status: "ok", snapshot: r.snapshot, aqBySource, clock: RECORDED_AT, replay: true };
}
