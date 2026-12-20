// @vitest-environment node
/**
 * AA contrast of the city nameplate where it overlaps the bottom-left of a drawn scene (BUILD_PLAN P5-07, PHASE GATE A).
 * The plate is the page background at 90 percent (--ww-scrim) with the page text on it, so what shows through is 10 percent of the scene.
 * Checked for every drawn city, in the four looks and at the mixes in between (midday, midnight, both twilights), in both site themes.
 */
import { describe, expect, it } from "vitest";
import { DRAWN_SLUGS, loadDrawnScene } from "../cities/index.ts";
import { contrastRatio, relLum } from "./color.ts";
import { bakeDrawn, renderDrawn } from "./drawn.ts";
import { LOOKS, phaseMix, pureMix, type LookMix } from "../../lib/sky/looks.ts";

const THEMES = {
  night: { bg: [17, 24, 39], fg: [250, 250, 250] },
  day: { bg: [250, 250, 250], fg: [17, 24, 39] },
} as const;
const SCRIM = 0.9;

const mixes: Array<[string, LookMix]> = [
  ...LOOKS.map((l) => [l, pureMix(l)] as [string, LookMix]),
  ["twilight -9 rising", phaseMix(-9, true)],
  ["twilight -9 setting", phaseMix(-9, false)],
  ["twilight 3 rising", phaseMix(3, true)],
  ["twilight 3 setting", phaseMix(3, false)],
];

describe.each(DRAWN_SLUGS)("nameplate over the scene: %s", (slug) => {
  it("text on the 90 percent scrim stays at 4.5:1 or better over the scene's bottom-left corner, in every look and both themes", async () => {
    const scene = (await loadDrawnScene(slug))!;
    const baked = bakeDrawn(scene);
    for (const [name, mix] of mixes) {
      const out = renderDrawn(baked, { mix, sun: null }, scene.config.moon);
      for (const [theme, t] of Object.entries(THEMES)) {
        let worst = Infinity;
        for (let y = 168; y < 180; y++) {
          for (let x = 4; x < 140; x++) {
            const px = out[y * baked.w + x];
            const sc = [px & 255, (px >> 8) & 255, (px >> 16) & 255];
            const bg = t.bg.map((v, i) => SCRIM * v + (1 - SCRIM) * sc[i]);
            worst = Math.min(worst, contrastRatio(relLum(t.fg[0], t.fg[1], t.fg[2]), relLum(bg[0], bg[1], bg[2])));
          }
        }
        expect(worst, `${slug} ${name} ${theme}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
