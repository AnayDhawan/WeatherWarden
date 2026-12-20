#!/usr/bin/env node
// Runtime budget check: `npm run perf` runs the scene frame-time harness (scripts/scenes/bench.ts), every state of every built city under 3 ms/frame,
// and under 8 ms/frame with a 4x slowdown factor. Still PENDING, needs a browser: real 4x CPU throttle p95, 30 min heap stability, hidden-tab CPU.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const r = spawnSync(process.execPath, [path.join(root, "scripts", "scenes", "bench.ts")], { stdio: "inherit" });
console.log("pending (P9-03): browser 4x throttle p95, 30-min memory run, hidden-tab CPU");
process.exit(r.status ?? 1);
