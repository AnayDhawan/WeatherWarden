// Motion frames: node scripts/scenes/motion.ts <slug> <look> <t1,t2,...>
// Bakes the drawn city, runs its motion program (web/src/scenes/motion) and writes one frame per time into _shots/scenes/ (dev only, never shipped):
//   <slug>-<look>-t<seconds>.png  (4x nearest neighbour, 1280 x 720)
// A frame is a pure function of (look, t), so any times can be asked for in any order. Prints the mean cost per frame.
// look: night, dawn, day or dusk. Example: node scripts/scenes/motion.ts london night 0,20,40
import fs from "node:fs";
import path from "node:path";
import { artDir } from "./lib.ts";
import { loadDrawn } from "./drawn.ts";
import { encodePng, upscale } from "./png.ts";
import { bakeDrawn, pureLook } from "../../web/src/scenes/engine/drawn.ts";
import { MotionScene } from "../../web/src/scenes/motion/runner.ts";
import { programFor } from "../../web/src/scenes/motion/programs.ts";

const LOOKS = ["night", "dawn", "day", "dusk"] as const;
type Look = (typeof LOOKS)[number];

const [slug, lookArg, timesArg] = process.argv.slice(2);
const look = LOOKS.find((l) => l === lookArg);
const times = (timesArg ?? "").split(",").filter(Boolean).map(Number);
if (!slug || !look || !times.length || times.some((t) => !Number.isFinite(t))) {
  console.error("usage: node scripts/scenes/motion.ts <slug> <night|dawn|day|dusk> <t1,t2,...>");
  process.exit(2);
}

const scene = await loadDrawn(slug);
const baked = bakeDrawn(scene);
const motion = new MotionScene(baked, scene.config, programFor(slug));
motion.setLook(pureLook(scene.config, look as Look));
const dir = artDir();
const now = Date.UTC(2026, 11, 13, 12, 7, 0);
const t0 = performance.now();
for (const t of times) {
  const frame = motion.frame(t, now);
  const big = upscale(frame, baked.w, baked.h, 4);
  const file = path.join(dir, `${slug}-${look}-t${t}.png`);
  fs.writeFileSync(file, encodePng(big.w, big.h, big.px));
}
console.log(`${slug} ${look}: ${times.length} frame(s), ${((performance.now() - t0) / times.length).toFixed(2)} ms/frame -> _shots/scenes/`);
