// The real recorded values the home page mocks show, read from the same snapshot service the city pages use. Server only.
// Nothing a mock prints is typed in by hand: a temperature, an air quality value, a source name and a date all come from a snapshot,
// and a city without a usable snapshot gives null (the mock then drops the number instead of inventing one).
import { getSource } from "@/lib/data/registry/sources";
import type { CitySnapshot } from "@/lib/data/types";
import { resolveUnits, showTemp } from "@/lib/settings/units";
import { freshness, tempKind, usAqiLevel } from "@/lib/ww/cityView";
import { loadCity, type City } from "@/lib/ww/config";
import { loadCityData, type CityData } from "@/lib/ww/snapshots";
import type { AqiLevel } from "../kit/RiskBadge";
import { formatDataDate, type HonestState } from "../kit/states";

export type Live = { city: City; snapshot: CitySnapshot; clock: string; replay: boolean };

// The recording never changes, so each city is read once per process.
const memo = new Map<string, Promise<CityData>>();
function read(slug: string): Promise<CityData> {
  let p = memo.get(slug);
  if (!p) memo.set(slug, (p = loadCityData(slug)));
  return p;
}

/** A city's recorded snapshot, or null when it has none or it is past the stale limit (the pages then show "no live data"). */
export async function liveCity(slug: string): Promise<Live | null> {
  const city = loadCity(slug);
  if (!city) return null;
  const d = await read(slug);
  if (d.status !== "ok" || freshness(d.snapshot, d.clock).state === "no-live-data") return null;
  return { city, snapshot: d.snapshot, clock: d.clock, replay: d.replay };
}

/** A temperature in the city's own units, rounded the way the city page rounds it. */
export function inCityUnits(live: Live, celsius: number): { value: number; unit: string } {
  return showTemp(celsius, resolveUnits("city", live.city.default_units));
}

/** The "now" temperature: its shown value, whether a station or a model gave it, and its data date. */
export function nowTemp(live: Live) {
  const s = live.snapshot;
  return { ...inCityUnits(live, s.now.tempC), state: tempKind(s) as HonestState, date: s.asOf };
}

/** The US AQI: value, badge level, whether stations or a model gave it, and the date of the newest reading. Null when the city has none. */
export function aqiNow(live: Live): { value: number; level: AqiLevel; state: HonestState; date: string } | null {
  const aq = live.snapshot.aq;
  if (!aq.usAqi) return null;
  const level = usAqiLevel(aq.usAqi.band);
  if (!level) return null;
  return {
    value: aq.usAqi.value,
    level,
    state: aq.kind === "observed" ? "observed" : "modelled",
    date: new Date(Date.parse(live.snapshot.generatedAt) - aq.ageMin * 60_000).toISOString(),
  };
}

/** The provider behind a part of the snapshot: the first source that answered with this role, as the registry names it (the long note in brackets dropped). */
export function sourceFor(live: Live, role: "temp-obs" | "temp-model" | "aq-obs" | "aq-model"): string | null {
  const p = live.snapshot.provenance.find((x) => x.ok && x.role.split("+").includes(role));
  return p ? getSource(p.id).name.replace(/\s*\(.*$/, "") : null;
}

/** "recorded 2026-11-26 14:15 UTC, replayed": the one provenance line that says the page reads a recording. Null when the page is live. */
export function recordedLine(live: Live): string | null {
  return live.replay ? `recorded ${formatDataDate(live.snapshot.generatedAt)}, replayed` : null;
}
