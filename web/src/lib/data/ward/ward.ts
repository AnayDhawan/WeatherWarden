// The ward snapshot. No source gives ward-level values yet, so a ward carries its city's numbers, labelled basis "city", with the
// distance to the nearest station and whether each value is observed or modelled. Pure: nothing here invents a ward value.
import type { Basis, CitySnapshot, Provenance } from "../types";

export type WardInfo = { id: string; name: string; areas: readonly string[] };

export type WardSnapshot = {
  schema: 1;
  city: string;
  ward: { id: string; name: string; areas: string[] };
  /** Always "city": every value below is the city's. Ward-level values do not exist, and no other basis is offered. */
  basis: "city";
  asOf: string;
  generatedAt: string;
  tz: string;
  /** True when any value shown is a model value, not a station reading. */
  modelled: boolean;
  temperature: { tempC: number; feelsC?: number; kind: Basis; method: string; n: number; ageMin: number; nearestStationKm: number | null };
  wind: { windKmh: number; gustKmh?: number; windDirDeg: number; kind: Basis };
  humidity: { rhPct: number; kind: Basis } | null;
  /** The city's air quality block as it is: kind is observed, modelled or none, nearestStationKm is the air quality station. */
  aq: CitySnapshot["aq"];
  condition: CitySnapshot["now"]["condition"];
  provenance: Provenance[];
};

/** A snapshot saved before `now.basis` existed has no per-value label: say "modelled", the cautious one, except for temperature, which the method id tells. */
export function buildWardSnapshot(ward: WardInfo, city: CitySnapshot): WardSnapshot {
  const n = city.now;
  const temp: Basis = n.basis?.temp ?? (n.temp.method.startsWith("model-fill") ? "modelled" : "observed");
  const wind: Basis = n.basis?.wind ?? "modelled";
  const rh: Basis = n.basis?.rh ?? "modelled";
  return {
    schema: 1,
    city: city.city,
    ward: { id: ward.id, name: ward.name, areas: [...ward.areas] },
    basis: "city",
    asOf: city.asOf,
    generatedAt: city.generatedAt,
    tz: city.tz,
    modelled: temp === "modelled" || wind === "modelled" || (n.rhPct !== undefined && rh === "modelled") || city.aq.kind === "modelled",
    temperature: {
      tempC: n.tempC,
      ...(n.feelsC !== undefined ? { feelsC: n.feelsC } : {}),
      kind: temp,
      method: n.temp.method,
      n: n.temp.n,
      ageMin: n.temp.ageMin,
      nearestStationKm: n.temp.nearestStationKm ?? null,
    },
    wind: { windKmh: n.windKmh, ...(n.gustKmh !== undefined ? { gustKmh: n.gustKmh } : {}), windDirDeg: n.windDirDeg, kind: wind },
    humidity: n.rhPct !== undefined ? { rhPct: n.rhPct, kind: rh } : null,
    aq: city.aq,
    condition: n.condition,
    provenance: city.provenance,
  };
}
