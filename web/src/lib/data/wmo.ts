// WMO weather codes as emitted by Open-Meteo and the single code -> SceneCondition mapping. Checked against https://open-meteo.com/en/docs on 2026-11-26.
// Codes 96 and 99 only come from models with an explicit hail forecast (DWD ICON, UKMO); other models report 95 and 97.
import type { SceneCondition } from "./types";

export const WMO_DESCRIPTION: Readonly<Record<number, string>> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snowfall",
  73: "Moderate snowfall",
  75: "Heavy snowfall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  97: "Heavy thunderstorm",
  99: "Thunderstorm with heavy hail",
};

type Row = Pick<SceneCondition, "sky" | "precip" | "intensity" | "fog" | "storm">;
const dry = (sky: SceneCondition["sky"]): Row => ({ sky, precip: "none", intensity: 0, fog: false, storm: false });
const wet = (precip: SceneCondition["precip"], intensity: SceneCondition["intensity"], storm = false): Row => ({
  sky: "overcast",
  precip,
  intensity,
  fog: false,
  storm,
});

const TABLE: Readonly<Record<number, Row>> = {
  0: dry("clear"),
  1: dry("clear"),
  2: dry("partly"),
  3: dry("overcast"),
  45: { ...dry("overcast"), fog: true },
  48: { ...dry("overcast"), fog: true },
  51: wet("rain", 1),
  53: wet("rain", 1),
  55: wet("rain", 2),
  56: wet("sleet", 1),
  57: wet("sleet", 2),
  61: wet("rain", 1),
  63: wet("rain", 2),
  65: wet("rain", 3),
  66: wet("sleet", 2),
  67: wet("sleet", 3),
  71: wet("snow", 1),
  73: wet("snow", 2),
  75: wet("snow", 3),
  77: wet("snow", 1),
  80: wet("rain", 1),
  81: wet("rain", 2),
  82: wet("rain", 3),
  85: wet("snow", 2),
  86: wet("snow", 3),
  95: wet("rain", 2, true),
  96: wet("rain", 3, true),
  97: wet("rain", 3, true),
  99: wet("rain", 3, true),
};

export const WMO_CODES: readonly number[] = Object.keys(TABLE).map(Number);

/** Code to scene condition. Unknown code: overcast, flagged `unknown-code` (never throws). Returns a fresh object. */
export function wmoToCondition(code: number): SceneCondition {
  const row = TABLE[code];
  if (!row) return { ...dry("overcast"), flags: ["unknown-code"] };
  return { ...row, flags: [] };
}
