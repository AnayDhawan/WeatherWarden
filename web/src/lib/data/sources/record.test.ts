// @vitest-environment node
// Fixture recorder, skipped unless WW_RECORD=1: hits the real keyless services once and writes __fixtures__/ with sidecar metadata.
//   cd web && WW_RECORD=1 npx vitest run src/lib/data/sources/record.test.ts
// Keyed sources (AirNow, OpenAQ, data.gov.in) are never recorded: their fixtures are hand-written synthetic-from-docs.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { aviationWeatherMetar } from "./aviationweather-metar";
import { createNea } from "./nea-data-gov-sg";
import { defraUkAir } from "./defra-uk-air";
import { dwdPoi } from "./dwd-poi";
import { nwsObs } from "./nws-obs";
import { openMeteoAq } from "./open-meteo-aq";
import { openMeteoForecast } from "./open-meteo-forecast";
import { FIXTURE_DIR, recordingFetch, type FixtureMeta } from "./testing";
import { haversineKm } from "./util";
import type { AdapterResult, SourceAdapter } from "../types";

/** UK-AIR returns about 1 MB per pollutant. Keep timeseries within 40 km of London that carry a position, and say so in the sidecar. */
function trimDefraLists(): void {
  const c = cityQuery("london");
  for (const f of fs.readdirSync(FIXTURE_DIR).filter((x) => x.startsWith("uk_air_defra_gov_uk_sos_ukair_api_v1_timeseries__") && x.endsWith(".json") && !x.endsWith(".meta.json"))) {
    const p = path.join(FIXTURE_DIR, f);
    const list = JSON.parse(fs.readFileSync(p, "utf8")) as Array<{ station?: { geometry?: { coordinates?: [number, number] } } }>;
    if (!Array.isArray(list)) continue;
    const kept = list.filter((t) => {
      const g = t.station?.geometry?.coordinates;
      return g && haversineKm(c.lat, c.lon, g[0], g[1]) <= 40;
    });
    fs.writeFileSync(p, JSON.stringify(kept));
    const m = `${p}.meta.json`;
    const meta = JSON.parse(fs.readFileSync(m, "utf8")) as FixtureMeta & { trimmed?: string };
    meta.trimmed = `kept ${kept.length} of ${list.length} timeseries: those with a position within 40 km of London; everything else removed`;
    fs.writeFileSync(m, `${JSON.stringify(meta, null, 2)}\n`);
  }
}

const ANCHORS = ["singapore", "berlin", "new-york-city", "mumbai"] as const;

describe.skipIf(!process.env.WW_RECORD)("record fixtures (network)", () => {
  it("records the keyless anchor-city responses", async () => {
    const rec = recordingFetch(globalThis.fetch);
    const env = { WW_CONTACT: process.env.WW_CONTACT };
    const run = async (a: SourceAdapter, slug: string): Promise<AdapterResult> => {
      const r = await a.fetch(cityQuery(slug), { fetch: rec, now: () => new Date(), env });
      console.log(`${a.meta.id} ${slug}: ok=${r.ok} obs=${r.observations.length} ${r.error ?? ""}`);
      return r;
    };
    const results: AdapterResult[] = [];
    for (const slug of ANCHORS) {
      results.push(await run(openMeteoForecast, slug));
      results.push(await run(openMeteoAq, slug));
      results.push(await run(aviationWeatherMetar, slug));
    }
    results.push(await run(dwdPoi, "berlin"));
    results.push(await run(nwsObs, "new-york-city"));
    results.push(await run(createNea(), "singapore"));
    results.push(await run(defraUkAir, "london"));
    trimDefraLists();
    fs.writeFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), JSON.stringify({ iso: new Date().toISOString() }, null, 2) + "\n");
    expect(results.filter((r) => r.ok).length).toBeGreaterThanOrEqual(results.length - 1);
  }, 180_000);
});
