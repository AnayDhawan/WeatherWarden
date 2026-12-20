// New York City: Manhattan skyline across the harbour, Liberty Island and the Statue of Liberty.
// Port of nyc() in design/scenes/illustrations/source/illus4.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, type Pt } from "../../draw/canvas.ts";
import { block, cable, canopy, FACE, GLOW, GOLD, GR, sea2, shadeRect, sky, WIN } from "../../draw/kit.ts";
import { blob, organic } from "../../draw/nat.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  const HOR = 76;
  const W = 320;
  sky(c, HOR + 10 + 4);
  c.go(10);
  const rnd = new Rng(7);
  sea2(c, HOR, 170, ["#86A8DC", "#7396CF", "#5F83C2", "#4C70B2", "#3E62A2", "#345594"], 3, "#A9C4EC", "#5C80C0");
  const HAZE = ["#B5BDDD", "#9AA4CB", "#7B86AE", "#5E6890"] as const;
  const NJ = ["#A8B4D6", "#8D9BC4", "#6F7EA8", "#56648C"] as const;
  c.R(0, HOR - 1, W - 1, HOR, "#6A78A4");

  // New Jersey towers (left)
  const nj: Array<[number, number, number]> = [
    [8, 14, 68], [15, 22, 63], [23, 28, 70], [31, 36, 68], [38, 44, 62], [46, 52, 58],
    [53, 58, 66], [59, 64, 61], [66, 72, 70], [74, 80, 72], [82, 90, 73],
  ];
  for (const [x0, x1, top] of nj) block(c, x0, x1, top, HOR, NJ, rnd, 0.22);
  c.R(60, 51, 60, 61, "#6F7EA8");
  c.R(56, 51, 70, 51, "#6F7EA8");

  // lower Manhattan, low part
  let x = 90;
  while (x < 188) {
    const w_ = rnd.randint(5, 8);
    const top = HOR - rnd.randint(3, 10);
    block(c, x, x + w_, top, HOR, HAZE, rnd, 0.18);
    x += w_ + 1;
  }

  // One World Trade Center
  c.R(192, 52, 197, HOR, "#8FA0C8");
  c.R(192, 52, 192, HOR, "#D6E0F5");
  c.R(196, 52, 197, HOR, "#7080AA");
  c.poly([[192, 52], [197, 52], [196, 47], [193, 47]], "#B8C6E8");
  c.R(194, 36, 194, 47, "#D6E0F5");
  for (let yy = 56; yy < HOR; yy += 3) for (const xx of [193, 195]) if (rnd.random() < 0.35) c.P(xx, yy, WIN);

  // downtown and midtown cluster
  const mid: Array<[number, number, number]> = [
    [200, 205, 66], [206, 212, 59], [213, 219, 54], [220, 225, 62], [226, 234, 58], [235, 242, 64],
    [243, 251, 60], [252, 259, 67], [260, 266, 63], [268, 274, 67], [275, 282, 62], [283, 290, 56],
    [291, 298, 64], [299, 306, 68], [307, 315, 70], [316, 320, 72],
  ];
  for (const [x0, x1, top] of mid) block(c, x0, x1, top, HOR, HAZE, rnd, 0.3);
  for (const [x0, top] of [[213, 54], [283, 56], [226, 58]] as const) c.R(x0, top, x0, HOR, "#F0C69A");

  // Empire State Building and Chrysler Building: the two silhouettes that make it Manhattan
  const ESB = ["#D4DBEE", "#B3BEDC", "#909CC6", "#6C79A4"] as const;
  const empire = (cx: number): void => {
    shadeRect(c, cx - 4, 55, cx + 4, HOR, ESB as never, 2, 2);
    shadeRect(c, cx - 3, 49, cx + 3, 55, ESB as never, 1, 2);
    shadeRect(c, cx - 2, 45, cx + 2, 49, ESB as never, 1, 1);
    c.R(cx - 1, 41, cx + 1, 45, "#E6ECFA");
    c.R(cx, 33, cx, 41, "#E6ECFA");
    c.P(cx, 32, GLOW);
    c.R(cx - 1, 42, cx + 1, 44, GLOW);
    for (let yy = 58; yy < HOR; yy += 3) for (const xx of [cx - 2, cx, cx + 2]) if (rnd.random() < 0.45) c.P(xx, yy, WIN);
  };
  const chrysler = (cx: number): void => {
    shadeRect(c, cx - 4, 56, cx + 4, HOR, ESB as never, 2, 2);
    for (const [hw, y0, y1] of [[4, 50, 56], [3, 46, 50], [2, 43, 46], [1, 40, 43]] as const) {
      c.R(cx - hw, y0, cx + hw, y1, "#EEF3FC");
      c.R(cx + hw, y0, cx + hw, y1, "#A7B3D6");
      c.R(cx - hw, y1, cx + hw, y1, "#8893BA");
    }
    for (const yy of [52, 48, 45]) {
      c.P(cx - 1, yy, "#6C79A4");
      c.P(cx + 1, yy, "#6C79A4");
    }
    c.R(cx, 32, cx, 40, "#EEF3FC");
    c.P(cx, 31, GLOW);
    c.R(cx - 1, 41, cx + 1, 41, GLOW);
    for (let yy = 59; yy < HOR; yy += 3) for (const xx of [cx - 2, cx + 1]) if (rnd.random() < 0.4) c.P(xx, yy, WIN);
  };
  empire(246);
  chrysler(278);

  // the island (left) with a few low buildings
  blob(c, [[0, 92], [6, 87], [30, 84], [70, 83], [100, 86], [114, 91], [108, 96], [84, 97], [60, 95], [36, 97], [14, 95], [0, 96]], "#2F5F3E", 1.2, 31, 5);
  for (let xx = 4; xx < 110; xx += 5) c.P(xx, 95 + ((xx * 7) % 3) - 1, "#6A78A4");
  for (let xx = 8; xx < 108; xx += 7) c.disc(xx, 85 + (xx % 3), 3, "#3F7D4A");
  for (const [bx, by, bw] of [[28, 85, 9], [46, 84, 7], [74, 84, 10]] as const) {
    c.R(bx, by, bx + bw, by + 3, "#C9B8A0");
    c.R(bx, by - 1, bx + bw, by - 1, "#B25A44");
  }

  // boats with wakes
  const boat = (bx: number, by: number, bw: number) => {
    c.R(bx - 3, by + 1, bx + bw + 7, by + 1, "#C9D8F2");
    c.R(bx, by - 2, bx + bw, by, "#FFFFFF");
    c.R(bx, by - 1, bx + bw, by - 1, "#2F7FD0");
    c.R(bx + 3, by - 5, bx + bw - 3, by - 3, "#FFFFFF");
    c.R(bx + 3, by - 6, bx + bw - 3, by - 6, "#4A5568");
    for (let wx = bx + 5; wx < bx + bw - 4; wx += 3) c.P(wx, by - 4, "#2B7F96");
  };
  boat(64, 102, 16);
  boat(240, 88, 12);
  boat(266, 111, 18);

  // dock (left), runs out from the island
  c.R(11, 126, 56, 129, "#6B4A3A");
  c.R(11, 126, 56, 126, "#8A6450");
  for (let dx = 13; dx < 56; dx += 6) c.R(dx, 129, dx, 132, "#4A3228");

  // Liberty Island: irregular shoreline = shallow water, foam, sand, rocks, grass
  const shore: Pt[] = [
    [66, 174], [54, 164], [46, 153], [38, 145], [40, 137], [50, 132], [64, 129], [84, 127], [112, 125], [134, 127], [152, 128],
    [172, 128], [194, 126], [214, 125], [234, 127], [250, 130], [262, 134], [272, 141], [280, 150], [290, 161], [302, 174],
  ];
  const isl = organic(shore, 1.4, 11, 5, 4);
  const ring = (r: number, col: string) => {
    for (const [dx, dy] of [[0, -r], [-r, 0], [r, 0], [-r, -r], [r, -r], [0, r]] as const) c.poly(isl.map(([px, py]) => [px + dx, py + dy] as Pt), col);
  };
  ring(4, "#7FB4D2");
  ring(3, "#98C6DD");
  ring(2, "#C9E4EE");
  ring(1, "#DCCB9C");
  c.poly(isl, "#3E8A3A");
  const rr = new Rng(21);
  for (let i = 0; i < isl.length; i += 2) {
    const [px, py] = isl[i];
    if (py < 170) {
      c.P(Math.trunc(px), Math.trunc(py) - 1, rr.choice(["#DCCB9C", "#B8A878", "#7A745F", "#F0E6C4"]));
      if (rr.random() < 0.35) c.P(Math.trunc(px) + rr.choice([-1, 1]), Math.trunc(py), "#6C6A58");
    }
  }
  canopy(c, 84, 130, 40, 19, 3);
  canopy(c, 214, 134, 34, 16, 4);
  canopy(c, 266, 148, 13, 8, 6);
  blob(c, [[56, 160], [74, 152], [100, 149], [130, 150], [144, 152], [144, 172], [66, 172]], "#58A83C", 1.4, 5);
  blob(c, [[64, 158], [84, 152], [100, 150], [118, 151], [84, 156]], "#7CC84E", 0.8, 6, 4);
  blob(c, [[180, 151], [214, 149], [244, 150], [272, 154], [288, 164], [292, 172], [180, 172]], "#58A83C", 1.4, 7);
  blob(c, [[190, 152], [222, 150], [246, 151], [232, 154], [200, 155]], "#7CC84E", 0.8, 8, 4);

  // shore paths winding to the fort
  const pth: Pt[] = [[52, 133], [62, 141], [70, 147], [80, 153], [86, 160], [88, 170]];
  for (const k of [-1, 0]) cable(c, pth.map(([px, py]) => [px + k, py] as Pt), "#C9B58A");
  const pth2: Pt[] = [[288, 150], [276, 152], [264, 156], [254, 162], [250, 170]];
  for (const k of [-1, 0]) cable(c, pth2.map(([px, py]) => [px + k, py] as Pt), "#C9B58A");

  // star fort platform
  c.poly([[92, 142], [230, 142], [246, 170], [80, 170]], "#CFCBC3");
  c.poly([[108, 148], [214, 148], [230, 170], [94, 170]], "#E4E1DA");
  cable(c, [[92, 142], [230, 142]], "#F2F0EA");
  cable(c, [[92, 142], [80, 170]], "#9E9A92");
  cable(c, [[230, 142], [246, 170]], "#8E8A82");
  cable(c, [[108, 148], [94, 170]], "#B5B1A8");
  cable(c, [[214, 148], [230, 170]], "#B5B1A8");
  c.R(120, 150, 200, 151, "#D2CFC8");
  c.poly([[214, 148], [230, 170], [246, 170], [230, 142]], "#B5B1A8");
  c.poly([[92, 142], [108, 148], [94, 170], [80, 170]], "#E9E6DF");
  cable(c, [[120, 160], [200, 160]], "#D2CFC8");
  cable(c, [[112, 166], [208, 166]], "#CBC8C0");

  // pedestal (stepped granite), lit loggia windows
  shadeRect(c, 140, 135, 182, 146, GR, 3, 4);
  for (const yy of [138, 142]) c.R(141, yy, 181, yy, GR[2]);
  shadeRect(c, 144, 125, 178, 134, GR, 2, 3);
  shadeRect(c, 147, 114, 175, 124, ["#9A9384", "#7F786A", "#5E584D", "#3A362F"], 2, 3);
  for (const wx of [153, 160, 167]) c.R(wx, 116, wx + 3, 122, WIN);
  shadeRect(c, 149, 102, 173, 113, GR, 2, 3);
  for (let xx = 153; xx < 171; xx += 4) c.R(xx, 103, xx, 112, GR[2]);
  shadeRect(c, 146, 98, 176, 101, GR, 2, 3, 1);

  // the statue: torch and fist, raised arm, crown, face, hair, neck, robe, tablet arm and hand
  const SL = "#C9E0AE";
  const SM = "#82B27C";
  const SD = "#4E7C58";
  const SO = "#1B3A2C";
  const body: Pt[] = [[159, 45], [167, 45], [169, 48], [170, 56], [171, 72], [172, 88], [174, 98], [150, 98], [152, 86], [153, 70], [154, 56], [156, 48]];
  c.poly(body, SM);
  c.poly([[159, 45], [162, 45], [160, 60], [158, 74], [156, 88], [153, 98], [150, 98], [152, 86], [153, 70], [154, 56], [156, 48]], SL);
  c.poly([[167, 45], [169, 48], [170, 56], [171, 72], [172, 88], [174, 98], [169, 98], [168, 86], [167, 70], [166, 56]], SD);
  for (const [fx0, fy0, fx1, fy1] of [[161, 58, 159, 96], [163, 52, 163, 96], [165, 60, 167, 96], [157, 70, 156, 96]] as const) c.line(fx0, fy0, fx1, fy1, SD);
  c.line(158, 55, 168, 61, SD);
  c.line(157, 65, 166, 71, SD);
  cable(c, [...body, body[0]], SO);

  // raised right arm (viewer's left): leans out from the shoulder to the torch
  const arm: Pt[] = [[147, 31], [152, 31], [155, 40], [159, 46], [160, 52], [153, 53], [150, 42]];
  c.poly(arm, SM);
  c.poly([[147, 31], [149, 31], [151, 42], [154, 52], [153, 53], [150, 42]], SL);
  c.poly([[152, 31], [155, 40], [159, 46], [160, 52], [158, 50], [154, 41], [151, 31]], SD);
  c.line(150, 44, 154, 46, SD);
  c.line(151, 38, 153, 39, SD);
  cable(c, [[147, 31], [150, 42], [153, 53]], SO);
  cable(c, [[152, 31], [155, 40], [159, 46], [160, 52]], SO);

  // fist gripping the torch handle
  c.R(148, 20, 151, 25, "#B8862A");
  c.R(148, 20, 148, 25, GOLD);
  c.poly([[146, 24], [153, 24], [154, 28], [153, 31], [147, 31], [145, 28]], SM);
  c.poly([[146, 24], [148, 24], [147, 31], [145, 28]], SL);
  c.poly([[152, 24], [153, 24], [154, 28], [153, 31], [151, 31]], SD);
  for (const fy of [26, 28]) c.line(146, fy, 153, fy, SD);
  c.P(144, 25, SM);
  c.P(144, 26, SM);
  c.P(145, 24, SL);
  cable(c, [[146, 24], [145, 28], [147, 31]], SO);
  cable(c, [[153, 24], [154, 28], [153, 31]], SO);
  c.line(146, 24, 153, 24, SO);

  // torch cup and flame
  c.poly([[143, 16], [156, 16], [154, 21], [145, 21]], "#B8862A");
  c.R(142, 15, 157, 16, GOLD);
  c.line(145, 21, 154, 21, "#7A5A1C");
  c.poly([[150, 2], [145, 14], [155, 14]], GLOW);
  c.poly([[150, 6], [147, 14], [153, 14]], FACE);

  // hair (waves behind the head, falling onto the shoulders), neck, head
  c.poly([[158, 34], [168, 34], [170, 40], [171, 47], [155, 47], [156, 40]], SD);
  for (const [hx, hy0, hy1] of [[157, 38, 46], [159, 40, 46], [167, 40, 46], [169, 38, 46]] as const) c.line(hx, hy0, hx, hy1, SO);
  c.R(161, 41, 165, 46, SM);
  c.R(161, 41, 161, 46, SL);
  c.R(165, 41, 165, 46, SD);
  c.poly([[160, 34], [166, 34], [167, 37], [166, 41], [164, 43], [162, 43], [160, 41], [159, 37]], SM);
  c.poly([[160, 34], [162, 34], [161, 40], [160, 41], [159, 37]], SL);
  c.line(166, 36, 166, 41, SD);
  c.P(161, 37, SO);
  c.P(164, 37, SO);
  c.P(163, 39, SD);
  c.P(162, 41, SD);
  c.P(163, 41, SD);
  cable(c, [[160, 34], [159, 37], [160, 41], [162, 43], [164, 43], [166, 41], [167, 37], [166, 34]], SO);

  // seven-ray crown fanning round the head
  for (const ang of [150, 130, 110, 90, 70, 50, 30]) {
    const r_ = (ang * Math.PI) / 180;
    const ux = Math.cos(r_);
    const uy = -Math.sin(r_);
    const bx = 163 + ux * 5.0;
    const by = 36 + uy * 5.5;
    const tx = 163 + ux * 10.5;
    const ty = 36 + uy * 11.0;
    const px_ = -uy;
    const py_ = ux;
    c.poly([[bx + px_ * 1.3, by + py_ * 1.3], [bx - px_ * 1.3, by - py_ * 1.3], [tx, ty]], SM);
    c.line(bx, by, tx, ty, ang >= 90 ? SL : SD);
    c.P(tx, ty, SL);
  }
  c.R(159, 33, 167, 34, SL);
  c.line(159, 34, 167, 34, SM);

  // left arm: sleeve down to the elbow, tablet resting on the forearm, hand gripping its edge
  const ua: Pt[] = [[166, 47], [170, 48], [173, 55], [175, 66], [174, 72], [169, 71], [168, 58]];
  c.poly(ua, SM);
  c.poly([[172, 52], [173, 55], [175, 66], [174, 72], [172, 71], [172, 62]], SD);
  c.line(169, 56, 172, 60, SD);
  c.line(169, 64, 173, 68, SD);
  cable(c, [[166, 47], [170, 48], [173, 55], [175, 66], [174, 72], [169, 71]], SO);
  c.poly([[169, 50], [178, 52], [176, 65], [167, 62]], "#B5D6A0");
  c.poly([[169, 50], [178, 52], [178, 53], [169, 51]], SL);
  c.poly([[178, 52], [179, 54], [177, 66], [176, 65]], SD);
  cable(c, [[169, 50], [178, 52], [179, 54], [177, 66], [176, 65], [167, 62], [169, 50]], SO);
  for (const [ly, lx0, lx1] of [[54, 171, 176], [57, 170, 175], [60, 170, 174]] as const) c.line(lx0, ly, lx1, ly + 1, SD);
  c.poly([[165, 60], [170, 59], [172, 63], [170, 66], [166, 65]], SM);
  c.poly([[165, 60], [167, 60], [166, 65]], SL);
  c.line(168, 61, 170, 62, SD);
  c.line(168, 63, 171, 64, SD);
  c.P(171, 58, SM);
  c.P(172, 58, SL);
  cable(c, [[165, 60], [166, 65], [170, 66], [172, 63], [170, 59], [165, 60]], SO);
}
