import { describe, expect, it } from "vitest";
import { BAND_COUNT, skyAt, skyGradient, skyPhase, skyText, sunAltitudeDeg } from "./sky";

const MUMBAI = { lat: 19.07283, lon: 72.88261 };
const MCMURDO = { lat: -77.85, lon: 166.67 };
const STOCKHOLM = { lat: 59.3293, lon: 18.0686 };

describe("the phase word in a high-latitude winter (sunrise and sunset, not a height of 8 degrees)", () => {
  // 2026-12-19: London sunrise about 08:04 GMT, Stockholm about 08:44 CET (07:44 UTC); Stockholm's sun peaks at 7.3 degrees
  it("London 08:54 GMT, 50 minutes after sunrise, is day", () => {
    expect(skyAt(new Date("2026-12-19T08:54:00Z"), 51.507, -0.128).phase).toBe("day");
  });
  it("Stockholm 09:54 CET is day, and so is its low noon sun", () => {
    expect(skyAt(new Date("2026-12-19T08:54:00Z"), 59.329, 18.069).phase).toBe("day");
    expect(skyAt(new Date("2026-12-19T11:30:00Z"), 59.329, 18.069).phase).toBe("day");
  });
  it("Helsinki 08:30 EET, before its 09:23 sunrise, is dawn; 15:40, after its 15:13 sunset, is dusk", () => {
    expect(skyAt(new Date("2026-12-19T06:30:00Z"), 60.17, 24.94).phase).toBe("dawn");
    expect(skyAt(new Date("2026-12-19T13:40:00Z"), 60.17, 24.94).phase).toBe("dusk");
  });
});

describe("sun altitude", () => {
  it("Stockholm at solar noon on the June solstice is about 54 degrees", () => {
    const alt = sunAltitudeDeg(new Date("2026-06-21T10:50:00Z"), STOCKHOLM.lat, STOCKHOLM.lon);
    expect(alt).toBeGreaterThan(53);
    expect(alt).toBeLessThan(55);
  });

  it("Mumbai at local noon is high and at local midnight is below the horizon", () => {
    expect(sunAltitudeDeg(new Date("2026-11-28T06:50:00Z"), MUMBAI.lat, MUMBAI.lon)).toBeGreaterThan(45);
    expect(sunAltitudeDeg(new Date("2026-11-27T19:00:00Z"), MUMBAI.lat, MUMBAI.lon)).toBeLessThan(-30);
  });
});

describe("time of day word", () => {
  it("uses the thresholds and the rising flag", () => {
    expect(skyPhase(-20, true)).toBe("night");
    expect(skyPhase(-3, true)).toBe("dawn");
    expect(skyPhase(-3, false)).toBe("dusk");
    expect(skyPhase(30, false)).toBe("day");
  });

  it("Mumbai on 28 Nov 2026 goes night, dawn, day, dusk (local times, UTC+5:30)", () => {
    const at = (iso: string) => skyAt(new Date(iso), MUMBAI.lat, MUMBAI.lon).phase;
    expect(at("2026-11-27T19:00:00Z")).toBe("night"); // 00:30
    expect(at("2026-11-28T01:00:00Z")).toBe("dawn"); // 06:30
    expect(at("2026-11-28T06:50:00Z")).toBe("day"); // 12:20
    expect(at("2026-11-28T12:35:00Z")).toBe("dusk"); // 18:05
  });

  it("McMurdo is day all 24 hours at midsummer and night all 24 hours at midwinter", () => {
    for (const h of ["00", "06", "12", "18"]) {
      expect(skyAt(new Date(`2026-12-21T${h}:00:00Z`), MCMURDO.lat, MCMURDO.lon).phase).toBe("day");
      expect(skyAt(new Date(`2026-06-21T${h}:00:00Z`), MCMURDO.lat, MCMURDO.lon).phase).toBe("night");
    }
  });
});

describe("sky colours", () => {
  it("returns the same bands for the same moment and BAND_COUNT bands", () => {
    const a = skyAt(new Date("2026-11-28T06:50:00Z"), MUMBAI.lat, MUMBAI.lon);
    const b = skyAt(new Date("2026-11-28T06:50:00Z"), MUMBAI.lat, MUMBAI.lon);
    expect(a).toEqual(b);
    expect(a.bands).toHaveLength(BAND_COUNT);
  });

  it("night, dawn, day and dusk skies differ and every band is a hex colour", () => {
    const times = ["2026-11-27T19:00:00Z", "2026-11-28T01:00:00Z", "2026-11-28T06:50:00Z", "2026-11-28T12:35:00Z"];
    const skies = times.map((t) => skyAt(new Date(t), MUMBAI.lat, MUMBAI.lon).bands);
    expect(new Set(skies.map((s) => s.join())).size).toBe(4);
    for (const band of skies.flat()) expect(band).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("changes smoothly: one minute never moves a band channel far", () => {
    const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    let prev = skyAt(new Date("2026-11-27T23:00:00Z"), MUMBAI.lat, MUMBAI.lon).bands;
    for (let m = 1; m <= 24 * 60; m++) {
      const next = skyAt(new Date(Date.parse("2026-11-27T23:00:00Z") + m * 60_000), MUMBAI.lat, MUMBAI.lon).bands;
      next.forEach((hex, i) => {
        for (let c = 0; c < 3; c++) expect(Math.abs(channel(hex, c) - channel(prev[i], c))).toBeLessThan(12);
      });
      prev = next;
    }
  });
});

describe("gradient and text", () => {
  it("writes one hard stop per band", () => {
    const css = skyGradient(["#000000", "#111111", "#222222"]);
    expect(css).toBe(
      "linear-gradient(to bottom, #000000 0.000% 33.333%, #111111 33.333% 66.667%, #222222 66.667% 100.000%)",
    );
  });

  it("builds the one-line equivalent from city name and phase", () => {
    expect(skyText("Mumbai", "dusk")).toBe("Scene shows local time in Mumbai: dusk");
  });
});
