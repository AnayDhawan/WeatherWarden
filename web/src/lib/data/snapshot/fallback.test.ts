// @vitest-environment node
// Fallback and stale rules (BUILD_PLAN P9-06 groundwork): a source down serves the last good snapshot for at most 60 min of data age,
// then "no live data". Partial air quality and a wrong server clock never produce an invented or future-dated number.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { FIXTURE_DIR, replayFetch } from "../sources/testing";
import { createCitySnapshotService } from "./service";

const T0 = Date.parse(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso);
const MIN = 60_000;
const ENV = { WW_NEA_MIN_GAP_MS: "0" };
const ANCHORS = ["singapore", "berlin", "new-york-city", "mumbai"];

type Fetch = typeof fetch;
const failing = (f: Fetch, pattern: RegExp): Fetch => ((u: RequestInfo | URL, i?: RequestInit) => (pattern.test(String(u)) ? Promise.resolve(new Response("down", { status: 500 })) : f(u, i))) as Fetch;

function make(opts: { fetch?: Fetch; at?: number } = {}) {
  let t = opts.at ?? T0;
  let f: Fetch = opts.fetch ?? replayFetch().fetch;
  const svc = createCitySnapshotService({ fetch: (...a) => f(...a), now: () => new Date(t), env: ENV, city: (s) => cityQuery(s) });
  return { svc, at: (ms: number) => (t = ms), setFetch: (x: Fetch) => (f = x) };
}

/** Counts Open-Meteo calls made after this point. */
function fetchCountingFetch(m: { setFetch: (x: Fetch) => unknown }) {
  let n = 0;
  const replay = replayFetch();
  m.setFetch(((u: RequestInfo | URL, i?: RequestInit) => {
    if (String(u).includes("open-meteo.com")) n += 1;
    return replay.fetch(u, i);
  }) as Fetch);
  return { count: () => n };
}

describe("source down: last good snapshot for at most 60 minutes, then no live data", () => {
  it("serves it just inside the limit and refuses just past it", async () => {
    const m = make();
    expect((await m.svc.get("berlin")).status).toBe("ok");
    m.setFetch((async () => new Response("down", { status: 503 })) as Fetch);
    for (const [minutes, status] of [[5, "fresh"], [30, "stale"], [59, "stale"]] as const) {
      m.at(T0 + minutes * MIN);
      const r = await m.svc.get("berlin");
      expect(r.status, `${minutes} min`).toBe("ok");
      if (r.status === "ok") expect(r.cache.state, `${minutes} min`).toBe(status);
      await m.svc.cache.idle();
    }
    m.at(T0 + 61 * MIN);
    const gone = await m.svc.get("berlin");
    expect(gone.status).toBe("no-live-data");
  });

  it("a snapshot rebuilt from a reused Open-Meteo result is no younger than that result", async () => {
    const m = make();
    await m.svc.get("berlin");
    m.setFetch((async () => new Response("down", { status: 503 })) as Fetch);
    m.at(T0 + 40 * MIN);
    await m.svc.get("berlin"); // stale: the background rebuild reuses the 40 min old model result
    await m.svc.cache.idle();
    m.at(T0 + 61 * MIN); // the rebuilt one is only 21 min old, but its data is 61 min old
    expect((await m.svc.get("berlin")).status).toBe("no-live-data");
  });

  it("the model is reused for less than the stale limit, so a failed refresh at the reuse edge still serves the last good snapshot", async () => {
    const m = make();
    await m.svc.get("berlin");
    m.setFetch((async () => new Response("down", { status: 503 })) as Fetch);
    m.at(T0 + 46 * MIN); // the cached model has just expired and the refetch fails
    const r = await m.svc.get("berlin");
    expect(r.status).toBe("ok");
    if (r.status === "ok") expect(r.cache.state).toBe("stale");
  });

  it("a cached model result is not reused after the clock jumps backwards", async () => {
    const m = make();
    await m.svc.get("berlin");
    const first = fetchCountingFetch(m);
    m.at(T0 - 3 * 3_600_000);
    await m.svc.get("berlin");
    await m.svc.cache.idle();
    expect(first.count()).toBeGreaterThan(0);
  });

  it("when the weather model stays up but every station is down, 'now' is the model and says so", async () => {
    const m = make({ fetch: failing(replayFetch().fetch, /aviationweather|opendata\.dwd\.de/) });
    const r = await m.svc.get("berlin");
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.snapshot.now.temp.method).toMatch(/^model-fill/);
    expect(r.snapshot.now.temp.flags).toContain("modelled");
    expect(r.snapshot.provenance.filter((p) => !p.ok).map((p) => p.id)).toEqual(expect.arrayContaining(["aviationweather-metar", "dwd-poi"]));
  });
});

describe("all sources down", () => {
  it.each(ANCHORS)("%s: no live data, every source named, not one number", async (slug) => {
    const m = make({ fetch: (async () => new Response("down", { status: 503 })) as Fetch });
    const r = await m.svc.get(slug);
    expect(r.status).toBe("no-live-data");
    if (r.status !== "no-live-data") return;
    expect(r.provenance.length).toBeGreaterThan(1);
    expect(r.provenance.every((p) => !p.ok)).toBe(true);
    expect(JSON.stringify(r)).not.toMatch(/"(tempC|pm25|usAqi)":/);
  });

  it("a network error, not just an HTTP error, is the same answer", async () => {
    const m = make({ fetch: (async () => Promise.reject(new TypeError("fetch failed"))) as Fetch });
    expect((await m.svc.get("berlin")).status).toBe("no-live-data");
  });
});

describe("partial air quality", () => {
  it("Berlin: the air quality model down leaves weather intact and air quality 'none', with no numbers", async () => {
    const r = await make({ fetch: failing(replayFetch().fetch, /air-quality-api/) }).svc.get("berlin");
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.snapshot.aq.kind).toBe("none");
    expect(r.snapshot.aq.pm25).toBeUndefined();
    expect(r.snapshot.aq.usAqi).toBeUndefined();
    expect(r.snapshot.now.tempC).toEqual(expect.any(Number));
    expect(r.snapshot.provenance.find((p) => p.id === "open-meteo-aq")?.ok).toBe(false);
  });

  it("Singapore: stations down but the model up gives a 'modelled' index with no station behind it", async () => {
    const r = await make({ fetch: failing(replayFetch().fetch, /\/pm25/) }).svc.get("singapore");
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.snapshot.aq.kind).toBe("modelled");
    expect(r.snapshot.aq.stationsUsed).toBe(0);
    expect(r.snapshot.aq.usAqi?.method).toMatch(/^us-aqi\//);
  });

  it("Singapore: stations and model both down gives 'none'", async () => {
    const r = await make({ fetch: failing(replayFetch().fetch, /\/pm25|air-quality-api/) }).svc.get("singapore");
    if (r.status !== "ok") throw new Error("expected ok");
    expect(r.snapshot.aq.kind).toBe("none");
    expect(r.snapshot.aq.usAqi).toBeUndefined();
  });
});

describe("a wrong server clock", () => {
  it.each([-3, -24, 3, 30])("clock %i h off: no station value from the future, none older than 60 min, never an unflagged number", async (hours) => {
    for (const slug of ["berlin", "singapore"]) {
      const r = await make({ at: T0 + hours * 3_600_000 }).svc.get(slug);
      if (r.status !== "ok") continue;
      const t = r.snapshot.now.temp;
      expect(t.ageMin, slug).toBeGreaterThanOrEqual(0);
      if (t.method.startsWith("obs-")) expect(t.ageMin, slug).toBeLessThanOrEqual(60);
      else expect(t.flags, slug).toContain("modelled");
    }
  });

  it("a clock that jumps backwards after a good snapshot does not make the old one look fresh", async () => {
    const m = make();
    await m.svc.get("berlin");
    m.at(T0 - 3 * 3_600_000);
    const r = await m.svc.get("berlin");
    if (r.status === "ok") expect(r.cache.state).toBe("miss");
    else expect(r.status).toBe("no-live-data");
  });
});
