// @vitest-environment node
import { describe, expect, it } from "vitest";
import { nowcast } from "./nowcast";
import { usSubIndex } from "./us";

/** Newest first. AirNow forum worked example, https://forum.airnowtech.org/t/the-nowcast-for-ozone-and-pm/172 */
const EPA_EXAMPLE = [21, null, 35, 49.2, 48.6, 53.7, 66.2, 69.2, 64.9, 50, 43, 34.9];

describe("nowcast", () => {
  it("reproduces the AirNow worked example: 28.4098 ug/m3 -> 28.4 -> AQI 87", () => {
    const r = nowcast(EPA_EXAMPLE, "pm25");
    // weight factor 1 - 48.2/69.2 = 0.3035 < 0.5, so w = 0.5; the missing hour drops out of both sums
    expect(r.weight).toBe(0.5);
    expect(r.raw).toBeCloseTo(28.409801, 5);
    expect(r.concentration).toBe(28.4);
    expect(usSubIndex("pm25", r.concentration!)?.value).toBe(87);
  });

  it("matches an independent hand calculation for a stable series (w between 0.5 and 1)", () => {
    // newest first. max 13, min 10, range 3, w = 1 - 3/13
    const hours = [10, 12, 11, 13, 12, 10, 11, 12, 13, 12, 11, 10];
    const w = 1 - 3 / 13;
    let num = 0;
    let den = 0;
    hours.forEach((c, i) => {
      num += c * Math.pow(w, i);
      den += Math.pow(w, i);
    });
    const r = nowcast(hours, "pm25");
    expect(r.weight).toBeCloseTo(w, 12);
    expect(r.raw).toBeCloseTo(num / den, 10);
    expect(r.raw!).toBeGreaterThan(10);
    expect(r.raw!).toBeLessThan(13);
  });

  it("a perfectly flat series returns that value (weight 1)", () => {
    const r = nowcast(Array(12).fill(25), "pm25");
    expect(r.weight).toBe(1);
    expect(r.raw).toBeCloseTo(25, 12);
  });

  it("fusion of identical inputs returns that input, even when all zero", () => {
    const r = nowcast(Array(12).fill(0), "pm25");
    expect(r.raw).toBe(0);
    expect(r.concentration).toBe(0);
  });

  it("needs 2 of the last 3 hours valid", () => {
    const tail = Array(9).fill(20);
    const none = nowcast([null, null, 20, ...tail], "pm25");
    expect(none.raw).toBeNull();
    expect(none.reason).toBe("fewer-than-2-of-last-3-hours");
    expect(nowcast([20, null, null, ...tail], "pm25").raw).toBeNull();
    expect(nowcast([null, 20, 20, ...tail], "pm25").raw).toBeCloseTo(20, 12);
    expect(nowcast([20, null, 20, ...tail], "pm25").raw).toBeCloseTo(20, 12);
  });

  it("truncates to 0.1 for PM2.5 and to 1 for PM10", () => {
    const hours = Array(12).fill(41.99);
    expect(nowcast(hours, "pm25").concentration).toBe(41.9);
    expect(nowcast(hours, "pm10").concentration).toBe(41);
  });

  it("uses only the 12 most recent hours and tolerates short arrays", () => {
    const long = [30, 30, 30, ...Array(20).fill(900)];
    const r = nowcast(long, "pm25");
    expect(r.validHours).toBe(12);
    const short = nowcast([30, 30, 30], "pm25");
    expect(short.raw).toBeCloseTo(30, 12);
  });

  it("treats negative or non-finite values as missing and never mutates its input", () => {
    const input = Object.freeze([20, -5, 20, Number.NaN, 20, 20, 20, 20, 20, 20, 20, 20]);
    const r = nowcast(input, "pm25");
    expect(r.validHours).toBe(10);
    expect(r.raw).toBeCloseTo(20, 12);
  });

  it("weights recent hours more when air quality is changing fast", () => {
    const rising = [200, 150, 100, 20, 20, 20, 20, 20, 20, 20, 20, 20];
    const r = nowcast(rising, "pm25");
    expect(r.weight).toBe(0.5);
    const plainMean = rising.reduce((a, b) => a + b, 0) / 12;
    expect(r.raw!).toBeGreaterThan(plainMean);
  });
});
