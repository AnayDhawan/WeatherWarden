// Delhi NCR: the Red Fort's Lahori Gate in red sandstone, white-domed arcade, minarets, octagonal side towers, lawn and railing.
// Port of delhi() in design/scenes/illustrations/source/illus2.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, H, W } from "../../draw/canvas.ts";
import { arch, diamonds, dome, domeRibbed, MARBLE, pavilion, SAND, SEE, sky, stripe, wallDesign, WIN } from "../../draw/kit.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  const hor = 110;
  sky(c, hor + 22);
  c.go(22);
  const [sl, sm, sd, so] = SAND;

  // far off in the haze: the Qutub Minar (left) and India Gate (right), behind the curtain walls (drawn in picture rows, not shifted)
  c.go(0);
  const hz = ["#E6BFA6", "#CF9B82", "#AE7860", "#7E5240"] as const;
  const qx = 20;
  for (const [hw, y0, y1] of [[8, 98, 126], [6, 80, 98], [5, 66, 80], [4, 56, 66], [3, 49, 56]] as const) {
    c.R(qx - hw - 1, y0, qx + hw + 1, y1, hz[3]);
    c.R(qx - hw, y0, qx + hw, y1, hz[1]);
    c.R(qx - hw, y0, qx - hw + 1, y1, hz[0]);
    c.R(qx + hw - 1, y0, qx + hw, y1, hz[2]);
    for (let fx = qx - hw + 3; fx < qx + hw - 1; fx += 3) c.R(fx, y0 + 1, fx, y1 - 1, hz[2]);
    c.R(qx - hw - 2, y1 - 1, qx + hw + 2, y1, hz[3]);
    c.R(qx - hw - 1, y1 - 1, qx + hw + 1, y1 - 1, hz[0]);
  }
  c.R(qx - 3, 44, qx + 3, 48, hz[3]);
  c.R(qx - 2, 45, qx + 2, 48, "#EDE3D6");
  c.R(qx - 1, 41, qx + 1, 44, hz[2]);
  c.R(qx, 36, qx, 41, hz[3]);
  const ig = 302;
  c.R(ig - 15, 96, ig + 15, 126, hz[3]);
  c.R(ig - 14, 97, ig + 14, 126, hz[1]);
  c.R(ig - 14, 97, ig - 12, 126, hz[0]);
  c.R(ig + 12, 97, ig + 14, 126, hz[2]);
  c.R(ig - 16, 92, ig + 16, 96, hz[3]);
  c.R(ig - 15, 93, ig + 15, 95, hz[0]);
  c.R(ig - 15, 95, ig + 15, 95, hz[2]);
  c.R(ig - 11, 88, ig + 11, 92, hz[3]);
  c.R(ig - 10, 89, ig + 10, 92, hz[1]);
  c.R(ig - 7, 86, ig + 7, 88, hz[3]);
  c.R(ig - 6, 87, ig + 6, 87, hz[0]);
  for (let y = 101; y <= 126; y++) {
    const hw = y < 108 ? Math.round(Math.sqrt(Math.max(0, 49 - (108 - y) ** 2))) : 7;
    c.R(ig - hw - 1, y, ig + hw + 1, y, hz[3]);
    c.R(ig - hw, y, ig + hw, y, y < 118 ? SEE : "#8C6A56");
  }

  c.go(22);

  // left and right low curtain wall (receding)
  for (const [x0_, x1_] of [[0, 46], [282, 319]] as const) {
    c.R(x0_, 106, x1_, 134, so);
    c.R(x0_, 107, x1_, 134, sm);
    c.R(x0_, 107, x1_, 110, sl);
    c.R(x0_, 111, x1_, 111, sd);
    for (let px = x0_; px < x1_; px += 4) {
      c.R(px, 103, px + 1, 106, so);
      c.R(px, 104, px + 1, 106, sm);
    }
    stripe(c, x0_, x1_, 113, "#EBCFB0", sd);
    diamonds(c, x0_, x1_, 116, "#EBCFB0", sd);
    c.R(x0_, 121, x1_, 121, sd);
    for (let ax = x0_ + 3; ax < x1_ - 5; ax += 11) arch(c, ax, 130, 6, 12, WIN, so);
  }

  // central gate wall
  c.R(114, 61, 213, 134, so);
  c.R(115, 62, 212, 134, sm);
  c.R(115, 62, 118, 134, sl);
  c.R(208, 62, 212, 134, sd);
  for (let px = 115; px < 212; px += 4) {
    // merlons
    c.R(px, 57, px + 2, 62, so);
    c.R(px + 1, 58, px + 1, 62, sm);
  }
  c.R(115, 62, 212, 64, sl);
  c.R(115, 65, 212, 65, sd);
  // open arcade with seven white domes above
  c.R(126, 47, 200, 62, so);
  c.R(127, 48, 199, 62, sm);
  for (let i = 0; i < 9; i++) arch(c, 129 + i * 8, 61, 6, 13, "#1E4F8F", so);
  for (let i = 0; i < 9; i++) c.R(129 + i * 8 + 2, 56, 129 + i * 8 + 3, 60, SEE);
  for (let i = 0; i < 7; i++) dome(c, 133 + i * 10, 47, 4, 7, MARBLE, true);
  c.R(126, 47, 200, 48, sl);
  wallDesign(c, 119, 208, 66, SAND);
  c.R(119, 90, 208, 90, sd);
  // three tall recessed niches and the porch canopy
  for (const nx of [125, 156, 186]) {
    arch(c, nx, 126, 16, 36, sd, so);
    arch(c, nx + 3, 126, 10, 30, "#5E241A", sd);
  }
  c.R(118, 100, 208, 103, so);
  c.R(119, 100, 207, 102, sl);
  c.R(119, 103, 207, 103, sd);
  c.R(116, 82, 210, 82, sd);

  // minarets with small cupolas
  for (const mx of [122, 201]) {
    c.R(mx - 1, 24, mx + 7, 60, so);
    c.R(mx, 25, mx + 6, 60, sm);
    c.R(mx, 25, mx + 1, 60, sl);
    c.R(mx + 5, 25, mx + 6, 60, sd);
    for (let yy = 34; yy < 60; yy += 6) c.R(mx - 1, yy, mx + 7, yy, so);
    c.R(mx - 2, 20, mx + 8, 24, so);
    c.R(mx - 1, 21, mx + 7, 24, sl);
    dome(c, mx + 3, 20, 4, 6, SAND, true);
  }

  // big octagonal side towers with domed open pavilions
  for (const cx_ of [79, 248]) {
    const l_ = cx_ - 35;
    const r_ = cx_ + 35;
    c.R(l_ - 1, 59, r_ + 1, 134, so);
    c.R(l_, 60, r_, 134, sm);
    c.R(l_, 60, l_ + 5, 134, sl);
    c.R(r_ - 5, 60, r_, 134, sd);
    c.R(l_ + 6, 60, l_ + 6, 134, sd);
    for (let px = l_; px < r_; px += 4) {
      c.R(px, 55, px + 2, 60, so);
      c.R(px + 1, 56, px + 1, 60, sm);
    }
    c.R(l_, 60, r_, 62, sl);
    c.R(l_, 63, r_, 63, sd);
    for (const ax of [cx_ - 20, cx_ - 4, cx_ + 12]) arch(c, ax, 130, 9, 28, sd, so);
    for (const ax of [cx_ - 20, cx_ - 4, cx_ + 12]) arch(c, ax + 2, 130, 5, 22, "#5E241A", sd);
    c.R(l_, 100, r_, 102, sl);
    c.R(l_, 103, r_, 103, sd);
    wallDesign(c, l_ + 8, r_ - 6, 66, SAND);
    c.R(l_ + 8, 90, r_ - 6, 91, sd);
    pavilion(c, cx_, 56, 36, SAND, 34);
    domeRibbed(c, cx_, 36, 17, 19, SAND);
  }

  // lawn mound, steps and railing
  for (let y = 132; y < 150; y++) c.R(0, y, W - 1, y, "#22C55E");
  c.R(0, 132, W - 1, 132, "#16A34A");
  for (let y = 128; y < 140; y++) {
    const t = (y - 128) / 12;
    const hw = Math.trunc(52 * Math.sqrt(Math.max(0, 1 - (1 - t) ** 2)));
    c.R(160 - hw, y, 160 + hw, y, y < 131 ? "#86EFAC" : "#22C55E");
  }
  // mottled lawn: symmetric patchwork of four greens, tufts, mirrored round shrubs, gate path through the railing
  const GRS = ["#22C55E", "#2BCF66", "#1FB955", "#4ADE80"];
  for (let y = 133; y < 150; y++) {
    for (let x = 0; x < W; x++) {
      const xm = x <= 160 ? x : 320 - x;
      const h = ((((Math.floor(xm / 5) * 73856093) ^ (Math.floor(y / 3) * 19349663)) >>> 0) % 11);
      const h2 = (xm * 7919 + y * 104729) % 53;
      let col = h < 4 ? GRS[0] : h < 7 ? GRS[1] : h < 9 ? GRS[2] : GRS[3];
      if (h2 === 0) col = "#16A34A";
      else if (h2 === 1) col = "#86EFAC";
      c.P(x, y, col);
    }
  }
  c.R(0, 132, W - 1, 132, "#16A34A");
  for (let i = 0; i < 6; i++) c.R(142 + i, 130 + i, 178 - i, 130 + i, i % 2 === 0 ? "#E7DFCF" : "#CFC4AE");
  for (const bx of [20, 44, 68, 92, 116]) {
    for (const sx of [bx, 320 - bx]) {
      c.disc(sx, 136, 4, "#14532D");
      c.disc(sx, 135, 3, "#16A34A");
      c.disc(sx - 1, 134, 2, "#4ADE80");
      c.P(sx - 2, 133, "#86EFAC");
    }
  }
  for (let rx = 0; rx < W; rx += 4) if (!(rx >= 152 && rx <= 168)) c.R(rx, 140, rx, 146, "#F3F6F6");
  c.R(0, 140, 151, 140, "#F3F6F6");
  c.R(169, 140, W - 1, 140, "#F3F6F6");
  c.R(0, 146, W - 1, 146, "#CFC8BC");
  for (let y = 138; y < 150; y++) {
    // stone path from the steps through the gate
    const hw = 6 + Math.floor((y - 138) / 3);
    c.R(160 - hw, y, 160 + hw - 1, y, y % 3 ? "#E7DFCF" : "#CFC4AE");
  }
  c.R(151, 139, 151, 146, "#F3F6F6");
  c.R(168, 139, 168, 146, "#F3F6F6");

  // foreground red stone wall
  c.R(0, 150, W - 1, H - 1, sm);
  c.R(0, 150, W - 1, 152, sl);
  c.R(0, 153, W - 1, 153, so);
  for (let yy = 158; yy < H; yy += 8) {
    c.R(0, yy, W - 1, yy, sd);
    const off = Math.floor(yy / 8) % 2 ? 6 : 0;
    for (let xx = off; xx < W; xx += 12) c.R(xx, yy, xx, Math.min(H - 1, yy + 7), sd);
  }
  const rnd = new Rng(6);
  for (let k = 0; k < 160; k++) {
    const x = rnd.randint(0, W - 3);
    const y = rnd.randint(155, H - 2);
    c.R(x, y, x + 1, y, rnd.random() < 0.5 ? sl : sd);
  }
}
