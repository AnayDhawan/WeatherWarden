// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseDrawnPreview } from "./preview.ts";
import { lookAtTime, pureLook } from "../engine/drawn.ts";
import newYork from "../cities/new-york-city/scene.config.ts";
import { phaseMix } from "../../lib/sky/looks.ts";

describe("drawn scene preview parameters (/scenes?city=...&time=...&at=...)", () => {
  it("time takes only night, dawn, day or dusk", () => {
    for (const t of ["night", "dawn", "day", "dusk"]) expect(parseDrawnPreview({ time: t }).look).toBe(t);
    expect(parseDrawnPreview({ time: "noon" }).look).toBeUndefined();
    expect(parseDrawnPreview({}).look).toBeUndefined();
  });

  it("at takes an ISO instant and normalises it to UTC; anything else is ignored", () => {
    expect(parseDrawnPreview({ at: "2026-12-21T12:00:00Z" }).at).toBe("2026-12-21T12:00:00.000Z");
    expect(parseDrawnPreview({ at: "2026-12-21T12:00:00+13:00" }).at).toBe("2026-12-20T23:00:00.000Z");
    expect(parseDrawnPreview({ at: "yesterday" }).at).toBeUndefined();
    expect(parseDrawnPreview({ at: "2026-13-45T99:00:00Z" }).at).toBeUndefined();
  });

  it("a named look has that look's sun cell (none at night) and an instant lights the scene from the sun", () => {
    expect(pureLook(newYork, "night").sun).toBeNull();
    expect(pureLook(newYork, "dawn").sun).toEqual([24, 66]);
    expect(pureLook(newYork, "day").sun).toEqual([258, 20]);
    expect(pureLook(newYork, "dusk").sun).toEqual([296, 62]);
    // New York, 2026-11-28 16:00 UTC is local midday: day, with the sun up
    const noon = lookAtTime(newYork, new Date("2026-11-28T17:00:00Z"), 40.7128, -74.006);
    expect(noon.mix.day).toBe(1);
    expect(noon.sun).not.toBeNull();
    // and local midnight is night, no sun
    const night = lookAtTime(newYork, new Date("2026-11-28T05:00:00Z"), 40.7128, -74.006);
    expect(night.mix).toEqual(phaseMix(-60, true));
    expect(night.sun).toBeNull();
  });
});
