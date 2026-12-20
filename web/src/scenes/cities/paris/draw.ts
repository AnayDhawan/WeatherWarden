// Paris: the Eiffel Tower over the Champ de Mars, tree rows, a gravel walk and tiers of mansard rooftops.
// Port of paris() in design/scenes/illustrations/source/illus5.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, type Pt, W } from "../../draw/canvas.ts";
import { canopy, eiffel, sky, WIN } from "../../draw/kit.ts";
import { organic, pmask } from "../../draw/nat.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  sky(c, 88 + 8 + 4);
  c.go(8);
  // The reference's Python random cannot be reproduced. Seed and wall mix were chosen by eye so the rooftops read like the reference:
  // a light, cream and white mix with about 10 percent tan, and rows of narrower buildings (widths a little under the Python ranges).
  const rnd = new Rng(45);
  const walls = [
    ["#F7F2E6", "#E4DCCB", "#BDB4A0"],
    ["#EFE5D1", "#DACEB6", "#B0A38A"],
    ["#FFFFFF", "#ECE8DE", "#C4BEB0"],
    ["#E9D5B8", "#D0B994", "#A38C6C"],
  ] as const;
  const roofs = [
    ["#A9B2BF", "#8C95A3"],
    ["#A9B2BF", "#8C95A3"],
    ["#8E97A4", "#6E7480"],
    ["#D2735A", "#B8553C"],
  ] as const;

  // far haze and far towers
  c.R(0, 88, W - 1, 100, "#BAC2D2");
  for (let x = 0; x < W; x += 9) c.R(x, 93 + rnd.randint(0, 3), x + 7, 100, "#AEB6C8");
  for (const [x0, w_, h_] of [[2, 3, 8], [6, 3, 12], [10, 4, 9], [15, 3, 14], [19, 3, 7]] as const) c.R(x0, 90 - h_, x0 + w_, 90, "#8FA8C8");
  c.R(124, 78, 128, 92, "#8A7A6A");
  c.R(124, 78, 128, 78, "#A89684");
  c.R(96, 92, 150, 98, "#3F7A44");
  for (let x = 96; x < 150; x += 4) c.disc(x + 2, 93, 3, "#4F8F52");
  c.R(176, 92, 208, 98, "#3F7A44");
  for (let x = 176; x < 208; x += 4) c.disc(x + 2, 93, 3, "#4F8F52");
  c.R(0, 98, W - 1, 172, "#7C7870");

  const row = (base: number, wr: readonly [number, number], hr: readonly [number, number], rh: number, dens: number, x0 = -4, x1 = W + 4, skip?: (a: number, b: number) => boolean): void => {
    let x = x0;
    while (x < x1) {
      const w_ = rnd.randint(wr[0], wr[1]);
      const h_ = rnd.randint(hr[0], hr[1]);
      const top = base - h_;
      if (skip && skip(x, x + w_)) {
        x += w_ + 1;
        continue;
      }
      const wr_ = rnd.random();
      const [lit, mid, drk] = walls[wr_ < 0.3 ? 0 : wr_ < 0.6 ? 1 : wr_ < 0.9 ? 2 : 3];
      const [rl, rd] = rnd.choice(roofs);
      c.R(x, top, x + w_, base, mid);
      c.R(x, top, x, base, lit);
      c.R(x + w_ - Math.max(1, Math.floor(w_ / 4)), top, x + w_, base, drk);
      c.poly([[x - 1, top], [x + w_ + 1, top], [x + w_ - 1, top - rh], [x + 2, top - rh]], rd);
      c.R(x + 2, top - rh, x + w_ - 1, top - rh, rl);
      if (rnd.random() < 0.4) c.R(x + Math.floor(w_ / 2), top - rh - 2, x + Math.floor(w_ / 2) + 1, top - rh, "#B8553C");
      for (let wy = top + 2; wy < base - 1; wy += Math.max(3, Math.floor(wr[0] / 3))) {
        for (let wx = x + 2; wx < x + w_ - 1; wx += 3) if (rnd.random() < dens) c.P(wx, wy, WIN);
      }
      x += w_ + rnd.randint(0, 2);
    }
  };

  // Champ de Mars: mown lawn with irregular edges, flanking tree clumps, a gravel walk, the tower's feet on grass
  const lawn = organic([[86, 95], [244, 95], [258, 114], [72, 114]], 1.3, 71, 5, 3);
  const lm = pmask(lawn);
  for (let yy = 94; yy < 118; yy++) {
    for (let xx = 66; xx < 262; xx++) {
      if (!lm(xx, yy)) continue;
      const xm = xx <= 165 ? xx : 330 - xx;
      const h = (xm * 7919 + yy * 104729) % 41;
      let col = Math.floor(xm / 5) % 2 === 0 ? "#5CA845" : "#6DB851";
      if (h === 0) col = "#4A9438";
      else if (h === 1) col = "#8AD068";
      c.P(xx, yy, col);
    }
  }
  const walk = organic([[158, 96], [170, 96], [190, 114], [138, 114]] as Pt[], 0.8, 72, 5, 3);
  c.poly(walk, "#DCCFAE");
  c.poly([[160, 96], [168, 96], [176, 114], [152, 114]], "#EADFC4");
  canopy(c, 102, 100, 19, 5, 73, "#1F5A2E", "#2E7A3A", "#5FAE52", "#9CD070");
  canopy(c, 228, 100, 19, 5, 74, "#1F5A2E", "#2E7A3A", "#5FAE52", "#9CD070"); // flanking tree rows as clumps
  for (let x = 80; x < 252; x += 16) {
    // shrubs along the front edge, irregular size
    const r_ = 2 + ((x * 7) % 3);
    c.disc(x, 112, r_, "#2E7A3A");
    c.disc(x - 1, 111, Math.max(1, r_ - 1), "#5FAE52");
  }
  c.R(143, 98, 158, 99, "#3F6A38");
  c.R(172, 98, 187, 99, "#3F6A38");
  eiffel(c, 164, 98, 70);
  row(110, [4, 8], [4, 8], 1, 0.3, -4, W + 4, (a, b) => a < 258 && b > 74);
  row(126, [7, 14], [9, 16], 3, 0.45);
  row(150, [10, 19], [14, 24], 4, 0.5);
  row(176, [16, 28], [20, 36], 6, 0.55);
  c.R(0, 150, 38, 156, "#B8553C");
  c.R(0, 150, 38, 150, "#D2735A");
  canopy(c, 36, 168, 10, 5, 12, "#1F5A2E", "#2E8B3A", "#5FAE52", "#9CD070");
}
