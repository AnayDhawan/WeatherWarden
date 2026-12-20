// Scene renderer: CPU only and canvas-free. It fills a Uint32Array (RGBA, cell resolution) that the browser draws and Node scripts encode to PNG, so tests match users.
// Layers back to front: sky, sun/moon + stars, clouds + blanket, far terrain, skyline + landmarks, mid ground, flora, ambient, particles, weather tint.
import { bake, bayer, LEAF1, LEAF3, SNOWTOK, T, WIN, type Baked, type RSprite } from "./bake.ts";
import { lum, pack, parseHex } from "./color.ts";
import { hash2, mulberry32 } from "./prng.ts";
import { pickIndex } from "./season.ts";
import type { Fx, FrameInput, SceneAssets, Tier } from "./types.ts";

const TINT_NAMES = ["overcast", "rain", "storm", "snow", "fog", "smoke", "heat"] as const;
const TINT_DEFAULT: Record<(typeof TINT_NAMES)[number], [string, number]> = {
  overcast: ["#6B7F86", 0.55],
  rain: ["#44606B", 0.45],
  storm: ["#2F414E", 0.45],
  snow: ["#BFD3DA", 0.35],
  fog: ["#C9D6D8", 0.5],
  smoke: ["#A39A82", 0.6],
  heat: ["#F0C58A", 0.18],
};

export const CAPS = { rain: 120, snow: 100, dust: 24, cloud: 14 };

type Cloud = { w: number; h: number; cells: Uint8Array };

function makeCloud(rnd: () => number): Cloud {
  const w = 16 + Math.floor(rnd() * 22);
  const h = 6 + Math.floor(rnd() * 5);
  const cells = new Uint8Array(w * h);
  const puffs = 4 + Math.floor(rnd() * 3);
  for (let p = 0; p < puffs; p++) {
    const cx = 3 + ((p + rnd() * 0.8) / puffs) * (w - 6);
    // taller puffs toward the middle, small ones at the edges
    const mid = 1 - Math.abs(cx - w / 2) / (w / 2);
    const r = 2 + rnd() * 1.5 + mid * (h * 0.45);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - cx) / (r * 1.1);
        const dy = (y - (h - 1 - r * 0.55)) / r;
        if (dx * dx + dy * dy <= 1) cells[y * w + x] = 1;
      }
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cells[y * w + x] && (y >= h - 2 || (y >= h - 3 && x > w * 0.6))) cells[y * w + x] = 2;
  return { w, h, cells };
}

export type RendererOpts = { mobile?: boolean; tier?: Tier };

export class SceneRenderer {
  readonly w: number;
  readonly h: number;
  readonly out: Uint32Array;
  readonly baked: Baked;
  readonly assets: SceneAssets;
  tier: Tier;
  mobile: boolean;

  private lut = new Uint32Array(256);
  private tintRgb = new Float32Array(TINT_NAMES.length * 3);
  private tintStr = new Float32Array(TINT_NAMES.length);
  private tintAmt = new Float32Array(TINT_NAMES.length);
  private rowShift: Int8Array;
  private heatShift: Int8Array;
  private clouds: Cloud[] = [];
  private cx: Float32Array;
  private cy: Float32Array;
  private cs: Float32Array;
  private ct: Uint8Array;
  // particles
  private rx: Float32Array;
  private ry: Float32Array;
  private rv: Float32Array;
  private rl: Float32Array;
  private rb: Float32Array;
  private rs: Float32Array; // splash timer (s)
  private sx: Float32Array;
  private sy: Float32Array;
  private sv: Float32Array;
  private sz: Uint8Array;
  private dx: Float32Array;
  private dy: Float32Array;
  private dv: Float32Array;
  private lastT = -1;
  private rndL = mulberry32(0);
  private flashStart = -1e9;
  private flashNext = -1;
  private lift = 0;
  private ambientIds: string[] = [];
  private ambientSeason: Uint8Array;
  private leafSlot: number;
  private dustSlot: number;
  private ix: Record<string, number>;
  private fxRef: Fx | null = null;
  private noTint: Uint8Array;
  private cn = { rain: 0, snow: 0, dust: 0 };

  constructor(assets: SceneAssets, opts: RendererOpts = {}) {
    this.assets = assets;
    this.baked = bake(assets);
    this.w = this.baked.w;
    this.h = this.baked.h;
    this.out = new Uint32Array(this.w * this.h);
    this.tier = opts.tier ?? "standard";
    this.mobile = !!opts.mobile;
    this.rowShift = new Int8Array(this.h);
    this.heatShift = new Int8Array(this.h);
    const cfg = assets.config;
    const seed = cfg.seed;
    const rnd = mulberry32(seed + 1000);
    for (let i = 0; i < 6; i++) this.clouds.push(makeCloud(rnd));
    const N = CAPS.cloud;
    this.cx = new Float32Array(N);
    this.cy = new Float32Array(N);
    this.cs = new Float32Array(N);
    this.ct = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      this.cx[i] = rnd() * (this.w + 40) - 20;
      this.cy[i] = 3 + rnd() * Math.max(4, cfg.horizonY - 18);
      this.cs[i] = 0.6 + rnd() * 0.9;
      this.ct[i] = Math.floor(rnd() * this.clouds.length);
    }
    const pr = mulberry32(seed + 2000);
    this.rx = new Float32Array(CAPS.rain);
    this.ry = new Float32Array(CAPS.rain);
    this.rv = new Float32Array(CAPS.rain);
    this.rl = new Float32Array(CAPS.rain);
    this.rb = new Float32Array(CAPS.rain);
    this.rs = new Float32Array(CAPS.rain);
    this.sx = new Float32Array(CAPS.snow);
    this.sy = new Float32Array(CAPS.snow);
    this.sv = new Float32Array(CAPS.snow);
    this.sz = new Uint8Array(CAPS.snow);
    this.dx = new Float32Array(CAPS.dust);
    this.dy = new Float32Array(CAPS.dust);
    this.dv = new Float32Array(CAPS.dust);
    const gy = cfg.terrain.groundY;
    for (let i = 0; i < CAPS.rain; i++) {
      this.rx[i] = pr() * this.w;
      this.ry[i] = pr() * this.h;
      this.rv[i] = 0.8 + pr() * 0.5;
      this.rl[i] = gy + 2 + pr() * (this.h - gy - 3);
      this.rb[i] = this.rl[i];
    }
    for (let i = 0; i < CAPS.snow; i++) {
      this.sx[i] = pr() * this.w;
      this.sy[i] = pr() * this.h;
      this.sv[i] = 0.7 + pr() * 0.6;
      this.sz[i] = 1 + Math.floor(pr() * 3);
    }
    for (let i = 0; i < CAPS.dust; i++) {
      this.dx[i] = pr() * this.w;
      this.dy[i] = gy - 12 + pr() * 22;
      this.dv[i] = 0.6 + pr() * 0.8;
    }
    this.ix = this.baked.pal.index;
    this.noTint = new Uint8Array(this.baked.pal.n);
    for (const nm of ["rain", "snow", "star"]) this.noTint[this.ix[nm]] = 1;
    this.leafSlot = this.ix.leafy2;
    this.dustSlot = this.ix.dust;
    // seasonal ambients
    this.ambientIds = cfg.ambient.map((a) => a.id);
    this.ambientSeason = new Uint8Array(cfg.ambient.length * Math.max(1, cfg.seasons.length));
    cfg.ambient.forEach((a, ai) => {
      let listed = false;
      cfg.seasons.forEach((s, si) => {
        if (s.ambient?.includes(a.id)) {
          this.ambientSeason[ai * cfg.seasons.length + si] = 1;
          listed = true;
        }
      });
      if (!listed) for (let si = 0; si < cfg.seasons.length; si++) this.ambientSeason[ai * cfg.seasons.length + si] = 1;
    });
    for (let i = 0; i < TINT_NAMES.length; i++) {
      const [hex, str] = cfg.tint[TINT_NAMES[i]] ?? TINT_DEFAULT[TINT_NAMES[i]];
      const c = parseHex(hex);
      this.tintRgb[i * 3] = c[0];
      this.tintRgb[i * 3 + 1] = c[1];
      this.tintRgb[i * 3 + 2] = c[2];
      this.tintStr[i] = str;
    }
    this.rndL = mulberry32(seed + 3000);
  }

  /** Light a frame: LUT from season weights, time of day, weather tints and lightning. */
  private buildLut(fx: Fx, inp: FrameInput): void {
    const pal = this.baked.pal;
    const n = pal.n;
    const sw = inp.seasonW;
    const ns = pal.seasonDay.length;
    const tod = inp.tod;
    const ta = this.tintAmt;
    ta[0] = fx.blanket * this.tintStr[0];
    ta[1] = Math.min(1, fx.rain / 1.5) * this.tintStr[1];
    ta[2] = fx.storm * this.tintStr[2];
    ta[3] = Math.min(1, fx.snow / 1.5) * this.tintStr[3];
    ta[4] = fx.fog * this.tintStr[4];
    ta[5] = fx.smog * this.tintStr[5];
    ta[6] = fx.heat * this.tintStr[6];
    const lift = this.lift;
    for (let i = 0; i < n; i++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let s = 0; s < ns; s++) {
        const wgt = ns === 1 ? 1 : sw[s];
        if (wgt === 0) continue;
        const d = pal.seasonDay[s];
        const nn = pal.seasonNight[s];
        r += wgt * (nn[i * 3] + (d[i * 3] - nn[i * 3]) * tod);
        g += wgt * (nn[i * 3 + 1] + (d[i * 3 + 1] - nn[i * 3 + 1]) * tod);
        b += wgt * (nn[i * 3 + 2] + (d[i * 3 + 2] - nn[i * 3 + 2]) * tod);
      }
      for (let t = 0; t < TINT_NAMES.length; t++) {
        const a = this.noTint[i] ? 0 : ta[t];
        if (a < 0.002) continue;
        const l = Math.min(1, (lum(r, g, b) / 255) * 1.1 + 0.04);
        r += (this.tintRgb[t * 3] * l - r) * a;
        g += (this.tintRgb[t * 3 + 1] * l - g) * a;
        b += (this.tintRgb[t * 3 + 2] * l - b) * a;
      }
      if (lift > 0.001) {
        r += (234 - r) * lift;
        g += (246 - g) * lift;
        b += (255 - b) * lift;
      }
      this.lut[i] = pack(r, g, b);
    }
  }

  /** Draw one frame into `out`. `dtMs` is time since the previous frame (clamped). */
  frame(fx: Fx, inp: FrameInput, dtMs: number): void {
    this.fxRef = fx;
    const W = this.w;
    const H = this.h;
    const cfg = this.assets.config;
    const bk = this.baked;
    const out = this.out;
    const lut = this.lut;
    const t = inp.timeMs;
    const dt = Math.min(0.1, Math.max(0, dtMs / 1000));
    const hz = cfg.horizonY;
    const std = this.tier === "standard";

    // lightning: one slow brighten (1.8 s), at most one per 5 s
    if (fx.storm > 0.5) {
      if (this.flashNext < 0) this.flashNext = t + 2000 + this.rndL() * 4000;
      if (t >= this.flashNext) {
        this.flashStart = t;
        this.flashNext = t + 5000 + this.rndL() * 7000;
      }
    } else this.flashNext = -1;
    const fp = (t - this.flashStart) / 1800;
    this.lift = fp >= 0 && fp <= 1 ? 0.38 * Math.sin(Math.PI * fp) ** 2 : 0;

    this.buildLut(fx, inp);

    // row shifts: water waves and heat shimmer
    const rs = this.rowShift;
    const hs = this.heatShift;
    rs.fill(0);
    hs.fill(0);
    if (bk.water) {
      let amp = 0;
      const sl = cfg.seasons;
      for (let s = 0; s < sl.length; s++) amp += (inp.seasonW[s] ?? 0) * (sl[s].water?.waveAmp ?? 0.6);
      if (sl.length === 0) amp = 0.6;
      amp *= 0.7 + Math.min(1, fx.windKmh / 40) * 0.8 + fx.rain * 0.1;
      for (let y = bk.water.y0; y <= bk.water.y1; y++) rs[y] = Math.round(amp * Math.sin(t * 0.0016 + y * 1.3));
    }
    if (std && fx.heat > 0.05) {
      for (let y = Math.max(0, hz - 8); y <= hz + 1; y++) hs[y] = Math.round(fx.heat * 1.2 * Math.sin(t * 0.004 + y * 1.9));
    }

    // 1. sky
    const sky = bk.sky;
    for (let i = 0; i < W * H; i++) out[i] = lut[sky[i]];

    // 2. orb and stars
    const tod = inp.tod;
    const orbVis = 1 - fx.blanket * 0.92 - fx.fog * 0.3;
    if (orbVis > 0.02) {
      const ox = bk.orb.x;
      const oy = bk.orb.y;
      for (let y = -6; y <= 6; y++) {
        for (let x = -6; x <= 6; x++) {
          const d2 = x * x + y * y;
          const px = ox + x;
          const py = oy + y;
          if (px < 0 || px >= W || py < 0 || py >= H || d2 > 36) continue;
          const core = d2 <= 16 && (tod > 0.5 || (x - 2) * (x - 2) + (y + 1) * (y + 1) > 12);
          if (bayer(px, py) > orbVis) continue;
          if (core) out[py * W + px] = lut[this.ix.orb];
          else if (d2 <= 36 && ((px + py) & 1) === 0) out[py * W + px] = lut[this.ix.orbHalo];
        }
      }
    }
    const nightW = (1 - tod) * (1 - fx.blanket) * (1 - fx.fog);
    if (nightW > 0.05) {
      const st = bk.stars;
      for (let i = 0; i < st.length; i += 2) {
        if (nightW < bayer(st[i], st[i + 1]) || ((t >> 10) + i) % 9 === 0) continue;
        out[st[i + 1] * W + st[i]] = lut[this.ix.star];
      }
    }

    // 3. clouds and blanket
    const wdir = -Math.sin((fx.windDirDeg * Math.PI) / 180);
    const cspeed = wdir * (0.8 + fx.windKmh * 0.15);
    const N = CAPS.cloud;
    const covN = fx.cov * N;
    for (let i = 0; i < N; i++) {
      this.cx[i] += cspeed * this.cs[i] * dt;
      const c = this.clouds[this.ct[i]];
      if (this.cx[i] > W + 4) this.cx[i] = -c.w - 4;
      else if (this.cx[i] < -c.w - 4) this.cx[i] = W + 4;
      const alpha = Math.min(1, Math.max(0, covN - i));
      if (alpha <= 0) continue;
      const x0 = Math.round(this.cx[i]);
      const y0 = Math.round(this.cy[i]);
      for (let yy = 0; yy < c.h; yy++) {
        const py = y0 + yy;
        if (py < 0 || py >= hz) continue;
        for (let xx = 0; xx < c.w; xx++) {
          const v = c.cells[yy * c.w + xx];
          const px = x0 + xx;
          if (!v || px < 0 || px >= W) continue;
          if (alpha < 1 && bayer(px, py) > alpha) continue;
          out[py * W + px] = lut[v === 1 ? this.ix.cloud1 : this.ix.cloud2];
        }
      }
    }
    if (fx.blanket > 0.02) {
      const off = Math.floor(t * 0.001 * cspeed * 0.6);
      for (let y = 0; y < hz; y++) {
        const edge = fx.blanket * (1.2 - (y / hz) * 0.3);
        for (let x = 0; x < W; x++) {
          const blob = hash2((x + off) >> 4, y >> 2, cfg.seed + 77) * 0.55 + hash2((x + off) >> 2, y >> 1, cfg.seed + 78) * 0.25 + bayer(x, y) * 0.2;
          if (blob < edge) out[y * W + x] = lut[hash2((x + off) >> 1, y >> 1, cfg.seed + 79) > 0.82 ? this.ix.cloud1 : this.ix.cloud2];
        }
      }
    }

    // 4. static foreground (far terrain, skyline, water, ground) with row shifts and fog dither
    const fore = bk.fore;
    const layer = bk.layer;
    const fogA = fx.fog;
    const wm = bk.wmask;
    for (let y = 0; y < H; y++) {
      const ws = rs[y];
      const hsh = hs[y];
      const row = y * W;
      for (let x = 0; x < W; x++) {
        let sx = x;
        if (ws !== 0 && wm[row + x]) {
          const c = x + ws;
          if (c >= 0 && c < W && wm[row + c]) sx = c;
        } else if (hsh !== 0 && !wm[row + x]) {
          const c = x + hsh;
          if (c >= 0 && c < W && !wm[row + c]) sx = c;
        }
        const v = fore[row + sx];
        if (v === T) continue;
        const l = layer[row + sx];
        if (fogA > 0.01 && l < 3) {
          const k = fogA * (l === 0 ? 1 : l === 1 ? 0.62 : 0.25);
          if (bayer(x, y) < k) {
            out[row + x] = lut[this.ix.fog];
            continue;
          }
        }
        out[row + x] = lut[v];
      }
    }

    // 5. roof snow caps
    if (fx.snowCover > 0.01) {
      const n = Math.floor(bk.roof.length * Math.min(1, fx.snowCover));
      const sn = lut[this.ix.snow];
      for (let i = 0; i < n; i++) out[bk.roof[i]] = sn;
    }

    // 6. flora
    this.drawFlora(fx, inp, t);

    // 7. ambient
    this.drawAmbient(inp, t);

    // 8. particles
    if (std) this.drawParticles(fx, dt);
    this.lastT = t;
  }

  private blit(s: RSprite, frame: number, px: number, py: number, flip: boolean, leaf: readonly number[] | null, sway: number, snow: number, seed: number): void {
    const W = this.w;
    const H = this.h;
    const f = s.frames[frame % s.frames.length];
    const lut = this.lut;
    const out = this.out;
    for (let y = 0; y < s.h; y++) {
      const yy = py + y;
      if (yy < 0 || yy >= H) continue;
      const off = y < s.h * 0.55 ? sway : 0;
      for (let x = 0; x < s.w; x++) {
        let v = f[y * s.w + (flip ? s.w - 1 - x : x)];
        if (v === T) continue;
        if (v >= LEAF1 && v <= LEAF3) {
          if (!leaf) continue;
          v = leaf[v - LEAF1];
        } else if (v === WIN) v = this.ix.win;
        else if (v === SNOWTOK) v = this.ix.snow;
        const xx = px + x + off;
        if (xx < 0 || xx >= W) continue;
        out[yy * W + xx] = lut[v];
      }
    }
    if (snow > 0.02) {
      const sn = lut[this.ix.snow];
      const tops = s.tops;
      for (let k = 0; k < tops.length; k++) {
        if (hash2(tops[k], seed, 5) >= snow) continue;
        const cell = tops[k];
        const lx = cell % s.w;
        const ly = (cell - lx) / s.w;
        const x = px + (flip ? s.w - 1 - lx : lx) + (ly < s.h * 0.55 ? sway : 0);
        const y = py + ly;
        if (x >= 0 && x < W && y >= 0 && y < H) out[y * W + x] = sn;
      }
    }
  }

  private drawFlora(fx: Fx, inp: FrameInput, t: number): void {
    const cfg = this.assets.config;
    const seasons = cfg.seasons;
    const pal = this.baked.pal;
    const band = fx.windBand;
    const dir = -Math.sin((fx.windDirDeg * Math.PI) / 180) >= 0 ? 1 : -1;
    const fl = this.baked.flora;
    for (let i = 0; i < fl.length; i++) {
      const f = fl[i];
      const si = seasons.length ? pickIndex(inp.seasonW, f.t) : 0;
      const variant = seasons.length ? seasons[si].flora : "leafy";
      const leaf = variant === "bare" ? null : pal.leaf[variant];
      let sway = 0;
      if (f.sway && band >= 1) {
        const period = band === 1 ? 900 : band === 2 ? 520 : 340;
        const tog = Math.floor(t / period + f.phase * 3) & 1;
        sway = tog * dir * (band >= 3 ? 2 : 1);
      }
      this.blit(f.sprite, 0, f.x, f.y - f.sprite.h + 1, f.flip, leaf, sway, fx.snowCover, i);
    }
  }

  private drawAmbient(inp: FrameInput, t: number): void {
    const cfg = this.assets.config;
    const ns = Math.max(1, cfg.seasons.length);
    for (let ai = 0; ai < cfg.ambient.length; ai++) {
      const a = cfg.ambient[ai];
      let wgt = 0;
      for (let s = 0; s < ns; s++) if (this.ambientSeason[ai * ns + s]) wgt += cfg.seasons.length ? inp.seasonW[s] : 1;
      if (wgt < 0.5) continue;
      const sp = this.baked.sprites[a.sprite];
      if (!sp) continue;
      const ax0 = a.x0 ?? 0;
      const ax1 = a.x1 ?? this.w;
      const span = ax1 - ax0 + sp.w + 8;
      let x = (t * 0.001 * Math.abs(a.speed) + hash2(ai, 3, cfg.seed) * span) % span;
      if (x < 0) x += span;
      const px = Math.round(ax0 - sp.w + 4 + (a.speed >= 0 ? x : span - x));
      const fr = Math.floor(t / (a.frameMs ?? 400));
      const py = a.y + Math.round((a.bob ?? 0) * Math.sin(t * 0.0012 + ai));
      this.blit(sp, fr, px, py, a.speed < 0, null, 0, 0, ai);
    }
  }

  private put(x: number, y: number, v: number): void {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || xi >= this.w || yi < 0 || yi >= this.h) return;
    this.out[yi * this.w + xi] = v;
  }

  private drawParticles(fx: Fx, dt: number): void {
    const W = this.w;
    const H = this.h;
    const lut = this.lut;
    const wx = -Math.sin((fx.windDirDeg * Math.PI) / 180);
    const wspd = fx.windKmh;
    // rain
    const cn = this.counts(fx, this.cn);
    const rn = cn.rain;
    if (rn > 0) {
      const slant = Math.max(-1, Math.min(1, (wx * wspd) / 45)) * 0.9;
      const len = fx.rain > 2 ? 4 : fx.rain > 1 ? 3 : 2;
      const col = lut[fx.sleet > 0.5 ? this.ix.snow : this.ix.rain];
      for (let i = 0; i < rn; i++) {
        if (this.rs[i] > 0) {
          this.rs[i] -= dt;
          const x = this.rx[i];
          const y = this.rl[i];
          if (this.rs[i] > 0.06) {
            this.put(x - 1, y, col);
            this.put(x + 1, y, col);
            this.put(x, y - 1, col);
          } else {
            // the splash widens into a ripple before it fades
            this.put(x - 2, y, col);
            this.put(x + 2, y, col);
          }
          if (this.rs[i] <= 0) {
            this.ry[i] = -(i % 7);
            this.rx[i] = (this.rx[i] + 37.3 + i * 11) % W;
            this.rl[i] = this.rb[i];
          }
          continue;
        }
        this.ry[i] += 62 * this.rv[i] * dt;
        this.rx[i] += slant * 62 * this.rv[i] * dt;
        if (this.rx[i] < 0) this.rx[i] += W;
        else if (this.rx[i] >= W) this.rx[i] -= W;
        // rain that meets a roof splashes there instead of falling through it
        const cy = this.ry[i] | 0;
        if (cy >= 0 && cy < H && this.baked.roofMask[cy * W + (this.rx[i] | 0)] && this.ry[i] < this.rb[i]) {
          this.rl[i] = cy;
          this.rs[i] = 0.12;
          continue;
        }
        if (this.ry[i] >= this.rl[i]) {
          this.rs[i] = 0.12;
          continue;
        }
        for (let k = 0; k < len; k++) this.put(this.rx[i] - slant * k, this.ry[i] - k, col);
      }
    }
    // snow
    const sn = cn.snow;
    if (sn > 0) {
      const col = lut[this.ix.snow];
      for (let i = 0; i < sn; i++) {
        this.sy[i] += (5 + this.sz[i] * 3) * this.sv[i] * dt;
        this.sx[i] += ((wx * wspd) / 6 + Math.sin(this.sy[i] * 0.35 + i) * 2.2) * dt;
        if (this.sy[i] >= H) {
          this.sy[i] = -1;
          this.sx[i] = (this.sx[i] + 53 + i * 7) % W;
        }
        if (this.sx[i] < 0) this.sx[i] += W;
        else if (this.sx[i] >= W) this.sx[i] -= W;
        const x = this.sx[i];
        const y = this.sy[i];
        this.put(x, y, col);
        if (this.sz[i] >= 2) this.put(x + 1, y, col);
        if (this.sz[i] === 3) {
          this.put(x, y - 1, col);
          this.put(x, y + 1, col);
        }
      }
    }
    // leaves / dust (windy only)
    if (fx.windBand >= 2) {
      const dn = cn.dust;
      const cfg = this.assets.config;
      const col = lut[cfg.weatherBias.dust ? this.dustSlot : this.leafSlot];
      for (let i = 0; i < dn; i++) {
        this.dx[i] += wx * (wspd * 0.5 + 6) * this.dv[i] * dt;
        this.dy[i] += Math.sin(this.dx[i] * 0.4 + i) * 6 * dt;
        if (this.dx[i] < 0) this.dx[i] += W;
        else if (this.dx[i] >= W) this.dx[i] -= W;
        this.put(this.dx[i], this.dy[i], col);
        if (i % 3 === 0) this.put(this.dx[i] + 1, this.dy[i], col);
      }
    }
  }

  /** Active particle counts for an Fx (caps from BUILD_PLAN section 3, halved on mobile). */
  counts(fx: Fx, out: { rain: number; snow: number; dust: number } = { rain: 0, snow: 0, dust: 0 }): { rain: number; snow: number; dust: number } {
    const half = this.mobile ? 0.5 : 1;
    out.rain = Math.round(CAPS.rain * half * Math.min(1, fx.rain / 3));
    out.snow = Math.round(CAPS.snow * half * Math.min(1, fx.snow / 3));
    out.dust = fx.windBand >= 2 ? Math.round(CAPS.dust * half * (fx.windBand === 2 ? 0.5 : 1)) : 0;
    return out;
  }

  /** Allocation-free pixel read for tests: packed ABGR of a cell. */
  px(x: number, y: number): number {
    return this.out[y * this.w + x];
  }

  get currentFx(): Fx | null {
    return this.fxRef;
  }
}
