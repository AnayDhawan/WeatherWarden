// @vitest-environment node
import { describe, expect, it } from "vitest";
import { failedSources, freshness, missingParts, tempKind, usAqiLevel } from "./cityView";
import { RECORDED_AT, loadCityData, localIndexFor, replayService } from "./snapshots";

const ANCHORS = ["singapore", "berlin", "new-york-city", "mumbai"];

describe("page data from the recorded replay", () => {
  it.each(ANCHORS)("%s builds a snapshot at the recording's clock, with a blend AQ block", async (slug) => {
    const d = await loadCityData(slug, replayService());
    expect(d.status).toBe("ok");
    if (d.status !== "ok") return;
    expect(d.clock).toBe(RECORDED_AT);
    expect(d.replay).toBe(true);
    expect(d.aqBySource.blend).toEqual(d.snapshot.aq);
    expect(freshness(d.snapshot, d.clock).state).toBe("fresh");
    // no keys are passed, so no synthetic keyed fixture can reach a page
    for (const id of ["airnow", "openaq", "cpcb-data-gov-in"]) expect(d.aqBySource[id]).toBeUndefined();
  });

  it("the anchors still have data after cities with no recordings have failed, as in one build (#4)", async () => {
    // the build loads every city through the default service; failures for one city must not open the breaker for another
    for (const slug of ["stockholm", "london", "nairobi", "mcmurdo-antarctica", "san-francisco"]) await loadCityData(slug);
    for (const slug of ANCHORS) expect((await loadCityData(slug)).status, slug).toBe("ok");
  });

  it("a city with no recorded fixtures says no live data and lists what failed", async () => {
    const d = await loadCityData("stockholm", replayService());
    expect(d.status).toBe("no-live-data");
    if (d.status === "no-live-data") expect(d.provenance.length).toBeGreaterThan(0);
  });

  it("local index per country comes from the plan's city matrix", () => {
    expect(localIndexFor("mumbai")).toBe("cpcb");
    expect(localIndexFor("berlin")).toBe("eaqi");
    expect(localIndexFor("london")).toBe("daqi");
    expect(localIndexFor("singapore")).toBeUndefined();
  });
});

describe("cityView", () => {
  it("freshness follows the service limits: fresh, stale, then no live data", async () => {
    const d = await loadCityData("berlin", replayService());
    if (d.status !== "ok") throw new Error("expected ok");
    const at = (min: number) => new Date(Date.parse(d.snapshot.generatedAt) + min * 60_000).toISOString();
    expect(freshness(d.snapshot, at(5)).state).toBe("fresh");
    expect(freshness(d.snapshot, at(30))).toEqual({ state: "stale", ageMin: 30 });
    expect(freshness(d.snapshot, at(61)).state).toBe("no-live-data");
    expect(["observed", "modelled"]).toContain(tempKind(d.snapshot));
  });

  it("skipped keyed sources are not failures; a broken source makes the page partial", async () => {
    const d = await loadCityData("berlin", replayService((f) => (async (u: RequestInfo | URL, i?: RequestInit) => (String(u).includes("air-quality-api") ? new Response("down", { status: 503 }) : f(u, i))) as typeof fetch));
    if (d.status !== "ok") throw new Error("expected ok");
    expect(failedSources([{ id: "openaq", role: "aq-obs", license: "x", attribution: "x", fetchedAt: RECORDED_AT, ok: false, note: "skipped: no key" }])).toEqual([]);
    expect(missingParts(d.snapshot).join(" ")).toMatch(/source/);
  });

  it("US AQI band words map to badge levels in table order", () => {
    expect(usAqiLevel("Good")).toBe(1);
    expect(usAqiLevel("Unhealthy for Sensitive Groups")).toBe(3);
    expect(usAqiLevel("Hazardous")).toBe(6);
    expect(usAqiLevel("made up")).toBeNull();
  });
});
