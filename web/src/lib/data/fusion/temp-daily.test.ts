// @vitest-environment node
import { describe, expect, it } from "vitest";
import { dailyFromHourly } from "./temp-daily";

const hourly = (startIso: string, temps: number[]) =>
  temps.map((tempC, i) => ({ t: new Date(Date.parse(startIso) + i * 3600000).toISOString(), tempC, code: 1 }));

describe("dailyFromHourly: city-local dates", () => {
  it("groups by the city time zone, not by UTC", () => {
    // Asia/Kolkata is UTC+5:30. 2026-07-01T18:30Z is local midnight of 2 July.
    const h = hourly("2026-07-01T18:30:00Z", Array.from({ length: 24 }, (_, i) => 20 + i));
    const d = dailyFromHourly(h, "Asia/Kolkata");
    expect(d.map((x) => x.date)).toEqual(["2026-07-02"]);
    expect(d[0]).toMatchObject({ hiC: 43, loC: 20, hours: 24 });
  });

  it("splits a run of hours over two local days", () => {
    const h = hourly("2026-07-01T00:00:00Z", Array.from({ length: 48 }, (_, i) => (i < 24 ? 10 : 30)));
    const d = dailyFromHourly(h, "UTC");
    expect(d.map((x) => [x.date, x.hiC, x.loC])).toEqual([
      ["2026-07-01", 10, 10],
      ["2026-07-02", 30, 30],
    ]);
  });

  it("DST spring-forward day in Europe/Berlin has 23 hourly points and is complete, not partial", () => {
    // 2026-03-29: clocks go forward at 02:00 local. Local day starts 2026-03-28T23:00Z and is 23 h long.
    const h = hourly("2026-03-28T23:00:00Z", Array.from({ length: 23 }, () => 8));
    const d = dailyFromHourly(h, "Europe/Berlin");
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ date: "2026-03-29", hours: 23 });
    expect(d[0].flags).not.toContain("partial-day");
  });

  it("flags partial days (fewer than 18 hours) so the UI does not present them as true highs and lows", () => {
    const d = dailyFromHourly(hourly("2026-07-01T00:00:00Z", [10, 12, 14]), "UTC");
    expect(d[0].flags).toContain("partial-day");
  });

  it("always flags hourly-sampled extremes", () => {
    const d = dailyFromHourly(hourly("2026-07-01T00:00:00Z", Array(24).fill(10)), "UTC");
    expect(d[0].flags).toContain("hourly-sampled");
  });

  it("uses the most severe code of the day (highest numeric WMO code among precipitation, else the noon-most code)", () => {
    const h = hourly("2026-07-01T00:00:00Z", Array(24).fill(15)).map((p, i) => ({ ...p, code: i === 10 ? 63 : 2 }));
    expect(dailyFromHourly(h, "UTC")[0].code).toBe(63);
  });
});
