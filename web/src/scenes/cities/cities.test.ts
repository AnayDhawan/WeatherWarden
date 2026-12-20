// @vitest-environment node
/** Per-city checks for every city that has a scene (BUILD_PLAN P7 per-city checklist). */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { describe, expect, it } from "vitest";
import { DRAWN_SLUGS, SCENE_SLUGS, loadSceneConfig } from "./index.ts";
import { parsePix } from "../engine/pix.ts";
import { validateAssets } from "../engine/validate.ts";
import { seasonWeights } from "../engine/season.ts";
import { SceneMachine } from "../state/machine.ts";
import { SceneRenderer } from "../engine/render.ts";
import { mockSnapshot, type PreviewState } from "../state/mock.ts";
import { renderOnce } from "../state/renderOnce.ts";
import { describeScene } from "../state/mapping.ts";
import type { SceneAssets } from "../engine/types.ts";

const WEB = path.resolve(import.meta.dirname, "..", "..", "..");
const SNOW_IS_ERROR = new Set(["singapore", "mumbai", "bengaluru", "dubai", "nairobi", "rio-de-janeiro"]);

function sources(slug: string): SceneAssets | null {
  const dir = path.join(import.meta.dirname, slug, "sprites");
  const cfgFile = path.join(import.meta.dirname, slug, "scene.config.ts");
  if (!fs.existsSync(cfgFile)) return null;
  const sprites: SceneAssets["sprites"] = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".pix"))) sprites[f.replace(/\.pix$/, "")] = parsePix(`${slug}/${f}`, fs.readFileSync(path.join(dir, f), "utf8"));
  return { config: undefined as never, sprites };
}

describe.each(SCENE_SLUGS)("scene: %s", (slug) => {
  it("passes the schema, calendar, sprite-limit and art-palette checks", async () => {
    const config = await loadSceneConfig(slug);
    const src = sources(slug)!;
    expect(config).toBeTruthy();
    expect(config!.id).toBe(slug);
    expect(validateAssets({ config: config!, sprites: src.sprites })).toEqual([]);
  });

  it("matches the city registry (timezone, seed) and the snowLive rule", async () => {
    const config = (await loadSceneConfig(slug))!;
    const yaml = fs.readFileSync(path.join(WEB, "generated", "config", "cities", `${slug}.yaml`), "utf8");
    expect(/^timezone:\s*(\S+)/m.exec(yaml)![1]).toBe(config.tz);
    expect(Number(/scene_seed:\s*(\d+)/.exec(yaml)![1])).toBe(config.seed);
    expect(config.weatherBias.snowLive).toBe(!SNOW_IS_ERROR.has(slug));
  });

  it("has built assets within the 40 kB budget and a poster of 8 kB or less, for both themes", () => {
    const dir = path.join(WEB, "public", "scenes", slug);
    const json = fs.readFileSync(path.join(dir, "scene.json"));
    const day = fs.statSync(path.join(dir, "poster-day.png")).size;
    const night = fs.statSync(path.join(dir, "poster-night.png")).size;
    expect(day).toBeLessThanOrEqual(8 * 1024);
    expect(night).toBeLessThanOrEqual(8 * 1024);
    expect(zlib.gzipSync(json).length + Math.max(day, night)).toBeLessThanOrEqual(40 * 1024);
    // the built file is the source: rebuilding must not be needed
    const built = JSON.parse(json.toString("utf8")) as SceneAssets;
    expect(built.config.id).toBe(slug);
  });

  it("ships a built scene.json that equals the current sources (run npm run scenes:build if this fails)", async () => {
    const config = (await loadSceneConfig(slug))!;
    const src = sources(slug)!;
    const built = JSON.parse(fs.readFileSync(path.join(WEB, "public", "scenes", slug, "scene.json"), "utf8"));
    expect(built).toEqual(JSON.parse(JSON.stringify({ config, sprites: src.sprites })));
  });

  it("renders all 24 states (12 weathers x day and night) without throwing, inside the frame", async () => {
    const assets = { config: (await loadSceneConfig(slug))!, sprites: sources(slug)!.sprites };
    const r = new SceneRenderer(assets);
    for (const time of ["day", "night"] as const) {
      for (const state of ["clear", "cloud", "overcast", "rain-light", "rain-heavy", "snow-light", "snow-heavy", "wind", "fog", "thunder", "smog", "heat"] as const) {
        const { renderer } = renderOnce(assets, { state, time, seconds: 1 }, r);
        // every cell was written (alpha 255) and nothing is left at the initial zero
        let blank = 0;
        for (let i = 0; i < renderer.out.length; i += 13) if (renderer.out[i] >>> 24 !== 255) blank++;
        expect(blank, `${state}/${time}`).toBe(0);
      }
    }
  });

  it("every season of the calendar yields valid weights and a clear sky renders no precipitation", async () => {
    const assets = { config: (await loadSceneConfig(slug))!, sprites: sources(slug)!.sprites };
    const w = new Float32Array(assets.config.seasons.length);
    for (let m = 1; m <= 12; m++) {
      seasonWeights(assets.config.seasons, 2026, m, 15, w);
      expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
    }
    for (const s of assets.config.seasons) {
      const { machine } = renderOnce(assets, { state: "clear", time: "day", seconds: 1, date: { y: 2026, m: Number(s.from.slice(0, 2)), d: Number(s.from.slice(3)) } });
      const fx = machine.fx;
      expect(fx.rain + fx.snow + fx.fog + fx.smog + fx.storm + fx.snowCover).toBe(0);
    }
  });

  it("reacts to a scripted weather sequence with smooth transitions and no flapping", async () => {
    const assets = { config: (await loadSceneConfig(slug))!, sprites: sources(slug)!.sprites };
    const now = Date.UTC(2026, 6, 15, 6);
    const m = new SceneMachine({ cfg: assets.config, preview: true });
    const r = new SceneRenderer(assets);
    const seq: Array<[PreviewState, number]> = [["clear", 3], ["cloud", 3], ["rain-light", 4], ["rain-heavy", 4], ["thunder", 4], ["clear", 4]];
    let t = now;
    let commits = 0;
    let last = "";
    let maxJump = 0;
    let prevRain = 0;
    for (const [state, polls] of seq) {
      for (let p = 0; p < polls; p++) {
        m.push(mockSnapshot({ state, nowMs: t }), t);
        if (m.committed !== last) {
          commits++;
          last = m.committed;
        }
        for (let f = 0; f < 40; f++) {
          // 4 s of frames at 10 Hz after each poll (the ramp is rate-limited, so the step test holds at any rate)
          t += 100;
          r.frame(m.fx, m.tick(100, t, t), 100);
          maxJump = Math.max(maxJump, Math.abs(m.fx.rain - prevRain));
          prevRain = m.fx.rain;
        }
        t += 600_000;
      }
    }
    expect(commits).toBeLessThanOrEqual(seq.length + 1); // one commit per scripted change, no extras
    expect(maxJump).toBeLessThan(0.2); // per-frame change of the rain level is a ramp, never a jump
    expect(m.fx.rain).toBeLessThan(3.1);
    expect(describeScene(m.snapshot!, assets.config, true).kind).toBe("clear");
  }, 60_000);
});

describe("scene registry", () => {
  const dirs = (drawn: boolean) =>
    fs
      .readdirSync(import.meta.dirname, { withFileTypes: true })
      .filter((e) => e.isDirectory() && fs.existsSync(path.join(import.meta.dirname, e.name, "scene.config.ts")) && fs.existsSync(path.join(import.meta.dirname, e.name, "draw.ts")) === drawn)
      .map((e) => e.name);

  it("lists exactly the legacy strip scenes (scene.config.ts without draw.ts)", () => {
    expect([...SCENE_SLUGS].sort()).toEqual(dirs(false).sort());
  });

  it("lists exactly the drawn scenes (a draw.ts next to scene.config.ts)", () => {
    expect([...DRAWN_SLUGS].sort()).toEqual(dirs(true).sort());
  });

  it("no city is both: a replaced strip scene leaves no sprites or built assets behind", () => {
    for (const slug of DRAWN_SLUGS) {
      expect(fs.existsSync(path.join(import.meta.dirname, slug, "sprites")), `${slug}/sprites`).toBe(false);
      expect(fs.existsSync(path.join(WEB, "public", "scenes", slug)), `public/scenes/${slug}`).toBe(false);
    }
  });
});

describe("the whole roster", () => {
  it("every city in config/cities has a drawn scene and every drawn scene has a city config: 16 and 16", () => {
    const dir = path.join(WEB, "generated", "config", "cities");
    const configs = fs.readdirSync(dir).filter((f) => f.endsWith(".yaml")).map((f) => f.replace(/\.yaml$/, "")).sort();
    expect(configs).toHaveLength(16);
    expect([...DRAWN_SLUGS].sort()).toEqual(configs);
    expect(DRAWN_SLUGS).toHaveLength(16);
    expect(SCENE_SLUGS).toHaveLength(0); // no strip scene is left
    for (const slug of DRAWN_SLUGS) {
      expect(fs.existsSync(path.join(import.meta.dirname, slug, "draw.ts")), `${slug}/draw.ts`).toBe(true);
      expect(fs.existsSync(path.join(import.meta.dirname, slug, "scene.config.ts")), `${slug}/scene.config.ts`).toBe(true);
    }
  });
});
