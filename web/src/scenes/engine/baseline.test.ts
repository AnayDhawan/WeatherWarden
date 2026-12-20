// @vitest-environment node
// Visual baselines: frames rendered with frozen time and seed must hash to the stored values. After an intended art change run
// `UPDATE_BASELINES=1 npx vitest run src/scenes/engine/baseline.test.ts`, then check the sheets (`node scripts/scenes/sheet.ts matrix <slug>`).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderOnce } from "../state/renderOnce.ts";
import type { PreviewState } from "../state/mock.ts";
import type { SceneAssets } from "./types.ts";
import { stubFourSeasons, stubMonsoon } from "../testing/stub.ts";
import { parsePix } from "./pix.ts";

const FILE = path.join(import.meta.dirname, "baselines.json");
const stored: Record<string, string> = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
const next: Record<string, string> = {};

function fnv(a: Uint32Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < a.length; i++) {
    h ^= a[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Built cities: assets are read from the compiled scene folder, the same bytes the site serves. */
function builtCity(slug: string): SceneAssets | null {
  const f = path.join(import.meta.dirname, "..", "..", "..", "public", "scenes", slug, "scene.json");
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as SceneAssets) : null;
}

const CASES: Array<[string, () => SceneAssets | null]> = [
  ["stub-four", stubFourSeasons],
  ["stub-monsoon", stubMonsoon],
  ...["singapore", "berlin"].map((s): [string, () => SceneAssets | null] => [s, () => builtCity(s)]),
];
const STATES: Array<[PreviewState, "day" | "night"]> = [
  ["clear", "day"],
  ["clear", "night"],
  ["rain-heavy", "day"],
  ["snow-heavy", "night"],
  ["fog", "day"],
];

describe("visual baselines", () => {
  for (const [name, get] of CASES) {
    it(`${name}: frozen-time frames match the stored hashes`, () => {
      const a = get();
      if (!a) return; // city not built yet
      expect(Object.keys(a.sprites).length).toBeGreaterThan(0);
      for (const [state, time] of STATES) {
        const key = `${name}/${state}/${time}`;
        const h = fnv(renderOnce(a, { state, time, seconds: 2 }).renderer.out);
        next[key] = h;
        if (process.env.UPDATE_BASELINES) continue;
        expect(stored[key], `no baseline for ${key}; run with UPDATE_BASELINES=1 and inspect the sheet`).toBeDefined();
        expect(h, key).toBe(stored[key]);
      }
    });
  }
  it("writes baselines when asked", () => {
    if (process.env.UPDATE_BASELINES) fs.writeFileSync(FILE, JSON.stringify({ ...stored, ...next }, null, 1) + "\n");
    expect(parsePix("x", "@ 1 = ol\n1")).toBeTruthy();
  });
});
