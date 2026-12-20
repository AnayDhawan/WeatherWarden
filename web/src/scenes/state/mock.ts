// Mock CitySnapshots for previews, tests and contact sheets. Labelled "preview" wherever shown, never served as live data.
// Values are art inputs, not measurements.
import type { CitySnapshot } from "../../lib/data/types.ts";
import { wmoToCondition } from "../../lib/data/wmo.ts";

export type PreviewState =
  | "clear"
  | "cloud"
  | "overcast"
  | "rain-light"
  | "rain-heavy"
  | "snow-light"
  | "snow-heavy"
  | "sleet"
  | "wind"
  | "fog"
  | "thunder"
  | "smog"
  | "heat";

export const PREVIEW_STATES: readonly PreviewState[] = ["clear", "cloud", "overcast", "rain-light", "rain-heavy", "snow-light", "snow-heavy", "sleet", "wind", "fog", "thunder", "smog", "heat"];

/** The 12 states of the 24-frame matrix (day and night each). Sleet is previewable but not in the matrix. */
export const MATRIX_STATES: readonly PreviewState[] = ["clear", "cloud", "overcast", "rain-light", "rain-heavy", "snow-light", "snow-heavy", "wind", "fog", "thunder", "smog", "heat"];

const CODE: Record<PreviewState, number> = {
  clear: 0,
  cloud: 2,
  overcast: 3,
  "rain-light": 61,
  "rain-heavy": 65,
  "snow-light": 71,
  "snow-heavy": 75,
  sleet: 67,
  wind: 1,
  fog: 45,
  thunder: 95,
  smog: 0,
  heat: 0,
};

export type MockOpts = {
  state?: PreviewState;
  /** Explicit WMO code, wins over state. */
  code?: number;
  windKmh?: number;
  windDirDeg?: number;
  isDay?: boolean;
  /** Wall-clock ms the snapshot is "as of". */
  nowMs?: number;
  tz?: string;
  city?: string;
  usAqi?: number;
  wbgtSunC?: number;
};

const HOUR = 3_600_000;

export function mockSnapshot(o: MockOpts = {}): CitySnapshot {
  const state = o.state ?? "clear";
  const code = o.code ?? CODE[state];
  const nowMs = o.nowMs ?? Date.UTC(2026, 6, 15, 6, 0, 0);
  const isDay = o.isDay ?? true;
  const windKmh = o.windKmh ?? (state === "wind" ? 48 : state === "thunder" ? 35 : state === "rain-heavy" ? 22 : state === "snow-heavy" ? 18 : 6);
  const sunrise = isDay ? nowMs - 6 * HOUR : nowMs + 6 * HOUR;
  const sunset = isDay ? nowMs + 6 * HOUR : nowMs - 6 * HOUR;
  const usAqi = o.usAqi ?? (state === "smog" ? 190 : undefined);
  const wbgt = o.wbgtSunC ?? (state === "heat" ? 33.5 : undefined);
  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    schema: 1,
    city: o.city ?? "preview",
    asOf: iso(nowMs),
    generatedAt: iso(nowMs),
    tz: o.tz ?? "UTC",
    now: {
      tempC: state === "snow-light" || state === "snow-heavy" ? -2 : 24,
      windKmh,
      windDirDeg: o.windDirDeg ?? 270,
      code,
      isDay,
      sunrise: iso(sunrise),
      sunset: iso(sunset),
      condition: wmoToCondition(code),
      temp: { n: 1, spreadC: 0, ageMin: 0, method: "mock", flags: ["mock"] },
    },
    hourly: [],
    daily: [],
    aq: { stationsUsed: 0, ageMin: 0, kind: usAqi === undefined ? "none" : "modelled", ...(usAqi === undefined ? {} : { usAqi: { value: usAqi, band: "mock", pollutant: "pm25", method: "mock" } }) },
    ...(wbgt === undefined ? {} : { wbgt: { sunC: wbgt, shadeC: wbgt - 3, band: "mock", method: "mock", kind: "estimated" as const } }),
    provenance: [],
  };
}
