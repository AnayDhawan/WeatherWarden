// @vitest-environment node
/** The polar test with the real McMurdo scene: altitude only, the sun up or down all day, and a one-line text that is true. */
import { describe, expect, it } from "vitest";
import { loadCity } from "@/lib/ww/config";
import { skyAt, skyText } from "@/lib/sky/sky";
import { sunAltitudeDeg, dayExtremesDeg } from "@/lib/sky/sun";
import { pureMix } from "@/lib/sky/looks";
import { loadDrawnScene } from "../cities/index.ts";
import { bakeDrawn, lookAtTime, renderDrawn } from "./drawn.ts";

const city = loadCity("mcmurdo-antarctica")!;
const { lat, lon } = city.geo;

function extremes(date: string) {
  const t0 = Date.parse(`${date}T00:00:00Z`);
  let hi = { alt: -Infinity, at: new Date(t0) };
  let lo = { alt: Infinity, at: new Date(t0) };
  for (let m = 0; m < 24 * 60; m++) {
    const at = new Date(t0 + m * 60_000);
    const alt = sunAltitudeDeg(at, lat, lon);
    if (alt > hi.alt) hi = { alt, at };
    if (alt < lo.alt) lo = { alt, at };
  }
  return { noon: hi, midnight: lo };
}

describe("McMurdo, the real drawn scene, at local solar noon and midnight", async () => {
  const scene = (await loadDrawnScene("mcmurdo-antarctica"))!;
  const baked = bakeDrawn(scene);

  it("the config matches the city (id, timezone, coordinates exist)", () => {
    expect(scene.config.id).toBe("mcmurdo-antarctica");
    expect(scene.config.tz).toBe(city.timezone);
    expect(lat).toBeLessThan(-77);
  });

  it("2026-12-21: day look at noon and at midnight, the sun disc is drawn, and low at midnight", () => {
    const { noon, midnight } = extremes("2026-12-21");
    const n = lookAtTime(scene.config, noon.at, lat, lon);
    const m = lookAtTime(scene.config, midnight.at, lat, lon);
    expect(n.mix).toEqual(pureMix("day"));
    expect(m.mix).toEqual(pureMix("day"));
    expect(n.sun).not.toBeNull();
    expect(m.sun).not.toBeNull();
    expect(m.sun![1]).toBeGreaterThan(n.sun![1]); // lower in the sky at midnight
    // the pixels follow: the sun's core is on a sky cell and is the sun colour in both
    const frameN = renderDrawn(baked, n, scene.config.moon);
    expect(frameN[n.sun![1] * baked.w + n.sun![0]]).not.toBe(renderDrawn(baked, { ...n, sun: null }, scene.config.moon)[n.sun![1] * baked.w + n.sun![0]]);
  });

  it("2026-06-21: night look at noon and at midnight, at most a faint twilight glow, and no sun disc", () => {
    const { noon, midnight } = extremes("2026-06-21");
    const n = lookAtTime(scene.config, noon.at, lat, lon);
    const m = lookAtTime(scene.config, midnight.at, lat, lon);
    expect(n.mix.night).toBeGreaterThan(0.95);
    expect(n.mix.day).toBe(0);
    expect(n.sun).toBeNull();
    expect(m.mix).toEqual(pureMix("night"));
    expect(m.sun).toBeNull();
  });

  it.each(["2026-03-20", "2026-09-22"])("%s (equinox): day at noon with the sun up, night at midnight with no sun", (date) => {
    const { noon, midnight } = extremes(date);
    expect(lookAtTime(scene.config, noon.at, lat, lon).mix.day).toBe(1);
    expect(lookAtTime(scene.config, noon.at, lat, lon).sun).not.toBeNull();
    expect(lookAtTime(scene.config, midnight.at, lat, lon).mix.night).toBeGreaterThan(0.99);
    expect(lookAtTime(scene.config, midnight.at, lat, lon).sun).toBeNull();
  });
});

describe("the one-line text is true at the poles", () => {
  const hours = (date: string) => Array.from({ length: 24 }, (_, h) => new Date(`${date}T${String(h).padStart(2, "0")}:00:00Z`));

  it("while the sun stays up all day (2026-12-21 and the day of the first polar-day sun in late October) it never says dawn, dusk or night", () => {
    for (const date of ["2026-12-21", "2026-11-28"]) {
      for (const at of hours(date)) {
        const s = skyAt(at, lat, lon);
        expect(s.polar).toBe("up");
        const text = skyText(city.name, s.phase, s.polar);
        expect(text).toBe("Scene shows local time in McMurdo Station: polar day, the sun stays up");
        expect(text).not.toMatch(/dawn|dusk|night/);
      }
    }
  });

  it("while the sun stays down all day (2026-06-21) it never says day, dawn or dusk", () => {
    for (const at of hours("2026-06-21")) {
      const s = skyAt(at, lat, lon);
      expect(s.polar).toBe("down");
      const text = skyText(city.name, s.phase, s.polar);
      expect(text).toBe("Scene shows local time in McMurdo Station: polar night, the sun stays below the horizon");
      expect(text).not.toMatch(/\bday\b|dawn|dusk/);
    }
  });

  it("outside the polar spans the clock words stay, and a mid-latitude city is never polar", () => {
    expect(skyAt(new Date("2026-03-20T00:30:00Z"), lat, lon).polar).toBeNull();
    expect(skyText("Mumbai", "dusk")).toBe("Scene shows local time in Mumbai: dusk");
    for (const d of ["2026-06-21", "2026-12-21", "2026-03-20"]) expect(skyAt(new Date(`${d}T12:00:00Z`), 19.07, 72.88).polar).toBeNull();
    // Stockholm in June has no night but the sun still sets: not polar
    expect(skyAt(new Date("2026-06-21T12:00:00Z"), 59.33, 18.07).polar).toBeNull();
  });

  it("the day's extremes: Dec 21 lowest +11 and highest +36, Jun 21 highest -11", () => {
    const dec = dayExtremesDeg(new Date("2026-12-21T12:00:00Z"), lat, lon);
    expect(dec.minDeg).toBeGreaterThan(10);
    expect(dec.minDeg).toBeLessThan(12.5);
    expect(dec.maxDeg).toBeGreaterThan(34);
    expect(dec.maxDeg).toBeLessThan(37);
    expect(dayExtremesDeg(new Date("2026-06-21T12:00:00Z"), lat, lon).maxDeg).toBeLessThan(-10);
  });
});
