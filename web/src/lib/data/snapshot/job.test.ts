// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadCityData, replayService } from "../../ww/snapshots";
import { createGuard } from "../cache/guard";
import { cityQuery } from "../cityQuery";
import { replayFetch } from "../sources/testing";
import { runSnapshotJob, type JobDeps } from "./job";
import { createCitySnapshotService } from "./service";
import type { StoredCity } from "./store";

function memory() {
  const saved = new Map<string, StoredCity>();
  return { saved, read: async (s: string) => saved.get(s) ?? null, write: async (s: string, c: StoredCity) => void saved.set(s, c) };
}

const build: JobDeps["build"] = (slug) => loadCityData(slug, replayService());

describe("snapshot job", () => {
  it("stores a city, and reports it as changed only when the numbers move", async () => {
    const store = memory();
    const first = await runSnapshotJob({ cities: ["berlin"], build, ...store });
    expect(first).toEqual({ built: ["berlin"], changed: ["berlin"], degraded: [], failed: [] });
    const second = await runSnapshotJob({ cities: ["berlin"], build, ...store });
    expect(second).toEqual({ built: ["berlin"], changed: [], degraded: [], failed: [] });
  });

  it("reports a city that cannot be built and goes on with the rest", async () => {
    const store = memory();
    const r = await runSnapshotJob({ cities: ["stockholm", "berlin"], build, ...store, parallel: 1 });
    expect(r.built).toEqual(["berlin"]);
    expect(r.degraded.map((f) => f.city)).toEqual(["stockholm"]);
    expect(r.failed).toEqual([]);
  });

  it("counts a city whose build throws as failed, not degraded", async () => {
    const r = await runSnapshotJob({ cities: ["berlin"], build: async () => Promise.reject(new Error("boom")), ...memory() });
    expect(r.degraded).toEqual([]);
    expect(r.failed).toEqual([{ city: "berlin", reason: "boom" }]);
  });

  it("gives up on one slow city, keeps the others, and reports it as degraded", async () => {
    const store = memory();
    const slow: JobDeps["build"] = (slug) => (slug === "london" ? new Promise(() => {}) : build(slug));
    const r = await runSnapshotJob({ cities: ["london", "berlin"], build: slow, ...store, cityTimeoutMs: 30 });
    expect(r.built).toEqual(["berlin"]);
    expect(r.degraded.map((d) => d.city)).toEqual(["london"]);
    expect(r.degraded[0].reason).toMatch(/longer than/);
    expect(r.failed).toEqual([]);
    expect(store.saved.has("london")).toBe(false);
  });

  it("starts no new city once the overall deadline has passed", async () => {
    const store = memory();
    const r = await runSnapshotJob({ cities: ["berlin", "singapore"], build, ...store, parallel: 1, deadlineMs: 0 });
    expect(r.built).toEqual([]);
    expect(r.degraded.map((d) => d.city)).toEqual(["berlin", "singapore"]);
    expect(r.degraded[0].reason).toMatch(/time limit/);
  });

  it("does not call a source once the budget guard says no", async () => {
    const replay = replayFetch();
    const none = { perDay: 0 };
    const guard = createGuard({ budgets: { "open-meteo": none, "open-meteo-forecast": none, "open-meteo-aq": none } });
    const service = createCitySnapshotService({ fetch: replay.fetch, env: {}, guard, city: (s) => cityQuery(s) });
    await runSnapshotJob({ cities: ["berlin"], build: (slug) => loadCityData(slug, service), ...memory() });
    expect(replay.calls.filter((u) => u.includes("open-meteo"))).toEqual([]);
  });
});
