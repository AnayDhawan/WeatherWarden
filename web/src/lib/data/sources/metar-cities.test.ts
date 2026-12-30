// @vitest-environment node
// The four cities with no national source: Open-Meteo plus airport METAR, read from the recording.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { fuseNowTemperature } from "../fusion/temp-now";
import { qcTemperature } from "../qc/temp";
import { aviationWeatherMetar } from "./aviationweather-metar";
import { adapterIdsFor } from "./stations";
import { FIXTURE_DIR, replayFetch, testContext } from "./testing";

const dir = path.join(FIXTURE_DIR, "national");
const at = JSON.parse(fs.readFileSync(path.join(dir, "RECORDED_AT.json"), "utf8")).iso as string;

describe.each(["dubai", "nairobi", "rio-de-janeiro", "mcmurdo-antarctica"])("%s", (slug) => {
  it("uses only the worldwide sources", () => {
    expect(adapterIdsFor(slug)).toEqual(["open-meteo-forecast", "open-meteo-aq", "openaq", "aviationweather-metar"]);
  });

  it("gets an observed temperature from its airport reports", async () => {
    const r = await aviationWeatherMetar.fetch(cityQuery(slug), testContext(replayFetch([], dir).fetch, at));
    expect(r.ok).toBe(true);
    const now = new Date(at);
    const fused = fuseNowTemperature(qcTemperature(r.observations, { now }).observations, { now, city: cityQuery(slug) });
    expect(fused.kind).toBe("observed");
  });
});
