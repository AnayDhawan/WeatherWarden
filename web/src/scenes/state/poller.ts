// Snapshot poll: every 10 min while visible, a refetch on focus if the data is older than that, none while hidden.
// Scene and page text update from the same object passed to `onSnapshot`.
import type { CitySnapshot } from "../../lib/data/types.ts";
import { POLL_MS } from "./machine.ts";

export type PollerEnv = {
  now(): number;
  setTimeout(cb: () => void, ms: number): number;
  clearTimeout(id: number): void;
};

export class SnapshotPoller {
  private timer = 0;
  private hidden = false;
  private lastOk = 0;
  private running = false;
  private inflight = false;

  constructor(
    private fetchSnapshot: () => Promise<CitySnapshot>,
    private onSnapshot: (s: CitySnapshot) => void,
    private env: PollerEnv,
    private intervalMs = POLL_MS,
  ) {}

  get scheduled(): boolean {
    return this.timer !== 0;
  }

  start(initialAt?: number): void {
    this.running = true;
    this.lastOk = initialAt ?? this.env.now();
    this.schedule();
  }
  stop(): void {
    this.running = false;
    this.clear();
  }
  setHidden(h: boolean): void {
    this.hidden = h;
    if (h) this.clear();
    else if (this.running) {
      if (this.env.now() - this.lastOk >= this.intervalMs) void this.poll();
      else this.schedule();
    }
  }
  /** Window focus: refetch if the data is stale. */
  focus(): void {
    if (this.running && !this.hidden && this.env.now() - this.lastOk >= this.intervalMs) void this.poll();
  }

  private clear(): void {
    if (this.timer) this.env.clearTimeout(this.timer);
    this.timer = 0;
  }
  private schedule(): void {
    this.clear();
    if (!this.running || this.hidden) return;
    const wait = Math.max(1000, this.intervalMs - (this.env.now() - this.lastOk));
    this.timer = this.env.setTimeout(() => {
      this.timer = 0;
      void this.poll();
    }, wait);
  }
  private async poll(): Promise<void> {
    if (this.inflight) return;
    this.inflight = true;
    this.clear();
    try {
      const s = await this.fetchSnapshot();
      this.lastOk = this.env.now();
      this.onSnapshot(s);
    } catch {
      // keep the last good snapshot on screen; retry on the normal cadence
    } finally {
      this.inflight = false;
      this.schedule();
    }
  }
}
