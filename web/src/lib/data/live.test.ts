// @vitest-environment node
// Live smoke test (network), skipped unless WW_LIVE=1. Keyed sources are skipped when their key is missing from web/.env.local.
//   cd web && WW_LIVE=1 npx vitest run src/lib/data/live.test.ts
import { describe, expect, it } from "vitest";
import { cityQuery } from "./cityQuery";
import { SOURCES } from "./registry/sources";
import { createCitySnapshotService } from "./snapshot/service";
import { validateSnapshot } from "./snapshot/validate";

const live = !!process.env.WW_LIVE;

describe.skipIf(!live)("live: anchor cities from the real services", () => {
  const env: Record<string, string | undefined> = {};
  for (const n of new Set(SOURCES.flatMap((s) => s.envVars))) env[n] = process.env[n];
  env.WW_NEA_MIN_GAP_MS = process.env.WW_NEA_MIN_GAP_MS;

  it.each(["singapore", "berlin", "new-york-city", "mumbai"])("%s", async (slug) => {
    const svc = createCitySnapshotService({ fetch: (...a) => globalThis.fetch(...a), env, city: (s) => cityQuery(s) });
    const r = await svc.get(slug);
    if (r.status !== "ok") console.log(slug, r.status, "reason" in r ? r.reason : "", JSON.stringify("provenance" in r ? r.provenance.map((p) => [p.id, p.ok, p.note]) : []));
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    expect(validateSnapshot(r.snapshot).ok).toBe(true);
    expect(r.snapshot.now.temp.n).toBeGreaterThanOrEqual(1);
    const failed = r.snapshot.provenance.filter((p) => !p.ok && !(p.note ?? "").startsWith("skipped:"));
    console.log(`${slug}: ${r.snapshot.now.tempC} C n=${r.snapshot.now.temp.n} ${r.snapshot.now.temp.method} aq=${r.snapshot.aq.kind} failed=[${failed.map((p) => `${p.id}:${p.note}`).join(", ")}]`);
    expect(failed.filter((p) => ["open-meteo-forecast", "open-meteo-aq"].includes(p.id))).toEqual([]);
  }, 120_000);
});
