/**
 * Cities that have a scene. Two kinds while Phase B of the rebuild is open:
 *  - drawn: web/src/scenes/cities/<slug>/{draw.ts, scene.config.ts}, a 320 x 180 program ported from the approved illustration (the plan);
 *  - legacy: scene.config.ts + .pix sprites built by `npm run scenes:build` into web/public/scenes/<slug>/ (320 x 72 strips, replaced city by city).
 * Each loader is a dynamic import, so only the visited city's chunk loads.
 */
import type { DrawnConfig, DrawnScene } from "../engine/drawn.ts";
import type { SceneConfig } from "../engine/types.ts";

const LOADERS: Record<string, () => Promise<{ default: SceneConfig }>> = {};

const DRAWN: Record<string, () => Promise<[{ draw: DrawnScene["draw"] }, { default: DrawnConfig }]>> = {
  "new-york-city": () => Promise.all([import("./new-york-city/draw.ts"), import("./new-york-city/scene.config.ts")]),
  mumbai: () => Promise.all([import("./mumbai/draw.ts"), import("./mumbai/scene.config.ts")]),
  singapore: () => Promise.all([import("./singapore/draw.ts"), import("./singapore/scene.config.ts")]),
  berlin: () => Promise.all([import("./berlin/draw.ts"), import("./berlin/scene.config.ts")]),
  "delhi-ncr": () => Promise.all([import("./delhi-ncr/draw.ts"), import("./delhi-ncr/scene.config.ts")]),
  london: () => Promise.all([import("./london/draw.ts"), import("./london/scene.config.ts")]),
  paris: () => Promise.all([import("./paris/draw.ts"), import("./paris/scene.config.ts")]),
  sydney: () => Promise.all([import("./sydney/draw.ts"), import("./sydney/scene.config.ts")]),
  melbourne: () => Promise.all([import("./melbourne/draw.ts"), import("./melbourne/scene.config.ts")]),
  "san-francisco": () => Promise.all([import("./san-francisco/draw.ts"), import("./san-francisco/scene.config.ts")]),
  dubai: () => Promise.all([import("./dubai/draw.ts"), import("./dubai/scene.config.ts")]),
  nairobi: () => Promise.all([import("./nairobi/draw.ts"), import("./nairobi/scene.config.ts")]),
  stockholm: () => Promise.all([import("./stockholm/draw.ts"), import("./stockholm/scene.config.ts")]),
  bengaluru: () => Promise.all([import("./bengaluru/draw.ts"), import("./bengaluru/scene.config.ts")]),
  "rio-de-janeiro": () => Promise.all([import("./rio-de-janeiro/draw.ts"), import("./rio-de-janeiro/scene.config.ts")]),
  "mcmurdo-antarctica": () => Promise.all([import("./mcmurdo-antarctica/draw.ts"), import("./mcmurdo-antarctica/scene.config.ts")]),
};

/** Legacy strip scenes. */
export const SCENE_SLUGS: readonly string[] = Object.keys(LOADERS);
/** Drawn 320 x 180 scenes. */
export const DRAWN_SLUGS: readonly string[] = Object.keys(DRAWN);

export const hasScene = (slug: string): boolean => slug in LOADERS;
export const hasDrawnScene = (slug: string): boolean => slug in DRAWN;

export async function loadSceneConfig(slug: string): Promise<SceneConfig | null> {
  const l = LOADERS[slug];
  return l ? (await l()).default : null;
}

export async function loadDrawnScene(slug: string): Promise<DrawnScene | null> {
  const l = DRAWN[slug];
  if (!l) return null;
  const [mod, cfg] = await l();
  return { config: cfg.default, draw: mod.draw };
}
