// Berlin: Berlin Cathedral with its copper domes, the TV tower, the lawn panels and the planters of the Lustgarten.
// Port of berlin() in design/scenes/illustrations/source/illus3.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, W } from "../../draw/canvas.ts";
import { arch, dome, GOLD, GREEN, rectWindows, sky, tree, WIN } from "../../draw/kit.ts";
import { mirror, organic, pmask } from "../../draw/nat.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  sky(c, 134 + 10 + 4);
  c.go(10);
  const [sl, sm, sd, so] = ["#D8CDB8", "#B9AD94", "#8A7F69", "#4D4638"];
  const cx = 156; // dome centre = picture centre

  // TV tower (right)
  const tx = 262;
  c.R(tx - 2, 78, tx + 2, 134, "#445158");
  c.R(tx - 1, 78, tx + 1, 134, "#BCCBD0");
  c.R(tx - 1, 78, tx - 1, 134, "#EEF4F5");
  c.R(tx + 1, 78, tx + 1, 134, "#7E8E96");
  c.poly([[tx - 7, 134], [tx - 2, 118], [tx + 2, 118], [tx + 7, 134]], "#7E8E96");
  c.poly([[tx - 5, 134], [tx - 2, 118], [tx - 1, 118], [tx - 2, 134]], "#BCCBD0");
  c.R(tx - 3, 96, tx + 3, 98, "#445158");
  c.R(tx - 3, 96, tx + 3, 96, "#BCCBD0");
  c.disc(tx, 70, 11, "#445158");
  c.disc(tx, 70, 10, "#BCCBD0");
  for (let yy = 62; yy < 80; yy++) {
    for (let xx = tx - 10; xx < tx + 11; xx++) {
      const d = Math.hypot(xx - tx, yy - 70);
      if (d <= 10) {
        if ((xx + yy) % 5 === 0) c.P(xx, yy, "#EEF4F5");
        else if (d > 7 && xx > tx) c.P(xx, yy, "#7E8E96");
      }
    }
  }
  c.R(tx - 13, 68, tx + 13, 70, "#445158");
  c.R(tx - 12, 68, tx + 12, 68, "#EEF4F5");
  c.R(tx - 2, 54, tx + 2, 60, "#445158");
  c.R(tx - 1, 55, tx + 1, 60, "#BCCBD0");
  c.R(tx, 20, tx, 54, "#445158");
  for (let i = 0, yy = 22; yy < 54; i++, yy += 4) c.R(tx - 1, yy, tx + 1, yy + 3, i % 2 === 0 ? "#D9503F" : "#FFFFFF");
  c.R(tx, 14, tx, 20, "#445158");

  // right-hand buildings and lamps
  c.R(298, 92, 320, 136, "#C9B089");
  c.R(298, 92, 320, 94, "#EADFC4");
  c.R(298, 92, 300, 136, "#EADFC4");
  c.R(314, 94, 320, 136, "#9C8B70");
  for (let fy = 98; fy < 132; fy += 6) for (let wx = 302; wx < 318; wx += 5) c.R(wx, fy, wx + 2, fy + 3, WIN);
  c.R(288, 106, 298, 136, "#8F3A24");
  c.R(288, 106, 298, 108, "#CB5535");
  for (let fy = 111; fy < 132; fy += 6) {
    c.R(290, fy, 292, fy + 3, WIN);
    c.R(294, fy, 296, fy + 3, WIN);
  }
  for (const lx of [236, 282]) {
    c.R(lx, 100, lx, 135, "#1F2937");
    c.R(lx - 4, 99, lx, 99, "#1F2937");
    c.R(lx - 4, 100, lx - 4, 101, WIN);
  }

  // Berlin Cathedral: strict symmetry about cx
  const L = cx - 76;
  const Rr = cx + 76;
  c.R(L - 1, 90, Rr + 1, 135, so);
  c.R(L, 91, Rr, 135, sm);
  c.R(L, 91, L + 3, 135, sl);
  c.R(Rr - 3, 91, Rr, 135, sd);
  c.R(L, 90, Rr, 93, sl);
  c.R(L, 94, Rr, 94, sd);
  for (const fy of [106, 120]) {
    c.R(L, fy, Rr, fy, sl);
    c.R(L, fy + 1, Rr, fy + 1, sd);
  }
  rectWindows(c, L + 6, Rr - 6, 97, 8, 7, (x) => Math.abs(x + 1 - cx) < 28 || Math.abs(x + 1 - cx) > 44);
  rectWindows(c, L + 4, Rr - 4, 109, 9, 7, (x) => Math.abs(x + 1 - cx) < 28 || (44 < Math.abs(x + 1 - cx) && Math.abs(x + 1 - cx) < 72));
  rectWindows(c, L + 4, Rr - 4, 123, 9, 7, (x) => Math.abs(x + 1 - cx) < 28);
  // flat copper roofs beside the drum
  for (const sgn of [-1, 1]) {
    const x0_ = sgn > 0 ? cx + sgn * 26 : cx - 44;
    c.R(x0_, 84, x0_ + 18, 90, GREEN[1]);
    c.R(x0_, 84, x0_ + 18, 84, GREEN[0]);
    c.R(x0_, 90, x0_ + 18, 90, GREEN[2]);
  }
  // corner towers: square blocks, semicircle domes
  for (const sgn of [-1, 1]) {
    const tcx = cx + sgn * 56;
    const x0 = tcx - 14;
    const x1 = tcx + 14;
    c.R(x0 - 1, 62, x1 + 1, 135, so);
    c.R(x0, 63, x1, 135, sm);
    c.R(x0, 63, x0 + 3, 135, sl);
    c.R(x1 - 3, 63, x1, 135, sd);
    c.R(x0 - 2, 62, x1 + 2, 65, sl);
    c.R(x0 - 2, 66, x1 + 2, 66, sd);
    for (const wx of [tcx - 9, tcx - 3, tcx + 4]) {
      c.R(wx, 70, wx + 2, 84, WIN);
      c.R(wx, 90, wx + 2, 104, WIN);
    }
    c.R(x0, 87, x1, 87, sl);
    c.R(x0, 88, x1, 88, sd);
    dome(c, tcx, 62, 13, 13, GREEN, false);
    c.R(tcx - 3, 44, tcx + 3, 49, GREEN[2]);
    c.R(tcx - 2, 44, tcx + 2, 49, GREEN[1]);
    dome(c, tcx, 44, 3, 3, GREEN, false);
    c.R(tcx, 32, tcx, 40, GOLD);
    c.R(tcx - 1, 35, tcx + 1, 35, GOLD);
  }
  // central drum and big dome, exactly centred
  c.R(cx - 27, 60, cx + 27, 91, so);
  c.R(cx - 26, 61, cx + 26, 91, sm);
  c.R(cx - 26, 61, cx - 22, 91, sl);
  c.R(cx + 22, 61, cx + 26, 91, sd);
  c.R(cx - 28, 60, cx + 28, 63, sl);
  c.R(cx - 28, 64, cx + 28, 64, sd);
  for (let wx = cx - 19; wx < cx + 18; wx += 6) c.R(wx, 70, wx + 2, 84, WIN);
  dome(c, cx, 60, 27, 27, GREEN, false);
  for (const k of [-20, -13, -6, 0, 6, 13, 20]) {
    for (let yy = 36; yy < 60; yy++) {
      const hw = 27 * Math.sqrt(Math.max(0, 1 - ((60 - yy) / 27) ** 2));
      if (Math.abs(k) < hw - 1) c.P(cx + k * (hw / 27), yy, GREEN[2]);
    }
  }
  c.R(cx - 7, 25, cx + 7, 33, so);
  c.R(cx - 6, 26, cx + 6, 33, GREEN[1]);
  c.R(cx - 6, 26, cx - 5, 33, GREEN[0]);
  c.R(cx + 5, 26, cx + 6, 33, GREEN[2]);
  c.R(cx - 2, 28, cx - 1, 31, WIN);
  c.R(cx + 1, 28, cx + 2, 31, WIN);
  dome(c, cx, 25, 7, 7, GREEN, false);
  c.R(cx, 6, cx, 15, GOLD);
  c.R(cx - 2, 9, cx + 2, 9, GOLD);
  c.disc(cx, 17, 2, GOLD);
  // portico: flat entablature, triangle pediment, round arch
  c.R(cx - 26, 96, cx + 26, 99, sl);
  c.R(cx - 26, 100, cx + 26, 100, sd);
  c.poly([[cx - 26, 96], [cx, 86], [cx + 26, 96]], sl);
  c.poly([[cx - 20, 96], [cx, 89], [cx + 20, 96]], sm);
  c.line(cx - 26, 96, cx, 86, so);
  c.line(cx, 86, cx + 26, 96, so);
  for (const px of [cx - 24, cx - 20, cx + 18, cx + 22]) {
    c.R(px, 101, px + 2, 135, sl);
    c.R(px + 2, 101, px + 2, 135, sd);
  }
  arch(c, cx - 14, 135, 28, 30, "#2A241C", so);
  arch(c, cx - 10, 135, 20, 25, "#4A4234", sd);

  // trees, planters, lawn, paving
  for (const [cx_, r_] of [[4, 8], [18, 8], [32, 7], [46, 8], [60, 7], [74, 7]] as const) {
    // mirrored about the dome axis
    tree(c, cx_, 138, r_, true);
    tree(c, 2 * cx - cx_, 138, r_, true);
  }
  const [pl, pm, pd] = ["#B7B1A6", "#9E988C", "#7E786C"];
  c.R(0, 136, W - 1, 180, pm);
  c.R(0, 136, W - 1, 137, pl);
  const rnd = new Rng(4);
  for (let y = 140, step = 4; y < 180; y += step, step++) c.R(0, y, W - 1, y, pd);
  for (let yy = 140; yy < 180; yy++) {
    const stepx = 8 + Math.floor((yy - 140) / 3);
    for (let xx = (yy * 7) % stepx; xx < W; xx += stepx) c.P(xx, yy, pd);
  }
  for (let k = 0; k < 140; k++) c.P(rnd.randint(0, W - 1), rnd.randint(138, 178), pl);
  // two mirrored lawn panels (mown stripes, irregular grass edge, stone kerb)
  const outl = organic([[-10, 140], [88, 140], [90, 146], [88, 152], [-10, 152]], 0.9, 41, 5, 3);
  for (const pts of [outl, mirror(outl, cx)]) {
    const m = pmask(pts);
    for (let yy = 138; yy < 156; yy++) {
      for (let xx = 0; xx < W; xx++) {
        if (!m(xx, yy)) continue;
        const xm = xx <= cx ? xx : 2 * cx - xx;
        const hsh = (xm * 7919 + yy * 104729) % 97;
        let col = Math.floor(xm / 9) % 2 === 0 ? "#22C55E" : "#2BCF66";
        if (hsh < 9) col = "#16A34A";
        else if (hsh > 90) col = "#86EFAC";
        if (yy <= 141 || !m(xx, yy - 1)) col = hsh % 3 ? "#4ADE80" : "#86EFAC";
        if (yy + 1 < 180 ? !m(xx, yy + 1) : true) col = "#16A34A";
        c.P(xx, yy, col);
      }
    }
  }
  for (let xx = 0; xx < 92; xx++) {
    // grass blades breaking the top edge, mirrored
    if ((xx * 31) % 7 < 2) {
      c.P(xx, 139, "#4ADE80");
      c.P(2 * cx - xx, 139, "#4ADE80");
    }
  }
  c.R(0, 153, 94, 155, sd);
  c.R(0, 153, 94, 153, sl);
  c.R(2 * cx - 94, 153, W - 1, 155, sd);
  c.R(2 * cx - 94, 153, W - 1, 153, sl);
  for (const fx of [14, 30, 46, 62, 78]) {
    // flower dots along the kerb, mirrored
    for (const [col, dx] of [["#F9A8D4", 0], ["#FDE047", 2]] as const) {
      c.P(fx + dx, 151, col);
      c.P(2 * cx - fx - dx, 151, col);
    }
  }
  for (let bx0 = cx - 66; bx0 < cx - 20; bx0 += 10) {
    // planters, exact mirror pairs
    for (const bx of [bx0, 2 * cx - bx0 - 7]) {
      c.R(bx, 138, bx + 7, 144, "#6B3A24");
      c.R(bx, 138, bx + 7, 139, "#8F5A3C");
      c.disc(bx + 3, 134, 5, "#0F5A2C");
      c.disc(bx + 3, 134, 4, "#16A34A");
      c.P(bx + 1, 132, "#86EFAC");
    }
  }
}
