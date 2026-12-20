// Nairobi: the city's glass towers and a lattice mast beyond the savanna of Nairobi National Park, with three zebras.
// Port of nairobi3() in design/scenes/illustrations/source/illus9.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. Zebras only: no other animals, no humans, flags, text or signage.
import { Canvas, rpy, UNSET, W } from "../../draw/canvas.ts";
import { block, type Ramp, shadeRect, sky } from "../../draw/kit.ts";
import { Rng } from "../../draw/rng.ts";

type XY = [number, number];

// Python's % on floats: the result takes the divisor's sign
const mod = (a: number, m: number): number => ((a % m) + m) % m;

/** Cells inside the polygons, drawn on a scratch canvas (the scratch box is 130 x 100). */
function mask(parts: XY[][]): (x: number, y: number) => boolean {
  const m = new Canvas();
  for (const pts of parts) m.poly(pts, "#FFFFFF");
  return (x, y) => m.cells[y * W + x] !== UNSET;
}

/** One zebra, side view. x = body centre cell, g = ground row (hooves), s = scale, facing +1 right or -1 left, pose stand (head up) or graze (head down). */
function zebra(c: Canvas, x: number, g: number, s: number, facing: 1 | -1, pose: "stand" | "graze"): void {
  const [WHT, BLK, SHD, MUZ, FAR] = ["#F6F3EA", "#1B1A1E", "#CFCBC1", "#3E3A3A", "#BDB8AE"];
  const ox = 50;
  const oy = 90; // hooves line inside the scratch box
  const P = (px: number, py: number): XY => [ox + px * s, oy + py * s];
  const body = [P(-18, -23), P(-16, -27), P(-10, -29), P(0, -29), P(9, -30), P(14, -28), P(16, -22), P(15, -16), P(10, -13), P(0, -12), P(-8, -12), P(-14, -14), P(-18, -18)];
  const near = [
    [P(9.5, -16), P(13, -16), P(12.6, -6), P(12, 0), P(9.5, 0), P(9.8, -6)],
    [P(-14.5, -16), P(-10.5, -16), P(-10.8, -6), P(-11.4, 0), P(-14, 0), P(-14, -6)],
  ];
  const far = [
    [P(14, -17), P(17, -17), P(16.6, -6), P(16.2, 0), P(14, 0), P(14.2, -6)],
    [P(-9.5, -16), P(-6.5, -16), P(-7, -6), P(-7.4, 0), P(-9.6, 0), P(-9.4, -6)],
  ];
  const neckUp = [P(9, -30), P(15, -37), P(20, -43), P(26, -41), P(23, -33), P(19, -24), P(14, -21)];
  const headUp = [P(19, -44), P(25, -47), P(33, -42), P(38, -36), P(37, -33), P(32, -33), P(26, -36), P(21, -38)];
  const ear = [P(21, -45), P(22, -50), P(25, -46)];
  const neckDn = [P(9, -30), P(16, -28), P(25, -19), P(27, -11), P(23, -10), P(18, -17), P(13, -22)];
  const headDn = [P(22, -12), P(27, -14), P(31, -8), P(31, -3), P(26, -2), P(22, -7)];
  const inAll = mask([body, ...near, ...far, ...(pose === "stand" ? [neckUp, headUp, ear] : [neckDn, headDn])]);
  const inFar = mask(far);
  const inNear = mask(near);
  const img = new Map<number, string>(); // key = yy * 1000 + xx
  for (let yy = 0; yy < 100; yy++) {
    for (let xx = 0; xx < 130; xx++) {
      if (!inAll(xx, yy)) continue;
      const lx = (xx - ox) / s;
      const ly = (yy - oy) / s; // local cells
      let col = WHT;
      const inBody = lx >= -19 && lx <= 17 && ly >= -30.5 && ly <= -11.5;
      if (inBody) {
        // stripes lean forward at the shoulder and sweep back over the rump; the belly stays pale
        const t = lx > 6 ? lx - 0.55 * (ly + 20) : lx < -7 ? lx + 0.7 * (ly + 20) : lx + 0.06 * ly;
        col = mod(t, 4.6) < 2.5 ? BLK : WHT;
        if (ly > -15.5) col = mod(t, 4.6) < 1.5 && ly < -13.5 ? BLK : WHT;
      } else if (ly >= -17 && ly < 0 && lx < 18) {
        // legs: bands, dark hooves, far legs a shade greyer
        col = Math.trunc((ly + 17) / 1.7) % 2 === 0 ? BLK : WHT;
        if (ly > -2.4) col = BLK;
        if (inFar(xx, yy) && !inNear(xx, yy)) col = col === BLK ? BLK : FAR;
      }
      if (pose === "stand" && (ly < -30.5 || (lx > 10 && ly < -21 && !inBody))) {
        col = Math.trunc(mod(lx * 0.75 + ly * 0.75 + 90, 4.2)) < 2.1 ? BLK : WHT;
        if (lx > 33.5 && ly > -40) col = MUZ;
      }
      if (pose === "graze" && ((lx > 11 && ly > -29 && !inBody) || (lx > 14 && ly > -30))) {
        col = Math.trunc(mod(lx * 0.7 + ly * 0.9 + 80, 4.2)) < 2.2 ? BLK : WHT;
        if (lx > 27 && ly > -8) col = MUZ;
      }
      img.set(yy * 1000 + xx, col);
    }
  }
  // mane along the neck, and the tail
  const mane: XY[] = [];
  for (let k = 0; k < (pose === "stand" ? 11 : 9); k++) mane.push(pose === "stand" ? [10 + k * 0.9, -30.5 - k * 1.1] : [11 + k * 1.5, -30 + k * 1.2]);
  for (const [px, py] of mane) {
    for (const off of [0, -1, 1]) {
      const xx = rpy(ox + px * s);
      const yy = rpy(oy + py * s) + (pose === "stand" ? off : 0);
      if (pose === "stand") img.set(yy * 1000 + xx - 1 + (off === 1 ? 1 : 0), BLK);
      else img.set((yy - 1) * 1000 + xx + off, BLK);
    }
  }
  for (let k = 0; k < 13; k++) {
    const xx = rpy(ox + (-18.5 - k * 0.28) * s);
    const yy = rpy(oy + (-24 + k * 0.95) * s);
    img.set(yy * 1000 + xx, BLK);
    if (k > 8) {
      img.set(yy * 1000 + xx + 1, BLK);
      img.set(yy * 1000 + xx - 1, BLK);
    }
  }
  // outline: edge cells go dark, or soft grey on white
  const keys = new Set(img.keys());
  for (const key of keys) {
    for (const d of [1, -1, 1000, -1000]) {
      if (!keys.has(key + d)) {
        img.set(key, img.get(key) !== WHT ? "#2A2A30" : SHD);
        break;
      }
    }
  }
  for (const [key, col] of img) {
    const xx = key % 1000;
    const yy = Math.floor(key / 1000);
    c.P(rpy(x + facing * (xx - ox)), rpy(g + (yy - oy)), col);
  }
}

export function draw(c: Canvas): void {
  const HOR = 112;
  sky(c, HOR + 8 + 4);
  c.go(8);
  const rnd = new Rng(52);
  const HZ: Ramp = ["#C9D2E6", "#AEB9D4", "#8F9CBF", "#7380A8"];
  const GLASS: Ramp = ["#9CC4F2", "#5F96DA", "#3E6EB4", "#26457E"];
  // far haze skyline, then the two blue glass towers and a lattice mast
  const haze: Array<[number, number, number]> = [
    [20, 30, 100], [34, 44, 94], [48, 58, 102], [62, 72, 96], [76, 86, 100], [90, 100, 92],
    [196, 206, 98], [210, 220, 92], [224, 236, 100], [240, 252, 94], [256, 268, 102], [272, 282, 98],
  ];
  for (const [x0, x1, top] of haze) block(c, x0, x1, top, HOR + 2, HZ, rnd, 0.1);
  block(c, 104, 118, 88, HOR + 2, HZ, rnd, 0.1);
  // tower A: tall, flat top with a spire
  shadeRect(c, 126, 62, 142, HOR + 2, GLASS, 2, 3);
  for (let yy = 66; yy < HOR; yy += 6) c.R(127, yy, 141, yy, GLASS[0]);
  c.R(133, 52, 134, 62, "#8FA3C8");
  c.R(133, 44, 133, 52, "#B0BAD0");
  // tower B: taller, angled top
  shadeRect(c, 150, 50, 168, HOR + 2, GLASS, 2, 3);
  c.poly([[150, 50], [168, 42], [168, 50]], GLASS[1]);
  for (let yy = 54; yy < HOR; yy += 6) c.R(151, yy, 167, yy, GLASS[0]);
  for (const xx of [156, 162]) c.R(xx, 52, xx, HOR, GLASS[2]);
  // lattice mast on the right
  c.R(183, 70, 189, HOR + 2, "#8FA3C8");
  c.R(184, 72, 188, HOR + 2, "#C9D2E6");
  for (let yy = 72; yy < HOR; yy += 6) {
    c.line(184, yy, 188, yy + 6, "#8FA3C8");
    c.line(188, yy, 184, yy + 6, "#8FA3C8");
  }
  c.R(186, 58, 186, 69, "#8FA3C8");
  // tree belt
  for (let x = 0; x < W; x += 5) {
    c.disc(x + 2, HOR + 3, 3 + Math.floor(((x * 7) % 5) / 2), "#4E6B45");
    c.disc(x + 1, HOR + 1, 2, "#6E8A55");
  }
  c.R(0, HOR + 4, W - 1, HOR + 5, "#8FA070");
  // savanna: golden bands, brighter near the camera
  const BANDS = ["#CDB864", "#D8BE5C", "#D3B352", "#CBA748", "#BF9A3E", "#B28C36", "#A67E30"];
  for (let y = HOR + 5; y < 173; y++) {
    const t = (y - HOR - 5) / (173 - HOR - 5);
    c.R(0, y, W - 1, y, BANDS[Math.min(BANDS.length - 1, Math.trunc(t * BANDS.length))]);
  }
  for (let i = 0; i < 420; i++) {
    const x = rnd.randint(0, W - 1);
    const y = rnd.randint(HOR + 8, 171);
    const h = 1 + Math.floor((y - HOR) / 18);
    const col = rnd.random() < 0.4 ? "#8E7A32" : rnd.random() < 0.6 ? "#F0D88A" : "#C8A646";
    c.R(x, y - h, x, y, col);
  }
  // distant acacia silhouettes
  for (const [ax, ay, aw] of [[290, HOR + 8, 9], [26, HOR + 9, 8]] as const) {
    c.R(ax, ay - 7, ax + 1, ay, "#4A3220");
    c.disc(ax, ay - 8, Math.floor(aw / 2), "#46702E");
    c.R(ax - aw, ay - 10, ax + aw, ay - 9, "#46702E");
  }
  // zebras: two facing each other and one grazing behind, far one first
  zebra(c, 122, 140, 1.15, 1, "graze");
  zebra(c, 62, 152, 1.55, 1, "stand");
  zebra(c, 204, 158, 1.75, -1, "stand");
  // tall grass in front, joined to the ground so nothing floats
  for (let x = 0; x < W; x += 3) {
    const base = 172 + ((x * 5) % 3);
    const h = 5 + ((x * 11) % 6);
    c.R(x, base - h, x, base, x % 2 ? "#8E7A32" : "#D8C070");
    if (x % 6 === 0) c.R(x + 1, base - h + 2, x + 1, base, "#F0D88A");
  }
}
