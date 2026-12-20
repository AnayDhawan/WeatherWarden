// Scene state machine: takes snapshots, decides when the scene may change (hysteresis) and eases effect parameters toward their targets over 6-10 s.
// A new discrete state must show in two consecutive snapshots or last 10 min before the scene switches; severe states switch at once.
// Wind speed and direction follow the latest snapshot. Page text and scene read the same stored snapshot (`push`, `describe()`).
import type { CitySnapshot } from "../../lib/data/types.ts";
import { dayWeightMs } from "../engine/time.ts";
import { localDate, seasonWeights } from "../engine/season.ts";
import { newFx, type Fx, type FrameInput, type SceneConfig } from "../engine/types.ts";
import { describeScene, effective, isSevere, stateKey, targetFx, type Described, type Effective } from "./mapping.ts";

export const RAMP_S = 8;
export const SEVERE_RAMP_S = 3;
export const PERSIST_MS = 10 * 60_000;
export const POLL_MS = 10 * 60_000;

const NUM_FIELDS: Array<[keyof Fx, number]> = [
  // [field, units per second at the normal ramp]
  ["cov", 1 / RAMP_S],
  ["blanket", 1 / RAMP_S],
  ["rain", 3 / RAMP_S],
  ["snow", 3 / RAMP_S],
  ["sleet", 1 / RAMP_S],
  ["fog", 1 / RAMP_S],
  ["storm", 1 / RAMP_S],
  ["smog", 1 / RAMP_S],
  ["heat", 1 / RAMP_S],
];

export type MachineOpts = {
  cfg: SceneConfig;
  preview?: boolean;
  /** Override local date (preview ?date=). */
  date?: { y: number; m: number; d: number };
  /** Override time of day: 0 night, 1 day (preview ?time=). */
  tod?: number;
};

export class SceneMachine {
  readonly fx: Fx = newFx();
  readonly target: Fx = newFx();
  readonly input: FrameInput;
  private seasonW: Float32Array;
  private cfg: SceneConfig;
  private preview: boolean;
  private dateOverride?: { y: number; m: number; d: number };
  private todOverride?: number;
  snapshot: CitySnapshot | null = null;
  committed = "";
  private pending = "";
  private pendingCount = 0;
  private pendingSince = 0;
  private srMs = NaN;
  private ssMs = NaN;
  private isDay = true;
  private rampS = RAMP_S;
  private lastSeasonMin = -1;
  private cur: Effective | null = null;

  constructor(opts: MachineOpts) {
    this.cfg = opts.cfg;
    this.preview = !!opts.preview;
    this.dateOverride = opts.date;
    this.todOverride = opts.tod;
    this.seasonW = new Float32Array(Math.max(1, opts.cfg.seasons.length));
    this.seasonW[0] = 1;
    this.input = { tod: 1, seasonW: this.seasonW, timeMs: 0 };
  }

  get effectiveNow(): Effective | null {
    return this.cur;
  }

  /** Accept a snapshot. `nowMs` is wall-clock ms. The first snapshot commits at once and jumps (no crossfade from nothing). */
  push(s: CitySnapshot, nowMs: number): void {
    this.snapshot = s;
    this.srMs = Date.parse(s.now.sunrise);
    this.ssMs = Date.parse(s.now.sunset);
    this.isDay = s.now.isDay;
    const e = effective(s, this.cfg, this.preview);
    const key = stateKey(e);
    const first = this.committed === "";
    if (first || key === this.committed) {
      this.commit(s, e, key, first);
    } else if (isSevere(e)) {
      this.rampS = SEVERE_RAMP_S;
      this.commit(s, e, key, false);
    } else {
      if (key === this.pending) {
        this.pendingCount++;
      } else {
        this.pending = key;
        this.pendingCount = 1;
        this.pendingSince = nowMs;
      }
      if (this.pendingCount >= 2 || nowMs - this.pendingSince >= PERSIST_MS) {
        this.rampS = RAMP_S;
        this.commit(s, e, key, false);
      } else {
        // not yet: keep the committed effects, but follow wind numbers
        this.target.windKmh = s.now.windKmh;
        this.target.windDirDeg = s.now.windDirDeg;
      }
    }
    this.refreshSeason(nowMs, true);
  }

  private commit(s: CitySnapshot, e: Effective, key: string, jump: boolean): void {
    this.committed = key;
    this.pending = "";
    this.pendingCount = 0;
    this.cur = e;
    targetFx(s, this.cfg, e, this.target);
    if (jump) {
      Object.assign(this.fx, this.target);
      if (this.fx.snow > 0.2) this.fx.snowCover = 0.55;
    }
  }

  private refreshSeason(nowMs: number, force = false): void {
    const min = Math.floor(nowMs / 60_000);
    if (!force && min === this.lastSeasonMin && !this.dateOverride) return;
    this.lastSeasonMin = min;
    const d = this.dateOverride ?? localDate(this.cfg.tz, nowMs);
    seasonWeights(this.cfg.seasons, d.y, d.m, d.d, this.seasonW);
  }

  /** Preview hooks. */
  setDate(d: { y: number; m: number; d: number } | undefined): void {
    this.dateOverride = d;
    this.refreshSeason(Date.now(), true);
  }
  setTod(t: number | undefined): void {
    this.todOverride = t;
  }

  /** Advance by dtMs at wall-clock nowMs. Returns the frame input for the renderer (same object each call). */
  tick(dtMs: number, nowMs: number, timeMs: number): FrameInput {
    const dt = Math.min(0.25, Math.max(0, dtMs / 1000));
    const k = RAMP_S / this.rampS;
    const fx = this.fx;
    const tg = this.target;
    for (let i = 0; i < NUM_FIELDS.length; i++) {
      const f = NUM_FIELDS[i][0];
      const step = NUM_FIELDS[i][1] * k * dt;
      const d = (tg[f] as number) - (fx[f] as number);
      (fx[f] as number) += d > step ? step : d < -step ? -step : d;
    }
    // wind numbers follow quickly, direction by the short way round
    fx.windKmh += (tg.windKmh - fx.windKmh) * Math.min(1, dt * 0.5);
    let dd = ((tg.windDirDeg - fx.windDirDeg + 540) % 360) - 180;
    dd *= Math.min(1, dt * 0.5);
    fx.windDirDeg = (fx.windDirDeg + dd + 360) % 360;
    fx.windBand = tg.windBand;
    // snow cap: builds slowly while it snows, melts slowly after
    if (fx.snow > 0.2) fx.snowCover = Math.min(1, fx.snowCover + dt / 240);
    else fx.snowCover = Math.max(0, fx.snowCover - dt / 900);
    this.refreshSeason(nowMs);
    this.input.timeMs = timeMs;
    this.input.tod = this.todOverride ?? dayWeightMs(nowMs, this.srMs, this.ssMs, this.isDay);
    return this.input;
  }

  /** Icon and one line of text from the stored snapshot (same object the scene reads). */
  describe(): Described | null {
    return this.snapshot ? describeScene(this.snapshot, this.cfg, this.preview) : null;
  }
}
