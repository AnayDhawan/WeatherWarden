// @vitest-environment node
// Records real responses from the KEYED sources into __fixtures__/live-keyed/, skipped unless WW_RECORD_KEYED=1 and the keys are in the environment.
//   cd web && node --env-file=.env.local ./node_modules/vitest/vitest.mjs run src/lib/data/sources/record-keyed.test.ts   (with WW_RECORD_KEYED=1)
// Keys are sent as headers or redacted query parameters and are never written; each response is a fixture with a sidecar saying when it was read.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { airnow } from "./airnow";
import { cpcb } from "./cpcb-data-gov-in";
import { createNea } from "./nea-data-gov-sg";
import { openaq } from "./openaq";
import { FIXTURE_DIR, recordingFetch } from "./testing";

export const KEYED_DIR = path.join(FIXTURE_DIR, "live-keyed");

describe.skipIf(!process.env.WW_RECORD_KEYED)("record keyed fixtures (network, keys)", () => {
  it("records AirNow for New York and OpenAQ for Mumbai", async () => {
    fs.rmSync(KEYED_DIR, { recursive: true, force: true });
    const rec = recordingFetch(globalThis.fetch, KEYED_DIR);
    const env = { AIRNOW_API_KEY: process.env.AIRNOW_API_KEY, OPENAQ_API_KEY: process.env.OPENAQ_API_KEY };
    const at = new Date();
    for (const [a, slug] of [[airnow, "new-york-city"], [openaq, "mumbai"]] as const) {
      const r = await a.fetch(cityQuery(slug), { fetch: rec, now: () => at, env });
      console.log(`${a.meta.id} ${slug}: ok=${r.ok} obs=${r.observations.length} ${r.error ?? ""}`);
      expect(r.ok).toBe(true);
    }
    fs.writeFileSync(path.join(KEYED_DIR, "RECORDED_AT.json"), `${JSON.stringify({ iso: at.toISOString() }, null, 2)}\n`);
  }, 120_000);

  it("records CPCB for Mumbai", async () => {
    const dir = path.join(FIXTURE_DIR, "live-cpcb");
    fs.rmSync(dir, { recursive: true, force: true });
    const env = { DATA_GOV_IN_API_KEY: process.env.DATA_GOV_IN_API_KEY };
    const r = await cpcb.fetch(cityQuery("mumbai"), { fetch: recordingFetch(globalThis.fetch, dir), now: () => new Date(), env });
    console.log(`cpcb mumbai: ok=${r.ok} obs=${r.observations.length} ${r.error ?? ""}`);
    expect(r.ok).toBe(true);
  }, 120_000);

  it("records NEA Singapore with the data.gov.sg key", async () => {
    const dir = path.join(FIXTURE_DIR, "live-nea");
    fs.rmSync(dir, { recursive: true, force: true });
    const env = { DATA_GOV_SG_API_KEY: process.env.DATA_GOV_SG_API_KEY };
    expect(env.DATA_GOV_SG_API_KEY).toBeTruthy();
    const at = new Date();
    const r = await createNea().fetch(cityQuery("singapore"), { fetch: recordingFetch(globalThis.fetch, dir), now: () => at, env });
    console.log(`nea singapore: ok=${r.ok} obs=${r.observations.length} ${r.extras?.notes?.join("; ") ?? ""}`);
    expect(r.ok).toBe(true);
    fs.writeFileSync(path.join(dir, "RECORDED_AT.json"), `${JSON.stringify({ iso: at.toISOString() }, null, 2)}\n`);
  }, 120_000);
});
