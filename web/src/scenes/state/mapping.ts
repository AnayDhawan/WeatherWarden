// Live weather to scene. The scene reads only a CitySnapshot and makes no data call. Here: wind bands, target effect parameters, and the icon and
// one-line text that must agree with them. The WMO to condition table lives in lib/data/wmo.ts.
import type { CitySnapshot, SceneCondition } from "../../lib/data/types.ts";
import { WMO_DESCRIPTION, wmoToCondition } from "../../lib/data/wmo.ts";
import { smoothstep } from "../engine/prng.ts";
import type { Fx, SceneConfig } from "../engine/types.ts";

export const DEFAULT_WIND = { breeze: 10, windy: 25, gale: 40 } as const;
/** US AQI at which smog shows [PROPOSED]. */
export const SMOG_AQI = 151;
/** WBGT in the sun (deg C) at which heat shimmer starts and is full [PROPOSED]. */
export const HEAT_WBGT = { from: 28, full: 33 } as const;

export type WindBand = 0 | 1 | 2 | 3;
export const WIND_BAND_NAMES = ["calm", "breeze", "windy", "gale"] as const;

/** Calm < 10, breeze 10-25, windy 25-40, gale > 40 km/h unless the city overrides (P6-03). */
export function windBand(kmh: number, wind: { breeze: number; windy: number; gale: number } = DEFAULT_WIND): WindBand {
  if (kmh >= wind.gale) return 3;
  if (kmh >= wind.windy) return 2;
  if (kmh >= wind.breeze) return 1;
  return 0;
}

export type Effective = {
  condition: SceneCondition;
  windBand: WindBand;
  smog: boolean;
  heat: boolean;
  /** Notes the scene adds (shown in tests, never hidden). */
  flags: string[];
};

/** Condition shown. Snow in a city where snow is a data error (snowLive false) shows as overcast with a flag; preview allows anything. */
export function effective(s: CitySnapshot, cfg: Pick<SceneConfig, "weatherBias" | "wind">, preview = false): Effective {
  const c: SceneCondition = { ...s.now.condition, flags: [...s.now.condition.flags] };
  const flags: string[] = [];
  if (!preview && !cfg.weatherBias.snowLive && c.precip === "snow") {
    c.precip = "none";
    c.intensity = 0;
    c.sky = "overcast";
    c.flags.push("impossible-weather-downgraded");
    flags.push("snow-not-live-here");
  }
  const smog = typeof s.aq.usAqi?.value === "number" && s.aq.usAqi.value >= SMOG_AQI && s.aq.kind !== "none";
  const heat = typeof s.wbgt?.sunC === "number" && s.wbgt.sunC >= HEAT_WBGT.from;
  return { condition: c, windBand: windBand(s.now.windKmh, cfg.wind), smog, heat, flags };
}

/** Discrete key for hysteresis. A change of key is a change of what the scene shows. */
export function stateKey(e: Effective): string {
  const c = e.condition;
  return `${c.sky}|${c.precip}|${c.intensity}|${c.fog ? 1 : 0}|${c.storm ? 1 : 0}|${e.windBand}|${e.smog ? 1 : 0}|${e.heat ? 1 : 0}`;
}

/** Severe states skip hysteresis and switch at once (P6-04). */
export const isSevere = (e: Effective) => e.condition.storm || e.condition.intensity === 3;

const SKY = { clear: [0.15, 0], partly: [0.55, 0], cloudy: [0.8, 0.2], overcast: [1, 0.7] } as const;

/** Write the target effect parameters for a snapshot into `out`. No allocation. */
export function targetFx(s: CitySnapshot, cfg: Pick<SceneConfig, "weatherBias" | "wind">, e: Effective, out: Fx): Fx {
  const c = e.condition;
  const [cov, blanket] = SKY[c.sky];
  out.cov = cov;
  out.blanket = blanket;
  const style = cfg.weatherBias.rainStyle === "monsoon" ? 1.2 : cfg.weatherBias.rainStyle === "drizzle" ? 0.75 : 1;
  out.rain = 0;
  out.snow = 0;
  out.sleet = 0;
  if (c.precip === "rain") out.rain = Math.min(3, c.intensity * style);
  else if (c.precip === "snow") out.snow = c.intensity;
  else if (c.precip === "sleet") {
    out.rain = c.intensity * 0.6;
    out.snow = c.intensity * 0.6;
    out.sleet = 1;
  }
  if (c.precip !== "none") out.blanket = Math.max(out.blanket, 0.55 + 0.1 * c.intensity);
  if (c.precip !== "none") out.cov = 1;
  out.storm = c.storm ? 1 : 0;
  if (c.storm) out.blanket = 1;
  out.fog = c.fog ? 0.85 : Math.min(0.3, cfg.weatherBias.fogBase);
  if (c.fog) out.blanket = Math.max(out.blanket, 0.45);
  out.smog = e.smog ? smoothstep((s.aq.usAqi!.value - 120) / 100) * 0.7 + 0.3 : 0;
  out.heat = e.heat && s.wbgt ? smoothstep((s.wbgt.sunC - HEAT_WBGT.from) / (HEAT_WBGT.full - HEAT_WBGT.from)) : 0;
  out.windKmh = s.now.windKmh;
  out.windDirDeg = s.now.windDirDeg;
  out.windBand = e.windBand;
  return out;
}

export type SceneKind = "clear" | "partly" | "overcast" | "fog" | "drizzle" | "rain" | "heavy-rain" | "snow" | "sleet" | "thunderstorm";

/** What the scene is showing, in one word. The icon and the text come from this plus the extras. */
export function sceneKind(c: SceneCondition): SceneKind {
  if (c.storm) return "thunderstorm";
  if (c.precip === "snow") return "snow";
  if (c.precip === "sleet") return "sleet";
  if (c.precip === "rain") return c.intensity >= 3 ? "heavy-rain" : c.intensity === 1 ? "drizzle" : "rain";
  if (c.fog) return "fog";
  if (c.sky === "overcast" || c.sky === "cloudy") return "overcast";
  if (c.sky === "partly") return "partly";
  return "clear";
}

const KIND_TEXT: Record<SceneKind, string> = {
  clear: "Clear",
  partly: "Partly cloudy",
  overcast: "Overcast",
  fog: "Fog",
  drizzle: "Light rain",
  rain: "Rain",
  "heavy-rain": "Heavy rain",
  snow: "Snow",
  sleet: "Sleet",
  thunderstorm: "Thunderstorm",
};

/** Icon file stem in brand/product/weather-icons for a kind. */
export function iconFor(kind: SceneKind, isDay: boolean): string {
  switch (kind) {
    case "clear":
      return isDay ? "clear-day" : "clear-night";
    case "partly":
      return isDay ? "partly-cloudy-day" : "partly-cloudy-night";
    case "overcast":
      return "overcast";
    case "fog":
      return "fog";
    case "drizzle":
      return "drizzle";
    case "rain":
      return "rain";
    case "heavy-rain":
      return "heavy-rain";
    case "snow":
      return "snow";
    case "sleet":
      return "sleet";
    case "thunderstorm":
      return "thunderstorm";
  }
}

export type Described = { kind: SceneKind; icon: string; text: string };

/** Icon and one line of text from the same effective condition the scene uses, so they cannot disagree. */
export function describeScene(s: CitySnapshot, cfg: Pick<SceneConfig, "weatherBias" | "wind">, preview = false): Described {
  const e = effective(s, cfg, preview);
  const kind = sceneKind(e.condition);
  const downgraded = e.condition.flags.length > 0;
  const wmo = WMO_DESCRIPTION[s.now.code];
  const base = !downgraded && wmo && sceneKind(wmoToCondition(s.now.code)) === kind ? wmo : KIND_TEXT[kind];
  const extras: string[] = [];
  if (e.windBand >= 2) extras.push(e.windBand === 3 ? "gale" : "windy");
  if (e.smog) extras.push("hazy air");
  if (e.heat) extras.push("heat");
  return { kind, icon: iconFor(kind, s.now.isDay), text: extras.length ? `${base}, ${extras.join(", ")}` : base };
}
