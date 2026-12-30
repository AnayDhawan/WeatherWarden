// The hourly job: build every city, store it, and say which pages changed. Server only.
import type { CitySnapshot } from "../types";
import type { StoredCity } from "./store";

export type JobDeps = {
  cities: string[];
  build: (slug: string) => Promise<{ status: "ok"; snapshot: CitySnapshot; aqBySource: Record<string, CitySnapshot["aq"]> } | { status: "no-live-data"; reason: string }>;
  read: (slug: string) => Promise<StoredCity | null>;
  write: (slug: string, city: StoredCity) => Promise<void>;
  now?: () => Date;
  parallel?: number;
  /** One city may take this long to build. Past it the city is reported as degraded and its last stored snapshot stays. Default 35 s. */
  cityTimeoutMs?: number;
  /** No new city is started after this much total time, so the function answers before its 60 s limit. Default 45 s. */
  deadlineMs?: number;
};

export type JobResult = { built: string[]; changed: string[]; degraded: { city: string; reason: string }[]; failed: { city: string; reason: string }[] };

// Times and ages move on every run, so they do not count as a change.
const MOVING = new Set(["asOf", "generatedAt", "fetchedAt", "ageMin", "note"]);

export function dataOf(s: CitySnapshot): string {
  return JSON.stringify(s, (key, value) => (MOVING.has(key) ? undefined : value));
}

const TIMED_OUT = Symbol("timed out");

/** The promise's value, or TIMED_OUT once `ms` have passed. The late result of a timed-out promise is dropped. */
async function within<T>(p: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  try {
    return await Promise.race([p, limit]);
  } finally {
    clearTimeout(timer);
  }
}

export async function runSnapshotJob(deps: JobDeps): Promise<JobResult> {
  const result: JobResult = { built: [], changed: [], degraded: [], failed: [] };
  const queue = [...deps.cities];
  const cityTimeoutMs = deps.cityTimeoutMs ?? 35_000;
  const startedAt = Date.now();
  const deadlineAt = startedAt + (deps.deadlineMs ?? 45_000);

  async function worker() {
    for (let slug = queue.shift(); slug; slug = queue.shift()) {
      if (Date.now() >= deadlineAt) {
        result.degraded.push({ city: slug, reason: "not started before the time limit" });
        continue;
      }
      try {
        const left = Math.max(1, Math.min(cityTimeoutMs, deadlineAt - Date.now()));
        const data = await within(deps.build(slug), left);
        if (data === TIMED_OUT) {
          result.degraded.push({ city: slug, reason: `build took longer than ${Math.round(left / 1000)} s` });
          continue;
        }
        if (data.status !== "ok") {
          result.degraded.push({ city: slug, reason: data.reason });
          continue;
        }
        const before = await deps.read(slug);
        const storedAt = (deps.now?.() ?? new Date()).toISOString();
        await deps.write(slug, { snapshot: data.snapshot, aqBySource: data.aqBySource, storedAt });
        result.built.push(slug);
        if (!before || dataOf(before.snapshot) !== dataOf(data.snapshot)) result.changed.push(slug);
      } catch (e) {
        result.failed.push({ city: slug, reason: e instanceof Error ? e.message : "unknown error" });
      }
    }
  }

  // Eight at a time: 16 cities at four a time ran past the 60 s function limit on 2026-12-30 (504) and left every page without a fresh snapshot.
  await Promise.all(Array.from({ length: deps.parallel ?? 8 }, worker));
  return result;
}
