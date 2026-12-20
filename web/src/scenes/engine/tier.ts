/** Quality tiers: lite = static poster + weather icon, standard = animated canvas. */
import type { Tier } from "./types.ts";

export type Animations = "auto" | "on" | "off";

export type TierEnv = {
  reducedMotion: boolean;
  saveData: boolean;
  /** navigator.deviceMemory in GB, if known. */
  deviceMemory?: number;
};

/** Lite is forced by reduced motion, save-data, low memory (auto), or the user setting "off". "on" is an explicit user choice. */
export function chooseTier(setting: Animations, env: TierEnv): Tier {
  if (setting === "off") return "lite";
  if (setting === "on") return "standard";
  if (env.reducedMotion || env.saveData) return "lite";
  if (env.deviceMemory !== undefined && env.deviceMemory <= 2) return "lite";
  return "standard";
}

/** Runtime monitor: average frame cost over a window above the limit means drop standard to lite. */
export class TierMonitor {
  private buf: Float32Array;
  private n = 0;
  private i = 0;
  private sum = 0;
  constructor(
    private limitMs = 12,
    private window = 60,
  ) {
    this.buf = new Float32Array(window);
  }
  /** Returns true when the tier should drop. */
  push(frameMs: number): boolean {
    this.sum += frameMs - this.buf[this.i];
    this.buf[this.i] = frameMs;
    this.i = (this.i + 1) % this.window;
    if (this.n < this.window) this.n++;
    return this.n === this.window && this.sum / this.window > this.limitMs;
  }
  reset(): void {
    this.buf.fill(0);
    this.n = 0;
    this.i = 0;
    this.sum = 0;
  }
}
