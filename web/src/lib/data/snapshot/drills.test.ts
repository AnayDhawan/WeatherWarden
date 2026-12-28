// @vitest-environment node
// P9-06 failure drills: kill each source in turn, then all, over the recorded anchor replays. No fake number ever.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadCity } from "../../ww/config";
import { loadCityData, replayService } from "../../ww/snapshots";
import { cityQuery } from "../cityQuery";
import { ADAPTERS } from "../sources";
import { adapterIdsFor } from "../sources/stations";
import { FIXTURE_DIR, replayFetch, testContext, type Route } from "../sources/testing";
import { redactUrl } from "../sources/util";
import { createCitySnapshotService } from "./service";
import { validateSnapshot } from "./validate";

const RECORDED_AT: string = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso;
const ANCHORS = ["singapore", "berlin", "new-york-city", "mumbai"] as const;
const KEYS: Record<string, Record<string, string>> = {
  "new-york-city": { AIRNOW_API_KEY: "TEST_KEY_NOT_REAL_airnow" },
  mumbai: { OPENAQ_API_KEY: "TEST_KEY_NOT_REAL_openaq", DATA_GOV_IN_API_KEY: "TEST_KEY_NOT_REAL_gov" },
};
const FAST = { WW_NEA_MIN_GAP_MS: "0" };

const SYNTH: Record<string, Route[]> = {
  "new-york-city": [{ match: /airnowapi\.org\/aq\/data/, file: "synthetic/airnow-new-york-city.json" }],
  mumbai: [
    { match: /api\.openaq\.org\/v3\/locations\?/, file: "synthetic/openaq-locations-mumbai.json" },
    { match: /api\.openaq\.org\/v3\/locations\/1001\/latest/, file: "synthetic/openaq-latest-1001.json" },
    { match: /api\.openaq\.org\/v3\/locations\/1002\/latest/, file: "synthetic/openaq-latest-1002.json" },
    { match: /api\.data\.gov\.in\/resource/, file: "synthetic/cpcb-mumbai.json" },
  ],
};

const down = (async () => new Response("down", { status: 503 })) as typeof fetch;

const endpoint = (u: string) => {
  const x = new URL(u);
  return `${x.origin}${x.pathname}`;
};

const envFor = (slug: string) => ({ ...FAST, ...(KEYS[slug] ?? {}) });

function service(slug: string, fetchImpl: typeof fetch, now: () => Date, freshMs?: number, staleMs?: number) {
  return createCitySnapshotService({
    fetch: fetchImpl,
    now,
    env: envFor(slug),
    city: (s) => (ANCHORS.includes(s as never) ? cityQuery(s) : null),
    freshMs,
    staleMs,
  });
}

async function urlsUsedBy(slug: string, id: string): Promise<string[]> {
  const replay = replayFetch(SYNTH[slug] ?? []);
  await ADAPTERS[id].adapter.fetch(cityQuery(slug), testContext(replay.fetch, RECORDED_AT, envFor(slug)));
  return replay.calls;
}

describe.each(ANCHORS)("%s: kill each source in turn", (slug) => {
  const ids = adapterIdsFor(slug).filter((id) => ADAPTERS[id]);

  it("every source that answers is a real drill (at least the forecast and AQ)", async () => {
    const live: string[] = [];
    for (const id of ids) if ((await urlsUsedBy(slug, id)).length > 0) live.push(id);
    expect(live).toContain("open-meteo-forecast");
    expect(live).toContain("open-meteo-aq");
  });

  it.each(ids)("%s down: valid snapshot or no live data, never an invented number", async (id) => {
    const killed = new Set(await urlsUsedBy(slug, id));
    if (killed.size === 0) return; // skipped source (no key): nothing to kill
    const endpoints = new Set([...killed].map((u) => endpoint(u)));
    const replay = replayFetch(SYNTH[slug] ?? []);
    const f = (async (u: RequestInfo | URL, i?: RequestInit) => {
      const raw = typeof u === "string" ? u : u instanceof URL ? u.toString() : u.url;
      if (endpoints.has(endpoint(redactUrl(raw)))) return new Response("down", { status: 503 });
      return replay.fetch(u, i);
    }) as typeof fetch;
    const svc = service(slug, f, () => new Date(RECORDED_AT));
    const r = await svc.get(slug);
    if (r.status === "unknown-city") throw new Error("unexpected unknown city");
    const prov = r.status === "ok" ? r.snapshot.provenance : r.provenance;
    const killedProv = prov.find((p) => p.id === id);
    if (killedProv) expect(killedProv.ok).toBe(false);
    if (r.status === "no-live-data") {
      expect(r.reason.length).toBeGreaterThan(0);
      expect(JSON.stringify(r)).not.toMatch(/"tempC"|"aq":\{/);
      return;
    }
    expect(validateSnapshot(r.snapshot).ok).toBe(true);
    expect(r.snapshot.generatedAt).toBe(RECORDED_AT);
    expect(r.snapshot.provenance.some((p) => p.id === id && !p.ok)).toBe(true);
    expect(replay.misses).toEqual([]);
  });
});

describe.each(ANCHORS)("%s: all sources down", (slug) => {
  it("says no live data and returns no snapshot at all", async () => {
    const svc = service(slug, down, () => new Date(RECORDED_AT));
    const r = await svc.get(slug);
    expect(r.status).toBe("no-live-data");
    if (r.status !== "no-live-data") return;
    expect("snapshot" in r).toBe(false);
    expect(r.reason.length).toBeGreaterThan(0);
    expect(r.provenance.length).toBeGreaterThan(0);
    expect(r.provenance.every((p) => !p.ok)).toBe(true);
    expect(JSON.stringify(r)).not.toMatch(/"tempC"|"windKmh"|"aq":\{|"usAqi"|"pm25"/);
    const page = await loadCityData(slug, replayService(() => down));
    expect(page.status).toBe("no-live-data");
  });
});

describe("stale, then no live data", () => {
  it.each(ANCHORS)("%s serves the last good snapshot while stale, then stops", async (slug) => {
    const clock = { t: Date.parse(RECORDED_AT) };
    let broken = false;
    const replay = replayFetch(SYNTH[slug] ?? []);
    const f = (async (u: RequestInfo | URL, i?: RequestInit) => (broken ? new Response("down", { status: 503 }) : replay.fetch(u, i))) as typeof fetch;
    const svc = service(slug, f, () => new Date(clock.t), 10 * 60_000, 60 * 60_000);
    const first = await svc.get(slug);
    if (first.status !== "ok") throw new Error("expected ok");
    broken = true;
    clock.t += 30 * 60_000;
    const stale = await svc.get(slug);
    if (stale.status !== "ok") throw new Error("expected stale snapshot");
    expect(stale.cache.state).toBe("stale");
    expect(JSON.stringify(stale.snapshot)).toBe(JSON.stringify(first.snapshot));
    await svc.cache.idle();
    clock.t += 31 * 60_000;
    const gone = await svc.get(slug);
    expect(gone.status).toBe("no-live-data");
    if (gone.status === "no-live-data") expect("snapshot" in gone).toBe(false);
  });
});

describe("city cover", () => {
  it("all 16 cities have a page fallback that never throws", async () => {
    const dir = path.join(process.cwd(), "..", "config", "cities");
    const slugs = fs.readdirSync(dir).filter((f) => f.endsWith(".yaml")).map((f) => f.replace(/\.yaml$/, ""));
    expect(slugs.length).toBe(16);
    for (const slug of slugs) {
      expect(loadCity(slug)).toBeTruthy();
      const page = await loadCityData(slug, replayService(() => down));
      expect(page.status).toBe("no-live-data");
    }
  });
});
