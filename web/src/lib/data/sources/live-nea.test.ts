// @vitest-environment node
// Real data.gov.sg responses read with a key (record-keyed.test.ts), replayed at their own clock.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { createNea } from "./nea-data-gov-sg";
import { FIXTURE_DIR, replayFetch, testContext } from "./testing";

const DIR = path.join(FIXTURE_DIR, "live-nea");
const AT: string = JSON.parse(fs.readFileSync(path.join(DIR, "RECORDED_AT.json"), "utf8")).iso;

describe("NEA with a key, real responses", () => {
  it("gives every variable, with no stamp from the future", async () => {
    const replay = replayFetch([], DIR);
    const r = await createNea().fetch(cityQuery("singapore"), testContext(replay.fetch, AT, { DATA_GOV_SG_API_KEY: "TEST_KEY_NOT_REAL_nea", WW_NEA_MIN_GAP_MS: "0" }));
    expect(replay.misses).toEqual([]);
    expect(r.ok).toBe(true);
    const variables = new Set(r.observations.map((o) => o.variable));
    for (const v of ["temp_c", "rh_pct", "precip_mm_h", "wind_kmh", "wind_dir_deg", "pm25_ugm3", "wbgt_c"] as const) expect(variables).toContain(v);
    for (const o of r.observations) expect(Date.parse(o.validAt)).toBeLessThanOrEqual(Date.parse(AT));
  });
});
