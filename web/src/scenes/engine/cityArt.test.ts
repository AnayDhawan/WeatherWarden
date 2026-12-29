// @vitest-environment node
/** The city pictures in public/city-art are a snapshot of the drawn scenes. This fails when a scene changes and `npm run city:art` was not run. */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { H, W } from "../draw/canvas.ts";
import { DRAWN_SLUGS, loadDrawnScene } from "../cities/index.ts";
import { bakeDrawn, pureLook, renderDrawn } from "./drawn.ts";
import { decodePng, encodePng } from "./png.ts";

const DIR = path.resolve(import.meta.dirname, "..", "..", "..", "public", "city-art");

describe("png writer", () => {
  it("round-trips a small palette picture and a picture with more than 256 colours", () => {
    const small = new Uint32Array([0xff0000ff, 0xff00ff00, 0xffff0000, 0xff0000ff]);
    expect(decodePng(encodePng(small, 2, 2)).cells).toEqual(small);
    const many = new Uint32Array(300).map((_, i) => (0xff000000 | (i * 997)) >>> 0);
    const back = decodePng(encodePng(many, 20, 15));
    expect([back.w, back.h]).toEqual([20, 15]);
    expect(back.cells).toEqual(many);
  });
});

describe.each(DRAWN_SLUGS)("city art: %s", (slug) => {
  for (const look of ["day", "night"] as const) {
    it(`${look} picture matches the scene`, async () => {
      const file = path.join(DIR, `${slug}-${look}.png`);
      expect(fs.existsSync(file), `${file} is missing; run npm run city:art`).toBe(true);
      const scene = (await loadDrawnScene(slug))!;
      const want = renderDrawn(bakeDrawn(scene), pureLook(scene.config, look), scene.config.moon);
      const got = decodePng(fs.readFileSync(file));
      expect([got.w, got.h]).toEqual([W, H]);
      expect(got.cells.every((v, i) => v === want[i]), `${slug}-${look}.png is out of date; run npm run city:art`).toBe(true);
    });
  }
});
