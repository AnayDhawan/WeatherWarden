// London: Parliament Square. A cream Victorian block with a slate dome, Portcullis House with its bronze chimneys,
// the Elizabeth Tower and the Palace, a straight road (empty: the buses are motion) and the square's lawn.
// Port of london2() in design/scenes/illustrations/source/illus9.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, rpy, W } from "../../draw/canvas.ts";
import { block, canopy, dome, FACE, GOLD, parch, type Ramp, shadeRect, sky, WIN } from "../../draw/kit.ts";
import { Rng } from "../../draw/rng.ts";

function lamp(c: Canvas, x: number, base: number, top: number): void {
  const G = "#2F6B55";
  c.R(x, top + 6, x, base, G);
  c.R(x - 1, base - 3, x + 1, base, G);
  c.R(x - 3, top + 4, x + 3, top + 5, G);
  c.R(x - 2, top, x + 2, top + 3, G);
  c.R(x - 1, top + 1, x + 1, top + 3, WIN);
  c.P(x, top - 1, GOLD);
}

export function draw(c: Canvas): void {
  const HOR = 104;
  sky(c, HOR + 10 + 4);
  c.go(10);
  const rnd = new Rng(21);
  const CREAM: Ramp = ["#F2E8CE", "#DDD0AE", "#B5A581", "#6A5C40"];
  const PAL: Ramp = ["#EEDDB2", "#D6C08A", "#A8935F", "#5E4E30"];
  const SLATE: Ramp = ["#8E9AB2", "#6A7690", "#4B5670", "#2B3245"];
  const DARK: Ramp = ["#8D929C", "#696E7A", "#4A4E59", "#2A2D35"];
  const BRONZE: Ramp = ["#C79A62", "#9A7344", "#6D4F2E", "#3E2C1A"];
  const HAZE: Ramp = ["#C6CBDA", "#AEB5C8", "#8F97AE", "#727A92"];

  // far haze
  for (const [x0, x1, top] of [[0, 9, 70], [12, 22, 64], [82, 92, 60], [150, 160, 66], [166, 176, 60], [186, 196, 70], [200, 212, 62], [214, 224, 72]] as const) {
    block(c, x0, x1, top, HOR, HAZE, rnd, 0.1);
  }

  // left: cream Victorian block with a slate dome
  shadeRect(c, 0, 58, 76, HOR, CREAM, 2, 3);
  c.R(0, 58, 76, 59, CREAM[0]);
  c.poly([[-2, 58], [6, 48], [70, 48], [78, 58]], SLATE[1]);
  c.R(6, 48, 70, 48, SLATE[0]);
  c.R(-2, 58, 78, 58, SLATE[3]);
  for (const dx of [14, 34, 54]) {
    // dormers
    c.R(dx, 51, dx + 5, 57, CREAM[1]);
    c.poly([[dx - 1, 51], [dx + 2, 46], [dx + 6, 51]], SLATE[2]);
    c.R(dx + 2, 53, dx + 3, 56, WIN);
  }
  for (const cx of [8, 66]) {
    c.R(cx, 40, cx + 2, 49, "#A8644B");
    c.R(cx, 40, cx + 2, 40, "#D08566");
  }
  shadeRect(c, 26, 36, 48, 48, CREAM, 2, 3); // drum
  for (const xx of [29, 34, 39, 44]) c.R(xx, 38, xx + 1, 46, WIN);
  dome(c, 37, 36, 13, 12, SLATE, true);
  for (const yy of [64, 74, 84]) for (let x = 5; x < 72; x += 8) parch(c, x, yy + 6, 4, 8, WIN, CREAM[3]);
  c.R(0, HOR - 9, 76, HOR, CREAM[2]);
  c.R(0, HOR - 9, 76, HOR - 9, CREAM[3]);
  for (let x = 3; x < 74; x += 8) parch(c, x, HOR - 1, 4, 8, WIN, CREAM[3]);

  // centre: Portcullis House, dark glazed front, bronze chimneys
  shadeRect(c, 82, 66, 186, HOR, DARK, 2, 3);
  c.poly([[80, 66], [88, 56], [180, 56], [188, 66]], SLATE[2]);
  c.R(88, 56, 180, 56, SLATE[1]);
  c.R(80, 66, 188, 66, SLATE[3]);
  for (const cx of [94, 108, 122, 138, 152, 166, 178]) {
    c.R(cx, 42, cx + 3, 56, BRONZE[1]);
    c.R(cx, 42, cx, 56, BRONZE[0]);
    c.R(cx + 3, 42, cx + 3, 56, BRONZE[2]);
    c.R(cx - 1, 40, cx + 4, 42, BRONZE[0]);
    c.R(cx - 1, 42, cx + 4, 42, BRONZE[3]);
  }
  for (const yy of [70, 79, 88]) {
    for (let x = 86; x < 182; x += 6) {
      c.R(x, yy, x + 3, yy + 5, WIN);
      c.R(x + 4, yy, x + 4, yy + 5, DARK[0]);
    }
  }
  for (let x = 84; x < 186; x += 8) {
    // arcade columns
    c.R(x, HOR - 14, x + 2, HOR, CREAM[1]);
    c.R(x, HOR - 14, x, HOR, CREAM[0]);
    c.R(x + 2, HOR - 14, x + 2, HOR, CREAM[2]);
    c.R(x + 3, HOR - 12, x + 7, HOR - 1, WIN);
  }
  c.R(82, HOR - 15, 186, HOR - 14, CREAM[2]);

  // right: the Palace
  shadeRect(c, 262, 68, 322, HOR, PAL, 2, 3);
  c.R(262, 68, 322, 69, PAL[0]);
  c.R(262, HOR - 6, 322, HOR, PAL[2]);
  c.R(262, HOR - 6, 322, HOR - 6, PAL[3]);
  for (let x = 266; x < 320; x += 7) {
    parch(c, x, 84, 3, 9, WIN, PAL[3]);
    parch(c, x, 96, 3, 9, WIN, PAL[3]);
  }
  for (let x = 264; x < 320; x += 14) {
    c.R(x, 69, x, HOR - 7, PAL[0]);
    c.R(x + 1, 69, x + 1, HOR - 7, PAL[2]);
  }
  for (const [x, top] of [[270, 56], [286, 52], [302, 56], [316, 54]] as const) {
    // pinnacles
    shadeRect(c, x, top + 7, x + 4, 68, PAL, 1, 2);
    c.poly([[x - 1, top + 7], [x + 2, top - 2], [x + 5, top + 7]], SLATE[1]);
    c.poly([[x - 1, top + 7], [x + 2, top - 2], [x + 2, top + 7]], SLATE[0]);
    c.P(x + 2, top - 3, GOLD);
  }

  // the Elizabeth Tower
  const cx = 246;
  shadeRect(c, cx - 9, 58, cx + 9, HOR, PAL, 2, 3); // shaft
  for (let yy = 64; yy < HOR; yy += 10) {
    c.R(cx - 9, yy, cx + 9, yy, PAL[0]);
    c.R(cx - 9, yy + 1, cx + 9, yy + 1, PAL[2]);
  }
  for (const yy of [68, 84]) for (const xx of [cx - 6, cx - 1, cx + 4]) c.R(xx, yy, xx + 1, yy + 6, WIN);
  c.R(cx - 12, HOR - 10, cx + 12, HOR, PAL[1]);
  c.R(cx - 12, HOR - 10, cx + 12, HOR - 10, PAL[0]);
  c.R(cx - 12, HOR, cx + 12, HOR, PAL[3]);
  shadeRect(c, cx - 11, 36, cx + 11, 57, PAL, 2, 3); // clock stage
  c.R(cx - 13, 34, cx + 13, 37, PAL[1]);
  c.R(cx - 13, 34, cx + 13, 34, PAL[0]);
  c.R(cx - 13, 37, cx + 13, 37, PAL[2]);
  c.R(cx - 13, 56, cx + 13, 59, PAL[1]);
  c.R(cx - 13, 56, cx + 13, 56, PAL[0]);
  c.R(cx - 13, 59, cx + 13, 59, PAL[2]);
  c.disc(cx, 46, 9, "#8F7A3E");
  c.disc(cx, 46, 8, FACE);
  for (let ang = 0; ang < 360; ang += 30) {
    const r = 6.5;
    c.P(cx + rpy(Math.cos((ang * Math.PI) / 180) * r), 46 + rpy(Math.sin((ang * Math.PI) / 180) * r), "#3A3320");
  }
  c.line(cx, 46, cx, 40, "#2A2418");
  c.line(cx, 46, cx + 4, 48, "#2A2418");
  shadeRect(c, cx - 11, 24, cx + 11, 33, PAL, 2, 3); // belfry
  for (const xx of [cx - 8, cx - 3, cx + 2, cx + 7]) c.R(xx, 26, xx + 1, 32, WIN);
  for (const px of [cx - 13, cx + 12]) {
    c.R(px, 20, px + 2, 33, PAL[1]);
    c.poly([[px - 1, 20], [px + 1, 13], [px + 3, 20]], SLATE[1]);
  }
  c.poly([[cx - 10, 24], [cx, 0], [cx + 10, 24]], SLATE[1]);
  c.poly([[cx - 10, 24], [cx, 0], [cx, 24]], SLATE[0]);
  c.R(cx, -6, cx, 0, GOLD);
  // railings in front of the palace and the tower
  c.R(150, HOR - 5, 322, HOR - 5, "#1C1F26");
  for (let x = 150; x < 322; x += 4) {
    c.R(x, HOR - 8, x, HOR, "#1C1F26");
    c.P(x, HOR - 9, GOLD);
  }

  // ground: pavement, road (empty, the buses are motion), lawn
  c.R(0, HOR, W - 1, HOR + 4, "#CFC8BA");
  c.R(0, HOR + 3, W - 1, HOR + 4, "#B2AB9D");
  c.R(0, HOR + 5, W - 1, HOR + 20, "#69707C");
  c.R(0, HOR + 4, W - 1, HOR + 4, "#E2DCD0");
  c.R(0, HOR + 21, W - 1, HOR + 21, "#E2DCD0");
  c.R(0, HOR + 22, W - 1, HOR + 22, "#9A948A");
  for (let x = 0; x < W; x += 12) c.R(x, HOR + 12, x + 6, HOR + 12, "#E8E6DE");
  for (let x = 0; x < W; x += 9) {
    c.P(x, HOR + 8, "#7A818D");
    c.P(x + 4, HOR + 16, "#5E6572");
  }
  const lawn = ["#3E9A4A", "#47A552"];
  let y = HOR + 23;
  let k = 0;
  let hgt = 3;
  while (y < 171) {
    c.R(0, y, W - 1, Math.min(170, y + hgt - 1), lawn[k % 2]);
    y += hgt;
    k += 1;
    if (k % 2 === 0) hgt = Math.min(9, hgt + 1);
  }
  for (let i = 0; i < 190; i++) {
    const x = rnd.randint(0, W - 1);
    const yy = rnd.randint(HOR + 26, 169);
    c.P(x, yy, rnd.random() < 0.5 ? "#2F7F3A" : "#6CC278");
  }
  // the path across the lawn
  c.poly([[104, 170], [146, HOR + 23], [158, HOR + 23], [150, 170]], "#CFC8BA");
  c.poly([[104, 170], [146, HOR + 23], [148, HOR + 23], [108, 170]], "#E6E0D2");
  // low hedge between road and lawn
  c.R(0, HOR + 23, 100, HOR + 27, "#1F6B34");
  c.R(0, HOR + 23, 100, HOR + 24, "#2E8B3A");
  c.R(160, HOR + 23, W - 1, HOR + 27, "#1F6B34");
  c.R(160, HOR + 23, W - 1, HOR + 24, "#2E8B3A");
  // trees
  for (const [tx, base] of [[22, HOR + 46], [300, HOR + 44]] as const) {
    // the trunk starts up inside the leaves (the canopy is drawn on top of it), so no gap shows between the two
    c.R(tx - 1, HOR - 4, tx + 1, base, "#5A3A22");
    c.R(tx - 1, HOR - 4, tx - 1, base, "#7A5230");
    canopy(c, tx, HOR - 2, 16, 12, tx);
  }
  lamp(c, 80, HOR + 4, HOR - 38);
  lamp(c, 160, HOR + 4, HOR - 36);
  lamp(c, 228, HOR + 4, HOR - 38);
}
