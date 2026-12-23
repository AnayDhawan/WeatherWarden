// @vitest-environment node
// The shipping "now" temperature method on the recorded fixtures (W1-19, provisional until the accuracy harness decides, docs/methods/temp-now.md):
// the median of independent QC-passed stations, a model value only where no station passes, and a method id that says which.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { createCitySnapshotService } from "../snapshot/service";
import { FIXTURE_DIR, replayFetch } from "../sources/testing";

const T = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso as string;
const KEYS = { OPENAQ_API_KEY: "TEST_KEY_NOT_REAL_openaq" };

async function now(slug: string) {
  const svc = createCitySnapshotService({ fetch: replayFetch().fetch, now: () => new Date(T), env: { WW_NEA_MIN_GAP_MS: "0", ...KEYS }, city: (s) => cityQuery(s) });
  const r = await svc.get(slug);
  if (r.status !== "ok") throw new Error(`${slug}: ${r.status}`);
  return r.snapshot.now.temp;
}

describe("the shipping 'now' temperature method on the anchor cities", () => {
  it("Singapore: many stations, so a median of them", async () => {
    const t = await now("singapore");
    expect(t.method).toBe("obs-median/1");
    expect(t.n).toBeGreaterThanOrEqual(3);
    expect(t.flags).not.toContain("modelled");
  });

  it("every city with a station answer: observed methods carry a 0 to 60 minute age, model fills carry the flag", async () => {
    for (const slug of ["singapore", "berlin", "new-york-city", "mumbai"]) {
      const t = await now(slug);
      if (t.method.startsWith("obs-")) {
        expect(t.ageMin, slug).toBeGreaterThanOrEqual(0);
        expect(t.ageMin, slug).toBeLessThanOrEqual(60);
        expect(t.n, slug).toBeGreaterThanOrEqual(1);
        expect(t.flags.includes("single-station"), slug).toBe(t.n === 1);
      } else {
        expect(t.method, slug).toMatch(/^model-fill\//);
        expect(t.flags, slug).toContain("modelled");
      }
    }
  });

  it("Mumbai: the fresh airport METARs (VABB and Navi Mumbai; Juhu's report is too old), so a median of two", async () => {
    const t = await now("mumbai");
    expect(t.method).toBe("obs-median/1");
    expect(t.n).toBe(2);
  });

  it("never reports a method outside the three the methodology page lists", async () => {
    for (const slug of ["singapore", "berlin", "new-york-city", "mumbai"]) expect((await now(slug)).method).toMatch(/^(obs-median\/1|obs-single\/1|model-fill\/.+)$/);
  });
});
