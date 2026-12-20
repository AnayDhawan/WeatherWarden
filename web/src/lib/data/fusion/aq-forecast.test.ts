// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Observation, Variable } from "../types";
import { AQ_FORECAST_LABEL, buildAqForecast } from "./aq-forecast";
import { usSubIndex } from "../../aqi/us";

const NOW = new Date("2026-11-26T12:00:00Z");
const at = (h: number) => new Date(NOW.getTime() + h * 3600_000).toISOString();
const m = (variable: Variable, h: number, value: number): Observation => ({
  variable,
  value,
  validAt: at(h),
  windowMin: 0,
  source: "open-meteo-aq",
  stationId: "grid",
  lat: 19.07,
  lon: 72.87,
  flags: [],
});

describe("buildAqForecast (P3-10: CAMS only, labelled forecast, modelled)", () => {
  it("returns future hours only, ordered, each labelled, with a modelled US AQI", () => {
    const o = [m("pm25_ugm3", -2, 90), m("pm25_ugm3", 1, 30), m("pm25_ugm3", 2, 60), m("pm10_ugm3", 2, 80)];
    const f = buildAqForecast(o, { now: NOW });
    expect(f.map((x) => x.t)).toEqual([at(1), at(2)]);
    expect(f.every((x) => x.label === AQ_FORECAST_LABEL)).toBe(true);
    expect(AQ_FORECAST_LABEL).toBe("forecast, modelled");
    expect(f[1].pm25).toBe(60);
    expect(f[1].usAqi?.value).toBe(usSubIndex("pm25", 60)?.value);
    expect(f[1].basis).toBe("instantaneous-modelled");
  });

  it("returns an empty list when there is no future model data", () => {
    expect(buildAqForecast([m("pm25_ugm3", -1, 20)], { now: NOW })).toEqual([]);
  });

  it("ignores non-model sources so station data can never pose as a forecast", () => {
    const station: Observation = { ...m("pm25_ugm3", 1, 500), source: "openaq" };
    expect(buildAqForecast([station], { now: NOW })).toEqual([]);
  });
});
