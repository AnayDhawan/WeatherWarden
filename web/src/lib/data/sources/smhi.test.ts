// @vitest-environment node
// SMHI against a recorded response, and against empty, broken and stale input.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { fuseNowTemperature } from "../fusion/temp-now";
import { qcTemperature } from "../qc/temp";
import { smhiMetobs } from "./smhi-metobs";
import { FIXTURE_DIR, replayFetch, testContext } from "./testing";

const dir = path.join(FIXTURE_DIR, "national");
const at = JSON.parse(fs.readFileSync(path.join(dir, "RECORDED_AT.json"), "utf8")).iso as string;
const city = cityQuery("stockholm");
const reply = (body: string, status = 200) => (async () => new Response(body, { status })) as typeof fetch;

describe("SMHI adapter", () => {
  it("reads temperature, humidity, wind and rain from the recording", async () => {
    const replay = replayFetch([], dir);
    const r = await smhiMetobs.fetch(city, testContext(replay.fetch, at));
    expect(r.ok).toBe(true);
    const variables = new Set(r.observations.map((o) => o.variable));
    for (const v of ["temp_c", "rh_pct", "wind_kmh", "wind_dir_deg", "precip_mm_h"]) expect(variables, v).toContain(v);
    for (const o of r.observations) {
      expect(o.lat).toBeGreaterThan(59);
      expect(Date.parse(o.validAt)).toBeLessThanOrEqual(Date.parse(at));
    }
  });

  it.each([
    ["an empty body", reply("")],
    ["broken JSON", reply("{")],
    ["no values", reply('{"value":[],"position":[{"latitude":59,"longitude":18}]}')],
    ["a server error", reply("", 500)],
  ])("fails without throwing on %s", async (_, f) => {
    const r = await smhiMetobs.fetch(city, testContext(f, at));
    expect(r.ok).toBe(false);
    expect(r.observations).toEqual([]);
  });

  it("gives no temperature once the recording is stale", async () => {
    const later = new Date(Date.parse(at) + 3 * 3_600_000);
    const r = await smhiMetobs.fetch(city, testContext(replayFetch([], dir).fetch, at));
    const checked = qcTemperature(r.observations, { now: later }).observations;
    expect(fuseNowTemperature(checked, { now: later, city }).tempC).toBeUndefined();
  });
});
