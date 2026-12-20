// The motion layer's runner. A city is baked once and lit once a minute (the base frame); every animation frame copies the base frame and lets the
// city's actors draw on top: clouds drifting behind the skyline, boats, traffic, birds, planes, lights. Actors are plain closures over their own seeded
// data and read only the frame context, so a frame is a pure function of (look, t): no state survives between frames and a pause never jumps.
import { type DrawnBaked, type DrawnConfig, type DrawnLook, K_PLAIN, renderDrawn } from "../engine/drawn.ts";
import { pack } from "../engine/color.ts";
import { mixLooks, parseHex, TINT, type LookMix } from "../../lib/sky/looks.ts";
import type { Table } from "./palettes.ts";
import { type Pal, type Px, type Rgb } from "./px.ts";
import type { SpriteDef } from "./sprites.ts";

const sat = (v: number): number => Math.max(0, Math.min(1, v));

/** A day colour that reads as water: blue or teal. */
export function waterColour(hex: string): boolean {
  const [r, g, b] = parseHex(hex);
  return b - r > 20 && b >= g - 34 && g - r > -6;
}

export type MotionCtx = {
  px: Px;
  t: number;
  /** Wall clock (ms since the epoch) for actors that show real time, such as a clock face. */
  now: number;
  mix: LookMix;
  /** 1 in daylight, 0 at night (dawn and dusk count 0.6). */
  dayW: number;
  /** 1 at night, 0 by day. */
  nightW: number;
  /** How much lamps and windows should glow: night plus most of twilight. */
  darkW: number;
  baked: DrawnBaked;
  config: DrawnConfig;
  /** The lit base frame (read only). */
  lit: Uint32Array;
  isSky(x: number, y: number): boolean;
  isWater(x: number, y: number): boolean;
  /** A day colour tinted to the current look. */
  col(c: Rgb): number;
  /** A by-look colour table blended to the current look. */
  table(t: Table): Rgb;
  /** The tinted palette of a sprite, memoised until the look changes. */
  pal(d: SpriteDef): Pal;
};

export type Actor = (c: MotionCtx) => void;
export type MotionProgram = (config: DrawnConfig, baked: DrawnBaked) => Actor[];

const LAMP_DIM: Rgb = [150, 120, 76];
const LAMP_ON: Rgb = [255, 214, 120];
const GLASS_DIM: Rgb = [46, 56, 74];
const RED_DIM: Rgb = [112, 34, 32];
const RED_ON: Rgb = [255, 74, 62];
const GREEN_DIM: Rgb = [30, 92, 52];
const GREEN_ON: Rgb = [84, 255, 128];

export class MotionScene {
  readonly baked: DrawnBaked;
  readonly config: DrawnConfig;
  readonly w: number;
  readonly h: number;
  private readonly lit: Uint32Array;
  private readonly out: Uint32Array;
  private readonly actors: Actor[];
  private readonly waterId: Uint8Array;
  private readonly memo = new Map<SpriteDef, Pal>();
  private tint: [number, number, number] = [1, 1, 1];
  private readonly c: MotionCtx;

  constructor(baked: DrawnBaked, config: DrawnConfig, program: MotionProgram) {
    this.baked = baked;
    this.config = config;
    this.w = baked.w;
    this.h = baked.h;
    this.lit = new Uint32Array(this.w * this.h);
    this.out = new Uint32Array(this.w * this.h);
    // colours that read as water: blue or teal, plain (not sky, windows or faces)
    this.waterId = new Uint8Array(baked.colours.length);
    baked.colours.forEach((hex, i) => {
      if (baked.kind[i] === K_PLAIN && waterColour(hex)) this.waterId[i] = 1;
    });
    const px: Px = { w: this.w, h: this.h, d: this.out };
    this.c = {
      px,
      t: 0,
      now: 0,
      mix: { night: 0, dawn: 0, day: 1, dusk: 0 },
      dayW: 1,
      nightW: 0,
      darkW: 0,
      baked,
      config,
      lit: this.lit,
      isSky: (x, y) => x >= 0 && x < this.w && y >= 0 && y < this.h && baked.sky[y * this.w + x] === 1,
      isWater: (x, y) => x >= 0 && x < this.w && y >= 0 && y < this.h && this.waterId[baked.cells[y * this.w + x]] === 1,
      col: (c) => pack(Math.min(255, c[0] * this.tint[0]), Math.min(255, c[1] * this.tint[1]), Math.min(255, c[2] * this.tint[2])),
      table: (t) => mixLooks(this.c.mix, (l) => t[l]),
      pal: (d) => this.palette(d),
    };
    this.actors = program(config, baked);
    this.setLook({ mix: this.c.mix, sun: config.sun[1] as [number, number] });
  }

  /** Re-light the base frame. Call once a minute, or when the look changes. */
  setLook(look: DrawnLook): void {
    renderDrawn(this.baked, look, this.config.moon, this.lit);
    const m = look.mix;
    const c = this.c;
    c.mix = m;
    c.dayW = sat(m.day + 0.6 * (m.dawn + m.dusk));
    c.nightW = sat(m.night);
    c.darkW = sat(m.night + 0.55 * (m.dawn + m.dusk));
    const t = mixLooks(m, (l) => TINT[l]);
    this.tint = [t[0], t[1], t[2]];
    this.memo.clear();
  }

  /** One frame at scene time t (seconds). The returned buffer is reused: copy it or put it on a canvas before the next call. */
  frame(t: number, now: number = Date.now()): Uint32Array {
    this.out.set(this.lit);
    this.c.t = t;
    this.c.now = now;
    for (const a of this.actors) a(this.c);
    return this.out;
  }

  private palette(d: SpriteDef): Pal {
    let p = this.memo.get(d);
    if (p) return p;
    const dark = this.c.darkW;
    const mixc = (a: Rgb, b: Rgb): number => pack(a[0] + (b[0] - a[0]) * dark, a[1] + (b[1] - a[1]) * dark, a[2] + (b[2] - a[2]) * dark);
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(d.pal)) {
      if (v === "lamp") out[k] = mixc(LAMP_DIM, LAMP_ON);
      else if (v === "glass") out[k] = mixc(GLASS_DIM, LAMP_ON);
      else if (v === "red") out[k] = mixc(RED_DIM, RED_ON);
      else if (v === "green") out[k] = mixc(GREEN_DIM, GREEN_ON);
      else if (v === "white") out[k] = mixc([200, 210, 222], [255, 255, 255]);
      else out[k] = this.c.col(v);
    }
    p = out;
    this.memo.set(d, p);
    return p;
  }
}
