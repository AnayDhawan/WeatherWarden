// City data for pages, server only. A page shows the hourly stored snapshot when there is one. Without it, the recorded fixture
// replay at the recording's own clock, with no keys, so synthetic keyed fixtures are never shown.
import fs from "node:fs";
import path from "node:path";
import { cityQuery } from "../data/cityQuery";
import { FIXTURE_DIR, replayFetch } from "../data/sources/testing";
import { createCitySnapshotService } from "../data/snapshot/service";
import { demoMode } from "../data/snapshot/demo";
import { readStored } from "../data/snapshot/store";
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
  | { status: "no-live-data"; reason: string; provenance: Provenance[]; clock: string; replay: boolean; recordingMissing?: boolean };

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

// The replay clock is fixed. Cache the completed fixture result, not a mutable circuit
// breaker that would report a different failure on a second render of the same city.
const recordings = new Map<string, Promise<CityData>>();

/** With a service given, builds from it. Without one, the stored hourly snapshot, else the replay. */
export async function loadCityData(slug: string, svc?: ReturnType<typeof replayService>): Promise<CityData> {
  if (svc) return buildReplay(slug, svc, false);
  // Explicit recorded demo mode never reads the stored hourly snapshot.
  if (!demoMode()) {
    const stored = await readStored(slug, { next: { revalidate: 3600 } });
    if (stored) return { status: "ok", snapshot: stored.snapshot, aqBySource: stored.aqBySource, clock: new Date().toISOString(), replay: false };
  }
  let result = recordings.get(slug);
  if (!result) {
    result = buildReplay(slug, replayService(), true).catch((error: unknown) => {
      recordings.delete(slug);
      throw error;
    });
    recordings.set(slug, result);
  }
  return result;
}

async function buildReplay(slug: string, svc: ReturnType<typeof replayService>, automatic: boolean): Promise<CityData> {
  const local = localIndexFor(slug);
  const r = await svc.get(slug, local ? { local } : undefined);
  if (r.status === "unknown-city") throw new Error(`unknown city: ${slug}`);
  if (r.status === "no-live-data") return { status: "no-live-data", reason: r.reason, provenance: r.provenance, clock: RECORDED_AT, replay: true, recordingMissing: automatic && r.provenance.some((p) => /\bHTTP 599\b/.test(p.note ?? "")) };
  const aqBySource: Record<string, CitySnapshot["aq"]> = { blend: r.snapshot.aq };
  for (const p of r.snapshot.provenance) {
    if (!p.ok || !p.role.includes("aq")) continue;
    const one = await svc.get(slug, { source: p.id, ...(local ? { local } : {}) });
    if (one.status === "ok") aqBySource[p.id] = one.snapshot.aq;
  }
  return { status: "ok", snapshot: r.snapshot, aqBySource, clock: RECORDED_AT, replay: true };
}
