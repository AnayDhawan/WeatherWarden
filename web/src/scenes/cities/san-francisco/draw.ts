// San Francisco: the whole Golden Gate Bridge seen from Baker Beach, the Marin headlands, rocks and a sandstone cliff.
// Port of sf2() in design/scenes/illustrations/source/illus7.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, type Pt, rpy, W } from "../../draw/canvas.ts";
import { bez, cable, ORANGE, sky, WIN, yOn } from "../../draw/kit.ts";
import { pmask } from "../../draw/nat.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  sky(c, 153);
  const rnd = new Rng(12);
  const IO = ORANGE; // light, mid, dark, outline

  // far hazy hills (Tiburon, Marin) with town lights
  const far: Pt[] = [[150, 152], [153, 140], [168, 133], [190, 129], [214, 127], [240, 128], [264, 130], [284, 134], [292, 152]];
  c.poly(far, "#8C86AE");
  for (let i = 0; i + 1 < far.length; i++) c.line(far[i][0], far[i][1], far[i + 1][0], far[i + 1][1], "#B4AED0");
  for (let k = 0; k < 46; k++) {
    const x = rnd.randint(176, 280);
    const y = rnd.randint(134, 146);
    if (y > yOn(far, x) + 2) c.P(x, y, WIN);
  }
  // mid hill: dark green headland and island
  const mid: Pt[] = [[107, 152], [110, 142], [124, 133], [146, 130], [166, 135], [184, 143], [192, 152]];
  c.poly(mid, "#2E5A3A");
  c.poly([[112, 142], [124, 134], [146, 131], [150, 138], [132, 142]], "#3F7A48");
  for (let k = 0; k < 60; k++) {
    const x = rnd.randint(112, 188);
    const y = rnd.randint(134, 150);
    if (y > yOn(mid, x) + 1) c.P(x, y, rnd.random() < 0.5 ? "#1F4A2E" : "#4F8A52");
  }
  // shore: low buildings and marina masts
  c.R(100, 150, 214, 153, "#9A8E88");
  for (let x = 104; x < 210; x += 6) {
    const hh = 148 - (x % 3);
    c.R(x, hh, x + 3, 150, "#F2EEE4");
    c.R(x, hh - 1, x + 3, hh - 1, "#C9482C");
  }
  for (const x of [170, 178, 186, 194]) c.R(x, 142, x, 150, "#E8E8EE");
  // water
  for (let yy = 153; yy < 180; yy++) {
    const t_ = (yy - 153) / 27;
    c.R(0, yy, W - 1, yy, t_ < 0.08 ? "#7C95D6" : t_ < 0.3 ? "#5F7FCB" : t_ < 0.65 ? "#4C69B8" : "#3E58A4");
  }
  for (let k = 0; k < 70; k++) {
    const y = rnd.randint(154, 178);
    const x = rnd.randint(0, 312);
    const ln = rnd.randint(2, 7);
    c.R(x, y, x + ln, y, y < 164 ? "#A5BAEC" : "#5E7CC8");
  }

  // bridge geometry
  const TR = 220;
  const TL = 62; // tower centres
  const DTOP: Pt[] = [[30, 131], [62, 128], [118, 118], [160, 114], [207, 113], [233, 113], [300, 111]];
  const dtop = (x: number) => rpy(yOn(DTOP, x));
  const ggTower = (cx: number, top: number, base: number, half: number, leg: number): void => {
    const xl = cx - half;
    const xr = cx + half;
    const deck = dtop(cx);
    const hgt = deck - top;
    // lower legs and X-bracing under the deck
    for (let yy = deck; yy < base; yy++) {
      c.R(xl, yy, xl + leg - 1, yy, IO[1]);
      c.P(xl, yy, IO[0]);
      c.P(xl + leg - 1, yy, IO[2]);
      c.R(xr - leg + 1, yy, xr, yy, IO[1]);
      c.P(xr - leg + 1, yy, IO[0]);
      c.P(xr, yy, IO[2]);
    }
    const step = Math.max(10, Math.floor((base - deck) / 2));
    for (let y0 = deck + 2; y0 < base - 4; y0 += step) {
      const y1 = Math.min(base - 3, y0 + step - 1);
      c.line(xl + leg, y0, xr - leg, y1, IO[2]);
      c.line(xr - leg, y0, xl + leg, y1, IO[2]);
      c.R(xl + leg, y0, xr - leg, y0, IO[1]);
    }
    // upper legs
    for (let yy = top; yy < deck; yy++) {
      c.R(xl, yy, xl + leg - 1, yy, IO[1]);
      c.P(xl, yy, IO[0]);
      c.P(xl + leg - 1, yy, IO[2]);
      c.R(xr - leg + 1, yy, xr, yy, IO[1]);
      c.P(xr - leg + 1, yy, IO[0]);
      c.P(xr, yy, IO[2]);
    }
    // struts between the legs (fractions of the height above the deck)
    for (const [f0, f1] of [[0.0, 0.11], [0.23, 0.31], [0.46, 0.52], [0.7, 0.78], [0.88, 1.0]] as const) {
      const y0 = top + Math.trunc(hgt * f0);
      const y1 = top + Math.trunc(hgt * f1);
      c.R(xl + leg, y0, xr - leg, y1, IO[1]);
      c.R(xl + leg, y0, xr - leg, y0, IO[0]);
      c.R(xl + leg, y1, xr - leg, y1, IO[2]);
      for (let x = xl + leg + 1; x < xr - leg; x += 2) c.P(x, Math.floor((y0 + y1) / 2), IO[2]);
    }
    // cap with ears
    c.R(xl - 1, top - 2, xr + 1, top, IO[1]);
    c.R(xl - 1, top - 2, xr + 1, top - 2, IO[0]);
    c.P(xl - 1, top - 3, IO[1]);
    c.P(xr + 1, top - 3, IO[1]);
    c.P(xl, top - 4, IO[0]);
    c.P(xr, top - 4, IO[0]);
    // pier
    c.R(xl - 3, base - 1, xr + 3, base + 3, "#C9A27A");
    c.R(xl - 3, base - 1, xr + 3, base - 1, "#E3C49C");
    c.R(xr + 2, base - 1, xr + 3, base + 3, "#8E6E4E");
    c.R(xl - 14, base + 3, xr + 14, base + 4, "#6E625C");
  };
  // main span cable (two-sided parabola) and suspenders
  const mcable = (x: number) => 111 - (x >= 118 ? 0.01098 : 0.01307) * (x - 118) ** 2;
  const topR = 20;
  const topL = 66;
  const backR = bez([TR + 12, topR + 4], [264, 68], [300, 107], 40);
  cable(c, backR, IO[1]);
  for (let x = TR + 14; x < 300; x += 3) {
    const yc = yOn(backR, x);
    const yd = dtop(x);
    if (yc < yd - 1) c.R(x, Math.trunc(yc) + 1, x, yd - 1, IO[0]);
  }
  const backL = bez([TL - 8, topL + 5], [46, 100], [35, 123], 30);
  cable(c, backL, IO[1]);
  const pts: Pt[] = [];
  for (let x = TL; x <= TR - 12; x++) pts.push([x, mcable(x)]);
  for (let i = 0; i + 1 < pts.length; i++) c.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], IO[1]);
  for (let x = TL + 4; x < TR - 11; x += 3) {
    const yc = rpy(mcable(x));
    const yd = dtop(x);
    if (yc < yd - 1) c.R(x, yc + 1, x, yd - 1, "#E27A5C");
  }
  // deck truss
  for (let x = 30; x < 300; x++) {
    const t = dtop(x);
    c.R(x, t, x, t + 4, IO[1]);
    c.P(x, t, IO[0]);
    c.P(x, t + 4, IO[2]);
    if (x % 3 === 0) c.P(x, t + 2, IO[2]);
    if (x % 9 === 0) c.P(x, t - 1, WIN);
  }
  c.R(TR - 9, dtop(TR) - 2, TR + 9, dtop(TR) + 5, IO[1]);
  ggTower(TR, 17, 150, 13, 6);
  ggTower(TL, 66, 150, 8, 4);
  // right concrete anchorage pylon
  c.R(284, 106, 290, 136, "#DAD3C6");
  c.R(284, 106, 284, 136, "#F2EEE4");
  c.R(290, 106, 290, 136, "#A8A094");
  c.R(284, 106, 290, 107, "#F2EEE4");
  // left headland (hill) covers the deck's left end
  const left: Pt[] = [[0, 98], [14, 101], [28, 107], [38, 116], [46, 128], [51, 140], [53, 152], [53, 156], [0, 156]];
  c.poly(left, "#6A5260");
  c.poly([[0, 98], [14, 101], [28, 107], [38, 116], [34, 124], [20, 118], [0, 112]], "#8C6F7A");
  const m = pmask(left);
  for (let k = 0; k < 120; k++) {
    const x = rnd.randint(1, 52);
    const y = rnd.randint(100, 155);
    if (m(x, y)) c.P(x, y, rnd.random() < 0.6 ? "#4A3A46" : "#8C6F7A");
  }
  for (let i = 0; i < 6; i++) c.line(left[i][0], left[i][1], left[i + 1][0], left[i + 1][1], "#B0929A");
  c.R(0, 152, 53, 157, "#5A4650");
  // right foreground cliff (orange-brown)
  const cl: Pt[] = [[320, 93], [305, 109], [297, 121], [287, 131], [283, 139], [275, 145], [260, 149], [250, 157], [238, 172], [232, 180], [320, 180]];
  c.poly(cl, "#B86A38");
  c.poly([[320, 93], [305, 109], [297, 121], [290, 130], [300, 134], [314, 120], [320, 112]], "#E08F52");
  const mc = pmask(cl);
  for (let k = 0; k < 8; k++) {
    const y0 = 122 + k * 8;
    for (let x = 262 + k * 2; x < 320; x++) {
      const yy = y0 - Math.floor((x - 262) / 5);
      if (mc(x, Math.min(yy, 179))) c.P(x, yy, "#8E4E28");
    }
  }
  for (let k = 0; k < 140; k++) {
    const x = rnd.randint(235, 319);
    const y = rnd.randint(95, 179);
    if (mc(x, y)) c.P(x, y, rnd.random() < 0.55 ? "#8E4E28" : "#E39A5C");
  }
  for (let i = 0; i < 9; i++) c.line(cl[i][0], cl[i][1], cl[i + 1][0], cl[i + 1][1], "#F2B070");
  // foreground rocks
  c.disc(52, 168, 12, "#6B5A55");
  c.R(40, 168, 64, 178, "#6B5A55");
  c.poly([[36, 168], [44, 158], [58, 157], [68, 164], [66, 170], [38, 172]], "#8A7870");
  c.poly([[40, 166], [46, 160], [56, 159], [60, 162], [48, 164]], "#B5A59C");
  c.poly([[77, 176], [84, 168], [104, 166], [118, 172], [120, 178], [77, 180]], "#6B5A55");
  c.poly([[82, 174], [88, 169], [102, 168], [106, 171], [92, 173]], "#8A7870");
  c.R(34, 172, 68, 172, "#C9D6F2");
  c.R(76, 178, 120, 178, "#C9D6F2");
}
