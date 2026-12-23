/** Hand-written CitySnapshot validator. Checks shape, ranges and enums, not whether a number is believable (QC does that). */
import type { CitySnapshot } from "../types";

export type ValidationResult = { ok: true; value: CitySnapshot } | { ok: false; errors: string[] };

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const fin = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);

export function validateSnapshot(input: unknown): ValidationResult {
  const errors: string[] = [];
  const err = (path: string, msg: string) => errors.push(`${path}: ${msg}`);
  const num = (path: string, v: unknown, min: number, max: number, optional = false) => {
    if (v === undefined && optional) return;
    if (!fin(v)) return err(path, "must be a finite number");
    if (v < min || v > max) err(path, `must be within ${min}..${max}, got ${v}`);
  };
  const iso = (path: string, v: unknown) => {
    if (typeof v !== "string" || !ISO.test(v) || Number.isNaN(Date.parse(v))) err(path, "must be a UTC ISO timestamp");
  };
  const str = (path: string, v: unknown, optional = false) => {
    if (v === undefined && optional) return;
    if (typeof v !== "string" || v.length === 0) err(path, "must be a non-empty string");
  };

  if (!isObj(input)) return { ok: false, errors: ["snapshot: must be an object"] };
  const s = input;
  if (s.schema !== 1) err("schema", "must be 1");
  str("city", s.city);
  iso("asOf", s.asOf);
  iso("generatedAt", s.generatedAt);
  str("tz", s.tz);

  // now
  if (!isObj(s.now)) err("now", "must be an object");
  else {
    const n = s.now;
    num("now.tempC", n.tempC, -90, 60);
    num("now.feelsC", n.feelsC, -120, 90, true);
    num("now.rhPct", n.rhPct, 0, 100, true);
    num("now.windKmh", n.windKmh, 0, 500);
    num("now.gustKmh", n.gustKmh, 0, 500, true);
    num("now.windDirDeg", n.windDirDeg, 0, 360);
    num("now.precipMmH", n.precipMmH, 0, 500, true);
    if (!Number.isInteger(n.code)) err("now.code", "must be an integer WMO code");
    if (typeof n.isDay !== "boolean") err("now.isDay", "must be a boolean");
    iso("now.sunrise", n.sunrise);
    iso("now.sunset", n.sunset);
    const c = n.condition;
    if (!isObj(c)) err("now.condition", "must be an object");
    else {
      if (!["clear", "partly", "cloudy", "overcast"].includes(String(c.sky))) err("now.condition.sky", "invalid");
      if (!["none", "rain", "snow", "sleet"].includes(String(c.precip))) err("now.condition.precip", "invalid");
      if (![0, 1, 2, 3].includes(c.intensity as number)) err("now.condition.intensity", "must be 0..3");
      if (c.precip === "none" && c.intensity !== 0) err("now.condition.intensity", "must be 0 when precip is none");
      if (typeof c.fog !== "boolean") err("now.condition.fog", "must be a boolean");
      if (typeof c.storm !== "boolean") err("now.condition.storm", "must be a boolean");
      if (!Array.isArray(c.flags) || !c.flags.every((f) => typeof f === "string")) err("now.condition.flags", "must be string[]");
    }
    const t = n.temp;
    if (!isObj(t)) err("now.temp", "must be an object");
    else {
      num("now.temp.n", t.n, 0, 1000);
      num("now.temp.spreadC", t.spreadC, 0, 200);
      num("now.temp.ageMin", t.ageMin, 0, 100000);
      str("now.temp.method", t.method);
      if (!Array.isArray(t.flags) || !t.flags.every((f) => typeof f === "string")) err("now.temp.flags", "must be string[]");
      num("now.temp.nearestStationKm", t.nearestStationKm, 0, 20000, true);
    }
    if (n.basis !== undefined) {
      if (!isObj(n.basis)) err("now.basis", "must be an object");
      else
        for (const k of ["temp", "wind", "rh"]) {
          const v = (n.basis as Record<string, unknown>)[k];
          if (v === undefined && k === "rh") continue;
          if (v !== "observed" && v !== "modelled") err(`now.basis.${k}`, "must be observed or modelled");
        }
    }
  }

  // hourly, daily
  if (!Array.isArray(s.hourly)) err("hourly", "must be an array");
  else
    s.hourly.forEach((h, i) => {
      if (!isObj(h)) return err(`hourly[${i}]`, "must be an object");
      iso(`hourly[${i}].t`, h.t);
      num(`hourly[${i}].tempC`, h.tempC, -90, 60);
      if (!Number.isInteger(h.code)) err(`hourly[${i}].code`, "must be an integer");
      num(`hourly[${i}].precipProb`, h.precipProb, 0, 100, true);
      num(`hourly[${i}].windKmh`, h.windKmh, 0, 500);
      num(`hourly[${i}].tempLo`, h.tempLo, -90, 60, true);
      num(`hourly[${i}].tempHi`, h.tempHi, -90, 60, true);
    });
  if (!Array.isArray(s.daily)) err("daily", "must be an array");
  else
    s.daily.forEach((d, i) => {
      if (!isObj(d)) return err(`daily[${i}]`, "must be an object");
      if (typeof d.date !== "string" || !DATE.test(d.date)) err(`daily[${i}].date`, "must be YYYY-MM-DD");
      num(`daily[${i}].hiC`, d.hiC, -90, 60);
      num(`daily[${i}].loC`, d.loC, -90, 60);
      if (fin(d.hiC) && fin(d.loC) && d.loC > d.hiC) err(`daily[${i}]`, "loC must not exceed hiC");
      if (!Number.isInteger(d.code)) err(`daily[${i}].code`, "must be an integer");
    });

  // air quality
  if (!isObj(s.aq)) err("aq", "must be an object");
  else {
    const a = s.aq;
    for (const k of ["pm25", "pm10", "o3", "no2", "so2", "co"]) num(`aq.${k}`, a[k], 0, 100000, true);
    num("aq.stationsUsed", a.stationsUsed, 0, 10000);
    num("aq.nearestStationKm", a.nearestStationKm, 0, 20000, true);
    num("aq.ageMin", a.ageMin, 0, 1000000);
    if (!["observed", "modelled", "none"].includes(String(a.kind))) err("aq.kind", "must be observed, modelled or none");
    for (const k of ["usAqi", "local"] as const) {
      const x = a[k];
      if (x === undefined) continue;
      if (!isObj(x)) {
        err(`aq.${k}`, "must be an object");
        continue;
      }
      num(`aq.${k}.value`, x.value, 0, 1000);
      str(`aq.${k}.band`, x.band);
      str(`aq.${k}.method`, x.method);
    }
    if (isObj(a.usAqi)) str("aq.usAqi.pollutant", a.usAqi.pollutant);
    if (isObj(a.local)) str("aq.local.scale", a.local.scale);
    if (a.kind === "none" && (a.usAqi !== undefined || fin(a.pm25))) err("aq", "kind none must not carry values");
  }

  if (s.wbgt !== undefined) {
    if (!isObj(s.wbgt)) err("wbgt", "must be an object");
    else {
      num("wbgt.sunC", s.wbgt.sunC, -20, 60);
      num("wbgt.shadeC", s.wbgt.shadeC, -20, 60);
      str("wbgt.band", s.wbgt.band);
      str("wbgt.method", s.wbgt.method);
      if (s.wbgt.kind !== "estimated" && s.wbgt.kind !== "observed") err("wbgt.kind", "must be estimated or observed");
    }
  }
  num("uv", s.uv, 0, 30, true);

  if (!Array.isArray(s.provenance) || s.provenance.length === 0) err("provenance", "must be a non-empty array");
  else
    s.provenance.forEach((p, i) => {
      if (!isObj(p)) return err(`provenance[${i}]`, "must be an object");
      str(`provenance[${i}].id`, p.id);
      str(`provenance[${i}].role`, p.role);
      str(`provenance[${i}].license`, p.license);
      str(`provenance[${i}].attribution`, p.attribution);
      iso(`provenance[${i}].fetchedAt`, p.fetchedAt);
      if (typeof p.ok !== "boolean") err(`provenance[${i}].ok`, "must be a boolean");
    });
  if (s.accuracy !== undefined && !(isObj(s.accuracy) && typeof s.accuracy.ref === "string")) err("accuracy", "must be { ref: string }");

  return errors.length === 0 ? { ok: true, value: input as unknown as CitySnapshot } : { ok: false, errors };
}
