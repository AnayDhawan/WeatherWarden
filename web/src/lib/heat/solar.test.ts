// @vitest-environment node
import { describe, expect, it } from "vitest";
import { directFraction, solarPosition } from "./solar";

// Checks use astronomical identities: noon zenith = |latitude - declination|, declination is +-23.44 at the solstices and about 0 at the equinoxes.

describe("solarPosition", () => {
  it("declination is about +23.4 at the June solstice and -23.4 at the December solstice", () => {
    expect(solarPosition(new Date("2026-06-21T12:00:00Z"), 0, 0).declinationDeg).toBeGreaterThan(23.3);
    expect(solarPosition(new Date("2026-06-21T12:00:00Z"), 0, 0).declinationDeg).toBeLessThan(23.5);
    expect(solarPosition(new Date("2026-12-21T12:00:00Z"), 0, 0).declinationDeg).toBeLessThan(-23.3);
  });

  it("declination is near zero at the March equinox", () => {
    expect(Math.abs(solarPosition(new Date("2026-03-20T12:00:00Z"), 0, 0).declinationDeg)).toBeLessThan(0.6);
  });

  it("at the equator on the equinox the sun is nearly overhead at solar noon", () => {
    // Longitude 0, equation of time is small in March; scan the day for the maximum.
    let best = -1;
    for (let m = 0; m < 1440; m += 5) {
      const d = new Date(Date.UTC(2026, 2, 20, 0, m));
      best = Math.max(best, solarPosition(d, 0, 0).cossza);
    }
    expect(best).toBeGreaterThan(0.995);
  });

  it("noon zenith at 40 N on the December solstice is about 63.4 degrees", () => {
    let best = -1;
    for (let m = 0; m < 1440; m += 2) {
      best = Math.max(best, solarPosition(new Date(Date.UTC(2026, 11, 21, 0, m)), 40, 0).cossza);
    }
    const zenithDeg = (Math.acos(best) * 180) / Math.PI;
    expect(zenithDeg).toBeGreaterThan(63.0);
    expect(zenithDeg).toBeLessThan(63.9);
  });

  it("sun is below the horizon 12 hours from solar noon", () => {
    let bestMin = 0;
    let best = -1;
    for (let m = 0; m < 1440; m += 1) {
      const c = solarPosition(new Date(Date.UTC(2026, 5, 21, 0, m)), 19.07, 0).cossza;
      if (c > best) {
        best = c;
        bestMin = m;
      }
    }
    const midnight = new Date(Date.UTC(2026, 5, 21, 0, (bestMin + 720) % 1440));
    expect(solarPosition(midnight, 19.07, 0).cossza).toBeLessThan(0);
  });

  it("equation of time stays within the physical range (-14.5 to +16.5 min)", () => {
    for (let day = 0; day < 365; day += 7) {
      const e = solarPosition(new Date(Date.UTC(2026, 0, 1 + day, 12)), 0, 0).equationOfTimeMin;
      expect(e).toBeGreaterThan(-15);
      expect(e).toBeLessThan(17);
    }
  });
});

describe("directFraction", () => {
  it("is direct over global, clamped to 0-1", () => {
    expect(directFraction({ ghiWm2: 800, directHorizontalWm2: 400, cossza: 0.7 })).toBeCloseTo(0.5, 6);
    expect(directFraction({ ghiWm2: 100, directHorizontalWm2: 150, cossza: 0.7 })).toBe(1);
  });
  it("derives from DNI times cos(zenith) when horizontal direct is absent", () => {
    expect(directFraction({ ghiWm2: 800, dniWm2: 800, cossza: 0.5 })).toBeCloseTo(0.5, 6);
  });
  it("is 0 with no sunlight", () => {
    expect(directFraction({ ghiWm2: 0, directHorizontalWm2: 0, cossza: -0.2 })).toBe(0);
  });
});
