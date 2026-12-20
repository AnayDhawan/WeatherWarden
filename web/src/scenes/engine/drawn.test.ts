// @vitest-environment node
/** Checks every drawn city must pass (BUILD_PLAN P7 per-city checklist): determinism, guards, looks, palette, no image data. */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";
import { Canvas, H, W } from "../draw/canvas.ts";
import { closeLooks, edgeGuard, floaters, guardViolations } from "../draw/guard.ts";
import { DRAWN_SLUGS, loadDrawnScene } from "../cities/index.ts";
import { K_WIN, bakeDrawn, lightColours, pureLook, renderDrawn, type DrawnScene } from "./drawn.ts";
import { DRAWN_LIMITS, validateDrawn } from "./validate.ts";
import { LOOKS, WIN_LIT, parseHex, pureMix } from "../../lib/sky/looks.ts";
import { pack } from "./color.ts";

const SCENES = path.resolve(import.meta.dirname, "..");
const WEB = path.resolve(SCENES, "..", "..");
const FILE = path.join(import.meta.dirname, "drawn-baselines.json");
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

const packHex = (hex: string): number => {
  const [r, g, b] = parseHex(hex);
  return pack(r, g, b);
};

async function scene(slug: string): Promise<DrawnScene> {
  const s = await loadDrawnScene(slug);
  expect(s, slug).toBeTruthy();
  return s!;
}

describe.each(DRAWN_SLUGS)("drawn scene: %s", (slug) => {
  it("config matches the city registry (timezone, seed) and the folder name", async () => {
    const s = await scene(slug);
    expect(s.config.id).toBe(slug);
    const yaml = fs.readFileSync(path.join(WEB, "generated", "config", "cities", `${slug}.yaml`), "utf8");
    expect(/^timezone:\s*(\S+)/m.exec(yaml)![1]).toBe(s.config.tz);
    expect(Number(/scene_seed:\s*(\d+)/.exec(yaml)![1])).toBe(s.config.seed);
  });

  it("passes the schema and the art-palette cap (128 colours)", async () => {
    const s = await scene(slug);
    const b = bakeDrawn(s);
    expect(validateDrawn(s.config, b)).toEqual([]);
    expect(b.colours.length).toBeLessThanOrEqual(DRAWN_LIMITS.artColours);
  });

  it("is deterministic: same program, same bytes, in every look", async () => {
    const s = await scene(slug);
    const a = bakeDrawn(s);
    const b = bakeDrawn(s);
    expect(Array.from(a.cells)).toEqual(Array.from(b.cells));
    expect(a.colours).toEqual(b.colours);
    expect(Array.from(a.stars)).toEqual(Array.from(b.stars));
    for (const look of LOOKS) {
      const x = renderDrawn(a, pureLook(s.config, look), s.config.moon);
      const y = renderDrawn(b, pureLook(s.config, look), s.config.moon);
      expect(fnv(x)).toBe(fnv(y));
    }
  });

  it("edge guard: after the pass, a landmark cell is too close to the sky only against the darkest night bands, never in dawn, day or dusk", async () => {
    const s = await scene(slug);
    const c = new Canvas();
    s.draw(c);
    const darkened = edgeGuard(c);
    expect(darkened).toBeGreaterThan(0);
    const left = guardViolations(c);
    expect(left.length).toBeLessThan(600); // about 1 percent of the picture; every one is checked below
    for (const i of left) {
      const hex = c.table[c.cells[i]];
      const x = i % W;
      const y = (i - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
        const q = c.at(xx, yy);
        for (const look of closeLooks(hex, q)) expect(look, `${hex} next to ${q}`).toBe("night");
      }
    }
  });

  it("floaters: nothing is left floating (every non-sky piece connects to the bottom row)", async () => {
    const s = await scene(slug);
    const c = new Canvas();
    s.draw(c);
    edgeGuard(c);
    expect(floaters(c)).toEqual([]);
  });

  it("covers the whole picture and the four looks differ", async () => {
    const s = await scene(slug);
    const b = bakeDrawn(s);
    expect(b.cells.length).toBe(W * H);
    const hashes = LOOKS.map((l) => fnv(renderDrawn(b, pureLook(s.config, l), s.config.moon)));
    expect(new Set(hashes).size).toBe(4);
    LOOKS.forEach((l, i) => {
      const key = `${slug}/${l}`;
      next[key] = hashes[i];
      if (!process.env.UPDATE_BASELINES) expect(stored[key], `no baseline for ${key}; run with UPDATE_BASELINES=1 and look at the sheet`).toBeDefined();
      if (!process.env.UPDATE_BASELINES) expect(hashes[i], key).toBe(stored[key]);
    });
  });

  it("night has seeded stars and a crescent moon on sky cells only; day has the sun and no stars", async () => {
    const s = await scene(slug);
    const b = bakeDrawn(s);
    expect(b.stars.length / 3).toBeGreaterThan(20);
    for (let i = 0; i < b.stars.length; i += 3) expect(b.sky[b.stars[i + 1] * W + b.stars[i]]).toBe(1);
    const [mx, my] = s.config.moon;
    expect(b.sky[my * W + mx]).toBe(1);
    const night = renderDrawn(b, pureLook(s.config, "night"), s.config.moon);
    expect(night[my * W + mx - 4]).toBe(packHex("#F4F1E6")); // the lit edge of the crescent
    const day = renderDrawn(b, pureLook(s.config, "day"), s.config.moon);
    expect(day[my * W + mx - 4]).not.toBe(packHex("#F4F1E6"));
    expect(pureLook(s.config, "night").sun).toBeNull();
    const sun = pureLook(s.config, "day").sun!;
    expect(b.sky[sun[1] * W + sun[0]]).toBe(1);
    expect(day[sun[1] * W + sun[0]]).toBe(packHex("#FFF6C8"));
  });

  it("windows are dark by day and lit warm at dusk and night; the look never reads the site theme", async () => {
    const s = await scene(slug);
    const b = bakeDrawn(s);
    const id = Array.from(b.kind).indexOf(K_WIN);
    if (id < 0) return; // a scene without windows
    for (const look of LOOKS) expect(lightColours(b, pureMix(look))[id]).toBe(packHex(WIN_LIT[look]));
  });
});

describe("no image data in the scene path", () => {
  function walk(dir: string, out: string[] = []): string[] {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out);
      else out.push(p);
    }
    return out;
  }
  // The base64 PNG header is built from two pieces so this file does not match itself.
  const BAD = [/\x89PNG/, new RegExp("iVBOR" + "w0KGgo"), /data:image\//, /[A-Za-z0-9+/]{200,}/, /[0-9a-fA-F]{48,}/];

  it("web/src/scenes holds no PNG signature, data URI, long base64 run, hex rows or oversized file", () => {
    const files = walk(SCENES).filter((f) => !/\.(png|jpg|gif|webp)$/i.test(f) || fail(f));
    for (const f of files) {
      const text = fs.readFileSync(f, "latin1");
      expect(fs.statSync(f).size, f).toBeLessThan(100 * 1024);
      for (const re of BAD) expect(re.test(text), `${path.relative(SCENES, f)} matches ${re}`).toBe(false);
    }
  });

  it("the scene path ships no image files: no PNG, JPG, GIF or WebP under src/scenes, and no built assets for a drawn city", () => {
    const imgs = walk(SCENES).filter((f) => /\.(png|jpe?g|gif|webp|avif)$/i.test(f));
    expect(imgs).toEqual([]);
    for (const slug of DRAWN_SLUGS) expect(fs.existsSync(path.join(WEB, "public", "scenes", slug))).toBe(false);
  });

  it("the built scene chunks hold no image data and stay inside 40 kB gzip (checked when a build newer than the sources exists)", () => {
    const dir = path.join(WEB, ".next", "static", "chunks");
    if (!fs.existsSync(dir)) return;
    const newestSource = Math.max(...walk(SCENES).map((f) => fs.statSync(f).mtimeMs));
    const files = fs.readdirSync(dir).filter((x) => x.endsWith(".js"));
    if (!files.length || Math.max(...files.map((f) => fs.statSync(path.join(dir, f)).mtimeMs)) < newestSource) return; // stale build
    // a chunk belongs to a drawn city when it holds one of its own colours
    const MARK = ["#58A83C", "#7B7261"];
    for (const f of files) {
      const text = fs.readFileSync(path.join(dir, f), "latin1");
      if (!MARK.some((m) => text.toUpperCase().includes(m))) continue;
      for (const re of BAD.slice(0, 3)) expect(re.test(text), `${f} matches ${re}`).toBe(false);
      expect(zlib.gzipSync(text).length, f).toBeLessThanOrEqual(40 * 1024);
    }
  });

  it("writes drawn baselines when asked", () => {
    if (process.env.UPDATE_BASELINES) fs.writeFileSync(FILE, JSON.stringify({ ...stored, ...next }, null, 1) + "\n");
    expect(true).toBe(true);
  });
});

function fail(f: string): never {
  throw new Error(`image file in the scene path: ${f}`);
}
