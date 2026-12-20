/** Public surface of the scene engine and the shared draw kit, the lazy chunk (budget 25 kB gzip). `npm run size` measures it. */
export { SceneRenderer, CAPS } from "./engine/render.ts";
export { SceneLoop } from "./engine/loop.ts";
export { chooseTier, TierMonitor } from "./engine/tier.ts";
export { SceneMachine, POLL_MS } from "./state/machine.ts";
export { SnapshotPoller } from "./state/poller.ts";
export { describeScene, effective, windBand } from "./state/mapping.ts";
export { wmoToCondition } from "../lib/data/wmo.ts";
export type { SceneAssets, SceneConfig, Fx } from "./engine/types.ts";
// Drawn scenes (320 x 180): bake a city's draw program, light it by the sun's look, and the shared draw kit the programs call.
export { bakeDrawn, lightColours, lookAtTime, pureLook, renderDrawn } from "./engine/drawn.ts";
export type { DrawnBaked, DrawnConfig, DrawnLook, DrawnScene } from "./engine/drawn.ts";
export { Canvas } from "./draw/canvas.ts";
export { edgeGuard, floaters } from "./draw/guard.ts";
export * as drawKit from "./draw/kit.ts";
export * as drawNat from "./draw/nat.ts";
export { Rng } from "./draw/rng.ts";
