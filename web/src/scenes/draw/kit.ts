// Draw kit helpers: the shared pieces the approved illustration programs call, ported to TypeScript.
// Sources: design/scenes/illustrations/source/{illus,illus2,illus3,illus4}.py. Only helpers an approved function calls are here.
// Light comes from the top-left; a ramp is (light, mid, dark, outline).
import { FACE, GLOW, SEE, SKY, WIN } from "../../lib/sky/looks.ts";
import { Canvas, H, ipy, type Pt, rpy, UNSET, W } from "./canvas.ts";
import { Rng } from "./rng.ts";

export { FACE, GLOW, SEE, SKY, WIN };

export type Ramp = readonly [string, string, string, string];

export const STONE: Ramp = ["#E7DFCF", "#CFC4AE", "#A89C84", "#6B604F"];
export const BASALT: Ramp = ["#DACBAA", "#BBA784", "#8E7D5F", "#54493A"];
export const ROOF: Ramp = ["#E8794F", "#CB5535", "#8F3A24", "#5A2316"];
export const SAND: Ramp = ["#D6704E", "#B04A32", "#7E3022", "#4A1C14"];
export const MARBLE: Ramp = ["#FFFFFF", "#F4EFE6", "#CFC8BC", "#8A8478"];
export const WHITE = "#F3F6F6";
/** Granite. */
export const GR: Ramp = ["#DAD3C5", "#BDB5A5", "#8F8878", "#5B564B"];
export const GOLD = "#F2C14E";
/** Bridge orange (muted, not the risk-scale red). */
export const ORANGE: Ramp = ["#EE7A4E", "#C9482C", "#8A2C1C", "#4F160E"];
/** Weathered copper. */
export const GREEN: Ramp = ["#8FE0C0", "#34A98C", "#1F6F5F", "#0F3F36"];

/** The 10-band day sky down to `horizon`, with a 2-row checker dither between bands. */
export function sky(c: Canvas, horizon: number): void {
  const n = SKY.length;
  const step = horizon / n;
  for (let y = 0; y < horizon; y++) {
    const i = Math.min(n - 1, ipy(y / step));
    const col = SKY[i];
    const rem = (i + 1) * step - y;
    if (i + 1 < n && rem <= 2.0) {
      for (let x = 0; x < W; x++) c.P(x, y, (x + y) % 2 === 0 ? SKY[i + 1] : SKY[i]);
      continue;
    }
    c.R(0, y, W - 1, y, col);
  }
}

/** Half-ellipse dome standing on row `by`. */
export function dome(c: Canvas, cx: number, by: number, r: number, hh: number, ramp: Ramp, fin = true): void {
  const [l, m, d, o] = ramp;
  const top = by - hh;
  for (let y = top; y <= by; y++) {
    const t = (by - y) / Math.max(1, hh);
    const hw = r * Math.sqrt(Math.max(0, 1 - t * t));
    const xl = rpy(cx - hw);
    const xr = rpy(cx + hw);
    c.R(xl, y, xr, y, m);
    const wd = xr - xl;
    if (wd >= 3) {
      c.R(xl, y, xl + Math.max(0, Math.floor(wd / 4)), y, l);
      c.R(xr - Math.max(0, Math.floor(wd / 3)), y, xr, y, d);
    }
    c.P(xl - 1, y, o);
    c.P(xr + 1, y, o);
  }
  for (let x = cx - 2; x < cx + 3; x++) c.P(x, top - 1, o);
  if (fin) {
    c.R(cx, top - 5, cx, top - 2, o);
    c.P(cx, top - 6, l);
  }
}

/** Arched opening, bottom row inclusive, width w, total height h. */
export function arch(c: Canvas, x: number, bottom: number, w: number, h: number, fill: string, rim?: string): void {
  const r = w / 2;
  const cx = x + r - 0.5;
  for (let y = bottom - h + 1; y <= bottom; y++) {
    let xl: number;
    let xr: number;
    if (y >= bottom - h + 1 + r) {
      xl = x;
      xr = x + w - 1;
    } else {
      const t = (bottom - h + 1 + r - y) / r;
      const hw = r * Math.sqrt(Math.max(0, 1 - t * t));
      xl = rpy(cx - hw + 0.5);
      xr = rpy(cx + hw - 0.5);
    }
    if (xr >= xl) {
      if (rim) {
        c.P(xl - 1, y, rim);
        c.P(xr + 1, y, rim);
      }
      c.R(xl, y, xr, y, fill);
    }
  }
  if (rim) for (let xx = x + 1; xx < x + w - 1; xx++) c.P(xx, bottom - h, rim);
}

/** Pointed arch: straight sides up to the spring line, then a pointed head. */
export function parch(c: Canvas, x: number, bottom: number, w: number, h: number, fill: string, rim?: string): void {
  const hwm = w / 2;
  const cx = x + w / 2 - 0.5;
  const rise = ipy(w * 0.95);
  const top = bottom - h + 1;
  for (let y = top; y <= bottom; y++) {
    let xl: number;
    let xr: number;
    if (y >= top + rise) {
      xl = x;
      xr = x + w - 1;
    } else {
      const t = (top + rise - y) / rise;
      const hw = hwm * (1 - Math.pow(t, 1.7));
      xl = rpy(cx - hw + 0.5);
      xr = rpy(cx + hw - 0.5);
    }
    if (xr >= xl) {
      if (rim) {
        c.P(xl - 1, y, rim);
        c.P(xr + 1, y, rim);
      }
      c.R(xl, y, xr, y, fill);
    }
  }
}

export function shadeRect(c: Canvas, x0: number, y0: number, x1: number, y1: number, ramp: Ramp, litLeft = 2, shadeRight = 2, top = 0): void {
  const [l, m, d, o] = ramp;
  c.R(x0 - 1, y0 - 1, x1 + 1, y1 + 1, o);
  c.R(x0, y0, x1, y1, m);
  if (litLeft) c.R(x0, y0, x0 + litLeft - 1, y1, l);
  if (shadeRight) c.R(x1 - shadeRight + 1, y0, x1, y1, d);
  if (top) c.R(x0, y0, x1, y0 + top - 1, l);
}

/** Round tree crown, 4-tone foliage with a hand-placed highlight. */
export function canopy(c: Canvas, cx: number, cy: number, rx: number, ry: number, seed: number, dark = "#1B4F2A", mid = "#2E8B3A", light = "#79BF52", hi = "#B4DE74"): void {
  const rnd = new Rng(seed);
  const pts: Array<[number, number, number]> = [];
  const n = ipy((rx * ry) / 8);
  for (let i = 0; i < n; i++) {
    const a = rnd.random() * Math.PI * 2;
    const rr = Math.sqrt(rnd.random());
    pts.push([cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr, rnd.randint(4, 7)]);
  }
  pts.sort((p, q) => p[1] - q[1]);
  for (const [x, y, r] of pts) c.disc(ipy(x), ipy(y), r, dark);
  for (const [x, y, r] of pts) c.disc(ipy(x) - 1, ipy(y) - 2, r - 1, mid);
  for (const [x, y, r] of pts) if (y < cy + ry * 0.2) c.disc(ipy(x) - 2, ipy(y) - 3, Math.max(1, r - 3), light);
  for (const [x, y] of pts.slice(0, Math.floor(pts.length / 3))) c.P(ipy(x) - 3, ipy(y) - 4, hi);
}

/** Banded harbour water with seeded glints. */
export function sea2(c: Canvas, y0: number, y1: number, cols: readonly string[], seed: number, hi: string, lo: string): void {
  const rnd = new Rng(seed);
  const n = cols.length;
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    c.R(0, y, W - 1, y, cols[Math.min(n - 1, ipy(t * n))]);
  }
  const count = ipy((y1 - y0) * 3.2);
  for (let k = 0; k < count; k++) {
    const y = rnd.randint(y0 + 1, y1 - 1);
    const x = rnd.randint(0, W - 8);
    const ln = rnd.randint(2, 8);
    const t = (y - y0) / Math.max(1, y1 - y0);
    c.R(x, y, x + ln, y, t < 0.5 ? hi : lo);
  }
}

/** A box tower: lit left edge, shaded right edge, lit roof edge, seeded lit windows. */
export function block(c: Canvas, x0: number, x1: number, top: number, base: number, ramp: Ramp, rnd: Rng, dens = 0.25, step = 3): void {
  const [l, m, d] = ramp;
  c.R(x0, top, x1, base, m);
  c.R(x0, top, x0, base, l);
  c.R(x1, top, x1, base, d);
  c.R(x0, top, x1, top, l);
  for (let y = top + 2; y < base - 1; y += step) {
    for (let x = x0 + 1; x < x1; x += 2) if (rnd.random() < dens) c.P(x, y, WIN);
  }
}

/** A poly-line of 1-cell lines. */
export function cable(c: Canvas, pts: ReadonlyArray<Pt>, col: string): void {
  for (let i = 0; i + 1 < pts.length; i++) c.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col);
}

/** Banded teal water from y0 to the bottom with glints (Mumbai harbour). */
export function water(c: Canvas, y0: number, seed = 2): void {
  const rnd = new Rng(seed);
  for (let y = y0; y < H; y++) {
    const t = (y - y0) / Math.max(1, H - y0);
    const base = t < 0.18 ? "#46BDB0" : t < 0.45 ? "#2FB0A6" : t < 0.75 ? "#1F9A98" : "#16858A";
    c.R(0, y, W - 1, y, base);
  }
  for (let k = 0; k < 200; k++) {
    const y = rnd.randint(y0 + 2, H - 2);
    const x = rnd.randint(0, W - 8);
    const ln = rnd.randint(2, 7);
    const t = (y - y0) / Math.max(1, H - y0);
    c.R(x, y, x + ln, y, t < 0.5 ? "#9FE6DA" : "#6CCFC6");
  }
  for (let k = 0; k < 60; k++) c.P(rnd.randint(0, W - 1), rnd.randint(y0 + 1, H - 2), "#FFFFFF");
}

export function reflect(c: Canvas, x0: number, x1: number, y0: number, col: string, n = 14, seed = 1): void {
  const rnd = new Rng(seed);
  for (let k = 0; k < n; k++) {
    const x = rnd.randint(x0, x1);
    const y = y0 + rnd.randint(1, 8);
    const ln = rnd.randint(2, 6);
    c.R(x, y, x + 1, y + ln, col);
  }
}

/** Big double-deck ferry; x is the left end, y the water line row. */
export function ferry(c: Canvas, x: number, y: number): void {
  c.R(x, y - 6, x + 84, y, "#FFFFFF");
  c.R(x, y - 1, x + 84, y - 1, "#D9E6E6");
  c.R(x, y - 3, x + 84, y - 2, "#1F8F4F");
  c.R(x + 2, y, x + 80, y + 1, "#8F3A24");
  for (let tx = x + 22; tx < x + 82; tx += 5) c.disc(tx, y - 5, 1, "#111827");
  c.R(x + 4, y - 14, x + 74, y - 7, "#FFFFFF");
  c.R(x + 4, y - 14, x + 74, y - 14, "#E6F7F7");
  for (let wx = x + 8; wx < x + 72; wx += 6) c.R(wx, y - 12, wx + 3, y - 9, "#2B7F96");
  c.R(x + 2, y - 15, x + 78, y - 15, "#1F8F4F");
  c.R(x + 10, y - 22, x + 70, y - 16, "#E6F7F7");
  c.R(x + 10, y - 22, x + 70, y - 22, "#2A3C44");
  for (let wx = x + 12; wx < x + 68; wx += 4) c.R(wx, y - 20, wx + 1, y - 17, "#2B7F96");
  for (let rx = x + 2; rx < x + 80; rx += 3) c.P(rx, y - 16, "#FFFFFF");
  c.R(x + 4, y - 17, x + 8, y - 16, "#1F8F4F");
  c.R(x + 20, y + 2, x + 70, y + 2, "#5FC4BA");
}

export function smallBoat(c: Canvas, x: number, y: number, w = 26, cab = "#F5B83D", band = "#2F7FD0"): void {
  c.R(x, y - 3, x + w, y, "#FFFFFF");
  c.R(x, y - 1, x + w, y - 1, band);
  c.R(x + 1, y, x + w - 1, y, "#8F3A24");
  c.R(x + 3, y - 8, x + w - 4, y - 4, cab);
  c.R(x + 3, y - 9, x + w - 4, y - 9, "#2A3C44");
  for (let wx = x + 5; wx < x + w - 6; wx += 4) c.R(wx, y - 7, wx + 1, y - 6, "#2B7F96");
  for (let tx = x + 4; tx < x + w - 2; tx += 4) c.P(tx, y - 2, "#111827");
}

// ------------------------------------------------------------------ towers and shaded shapes (illus5.py, illus6.py)
export const FAR1: Ramp = ["#DCE9F4", "#BDD3E8", "#9FBBD8", "#8099BA"];
export const FAR2: Ramp = ["#D2ECEC", "#ADD6D8", "#8BBDC2", "#6F9FA8"];
export const BLU: Ramp = ["#6A95D6", "#3F6EB8", "#294E8E", "#1B3466"];
export const BEI: Ramp = ["#E8DCC8", "#CDBFA6", "#A39478", "#6A5E48"];
export const TEAL: Ramp = ["#8ED6D2", "#4FB0B0", "#2F8A8C", "#1E5E62"];
export const WHT: Ramp = ["#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8"];
export const DRK: Ramp = ["#5A6678", "#3A4558", "#262E3E", "#171C28"];

/** Fill a polygon row by row with a left-lit band, a mid band and a right-shaded band, so curved shells get three tones. */
export function shadePoly(c: Canvas, pts: ReadonlyArray<Pt>, ramp: Ramp, lit = 0.3, dark = 0.25): void {
  const [l, m, d] = ramp;
  const mk = new Canvas();
  mk.go(c.dy);
  mk.poly(pts, "#FFFFFF");
  for (let y = 0; y < H; y++) {
    let x0 = -1;
    let x1 = -1;
    for (let x = 0; x < W; x++) {
      if (mk.cells[y * W + x] !== UNSET) {
        if (x0 < 0) x0 = x;
        x1 = x;
      }
    }
    if (x0 < 0) continue;
    const w = x1 - x0 + 1;
    for (let x = x0; x <= x1; x++) {
      if (mk.cells[y * W + x] === UNSET) continue;
      const u = (x - x0) / Math.max(1, w - 1);
      c.raw(x, y, u < lit ? l : u > 1 - dark ? d : m);
    }
  }
}

/** Quadratic Bezier through three control points. */
export function bez(p0: Pt, p1: Pt, p2: Pt, n = 10): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]]);
  }
  return out;
}

export type Crown = "flat" | "spire" | "pyramid" | "step" | "slant" | "pointed";

/** Slim glass skyscraper: lit left face, shaded right face, floor and window rows, and a tiered or pointed crown. */
export function skyTower(c: Canvas, x0: number, x1: number, top: number, base: number, ramp: Ramp, crown: Crown = "flat", seed = 0): void {
  const [l, m, d, o] = ramp;
  const rr = new Rng(seed * 7 + x0);
  const mid = Math.floor((x0 + x1) / 2);
  const shaft = (a0: number, a1: number, t: number, b: number): void => {
    c.R(a0 - 1, t - 1, a1 + 1, b, o);
    const xc = a0 + Math.max(2, rpy((a1 - a0 + 1) * 0.55));
    c.R(a0, t, xc - 1, b, m);
    c.R(xc, t, a1, b, d);
    c.R(xc, t, xc, b, l);
    c.R(a0, t, a0, b, l);
    for (let y = t + 3; y < b - 1; y += 3) {
      for (let x = a0 + 1; x < a1; x += 2) if (rr.random() < 0.9) c.P(x, y, WIN);
      if (Math.floor(y / 3) % 3 === 0) c.R(a0 + 1, y + 1, xc - 1, y + 1, l);
    }
  };
  const mast = "#9AA4B8";
  if (crown === "flat") {
    shaft(x0, x1, top, base);
    c.R(x0 - 1, top - 2, x1 + 1, top - 1, o);
    c.R(x0 + 1, top - 4, x1 - 1, top - 2, d);
    c.R(x0 + 1, top - 4, x1 - 1, top - 4, l);
    c.R(mid, top - 11, mid, top - 4, mast);
  } else if (crown === "spire") {
    shaft(x0, x1, top, base);
    shadePoly(c, [[x0, top], [mid - 1, top - 11], [mid + 1, top - 11], [x1, top]], ramp, 0.4, 0.3);
    c.line(x0 - 1, top, mid - 1, top - 12, o);
    c.line(x1 + 1, top, mid + 1, top - 12, o);
    c.R(mid, top - 22, mid, top - 12, mast);
    for (let yy = top - 22; yy < top - 12; yy += 3) c.R(mid - 1, yy, mid + 1, yy, mast);
  } else if (crown === "pyramid") {
    shaft(x0, x1, top, base);
    shadePoly(c, [[x0, top], [mid, top - 10], [x1, top]], ramp, 0.45, 0.3);
    c.line(x0 - 1, top, mid, top - 11, o);
    c.line(x1 + 1, top, mid, top - 11, o);
    c.R(mid, top - 17, mid, top - 11, mast);
  } else if (crown === "step") {
    shaft(x0, x1, top + 14, base);
    shaft(x0 + 1, x1 - 1, top + 6, top + 14);
    shaft(x0 + 2, x1 - 2, top, top + 6);
    c.R(x0 + 1, top - 2, x1 - 1, top - 1, o);
    c.R(mid, top - 10, mid, top - 2, mast);
  } else if (crown === "slant") {
    shaft(x0, x1, top + 7, base);
    shadePoly(c, [[x0, top + 7], [x1, top], [x1, top + 7]], ramp, 0.3, 0.3);
    c.line(x0 - 1, top + 6, x1 + 1, top - 1, o);
    c.R(x1 - 1, top - 7, x1 - 1, top - 1, mast);
  } else {
    shaft(x0, x1, top + 5, base);
    shadePoly(c, [[x0, top + 5], [x0 + 2, top + 2], [mid, top - 4], [x1 - 2, top + 2], [x1, top + 5]], ramp, 0.4, 0.3);
    c.R(mid, top - 12, mid, top - 4, mast);
  }
}

/** Round tree: trunk, dark rim, mid crown and two highlights. */
export function tree(c: Canvas, cx: number, base: number, r: number, trunk = true): void {
  if (trunk) c.R(cx, base - Math.floor(r / 2), cx + 1, base, "#5A3A22");
  c.disc(cx, base - r - 1, r + 1, "#0F5A2C");
  c.disc(cx, base - r - 1, r, "#16A34A");
  c.disc(cx - Math.floor(r / 3), base - r - 1 - Math.floor(r / 3), Math.max(1, Math.floor(r / 2)), "#22C55E");
  c.P(cx - Math.floor(r / 2), base - r - 2 - Math.floor(r / 2), "#86EFAC");
}

/** Rectangles of window colour every `step` cells from x0 to x1, h tall, skipping where `skip` says so. */
export function rectWindows(c: Canvas, x0: number, x1: number, y0: number, h: number, step: number, skip?: (x: number) => boolean): void {
  for (let wx = x0; wx < x1; wx += step) {
    if (skip && skip(wx)) continue;
    c.R(wx, y0, wx + 2, y0 + h - 1, WIN);
  }
}

// ------------------------------------------------------------------ red sandstone fort pieces (illus2.py)
export function stripe(c: Canvas, x0: number, x1: number, y: number, light: string, dark: string): void {
  c.R(x0, y, x1, y, light);
  c.R(x0, y + 1, x1, y + 1, dark);
}

export function blindArches(c: Canvas, x0: number, x1: number, bottom: number, h: number, w: number, gap: number, fill: string, rim: string): void {
  for (let x = x0; x < x1 - w + 1; x += gap) arch(c, x, bottom, w, h, fill, rim);
}

export function diamonds(c: Canvas, x0: number, x1: number, y: number, col: string, dark?: string): void {
  for (let x = x0 + 2; x < x1 - 2; x += 4) {
    c.P(x, y, col);
    c.P(x - 1, y + 1, col);
    c.P(x + 1, y + 1, col);
    c.P(x, y + 2, col);
    if (dark) c.P(x, y + 1, dark);
  }
}

/** Red Fort wall panel: marble inlay stripe, a row of blind arches, stripe, diamond lattice, stripe. */
export function wallDesign(c: Canvas, x0: number, x1: number, y0: number, ramp: Ramp, arches = true): void {
  const [, , d, o] = ramp;
  stripe(c, x0, x1, y0, "#EBCFB0", d);
  if (arches) blindArches(c, x0 + 3, x1 - 2, y0 + 12, 9, 5, 8, d, o);
  stripe(c, x0, x1, y0 + 14, "#EBCFB0", d);
  diamonds(c, x0, x1, y0 + 17, "#EBCFB0", d);
  stripe(c, x0, x1, y0 + 22, "#EBCFB0", d);
}

export function domeRibbed(c: Canvas, cx: number, by: number, r: number, hh: number, ramp: Ramp): void {
  dome(c, cx, by, r, hh, ramp, true);
  const d = ramp[2];
  for (let dx = -r + 4; dx < r - 2; dx += 5) {
    for (let y = by - hh + 3; y < by; y++) {
      if (Math.abs(dx) <= r * Math.sqrt(Math.max(0, 1 - ((by - y) / hh) ** 2)) - 1) c.P(cx + dx, y, d);
    }
  }
}

/** Open pavilion with four arches under a flat roof. */
export function pavilion(c: Canvas, cx: number, base: number, top: number, ramp: Ramp, wdt = 30): void {
  const [l, m, d, o] = ramp;
  const x0 = cx - Math.floor(wdt / 2);
  const x1 = cx + Math.floor(wdt / 2);
  c.R(x0 - 1, top, x1 + 1, base, o);
  c.R(x0, top + 1, x1, base, m);
  c.R(x0, top + 1, x0 + 2, base, l);
  c.R(x1 - 2, top + 1, x1, base, d);
  c.R(x0 - 2, top, x1 + 2, top + 2, l);
  c.R(x0 - 2, top + 3, x1 + 2, top + 3, d);
  const n = 4;
  const gap = Math.floor((wdt - 2) / n);
  for (let i = 0; i < n; i++) arch(c, x0 + 2 + i * gap + 1, base - 1, gap - 2, base - top - 6, WIN, o);
  c.R(x0 - 2, base - 2, x1 + 2, base, d);
}

/** The Eiffel Tower as open lattice (window colour for the iron, see-through sky between), three platforms and a mast. */
export function eiffel(c: Canvas, cx: number, base: number, Ht: number): void {
  const hw = (t: number) => 16.5 * (1 - t) ** 2.6 + 1.2 * (1 - t) + 0.6;
  for (let yy = 0; yy <= Ht; yy++) {
    const y = base - yy;
    const t = yy / Ht;
    const w = hw(t);
    const xl = rpy(cx - w);
    const xr = rpy(cx + w);
    if (t < 0.19) {
      const lw = Math.max(2, rpy(w * 0.3));
      for (let x = xl; x < xl + lw + 1; x++) c.P(x, y, x === xl ? "#9A7A62" : WIN);
      for (let x = xr - lw; x < xr + 1; x++) c.P(x, y, x === xr ? "#6A4E3A" : WIN);
    } else {
      for (let x = xl; x <= xr; x++) {
        const edge = x <= xl + 1 || x >= xr - 1 || x === cx;
        const lat = (x + y) % 4 === 0 || (((x - y) % 4) + 4) % 4 === 0;
        c.P(x, y, edge || lat ? WIN : SEE);
      }
    }
  }
  for (const [t0, ext, th] of [[0.19, 3, 3], [0.52, 2, 2], [0.86, 1, 2]] as const) {
    const y0 = base - ipy(t0 * Ht);
    const w = hw(t0);
    c.R(ipy(cx - w - ext), y0, ipy(cx + w + ext), y0 + th - 1, WIN);
    c.R(ipy(cx - w - ext), y0, ipy(cx + w + ext), y0, "#B09078");
  }
  c.R(cx, base - Ht - 6, cx, base - Ht, WIN);
}

export const GR2: Ramp = ["#C0AE96", "#9A8A74", "#6E5F4C", "#3E352A"];

const TOWER_RAMPS: Record<string, Ramp> = {
  white: ["#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8"],
  glass: ["#8EC0E8", "#5E9AD0", "#3F78B0", "#2A5688"],
  dark: ["#5A6678", "#3A4558", "#262E3E", "#171C28"],
  beige: ["#E8D8BC", "#CDB890", "#A38E68", "#6E5E44"],
  blue: ["#5C8AD0", "#3F68B0", "#2A4C8A", "#1B3466"],
  grey: ["#C9CFD6", "#A5AEB9", "#7E8896", "#555E6C"],
};

/** Plain box tower: lit left edge, shaded right edge, glazed bands or seeded lit windows, optional mast. */
export function towerBox(c: Canvas, x0: number, x1: number, top: number, base: number, kind: keyof typeof TOWER_RAMPS | string, rnd: Rng, spire = 0): void {
  const [l, m, d] = TOWER_RAMPS[kind];
  c.R(x0, top, x1, base, m);
  c.R(x0, top, x0, base, l);
  c.R(x1 - 1, top, x1, base, d);
  c.R(x0, top, x1, top, l);
  if (kind === "dark" || kind === "blue" || kind === "glass") {
    for (let y = top + 2; y < base; y += 3) c.R(x0 + 1, y, x1 - 2, y, d);
  } else {
    for (let y = top + 2; y < base - 1; y += 3) {
      for (let x = x0 + 1; x < x1 - 1; x += 2) if (rnd.random() < 0.28) c.P(x, y, WIN);
    }
  }
  if (spire) {
    const mx = Math.floor((x0 + x1) / 2);
    c.R(mx, top - spire, mx, top, "#C9D1D8");
  }
}

/** y of a poly-line (ascending x) at x. */
export function yOn(pts: ReadonlyArray<Pt>, x: number): number {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x0 <= x && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
}

/** Shade a polygon across its width: lit left edge to deep shade at the right edge (cylinder look). `cuts` are the fractions where the tones change. */
export function cyl(c: Canvas, pts: ReadonlyArray<Pt>, cols: readonly string[], cuts: readonly number[]): void {
  const mk = new Canvas();
  mk.go(c.dy);
  mk.poly(pts, "#FFFFFF");
  for (let y = 0; y < H; y++) {
    let x0 = -1;
    let x1 = -1;
    for (let x = 0; x < W; x++) {
      if (mk.cells[y * W + x] !== UNSET) {
        if (x0 < 0) x0 = x;
        x1 = x;
      }
    }
    if (x0 < 0) continue;
    const w = Math.max(1, x1 - x0);
    for (let x = x0; x <= x1; x++) {
      if (mk.cells[y * W + x] === UNSET) continue;
      const u = (x - x0) / w;
      let i = 0;
      while (i < cuts.length && u >= cuts[i]) i++;
      c.raw(x, y, cols[i]);
    }
  }
}

/** Shade a polygon top to bottom (top lit, underside in shade). */
export function vshade(c: Canvas, pts: ReadonlyArray<Pt>, cols: readonly string[], cuts: readonly number[]): void {
  const mk = new Canvas();
  mk.go(c.dy);
  mk.poly(pts, "#FFFFFF");
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of pts) {
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  for (let y = 0; y < H; y++) {
    const u = (y - c.dy - y0) / Math.max(1, y1 - y0);
    let i = 0;
    while (i < cuts.length && u >= cuts[i]) i++;
    for (let x = 0; x < W; x++) if (mk.cells[y * W + x] !== UNSET) c.raw(x, y, cols[i]);
  }
}
