// Bengaluru: Vidhana Soudha as a strictly symmetric front elevation, with a fenced hedge, a central path and topiary on a regular grid.
// Port of bengaluru2() in design/scenes/illustrations/source/illus8.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, H, rpy, W } from "../../draw/canvas.ts";
import { arch, GOLD, type Ramp, sky, WIN } from "../../draw/kit.ts";
import { Rng } from "../../draw/rng.ts";

const K = 0.8; // landmark scale about (X, G): smaller building, more sky

/** Scaled drawing about (X, G): edges mapped symmetrically about X so mirrored pieces stay exact mirrors. */
class SC {
  private readonly c: Canvas;
  private readonly X: number;
  private readonly G: number;
  private readonly K: number;
  constructor(c: Canvas, X: number, G: number, K: number) {
    this.c = c;
    this.X = X;
    this.G = G;
    this.K = K;
  }
  ex(v: number): number {
    const d = v - this.X;
    const r = Math.floor(Math.abs(d) * this.K + 0.5);
    return this.X + (d >= 0 ? r : -r);
  }
  ey(v: number): number {
    return this.G - Math.floor((this.G - v) * this.K + 0.5);
  }
  R(x0: number, y0: number, x1: number, y1: number, col: string): void {
    const [a, b] = x0 <= x1 ? [x0, x1] : [x1, x0];
    const [u, v] = y0 <= y1 ? [y0, y1] : [y1, y0];
    const xa = this.ex(a);
    const xb = this.ex(b + 1) - 1;
    const ya = this.ey(u);
    let yb = this.ey(v + 1) - 1;
    if (yb < ya) yb = ya;
    if (xb < xa) return;
    this.c.R(xa, ya, xb, yb, col);
  }
  P(x: number, y: number, col: string): void {
    this.R(x, y, x, y, col);
  }
  arch(x: number, bottom: number, w: number, h: number, fill: string, rim?: string): void {
    const xa = this.ex(x);
    const xb = this.ex(x + w);
    const wd = Math.max(2, xb - xa);
    const yb = this.ey(bottom + 1) - 1;
    const yt = this.ey(bottom - h + 1);
    const hh = Math.max(3, yb + 1 - yt);
    arch(this.c, xa, yb, wd, hh, fill, rim);
  }
  dome(cx: number, by: number, r: number, hh: number, ramp: Ramp): void {
    const [l, m, d, o] = ramp;
    const c = this.c;
    const X = this.X;
    const r2 = Math.max(1, rpy(r * this.K));
    const h2 = Math.max(1, rpy(hh * this.K));
    const by2 = this.ey(by + 1) - 1;
    const top = by2 - h2;
    const even = cx === X; // the central stack is symmetric about the pixel boundary
    let cc = 0;
    if (!even) {
      const q = cx + 0.5 - X;
      cc = q >= 0 ? X + Math.floor(q * this.K) : X - 1 - Math.floor(-q * this.K);
    }
    for (let y = top; y <= by2; y++) {
      const t = (by2 - y) / Math.max(1, h2);
      const hw = r2 * Math.sqrt(Math.max(0, 1 - t * t));
      let w = Math.floor(hw + 0.5);
      let xl: number;
      let xr: number;
      if (even) {
        w = Math.max(1, w);
        xl = X - w;
        xr = X + w - 1;
      } else {
        xl = cc - w;
        xr = cc + w;
      }
      c.R(xl, y, xr, y, m);
      const wd = xr - xl;
      if (wd >= 3) {
        c.R(xl, y, xl + Math.floor(wd / 4), y, l);
        c.R(xr - Math.floor(wd / 3), y, xr, y, d);
      }
      c.P(xl - 1, y, o);
      c.P(xr + 1, y, o);
    }
    if (even) for (let x = X - 2; x < X + 2; x++) c.P(x, top - 1, o);
    else for (let x = cc - 2; x < cc + 3; x++) c.P(x, top - 1, o);
  }
}

export function draw(c: Canvas): void {
  const G = 128;
  const X = 160;
  sky(c, G);
  const Z = new SC(c, X, G, K);
  const rnd = new Rng(101);
  const [LT, MD, DK, OL, DEEP] = ["#EBDDC2", "#D2BF9E", "#A8946F", "#6A5C48", "#7E6E56"];
  const RAMP: Ramp = [LT, MD, DK, OL];

  const sides = (d0: number, d1: number): Array<[number, number]> => [[X + d0, X + d1 - 1], [X - d1, X - d0 - 1]];
  const both = (fn: (xa: number, xb: number, ...a: number[]) => void, d0: number, d1: number, ...a: number[]): void => {
    for (const [xa, xb] of sides(d0, d1)) fn(xa, xb, ...a);
  };
  // centre pixel; left pieces get the exact mirror of the right piece's centre
  const cxo = (xa: number, xb: number): number => (xa >= X ? Math.floor((xa + xb) / 2) : 319 - Math.floor((638 - xa - xb) / 2));
  const blk = (xa: number, xb: number, y0: number, y1: number, edge = 2): void => {
    Z.R(xa, y0, xb, y1, MD);
    Z.R(xa, y0, xa + edge - 1, y1, LT);
    Z.R(xb - edge + 1, y0, xb, y1, DK);
    Z.R(xa, y0, xb, y0, LT);
    Z.R(xa, y1, xb, y1, DK);
  };
  const ledge = (xa: number, xb: number, y: number, h = 1): void => {
    Z.R(xa - 1, y, xb + 1, y + h - 1, LT);
    Z.R(xa - 1, y + h, xb + 1, y + h, DK);
  };
  const col = (xa: number, xb: number, y0: number, y1: number): void => {
    // fluted column with capital and base
    Z.R(xa, y0, xb, y1, MD);
    Z.R(xa, y0, xa, y1, LT);
    Z.R(xa + 1, y0, xa + 1, y1, LT);
    Z.R(xb, y0, xb, y1, DK);
    Z.R(xa - 1, y0 - 2, xb + 1, y0, LT);
    Z.R(xa - 1, y0, xb + 1, y0, DK);
    Z.R(xa - 1, y1 - 1, xb + 1, y1, MD);
  };
  const finials = (xa: number, xb: number, y: number, step = 4): void => {
    const xs: number[] = [];
    if (xa >= X) for (let x = xa; x <= xb; x += step) xs.push(x);
    else for (let x = 319 - xb; x < 320 - xa; x += step) xs.push(318 - x);
    for (const x of xs) {
      Z.R(x, y, x + 1, y + 2, LT);
      Z.P(x + 1, y + 2, DK);
      Z.P(x, y - 1, MD);
    }
  };
  const arcade = (xa: number, xb: number, y0: number, y1: number, storeys: number): void => {
    blk(xa, xb, y0, y1);
    const h_ = Math.floor((y1 - y0) / storeys);
    for (let s = 0; s < storeys; s++) {
      const yb = y0 + (s + 1) * h_;
      Z.R(xa, yb, xb, yb, DK);
      for (let x = xa + 1; x < xb - 3; x += 6) {
        Z.arch(x, yb - 1, 4, h_ - 2, WIN, DK);
        Z.R(x - 1, yb - 1, x + 4, yb - 1, MD);
        Z.P(x + 1, yb - h_ + 1, LT);
        Z.P(x + 2, yb - h_ + 1, LT);
      }
    }
  };
  const dtower = (xa: number, xb: number, ytop: number, ybase: number, dr: number, dh: number): void => {
    blk(xa, xb, ytop, ybase);
    const cx = cxo(xa, xb);
    for (let k = 0; k < 3; k++) if (xb - xa > 9 && xa + 2 + k * 3 + 2 < xb - 1) Z.arch(xa + 2 + k * 3, ytop + 9, 2, 5, WIN);
    ledge(xa - 1, xb + 1, ytop - 1);
    Z.dome(cx, ytop - 2, dr, dh, RAMP);
    Z.R(cx, ytop - 2 - dh - 6, cx, ytop - 2 - dh - 1, OL);
    Z.P(cx, ytop - 2 - dh - 7, GOLD);
  };

  // distant big trees at both edges (mirrored) so the ends of the building sit against greenery
  for (const cx_ of [4, 315]) {
    for (const [dy, rr] of [[0, 13], [-8, 10], [6, 11]] as const) {
      c.disc(cx_, 114 + dy, rr, "#1F5A2A");
      c.disc(cx_ + (cx_ < 100 ? -1 : 1), 112 + dy, rr - 2, "#2E8B3A");
      c.disc(cx_ - 2, 109 + dy, Math.max(2, rr - 6), "#4F9A48");
    }
  }
  // ground: lawn base
  c.R(0, G, W - 1, H - 1, "#4E8F32");

  // plinth
  Z.R(10, G - 3, 309, G - 1, MD);
  Z.R(10, G - 3, 309, G - 3, LT);
  Z.R(10, G, 309, G, DK);
  // long arcaded wings (3 storeys), cornice and finials
  both((xa, xb) => {
    arcade(xa, xb, 96, G - 4, 3);
    ledge(xa, xb, 93, 2);
    finials(xa, xb, 90);
  }, 50, 122);
  // end pavilions with tall corner towers
  const pavilion = (xa: number, xb: number): void => {
    blk(xa, xb, 76, G - 4);
    ledge(xa, xb, 73, 2);
    for (let k = 0; k < 2; k++) {
      Z.arch(xa + 3 + k * 10, G - 5, 6, 14, WIN, DK);
      Z.arch(xa + 3 + k * 10, 100, 6, 10, WIN, DK);
      Z.R(xa + 2 + k * 10, 86, xa + 10 + k * 10, 86, DK);
    }
    for (let k = 0; k < 2; k++) Z.R(xa + 3 + k * 10, 80, xa + 8 + k * 10, 81, DEEP);
    finials(xa, xb, 70);
  };
  both(pavilion, 122, 148);
  const cornerTower = (xa: number, xb: number): void => {
    blk(xa, xb, 56, 72);
    ledge(xa - 1, xb + 1, 55, 2);
    Z.R(xa + 2, 60, xa + 3, 68, WIN);
    Z.R(xb - 3, 60, xb - 2, 68, WIN);
    Z.R(xa + 5, 59, xb - 5, 69, DEEP);
    const cx = cxo(xa, xb);
    blk(cx - 4, cx + 4, 47, 54, 1);
    for (let k = 0; k < 3; k++) Z.arch(cx - 3 + k * 3, 53, 2, 5, WIN);
    ledge(cx - 5, cx + 5, 46, 1);
    Z.dome(cx, 45, 6, 7, RAMP);
    Z.R(cx - 1, 33, cx + 1, 36, MD);
    Z.R(cx, 28, cx, 33, OL);
    Z.P(cx, 27, GOLD);
  };
  both(cornerTower, 127, 143);
  const cap = (xa: number, xb: number): void => {
    Z.dome(cxo(xa, xb), 72, 2, 2, RAMP);
    Z.R(cxo(xa, xb), 66, cxo(xa, xb), 69, OL);
  };
  both(cap, 123, 127);
  both(cap, 143, 147);
  // inner pavilions between portico and wings, tiered cupolas
  both((xa, xb) => dtower(xa, xb, 76, G - 4, 6, 7), 38, 50);
  // central portico: attic with arched windows, entablature, eight columns, deep recess, steps
  blk(X - 36, X + 35, 86, G - 4, 2);
  blk(X - 31, X + 30, 74, 87, 2);
  for (let k = 0; k < 12; k++) Z.arch(X - 30 + k * 5 + (k >= 6 ? 1 : 0), 85, 3, 7, WIN, DK);
  ledge(X - 37, X + 36, 85, 2);
  for (let x = X - 36; x < X + 36; x += 2) Z.P(x, 88, DK); // dentils
  Z.R(X - 36, 89, X + 35, 90, MD);
  Z.R(X - 36, 91, X + 35, 91, DK);
  Z.R(X - 34, 92, X + 33, G - 5, DEEP); // shadowed portico depth
  for (let xa_ = X - 33; xa_ < X + 33; xa_ += 8) {
    if (Math.abs(xa_ + 2 - X) > 4) {
      Z.R(xa_, 100, xa_ + 1, 112, WIN);
      Z.R(xa_, 114, xa_ + 1, 124, WIN);
    }
  }
  Z.arch(X - 4, G - 5, 8, 18, "#2A1C14", DK); // central doorway
  for (const [d0, d1] of [[2, 6], [10, 14], [18, 22], [26, 30]] as const) both(col, d0, d1, 92, G - 5);
  both(col, 32, 35, 92, G - 5);
  for (let k = 0; k < 6; k++) Z.R(X - 24 + k * 9, 73, X - 23 + k * 9, 73, MD);
  Z.R(X - 31, 72, X + 30, 73, LT);
  Z.R(X - 31, 74, X + 30, 74, DK);
  for (let x = X - 30; x < X + 30; x += 3) Z.R(x, 70, x, 72, LT); // balustrade
  Z.R(X - 31, 70, X + 30, 70, MD);
  // flanking domes over the portico corners
  both((xa, xb) => dtower(xa, xb, 62, 74, 5, 6), 27, 35);
  // main dome tower: drum with arched openings, bell dome, lantern, emblem
  blk(X - 14, X + 13, 58, 72, 2);
  ledge(X - 15, X + 14, 56, 2);
  for (let k = 0; k < 6; k++) Z.arch(X - 12 + k * 4 + (k >= 3 ? 1 : 0), 69, 3, 8, WIN, DK);
  for (const k of [-14, 13]) Z.R(X + k, 58, X + k, 72, k > 0 ? DK : LT);
  Z.dome(X, 55, 14, 16, RAMP);
  Z.R(X - 3, 34, X + 2, 39, MD);
  Z.R(X - 3, 34, X - 3, 39, LT);
  Z.R(X + 2, 34, X + 2, 39, DK);
  ledge(X - 4, X + 3, 33, 1);
  Z.dome(X, 32, 3, 4, RAMP);
  Z.R(X - 2, 25, X + 1, 27, MD);
  Z.R(X - 2, 25, X - 2, 27, LT);
  Z.R(X + 1, 25, X + 1, 27, DK); // lion-capital block
  Z.R(X - 1, 21, X, 24, LT);
  Z.R(X, 21, X, 24, MD);
  Z.P(X - 1, 20, GOLD);
  Z.P(X, 20, GOLD);
  // steps
  for (let i = 0; i < 4; i++) Z.R(X - 36 - i, G - 3 + i, X + 35 + i, G - 3 + i, i % 2 === 0 ? LT : MD);
  Z.R(X - 40, G + 1, X + 39, G + 1, DK);

  // hedge and iron fence with gold spears and gate piers
  const GY = G + 2;
  for (let x = 10; x < 310; x += 4) {
    if (Math.abs(x - X) > 11) {
      c.disc(x + 2, GY + 5, 4, "#1F5A2A");
      c.disc(x + 1, GY + 4, 3, "#2E8B3A");
      c.P(x, GY + 2, "#79BF52");
    }
  }
  c.R(10, GY + 6, 309, GY + 7, "#1F5A2A");
  for (let x = 10; x < 310; x += 3) {
    if (Math.abs(x - X) > 11) {
      c.R(x, GY + 1, x, GY + 9, "#1A1A22");
      c.P(x, GY, GOLD);
    }
  }
  c.R(10, GY + 3, 309, GY + 3, "#1A1A22");
  c.R(10, GY + 8, 309, GY + 8, "#1A1A22");
  c.R(X - 12, GY - 4, X + 11, GY + 10, "#4E8F32"); // gate opening
  c.poly([[X - 8, G + 2], [X + 7, G + 2], [X + 9, GY + 10], [X - 10, GY + 10]], "#C9C3B4");
  c.line(X - 8, G + 2, X - 10, GY + 10, "#9A9488");
  c.line(X + 7, G + 2, X + 9, GY + 10, "#9A9488");
  both((xa, xb) => {
    c.R(xa, GY - 4, xb, GY + 10, MD);
    c.R(xa, GY - 4, xa, GY + 10, LT);
    c.R(xb, GY - 4, xb, GY + 10, DK);
    c.R(xa - 1, GY - 5, xb + 1, GY - 5, LT);
    c.P(Math.floor((xa + xb) / 2), GY - 7, GOLD);
    c.P(Math.floor((xa + xb) / 2), GY - 6, GOLD);
  }, 10, 13);

  // lawn: natural mottling (patches, tufts, worn spots), never ruled lines
  for (let k = 0; k < 150; k++) {
    const x = rnd.randint(0, W - 1);
    const y = rnd.randint(GY + 11, H - 1);
    const r_ = rnd.randint(2, 5);
    const tone = rnd.choice(["#549A34", "#478A2E", "#5A9E38"]);
    // the random stream differs from the reference's, so keep patches off the gate path (a patch there would paint over it)
    if (Math.abs(x - X) <= 12 + r_ && y - r_ <= GY + 10) continue;
    c.disc(x, y, r_, tone);
  }
  for (let k = 0; k < 260; k++) {
    const x = rnd.randint(0, W - 1);
    const y = rnd.randint(GY + 11, H - 1);
    c.P(x, y, rnd.random() < 0.6 ? "#3A7826" : "#7FB84A");
    if (rnd.random() < 0.5) c.P(x + 1, y, "#3A7826");
  }
  // central path from the gate to the cross path, widening toward the viewer
  c.poly([[X - 10, GY + 10], [X + 9, GY + 10], [X + 19, H - 1], [X - 20, H - 1]], "#C9C3B4");
  c.line(X - 10, GY + 10, X - 20, H - 1, "#9A9488");
  c.line(X + 9, GY + 10, X + 19, H - 1, "#9A9488");
  for (let y = GY + 12; y < H; y += 3) c.R(X - 8 - Math.floor((y - GY) / 8), y, X - 7 - Math.floor((y - GY) / 8), y, "#E0DBCD");
  // cross path with curbs
  const PY = 152;
  c.R(0, PY, W - 1, PY + 6, "#C9C3B4");
  c.R(0, PY, W - 1, PY, "#EDE8DA");
  c.R(0, PY + 7, W - 1, PY + 7, "#8E887C");
  for (let x = 0; x < W; x += 9) c.R(x, PY + 3, x + 3, PY + 3, "#E0DBCD");

  // topiary: identical clipped trees on a regular grid, mirrored about the central path
  const topiary = (cx: number, by: number, k: number, seed: number): void => {
    const r = new Rng(seed);
    c.ellipse(cx - 9 * k + 3, by - 4 * k, cx + 9 * k + 3, by + 1, "#2F6A1E"); // cast shadow (light from top-left)
    c.R(cx - 1, by - 4 * k, cx, by, "#4A3320");
    c.P(cx - 1, by - 4 * k, "#6E4E34");
    for (const [cy, rx, ry] of [[by - 9 * k, 10 * k, 7 * k], [by - 18 * k, 7.5 * k, 6 * k], [by - 26 * k, 4.5 * k, 5 * k]] as const) {
      c.ellipse(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, "#1B4F2A");
      c.ellipse(cx - rx, cy - ry, cx + rx - 1, cy + ry - 1, "#2E8B3A");
      c.ellipse(cx - rx + 1, cy - ry + 1, cx + rx * 0.35, cy + ry * 0.4, "#4F9A3C");
      c.ellipse(cx - rx + 2, cy - ry + 2, cx - rx * 0.1, cy - ry * 0.1, "#79BF52");
      const n = Math.trunc((rx * ry) / 3);
      for (let i = 0; i < n; i++) {
        const a = r.random() * Math.PI * 2;
        const q = Math.sqrt(r.random());
        const px = cx + Math.cos(a) * rx * q;
        const py = cy + Math.sin(a) * ry * q;
        c.P(Math.trunc(px), Math.trunc(py), px < cx && py < cy && r.random() < 0.6 ? "#B4DE74" : r.random() < 0.5 ? "#1B4F2A" : "#4F9A3C");
      }
      c.R(cx - Math.trunc(rx * 0.6), cy + ry - 1, cx + Math.trunc(rx * 0.6), cy + ry - 1, "#1B4F2A");
    }
    c.P(cx, by - 26 * k - 6 * k, "#2E8B3A");
    c.P(cx, by - 26 * k - 5 * k, "#4F9A3C");
  };
  for (const d of [26, 52, 78, 104, 130]) {
    // back row, on a regular grid under the landmark
    for (const sgn of [1, -1]) topiary(sgn > 0 ? X + d : X - 1 - d, 150, 0.66, 31);
  }
  // green bollards along the near edge of the cross path
  for (const d of [13, 39, 65, 91, 117, 143]) {
    for (const sgn of [1, -1]) {
      const bx = sgn > 0 ? X + d : X - 1 - d;
      c.R(bx, PY + 5, bx + 1, PY + 10, "#1F7A3A");
      c.R(bx, PY + 5, bx, PY + 10, "#3FB05A");
      c.R(bx, PY + 10, bx + 2, PY + 10, "#14501F");
    }
  }
}
