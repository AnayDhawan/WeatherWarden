// Allocation probe: node --expose-gc scripts/scenes/alloc.ts [slug]
// Reports retained heap and total allocated bytes per frame (steady state should be near zero retained).
import { stubFourSeasons } from "../../web/src/scenes/testing/stub.ts";
import { SceneRenderer } from "../../web/src/scenes/engine/render.ts";
import { SceneMachine } from "../../web/src/scenes/state/machine.ts";
import { mockSnapshot, type PreviewState } from "../../web/src/scenes/state/mock.ts";

// No strip scene is left (every city is drawn), so the allocation probe runs the legacy weather renderer on the four-season stub.
const slug = "stub-four";
const a = stubFourSeasons();
const gc = (globalThis as unknown as { gc?: () => void }).gc;
if (!gc) throw new Error("run with node --expose-gc");
const NOW = Date.UTC(2026, 6, 15, 6);
for (const st of ["clear", "rain-heavy", "snow-heavy", "wind"] as PreviewState[]) {
  const m = new SceneMachine({ cfg: a.config, preview: true });
  m.push(mockSnapshot({ state: st, nowMs: NOW }), NOW);
  const r = new SceneRenderer(a);
  for (let i = 0; i < 200; i++) r.frame(m.fx, m.tick(33, NOW + i * 33, i * 33), 33);
  gc();
  const h0 = process.memoryUsage().heapUsed;
  const N = 2000;
  for (let i = 0; i < N; i++) r.frame(m.fx, m.tick(33, NOW + i * 33, 9000 + i * 33), 33);
  const h1 = process.memoryUsage().heapUsed;
  gc();
  const h2 = process.memoryUsage().heapUsed;
  console.log(`${st.padEnd(11)} allocated ${((h1 - h0) / N).toFixed(0)} B/frame, retained after gc ${h2 - h0} B`);
}
