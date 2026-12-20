// Frame loop with the pause rules and a 30 fps cap. Nothing is scheduled while paused. The host supplies the environment so tests can use a fake clock.
import { SceneRenderer } from "./render.ts";
import { TierMonitor } from "./tier.ts";
import type { SceneMachine } from "../state/machine.ts";
import type { Tier } from "./types.ts";

export type LoopEnv = {
  /** Wall clock ms. */
  wall(): number;
  /** Monotonic ms (performance.now). */
  perf(): number;
  raf(cb: (t: number) => void): number;
  caf(id: number): void;
};

export const FRAME_MS = 1000 / 30;

export class SceneLoop {
  private id = 0;
  private last = -1;
  private docHidden = false;
  private inView = true;
  private enabled = true;
  private started = false;
  readonly monitor = new TierMonitor(12, 60);
  frames = 0;
  onTier: ((t: Tier) => void) | null = null;

  constructor(
    private renderer: SceneRenderer,
    private machine: SceneMachine,
    private draw: (px: Uint32Array) => void,
    private env: LoopEnv,
  ) {}

  get running(): boolean {
    return this.id !== 0;
  }
  get paused(): boolean {
    return this.docHidden || !this.inView || !this.enabled || this.renderer.tier === "lite" || !this.started;
  }

  start(): void {
    this.started = true;
    this.sync();
  }
  stop(): void {
    this.started = false;
    this.sync();
  }
  setDocHidden(h: boolean): void {
    this.docHidden = h;
    this.sync();
  }
  setInView(v: boolean): void {
    this.inView = v;
    this.sync();
  }
  setEnabled(e: boolean): void {
    this.enabled = e;
    this.sync();
  }
  setTier(t: Tier): void {
    this.renderer.tier = t;
    this.monitor.reset();
    this.sync();
    this.onTier?.(t);
  }

  private sync(): void {
    if (this.paused) {
      if (this.id) this.env.caf(this.id);
      this.id = 0;
      this.last = -1; // dt after a pause must not jump
    } else if (!this.id) {
      this.id = this.env.raf(this.tick);
    }
  }

  private tick = (t: number): void => {
    this.id = 0;
    if (this.paused) return;
    if (this.last < 0 || t - this.last >= FRAME_MS - 2) {
      const dt = this.last < 0 ? FRAME_MS : t - this.last;
      this.last = t;
      this.step(dt, t);
    }
    this.id = this.env.raf(this.tick);
  };

  /** One frame. Public for tests and for the first paint. */
  step(dtMs: number, t: number): void {
    const t0 = this.env.perf();
    const inp = this.machine.tick(dtMs, this.env.wall(), t);
    this.renderer.frame(this.machine.fx, inp, dtMs);
    this.draw(this.renderer.out);
    this.frames++;
    if (this.monitor.push(this.env.perf() - t0)) this.setTier("lite");
  }
}
