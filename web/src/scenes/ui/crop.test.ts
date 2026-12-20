import { describe, expect, it } from "vitest";
import { cropLeft } from "./crop";

describe("cropLeft (mobile window on a 16:9 scene)", () => {
  const box = 390;
  const canvas = Math.round((box * 14 * 16) / (13 * 9)); // the phone stage is 13:14, the canvas as tall as the stage

  it("centres the focus column when there is room on both sides", () => {
    const left = cropLeft(box, canvas, 0.5);
    expect(left + 0.5 * canvas).toBeCloseTo(box / 2, 6);
  });

  it("never shows a blank edge, for any focus column (0 to 1)", () => {
    for (let f = 0; f <= 1.0001; f += 0.01) {
      const left = cropLeft(box, canvas, f);
      expect(left).toBeLessThanOrEqual(0);
      expect(left + canvas).toBeGreaterThanOrEqual(box);
    }
  });

  it("clamps to the left edge for a focus below the window and to the right edge for a focus above it", () => {
    expect(cropLeft(box, canvas, 20 / 320)).toBe(0);
    expect(cropLeft(box, canvas, 60 / 320)).toBe(0);
    expect(cropLeft(box, canvas, 300 / 320)).toBe(box - canvas);
    expect(cropLeft(box, canvas, 255 / 320)).toBe(box - canvas);
  });

  it("keeps a mid focus centred (NYC 163, Mumbai 166)", () => {
    for (const x of [163, 166]) {
      const left = cropLeft(box, canvas, x / 320);
      expect(left + (x / 320) * canvas).toBeCloseTo(box / 2, 6);
    }
  });

  it("centres a canvas that is not wider than the box (desktop frame, or a frame cut by the height cap)", () => {
    expect(cropLeft(1000, 1000, 0.9)).toBe(0);
    expect(cropLeft(1000, 800, 0.1)).toBe(100);
  });

  it("treats a focus outside 0..1 as the nearest edge", () => {
    expect(cropLeft(box, canvas, -3)).toBe(0);
    expect(cropLeft(box, canvas, 9)).toBe(box - canvas);
  });
});
