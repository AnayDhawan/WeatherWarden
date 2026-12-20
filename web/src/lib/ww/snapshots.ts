// City data for pages, server only. Until live keys and a scheduler exist, pages read the snapshot service fed by the recorded
// fixture replay (lib/data/sources/testing.ts) at the recording's own clock. No keys are passed, so keyed sources are skipped and
// their synthetic fixtures are never shown. A city with no recorded fixtures gets "no live data".
import fs from "node:fs";
import path from "node:path";
import { cityQuery } from "../data/cityQuery";
import type { LocalIndex } from "../data/fusion/aq";
import { FIXTURE_DIR, replayFetch } from "../data/sources/testing";
import { createCitySnapshotService } from "../data/snapshot/service";
import type { CitySnapshot, Provenance } from "../data/types";
import { loadCity } from "./config";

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

// Local index per country, from BUILD_PLAN section 6 (CPCB NAQI for India, EAQI for the EU cities, UK DAQI for London).
const LOCAL_INDEX: Record<string, LocalIndex> = { IN: "cpcb", DE: "eaqi", FR: "eaqi", SE: "eaqi", GB: "daqi" };

export function localIndexFor(slug: string): LocalIndex | undefined {
  const c = loadCity(slug);
  return c ? LOCAL_INDEX[c.country_code] : undefined;
}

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

let shared: ReturnType<typeof replayService> | null = null;

export async function loadCityData(slug: string, svc = (shared ??= replayService())): Promise<CityData> {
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
