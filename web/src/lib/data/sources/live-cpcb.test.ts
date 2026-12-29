// @vitest-environment node
// A real CPCB response for Mumbai, recorded with a key (record-keyed.test.ts).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseCpcb } from "./cpcb-data-gov-in";
import { FIXTURE_DIR } from "./testing";

const DIR = path.join(FIXTURE_DIR, "live-cpcb");
const raw = JSON.parse(fs.readFileSync(path.join(DIR, fs.readdirSync(DIR).find((f) => f.endsWith(".json") && !f.endsWith(".meta.json"))!), "utf8"));

describe("CPCB, real response", () => {
  it("has the field names the adapter reads", () => {
    expect(Object.keys(raw.records[0])).toEqual(expect.arrayContaining(["station", "last_update", "latitude", "longitude", "pollutant_id", "avg_value"]));
  });

  it("gives believable concentrations, which the raw index scores are not", () => {
    const observations = parseCpcb(raw);
    expect(observations.length).toBeGreaterThan(20);
    const co = observations.filter((o) => o.variable === "co_mgm3").map((o) => o.value);
    expect(Math.max(...co)).toBeLessThan(10);
  });
});
