// @vitest-environment node
/**
 * Vehicles stay on what they ride on. Every road, rail and water lane of every city is sampled over a full cycle, and each cell under the wheels
 * (or under the hull, for a boat) must be that surface in the baked drawing. Cells hidden behind something (a hide box, a tree in front) are skipped.
 */
import { describe, expect, it } from "vitest";
import { loadDrawnScene } from "../cities/index.ts";
import { bakeDrawn, K_PLAIN, type DrawnBaked } from "../engine/drawn.ts";
import { frontIds, laneCycle, laneHidden, placeLane, prepLane, type Lane } from "./actors.ts";
import { LANES } from "./programs.ts";
import { waterColour } from "./runner.ts";

const W = 320;
const H = 180;

/**
 * Day colours of the drawn road and rail surfaces, per city (read off each draw.ts). Water is any blue or teal plain colour;
 * `water` lists other colours painted on it (light reflections).
 */
const SURFACE: Record<string, { road?: string[]; rail?: string[]; water?: string[] }> = {
  bengaluru: { road: ["#C9C3B4", "#E0DBCD"] },
  dubai: { road: ["#7A8494"] },
  london: { road: ["#69707C", "#5E6572", "#7A818D", "#E8E6DE"] },
  melbourne: { rail: ["#7A7A7A"], water: ["#F0B060"] },
  "san-francisco": { road: ["#EE7A4E", "#C9482C", "#8A2C1C", "#E27A5C"] },
  sydney: { road: ["#8E9AB2", "#3F4A60", "#262E40", "#383D47"], rail: ["#8E9AB2", "#3F4A60", "#262E40", "#383D47"] },
};

/** Statue of Liberty, torch to pedestal foot, in final cells (new-york-city/draw.ts: pedestal x 140 to 182, statue x 142 to 180). No boat may touch it. */
const NYC_STATUE = [138, 8, 184, 157] as const;

/** A mask of the surface, with short specks (glints, light dots, foam) inside it counted as surface. */
function surfaceMask(b: DrawnBaked, on: "road" | "rail" | "water", list: readonly string[] = []): Uint8Array {
  const want = new Set(list.map((h) => h.toUpperCase()));
  const base = Uint8Array.from(b.colours, (hex, i) => (want.has(hex) || (on === "water" && b.kind[i] === K_PLAIN && waterColour(hex)) ? 1 : 0));
  const m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = base[b.cells[i]];
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      if (m[y * W + x]) {
        x++;
        continue;
      }
      let e = x;
      while (e + 1 < W && !m[y * W + e + 1]) e++;
      // a run of at most 3 cells with the surface on both sides is a speck on it
      if (e - x < 3 && x > 0 && e < W - 1) for (let k = x; k <= e; k++) m[y * W + k] = 2;
      x = e + 1;
    }
  }
  return m;
}

type Miss = { x: number; y: number; hex: string };

/** Every cell under the vehicles of one lane, over a whole cycle, that is not the lane's surface. */
function misses(b: DrawnBaked, l: Lane, mask: Uint8Array): Miss[] {
  const P = prepLane(l);
  const front = l.front ? frontIds(b.colours, l.front) : null;
  const span = laneCycle(P) * (l.count ?? 1) + 1;
  const out: Miss[] = [];
  const seen = new Set<number>();
  for (let t = 0; t < span; t += 0.2) {
    for (const p of placeLane(P, t)) {
      const h = p.rows.length;
      // wheels: the bottom row; a hull: the bottom two rows
      for (const r of l.on === "water" ? [h - 1, h - 2] : [h - 1]) {
        const y = p.sy + r;
        for (let k = 0; k < p.rows[r].length; k++) {
          const ch = p.rows[r][k];
          if (ch === " " || ch === ".") continue;
          const x = p.sx + k;
          if (x < 0 || x >= W || y < 0 || y >= H || laneHidden(l, x, y)) continue;
          const i = y * W + x;
          if (front && front[b.cells[i]]) continue;
          if (!mask[i] && !seen.has(i)) {
            seen.add(i);
            out.push({ x, y, hex: b.colours[b.cells[i]] });
          }
        }
      }
    }
  }
  return out;
}

/** True if any drawn cell of any vehicle of the lane falls inside the box [x0, y0, x1, y1]. */
function touches(l: Lane, box: readonly [number, number, number, number]): boolean {
  const P = prepLane(l);
  const span = laneCycle(P) * (l.count ?? 1) + 1;
  for (let t = 0; t < span; t += 0.2) {
    for (const p of placeLane(P, t)) {
      for (let r = 0; r < p.rows.length; r++) {
        for (let k = 0; k < p.rows[r].length; k++) {
          const ch = p.rows[r][k];
          const x = p.sx + k;
          const y = p.sy + r;
          if (ch === " " || ch === "." || laneHidden(l, x, y)) continue;
          if (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]) return true;
        }
      }
    }
  }
  return false;
}

const CITIES = Object.keys(LANES).filter((s) => LANES[s].some((l) => l.on !== "air"));

describe.each(CITIES)("vehicles stay on their surface: %s", (slug) => {
  it("every road, rail and water lane rides on its drawn surface for a whole cycle", async () => {
    const b = bakeDrawn((await loadDrawnScene(slug))!);
    const report: string[] = [];
    LANES[slug].forEach((l, i) => {
      if (l.on === "air") return;
      const bad = misses(b, l, surfaceMask(b, l.on, SURFACE[slug]?.[l.on]));
      if (bad.length) report.push(`lane ${i} (${l.on}): ${bad.length} cells off it, rows ${[...new Set(bad.map((m) => m.y))].join(",")}, e.g. ${bad.slice(0, 3).map((m) => `${m.x},${m.y} ${m.hex}`).join("; ")}`);
    });
    expect(report).toEqual([]);
  });
});

describe("boats", () => {
  it("New York: no boat ever touches the Statue of Liberty", () => {
    for (const l of LANES["new-york-city"]) if (l.on === "water") expect(touches(l, NYC_STATUE)).toBe(false);
  });

  it("road and rail lanes name their surface colours", () => {
    for (const slug of Object.keys(LANES)) {
      for (const l of LANES[slug]) if (l.on === "road" || l.on === "rail") expect(SURFACE[slug]?.[l.on]?.length, `${slug} ${l.on}`).toBeGreaterThan(0);
    }
  });
});
