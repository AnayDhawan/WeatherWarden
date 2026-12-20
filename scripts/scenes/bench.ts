// Frame-time harness: node scripts/scenes/bench.ts [slug ...]   (all cities when none given)
// Fails (exit 1) if a state averages over 3 ms/frame on this machine, or over 8 ms/frame with a 4x
// slowdown factor applied (BUILD_PLAN section 3: <= 3 ms desktop, <= 8 ms under 4x CPU throttle).
import { citySlugs, loadAssets } from "./lib.ts";
import { drawnSlugs, loadDrawn } from "./drawn.ts";
import { bakeDrawn, pureLook, renderDrawn } from "../../web/src/scenes/engine/drawn.ts";
import { SceneRenderer } from "../../web/src/scenes/engine/render.ts";
import { SceneMachine } from "../../web/src/scenes/state/machine.ts";
import { MATRIX_STATES, mockSnapshot } from "../../web/src/scenes/state/mock.ts";

const given = process.argv.slice(2);
const drawn = given.length ? given.filter((s) => drawnSlugs().includes(s)) : drawnSlugs();
const slugs = (given.length ? given : citySlugs()).filter((s) => !drawn.includes(s));
const NOW = Date.UTC(2026, 6, 15, 6);
let worst = 0;
for (const slug of slugs) {
  const a = await loadAssets(slug);
  let cityWorst = 0;
  for (const st of MATRIX_STATES) {
    const m = new SceneMachine({ cfg: a.config, preview: true });
    m.push(mockSnapshot({ state: st, nowMs: NOW }), NOW);
    const r = new SceneRenderer(a);
    for (let i = 0; i < 100; i++) r.frame(m.fx, m.tick(33, NOW + i * 33, i * 33), 33);
    const t0 = performance.now();
    const N = 400;
    for (let i = 0; i < N; i++) r.frame(m.fx, m.tick(33, NOW + i * 33, 5000 + i * 33), 33);
    const per = (performance.now() - t0) / N;
    cityWorst = Math.max(cityWorst, per);
  }
  worst = Math.max(worst, cityWorst);
  console.log(`${slug.padEnd(14)} worst state ${cityWorst.toFixed(2)} ms/frame (x4 = ${(cityWorst * 4).toFixed(2)})`);
}
// Drawn scenes: bake once at load, then light (palette) about once a minute. Budget [PROPOSED]: bake <= 40 ms desktop, <= 120 ms on the mobile preset (x3 slowdown).
// The first bake in a fresh process is cold (JIT not warm): reported, not gated. The gate is the median of 7 warm bakes.
let bakeWorst = 0;
for (const slug of drawn) {
  const scene = await loadDrawn(slug);
  let t = performance.now();
  const baked = bakeDrawn(scene);
  const cold = performance.now() - t;
  const runs: number[] = [];
  for (let i = 0; i < 7; i++) {
    t = performance.now();
    bakeDrawn(scene);
    runs.push(performance.now() - t);
  }
  runs.sort((a, b) => a - b);
  const warm = runs[3];
  const out = new Uint32Array(baked.w * baked.h);
  t = performance.now();
  for (let i = 0; i < 50; i++) renderDrawn(baked, pureLook(scene.config, "dusk"), scene.config.moon, out);
  const light = (performance.now() - t) / 50;
  bakeWorst = Math.max(bakeWorst, warm);
  console.log(`${slug.padEnd(14)} bake cold ${cold.toFixed(1)} ms, warm median ${warm.toFixed(1)} ms (mobile x3 = ${(warm * 3).toFixed(1)}), light ${light.toFixed(2)} ms per look`);
}
if (worst > 3 || worst * 4 > 8) {
  console.error("bench: frame budget exceeded");
  process.exit(1);
}
if (bakeWorst > 40 || bakeWorst * 3 > 120) {
  console.error("bench: bake budget exceeded (40 ms desktop, 120 ms mobile preset)");
  process.exit(1);
}
console.log("bench: OK");
