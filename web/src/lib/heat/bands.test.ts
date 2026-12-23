// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../data/cityQuery";
import { createCitySnapshotService } from "../data/snapshot/service";
import { FIXTURE_DIR, replayFetch } from "../data/sources/testing";
import { SINGAPORE_NEA_SCHEME, wbgtSchemeFor } from "./bands";
import { bandWbgt } from "./wbgt";

describe("Singapore NEA advisory bands (docs/verdict-sources.md)", () => {
  it("Low below 31, Moderate from 31 up to 33, High from 33, edges going up", () => {
    const at = (v: number) => bandWbgt(v, SINGAPORE_NEA_SCHEME);
    expect([at(-5), at(25), at(30.9), at(30.99)]).toEqual(["low", "low", "low", "low"]);
    expect([at(31), at(32), at(32.9), at(32.99)]).toEqual(["moderate", "moderate", "moderate", "moderate"]);
    expect([at(33), at(33.1), at(40), at(60)]).toEqual(["high", "high", "high", "high"]);
  });

  it("names its source document and the day it was read", () => {
    expect(SINGAPORE_NEA_SCHEME.source).toMatch(/^https:\/\/www\.weather\.gov\.sg\/.*Manage-HeatStress.*\.pdf$/);
    expect(SINGAPORE_NEA_SCHEME.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(SINGAPORE_NEA_SCHEME.bands.map((b) => b.id)).toEqual(["low", "moderate", "high"]);
  });

  it("is lent to Singapore only: another country's advisory is not another city's band", () => {
    expect(wbgtSchemeFor("singapore")).toBe(SINGAPORE_NEA_SCHEME);
    for (const slug of ["mumbai", "berlin", "new-york-city", "london", "dubai", "atlantis"]) expect(wbgtSchemeFor(slug), slug).toBeNull();
  });
});

describe("the band in a snapshot", () => {
  const T = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso as string;
  const wbgt = async (slug: string) => {
    const svc = createCitySnapshotService({ fetch: replayFetch().fetch, now: () => new Date(T), env: { WW_NEA_MIN_GAP_MS: "0" }, city: (s) => cityQuery(s) });
    const r = await svc.get(slug);
    if (r.status !== "ok") throw new Error(slug);
    return r.snapshot.wbgt;
  };

  it("Singapore's estimated sun WBGT gets a band from the advisory, still marked estimated", async () => {
    const w = await wbgt("singapore");
    expect(w?.kind).toBe("estimated");
    expect(w?.band).toBe(bandWbgt(w!.sunC, SINGAPORE_NEA_SCHEME));
    expect(["low", "moderate", "high"]).toContain(w?.band);
  });

  it("every other anchor city stays unclassified", async () => {
    for (const slug of ["berlin", "new-york-city", "mumbai"]) expect((await wbgt(slug))?.band, slug).toBe("unclassified");
  });
});
