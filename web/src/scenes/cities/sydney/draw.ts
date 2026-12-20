// Sydney: the Opera House's sails on the harbour, the Harbour Bridge behind it, a ferry, apartment blocks and a Norfolk pine.
// Port of sydney() in design/scenes/illustrations/source/illus5.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, type Pt, W } from "../../draw/canvas.ts";
import { arch, bez, canopy, GR2, sea2, shadePoly, shadeRect, sky, towerBox, WIN } from "../../draw/kit.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  sky(c, 128 + 12 + 4);
  c.go(12);
  const rnd = new Rng(41);
  sea2(c, 128, 172, ["#2A86C8", "#2379BC", "#1B6AAE", "#175D9E", "#124F8A"], 9, "#5BB0E6", "#2F8AD0");
  for (let k = 0; k < 40; k++) c.P(rnd.randint(0, W - 1), rnd.randint(130, 168), "#EAF6FF");
  const STEEL = "#3F4A60";
  const STEEL_L = "#8E9AB2";
  const STEEL_D = "#262E40";
  const deckY = (x: number) => 107 + (Math.min(Math.max(x - 38, 0), 238) * 3.0) / 238;
  const aTop = (x: number) => {
    const t = (x - 38) / 238;
    return deckY(x) - 38 * (1 - (2 * t - 1) ** 2);
  };
  const aBot = (x: number) => {
    const t = (x - 38) / 238;
    return aTop(x) + 3 + 6 * (1 - (2 * t - 1) ** 2);
  };

  // Harbour Bridge (behind the Opera House): pylons, deck, arch truss
  for (let x = 0; x < W; x++) {
    const y = Math.trunc(deckY(x));
    c.R(x, y, x, y + 3, STEEL_D);
    c.P(x, y, STEEL_L);
    c.P(x, y + 1, STEEL);
  }
  for (let x = 38; x < 277; x++) {
    const y0 = Math.trunc(aTop(x));
    const y1 = Math.trunc(aBot(x));
    c.P(x, y0, STEEL_L);
    c.P(x, y0 + 1, STEEL);
    c.P(x, y1, STEEL);
    c.P(x, y1 + 1, STEEL_D);
  }
  for (let x = 38; x < 276; x += 5) {
    const yt = Math.trunc(aTop(x)) + 2;
    const yb = Math.trunc(aBot(x + 5));
    c.line(x, yt, x + 5, yb, STEEL);
    c.line(x + 5, Math.trunc(aTop(x + 5)) + 2, x, Math.trunc(aBot(x)), STEEL);
  }
  for (let x = 46; x < 270; x += 6) {
    const yb = Math.trunc(aBot(x)) + 2;
    const yd = Math.trunc(deckY(x));
    if (yd - yb > 3) c.R(x, yb, x, yd - 1, STEEL);
  }
  for (let x = 298; x < 320; x++) {
    // right approach lattice
    c.P(x, 108, STEEL);
    c.P(x, 115, STEEL);
  }
  for (let x = 298; x < 320; x += 6) {
    c.line(x, 108, x + 6, 115, STEEL);
    c.line(x + 6, 108, x, 115, STEEL);
  }
  shadeRect(c, 21, 94, 39, 127, GR2, 3, 3);
  c.R(19, 91, 41, 94, GR2[1]);
  c.R(19, 91, 41, 91, GR2[0]);
  c.R(19, 94, 41, 94, GR2[2]);
  arch(c, 27, 106, 3, 7, WIN, GR2[3]);
  c.R(28, 112, 29, 118, GR2[2]);
  shadeRect(c, 270, 100, 281, 124, GR2, 2, 3);
  shadeRect(c, 281, 96, 297, 124, GR2, 3, 3);
  c.R(279, 93, 299, 96, GR2[1]);
  c.R(279, 93, 299, 93, GR2[0]);
  arch(c, 287, 108, 3, 7, WIN, GR2[3]);

  // right: apartment blocks on the shore and the hill
  c.poly([[204, 124], [214, 116], [240, 114], [262, 118], [296, 122], [296, 128], [204, 128]], "#4F8A4A");
  for (let x = 208; x < 262; x += 6) c.disc(x, 118 + (x % 4), 3, "#3E7A40");
  for (const [bx, bw, bt, col] of [[224, 8, 116, "#E8E2D4"], [236, 7, 114, "#D9C9B0"], [248, 9, 116, "#E8E2D4"], [262, 6, 118, "#C9B59A"]] as const) {
    c.R(bx, bt, bx + bw, 124, col);
    c.R(bx, bt, bx + bw, bt, "#B5502F");
    for (let wy = bt + 3; wy < 123; wy += 3) {
      c.P(bx + 2, wy, WIN);
      c.P(bx + bw - 2, wy, WIN);
    }
  }
  towerBox(c, 296, 307, 100, 126, "glass", rnd);
  towerBox(c, 308, 320, 96, 126, "white", rnd);
  c.R(296, 99, 307, 99, "#EAF6FF");

  // ferry
  c.R(246, 122, 290, 127, "#2A3B4A");
  c.R(246, 122, 290, 123, "#E8C97A");
  c.R(246, 125, 290, 125, "#E8C97A");
  c.R(254, 116, 284, 121, "#EBD9A8");
  c.R(254, 116, 284, 116, "#C9B57A");
  for (let wx = 256; wx < 282; wx += 3) c.P(wx, 118, "#2A3B4A");
  c.R(264, 111, 270, 116, "#2A3B4A");
  c.R(264, 111, 270, 111, "#C8372D");
  c.R(244, 128, 292, 128, "#7AB8E8");

  // Opera House: granite podium, three nested groups of sails (back to front), glazed foyer band
  const SAIL = ["#FFFFFF", "#F0E9DA", "#D3C9B6", "#9C917E"] as const;
  const GLS = ["#A9CBDA", "#4F8199", "#2C5068", "#1B3447"] as const;
  const YB = 121;
  const sail = (bl: number, br: number, apex: Pt, ribs = 6): void => {
    const [ax, ay] = apex;
    const left = bez([bl, YB], [bl + (ax - bl) * 0.1, ay + (YB - ay) * 0.52], [ax, ay], 12);
    const right = bez([ax, ay], [ax + (br - ax) * 0.52, ay + (YB - ay) * 0.1], [br, YB], 14);
    const pts = [...left, ...right.slice(1)];
    shadePoly(c, pts, SAIL, 0.34, 0.24);
    for (let k = 1; k < ribs; k++) {
      const tx = bl + ((br - bl) * k) / ribs;
      c.line(ax, ay + 3, tx, YB - 1, k % 2 ? "#E3DAC6" : "#C9BFA9");
    }
    for (let i = 1; i < pts.length; i++) c.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], "#A89D8A");
    c.P(ax, ay, "#8E8370");
  };
  sail(42, 66, [51, 107], 4);
  sail(58, 84, [68, 110], 4); // Bennelong restaurant (2 small sails)
  sail(66, 114, [82, 94], 7);
  sail(84, 122, [98, 103], 6);
  sail(102, 130, [114, 111], 4); // Joan Sutherland Theatre (3 sails)
  sail(110, 154, [124, 86], 8);
  sail(138, 178, [154, 92], 7);
  sail(164, 196, [178, 102], 5);
  sail(184, 208, [196, 110], 4); // Concert Hall (4 sails)
  // glazed foyer band under the sails
  c.R(56, YB - 7, 208, YB - 1, GLS[1]);
  c.R(56, YB - 7, 208, YB - 7, GLS[0]);
  c.R(56, YB - 1, 208, YB - 1, GLS[2]);
  for (let x = 58; x < 208; x += 3) c.R(x, YB - 6, x, YB - 2, x % 6 === 0 ? GLS[0] : GLS[2]);
  // granite podium with courses, joints and a stepped end
  c.R(38, YB, 214, 128, "#B89472");
  c.R(38, YB, 214, YB, "#E2C4A2");
  c.R(38, YB + 1, 214, YB + 1, "#D0AC88");
  for (const yy of [124, 126]) c.R(38, yy, 214, yy, "#8A6A4E");
  for (let x = 44; x < 214; x += 9) {
    c.R(x, YB + 2, x, 123, "#9C7C5E");
    c.R(x + 4, 125, x + 4, 125, "#9C7C5E");
  }
  c.R(38, 127, 214, 128, "#6E5440");
  for (let i = 0; i < 3; i++) {
    c.R(34 + i * 2, 125 + i, 40, 125 + i, "#D0AC88");
    c.R(34 + i * 2, 126 + i, 40, 126 + i, "#8A6A4E");
  }
  for (let i = 0; i < 3; i++) {
    c.R(212, 125 + i, 218 - i * 2, 125 + i, "#D0AC88");
    c.R(212, 126 + i, 218 - i * 2, 126 + i, "#8A6A4E");
  }
  // reflections of the sails in the harbour
  for (let x = 52; x < 204; x += 4) c.R(x, 130, x, 130 + ((x * 7) % 4), x % 8 === 0 ? "#B8DCF2" : "#7EBBE8");

  // left: Norfolk pine and bushes
  c.R(11, 100, 12, 127, "#5A3A22");
  for (let i = 0; i < 7; i++) {
    const y = 84 + i * 6;
    const hw = 4 + i;
    c.poly([[12 - hw, y + 8], [12, y], [12 + hw, y + 8]], "#1F4A2C");
    c.poly([[12 - hw + 1, y + 8], [12, y + 1], [12 + 1, y + 8]], "#4F9A55");
    c.poly([[12 + 1, y + 8], [12, y + 1], [12 + hw - 1, y + 8]], "#2F6B3A");
  }
  canopy(c, 14, 124, 14, 7, 8);
}
