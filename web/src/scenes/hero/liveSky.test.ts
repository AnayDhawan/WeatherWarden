import { describe, expect, it } from "vitest";
import { mixBands, phaseMix, pureMix } from "../../lib/sky/looks.ts";
import { fallbackPlace, heroFrame, type HeroParams } from "./liveSky.ts";

const base = (look: "night" | "dawn" | "day" | "dusk", t = 3): HeroParams => {
  const mix = pureMix(look);
  const alt = look === "day" ? 45 : look === "night" ? -40 : look === "dawn" ? 3 : 3;
  return { cols: 240, rows: 135, t, bands: mixBands(mix), mix, altitudeDeg: alt, rising: look !== "dusk", noonDeg: 60 };
};
const bright = (d: Uint32Array, cols: number, rows: number, rowMax: number): number => {
  let n = 0;
  for (let y = 0; y < rowMax && y < rows; y++) for (let x = 0; x < cols; x++) {
    const v = d[y * cols + x];
    if ((v & 255) > 190 && ((v >> 8) & 255) > 190 && ((v >> 16) & 255) > 205) n++;
  }
  return n;
};

describe("live hero sky", () => {
  it("is deterministic: same params, same cells", () => {
    expect(Array.from(heroFrame(base("day")).d)).toEqual(Array.from(heroFrame(base("day")).d));
  });
  it("moves: a later moment gives different cells", () => {
    const a = heroFrame(base("day", 3)).d;
    const b = heroFrame(base("day", 9)).d;
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
    expect(diff).toBeGreaterThan(50);
  });
  it("night is lit by stars the day does not have", () => {
    const n = heroFrame(base("night"));
    const d = heroFrame(base("day"));
    // stars are single bright cells in the upper sky; at noon only clouds are that bright
    expect(bright(n.d, n.w, n.h, 60)).toBeGreaterThan(8);
    expect(heroFrame(base("night")).d).not.toEqual(d.d);
  });
  it("draws the sun only while it is up", () => {
    const up = heroFrame({ ...base("day"), altitudeDeg: 30 });
    const down = heroFrame({ ...base("day"), altitudeDeg: -30 });
    expect(Array.from(up.d)).not.toEqual(Array.from(down.d));
  });
  it("tiny grids do nothing and never throw", () => {
    expect(() => heroFrame({ ...base("day"), cols: 4, rows: 4 })).not.toThrow();
    expect(() => heroFrame({ ...base("dusk"), cols: 9, rows: 9 })).not.toThrow();
  });
  it("holds up across the day (no throw, every cell painted)", () => {
    for (const alt of [-60, -12, -4, 0, 5, 20, 60]) {
      for (const rising of [true, false]) {
        const mix = phaseMix(alt, rising);
        const f = heroFrame({ cols: 200, rows: 112, t: 11.5, bands: mixBands(mix), mix, altitudeDeg: alt, rising, noonDeg: 62 });
        expect(f.d.every((v) => v >>> 24 === 255)).toBe(true);
      }
    }
  });
  it("works out a place from the device's UTC offset", () => {
    expect(fallbackPlace(-330).lon).toBeCloseTo(82.5, 5); // India is 330 minutes ahead of UTC
    expect(fallbackPlace(300).lon).toBeCloseTo(-75, 5); // US Eastern (standard time) is 300 behind
  });
});
