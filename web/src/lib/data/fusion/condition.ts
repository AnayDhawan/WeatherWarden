// The one place the weather condition is decided. Order: model code (unless cross-field QC rejects it), then station precipitation wins,
// then a guard downgrades snow or freezing precip to overcast (flag `impossible-weather-downgraded`) when snow is not live or air is above 5 C.
// Rain bands from observed rate (AMS Glossary): light < 2.5 mm/h, moderate 2.5-7.6, heavy > 7.6. The same bands are used for snow.
import { crossFieldCheck } from "../qc/temp";
import type { SceneCondition } from "../types";
import { wmoToCondition } from "../wmo";

export type ConditionInput = {
  tempC: number;
  /** WMO code from the model (or observation). */
  code: number;
  /** Station-observed precipitation rate, mm/h. Omit when there is no station observation. */
  precipMmH?: number;
  cloudCoverPct?: number;
  /** City config: can snow ever be live here? False for Singapore, Mumbai, Bengaluru, Dubai, Nairobi, Rio de Janeiro. */
  snowLive: boolean;
};

export type ConditionOptions = { log?: (message: string) => void };

export function rainIntensityFromRate(mmPerH: number): 0 | 1 | 2 | 3 {
  if (!(mmPerH > 0)) return 0;
  if (mmPerH < 2.5) return 1;
  if (mmPerH <= 7.6) return 2;
  return 3;
}

function skyFromCloud(pct: number | undefined): SceneCondition["sky"] {
  if (pct === undefined || !Number.isFinite(pct)) return "overcast";
  if (pct < 20) return "clear";
  if (pct < 60) return "partly";
  if (pct < 90) return "cloudy";
  return "overcast";
}

const DRY_OVERCAST = (flags: string[]): SceneCondition => ({
  sky: "overcast",
  precip: "none",
  intensity: 0,
  fog: false,
  storm: false,
  flags,
});

export function deriveCondition(input: ConditionInput, opts: ConditionOptions = {}): SceneCondition {
  const log = opts.log ?? ((m: string) => console.warn(`[condition] ${m}`));
  const cross = crossFieldCheck({
    tempC: input.tempC,
    code: input.code,
    cloudCoverPct: input.cloudCoverPct,
    precipMmH: input.precipMmH,
  });
  const flags = [...cross.flags];

  // 1. model condition, unless cross-field sanity threw the code out
  let cond: SceneCondition;
  if (cross.ignoreCode) {
    cond = { ...DRY_OVERCAST([]), sky: skyFromCloud(input.cloudCoverPct) };
    if (cross.flags.includes("qc:snow-warm")) {
      log(`impossible weather downgraded: snow code ${input.code} at ${input.tempC} C`);
      flags.push("impossible-weather-downgraded");
    }
  } else {
    cond = wmoToCondition(input.code);
    flags.push(...cond.flags);
  }

  // 2. station precipitation wins
  const rate = input.precipMmH !== undefined && !cross.ignorePrecip ? input.precipMmH : undefined;
  if (rate !== undefined) {
    if (rate > 0) {
      const modelKind = cond.precip !== "none" ? cond.precip : undefined;
      const kind = modelKind ?? (input.tempC <= 0 && input.snowLive ? "snow" : "rain");
      const intensity = rainIntensityFromRate(rate);
      if (cond.precip === "none") flags.push("obs-overrides-model-precip");
      cond = { ...cond, sky: "overcast", precip: kind, intensity };
    } else if (cond.precip !== "none" || cond.storm) {
      cond = { ...cond, precip: "none", intensity: 0, storm: false };
      flags.push("obs-overrides-model-precip");
    }
  }

  // 3. impossible-weather guard
  const frozen = cond.precip === "snow" || cond.precip === "sleet";
  if (frozen && (!input.snowLive || input.tempC > 5)) {
    log(`impossible weather downgraded: ${cond.precip} at ${input.tempC} C (snowLive=${input.snowLive}), code ${input.code}`);
    cond = { ...DRY_OVERCAST([]), fog: cond.fog };
    flags.push("impossible-weather-downgraded");
  }

  return { ...cond, flags: [...new Set(flags)] };
}
