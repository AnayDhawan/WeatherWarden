import { describe, expect, it } from "vitest";
import { LOOKS, mixBands, phaseMix, pureMix, SKY, SKY_TOD, sunCell, sunCurve, type Cell } from "./looks";
import { skyAt } from "./sky";
import { noonAltitudeDeg, sunAltitudeDeg, sunAt } from "./sun";

const sum = (m: Record<string, number>) => Object.values(m).reduce((a, b) => a + b, 0);

describe("phaseMix", () => {
  it("is pure night at or below -12 degrees and pure day above +10", () => {
    for (const rising of [true, false]) {
      expect(phaseMix(-12, rising)).toEqual(pureMix("night"));
      expect(phaseMix(-40, rising)).toEqual(pureMix("night"));
      expect(phaseMix(10, rising)).toEqual(pureMix("day"));
      expect(phaseMix(60, rising)).toEqual(pureMix("day"));
    }
  });

  it("is pure twilight at -2 degrees: dawn when rising, dusk when setting", () => {
    expect(phaseMix(-2, true)).toEqual(pureMix("dawn"));
    expect(phaseMix(-2, false)).toEqual(pureMix("dusk"));
  });

  it("weights sum to 1 and stay inside 0..1 at every altitude", () => {
    for (let a = -90; a <= 90; a += 0.25) {
      for (const rising of [true, false]) {
        const m = phaseMix(a, rising);
        expect(sum(m)).toBeCloseTo(1, 12);
        for (const l of LOOKS) {
          expect(m[l]).toBeGreaterThanOrEqual(0);
          expect(m[l]).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("mixes only night with twilight below -2 and only twilight with day above, never dawn with dusk", () => {
    for (let a = -12; a < 10; a += 0.5) {
      const m = phaseMix(a, true);
      expect(m.dusk).toBe(0);
      const s = phaseMix(a, false);
      expect(s.dawn).toBe(0);
      if (a < -2) expect(m.day).toBe(0);
      if (a > -2) expect(m.night).toBe(0);
    }
  });

  it("is smooth: the night weight falls and the day weight rises monotonically", () => {
    let night = 1;
    let day = 0;
    for (let a = -14; a <= 12; a += 0.1) {
      const m = phaseMix(a, true);
      expect(m.night).toBeLessThanOrEqual(night + 1e-12);
      expect(m.day).toBeGreaterThanOrEqual(day - 1e-12);
      night = m.night;
      day = m.day;
    }
  });
});

describe("sky bands", () => {
  it("ten bands per look, and the bands of a pure look are that look's array", () => {
    expect(SKY).toHaveLength(10);
    for (const l of LOOKS) {
      expect(SKY_TOD[l]).toHaveLength(10);
      expect(mixBands(pureMix(l))).toEqual(SKY_TOD[l].map((c) => c.toUpperCase()));
    }
  });

  it("the CSS poster and the scene use the same bands: skyAt returns mixBands of its own weights", () => {
    const s = skyAt(new Date("2026-11-28T12:35:00Z"), 19.07283, 72.88261);
    expect(s.bands).toEqual(mixBands(s.mix));
    expect(s.bands).toHaveLength(10);
  });
});

const CELLS: readonly [Cell, Cell, Cell] = [
  [24, 66],
  [258, 20],
  [296, 62],
];

describe("sun curve", () => {
  it("passes through the three cells at u = 0, 0.5 and 1", () => {
    expect(sunCurve(CELLS, 0)).toEqual([24, 66]);
    expect(sunCurve(CELLS, 0.5)).toEqual([258, 20]);
    const end = sunCurve(CELLS, 1);
    expect(end[0]).toBeCloseTo(296, 9);
    expect(end[1]).toBeCloseTo(62, 9);
  });

  it("starts at the dawn cell, tops out on the day cell and ends on the dusk cell", () => {
    expect(sunCell(CELLS, -1.999, 40, true)).toEqual([24, 66]);
    expect(sunCell(CELLS, 40, 40, true)).toEqual([258, 20]);
    expect(sunCell(CELLS, 40, 40, false)).toEqual([258, 20]);
    expect(sunCell(CELLS, -1.999, 40, false)).toEqual([296, 62]);
  });

  it("is not drawn at -2 degrees or lower", () => {
    expect(sunCell(CELLS, -2, 40, true)).toBeNull();
    expect(sunCell(CELLS, -30, 40, false)).toBeNull();
  });
});

// McMurdo Station: lat -77.85, lon 166.67 (config/cities/mcmurdo-antarctica.yaml is Phase B; the numbers are the station's).
// The station keeps New Zealand time, so clock noon is nowhere near solar noon: find solar noon and midnight from the altitude itself.
const MCM = { lat: -77.85, lon: 166.67 };
const MCM_CELLS: readonly [Cell, Cell, Cell] = [
  [30, 80],
  [120, 20],
  [176, 46],
]; // from CITIES in design/scenes/illustrations/source/render_reference.py

function extremes(date: string) {
  const t0 = Date.parse(`${date}T00:00:00Z`);
  let hi = { alt: -Infinity, at: new Date(t0) };
  let lo = { alt: Infinity, at: new Date(t0) };
  for (let m = 0; m < 24 * 60; m++) {
    const at = new Date(t0 + m * 60_000);
    const alt = sunAltitudeDeg(at, MCM.lat, MCM.lon);
    if (alt > hi.alt) hi = { alt, at };
    if (alt < lo.alt) lo = { alt, at };
  }
  return { noon: hi, midnight: lo };
}

describe("McMurdo polar cases (altitude only, never sunrise or sunset)", () => {
  it("2026-12-21: the sun never sets. Noon about +36 degrees, midnight about +11: day look all 24 hours, sun low at midnight", () => {
    const { noon, midnight } = extremes("2026-12-21");
    expect(noon.alt).toBeGreaterThan(34);
    expect(noon.alt).toBeLessThan(37);
    expect(midnight.alt).toBeGreaterThan(10);
    expect(midnight.alt).toBeLessThan(12.5);
    for (const e of [noon, midnight]) {
      const s = sunAt(e.at, MCM.lat, MCM.lon);
      expect(phaseMix(s.altitudeDeg, s.rising)).toEqual(pureMix("day"));
    }
    const n = sunAt(noon.at, MCM.lat, MCM.lon);
    const m = sunAt(midnight.at, MCM.lat, MCM.lon);
    expect(sunCell(MCM_CELLS, n.altitudeDeg, n.noonAltitudeDeg, n.rising)).toEqual([120, 20]);
    const low = sunCell(MCM_CELLS, m.altitudeDeg, m.noonAltitudeDeg, m.rising);
    expect(low).not.toBeNull();
    expect(low![1]).toBeGreaterThan(40); // lower in the sky than at noon
  });

  it("2026-06-21: the sun never rises. Noon about -11 degrees: night look with a faint twilight glow and no sun disc", () => {
    const { noon, midnight } = extremes("2026-06-21");
    expect(noon.alt).toBeGreaterThan(-12);
    expect(noon.alt).toBeLessThan(-10);
    const s = sunAt(noon.at, MCM.lat, MCM.lon);
    const mix = phaseMix(s.altitudeDeg, s.rising);
    expect(mix.night).toBeGreaterThan(0.95);
    expect(mix.night).toBeLessThan(1);
    expect(mix.dawn + mix.dusk).toBeGreaterThan(0);
    expect(mix.day).toBe(0);
    expect(sunCell(MCM_CELLS, s.altitudeDeg, s.noonAltitudeDeg, s.rising)).toBeNull();
    const d = sunAt(midnight.at, MCM.lat, MCM.lon);
    expect(phaseMix(d.altitudeDeg, d.rising)).toEqual(pureMix("night"));
    expect(sunCell(MCM_CELLS, d.altitudeDeg, d.noonAltitudeDeg, d.rising)).toBeNull();
  });

  it.each(["2026-03-20", "2026-09-22"])("%s (equinox): noon about +12 degrees is day with the sun on the day cell, midnight about -12 is night", (date) => {
    const { noon, midnight } = extremes(date);
    expect(noon.alt).toBeGreaterThan(11);
    expect(noon.alt).toBeLessThan(13);
    const n = sunAt(noon.at, MCM.lat, MCM.lon);
    expect(phaseMix(n.altitudeDeg, n.rising)).toEqual(pureMix("day"));
    const top = sunCell(MCM_CELLS, n.altitudeDeg, n.noonAltitudeDeg, n.rising)!;
    expect(Math.abs(top[0] - 120)).toBeLessThanOrEqual(1); // the declination moves a little during the day, so within a cell of the day cell
    expect(Math.abs(top[1] - 20)).toBeLessThanOrEqual(1);
    const d = sunAt(midnight.at, MCM.lat, MCM.lon);
    expect(d.altitudeDeg).toBeLessThan(-11);
    expect(phaseMix(d.altitudeDeg, d.rising).night).toBeGreaterThan(0.99);
    expect(sunCell(MCM_CELLS, d.altitudeDeg, d.noonAltitudeDeg, d.rising)).toBeNull();
  });

  it("clock noon is not solar noon at McMurdo: in December the day's highest sun is nearly two hours after 12:00 New Zealand time", () => {
    const { noon } = extremes("2026-12-21");
    const nzLocalHour = (noon.at.getUTCHours() + noon.at.getUTCMinutes() / 60 + 13) % 24; // NZDT is UTC+13 in December
    expect(nzLocalHour - 12).toBeGreaterThan(1.5);
    expect(nzLocalHour - 12).toBeLessThan(2.5);
  });

  it("the day's highest altitude from the declination matches the scanned maximum", () => {
    for (const d of ["2026-03-20", "2026-06-21", "2026-09-22", "2026-12-21"]) {
      const { noon } = extremes(d);
      expect(noonAltitudeDeg(noon.at, MCM.lat, MCM.lon)).toBeCloseTo(noon.alt, 0);
    }
  });
});
