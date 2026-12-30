// @vitest-environment node
// Records real responses for the national and METAR-only cities into __fixtures__/national/, skipped unless WW_RECORD_NATIONAL=1.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { aviationWeatherMetar } from "./aviationweather-metar";
import { smhiMetobs } from "./smhi-metobs";
import { FIXTURE_DIR, recordingFetch } from "./testing";

const DIR = path.join(FIXTURE_DIR, "national");

describe.skipIf(!process.env.WW_RECORD_NATIONAL)("record national fixtures (network)", () => {
  it("records SMHI and the METAR-only cities", async () => {
    fs.rmSync(DIR, { recursive: true, force: true });
    const rec = recordingFetch(globalThis.fetch, DIR);
    const at = new Date();
    const calls = [[smhiMetobs, "stockholm"], ...["dubai", "nairobi", "rio-de-janeiro", "mcmurdo-antarctica"].map((s) => [aviationWeatherMetar, s] as const)] as const;
    for (const [adapter, slug] of calls) {
      const r = await adapter.fetch(cityQuery(slug), { fetch: rec, now: () => at, env: {} });
      console.log(`${adapter.meta.id} ${slug}: ok=${r.ok} obs=${r.observations.length} ${r.error ?? ""}`);
      expect(r.ok, slug).toBe(true);
    }
    fs.writeFileSync(path.join(DIR, "RECORDED_AT.json"), `${JSON.stringify({ iso: at.toISOString() }, null, 2)}\n`);
  }, 120_000);
});
