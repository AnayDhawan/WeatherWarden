// Melbourne: Flinders Street Station's yellow facade, green domes and clock pavilion, glass towers behind and the Yarra at the quay.
// Port of melbourne() in design/scenes/illustrations/source/illus5.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, W } from "../../draw/canvas.ts";
import { arch, BLU, cable, canopy, dome, FACE, type Ramp, sea2, shadeRect, sky, WIN } from "../../draw/kit.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  sky(c, 158 + 8 + 4);
  c.go(8);
  const rnd = new Rng(71);
  const BRN: Ramp = ["#8C7A72", "#5E4E48", "#3E322E", "#241C1A"];
  const BEI: Ramp = ["#E8DCC8", "#CDBFA6", "#A39478", "#6A5E48"];
  const BRZ: Ramp = ["#9C846A", "#7A664F", "#54463A", "#32291F"];
  const YEL: Ramp = ["#F4CB74", "#E3A84A", "#B87F2E", "#6B4818"];
  const RED: Ramp = ["#D2674A", "#B5523A", "#8A3A28", "#4F2016"];
  const GRNC: Ramp = ["#9ED3BE", "#6FA690", "#3F7A66", "#25483E"];
  const GRYG: Ramp = ["#B5BDC8", "#8E99A8", "#6A7686", "#444E5C"];

  const glass = (x0: number, x1: number, top: number, base: number, ramp: Ramp, spire = 0, mull = 3): void => {
    const [l, m, d, o] = ramp;
    c.R(x0 - 1, top - 1, x1 + 1, base, o);
    c.R(x0, top, x1, base, m);
    c.R(x0, top, x0 + 1, base, l);
    c.R(x1 - 1, top, x1, base, d);
    for (let y = top + 2; y < base; y += 2) c.R(x0 + 2, y, x1 - 2, y, Math.floor(y / 2) % 2 ? d : m);
    for (let x = x0 + 3; x < x1 - 1; x += mull) c.R(x, top, x, base, x % 2 ? l : d);
    if (spire) {
      const mx = Math.floor((x0 + x1) / 2);
      c.R(mx, top - spire, mx, top, "#9AA4B8");
      for (let y = top - spire; y < top; y += 3) c.R(mx - 1, y, mx + 1, y, "#9AA4B8");
    }
  };
  glass(19, 43, 69, 158, BRN);
  glass(50, 78, 84, 158, BRZ);
  glass(98, 123, 79, 158, BEI, 0, 4);
  glass(128, 152, 67, 158, BLU, 15);
  glass(153, 168, 86, 158, BLU, 0, 2);
  glass(171, 190, 80, 158, BRN, 10);
  glass(196, 218, 97, 158, GRYG);
  glass(220, 243, 46, 158, BLU, 26, 4);
  glass(244, 262, 72, 158, BEI, 0, 3);
  glass(263, 282, 100, 158, GRYG);
  for (const [x0, x1, top, ramp] of [[43, 50, 92, BLU], [79, 97, 100, BRZ], [191, 196, 108, BLU], [283, 292, 110, BRN]] as const) glass(x0, x1, top, 158, ramp);

  // river and quay
  sea2(c, 158, 172, ["#2A6FC0", "#2564B2", "#1F5AA0", "#1A5090"], 13, "#6AA2E8", "#2F78CC");
  for (let k = 0; k < 26; k++) {
    const x = rnd.randint(190, 300);
    const y = rnd.randint(160, 170);
    c.R(x, y, x + rnd.randint(2, 6), y, "#F0B060");
  }
  c.R(0, 156, W - 1, 158, "#7A7A7A");
  c.R(0, 156, W - 1, 156, "#A5A5A5");

  // Flinders Street Station
  const hallWall = (x0: number, x1: number, top: number, base: number): void => {
    c.R(x0, top, x1, base, RED[1]);
    c.R(x0, top, x0 + 1, base, RED[0]);
    c.R(x1 - 1, top, x1, base, RED[2]);
    c.R(x0, top, x1, top + 7, YEL[1]);
    c.R(x0, top, x1, top, YEL[0]);
    c.R(x0, top + 7, x1, top + 7, YEL[2]);
    for (let wx = x0 + 3; wx < x1 - 2; wx += 6) arch(c, wx, base - 4, 3, 8, WIN, YEL[0]);
  };
  c.poly([[54, 134], [62, 126], [100, 126], [106, 134]], GRNC[2]);
  cable(c, [[54, 134], [62, 126], [100, 126]], GRNC[0]);
  hallWall(58, 104, 134, 156);
  c.poly([[190, 134], [196, 126], [226, 126], [234, 134]], GRNC[2]);
  cable(c, [[190, 134], [196, 126], [226, 126]], GRNC[0]);
  hallWall(190, 232, 134, 156);
  hallWall(232, 282, 142, 156);
  c.poly([[236, 142], [242, 136], [278, 136], [284, 142]], GRNC[2]);
  cable(c, [[236, 142], [242, 136], [278, 136]], GRNC[0]);
  for (const [tx, ty, tw, tdh] of [[115, 118, 22, 7], [227, 134, 12, 5], [257, 140, 10, 4]] as const) {
    shadeRect(c, tx - Math.floor(tw / 2), ty, tx + Math.floor(tw / 2), 156, YEL, 2, 3);
    dome(c, tx, ty, Math.floor(tw / 2) + 1, tdh + 3, GRNC, true);
    for (let wy = ty + 5; wy < 150; wy += 7) {
      c.R(tx - 2, wy, tx + 2, wy + 3, RED[1]);
      c.R(tx - 1, wy + 1, tx + 1, wy + 2, WIN);
    }
  }
  // centre pavilion and the big dome
  dome(c, 170, 120, 13, 16, GRNC, true);
  c.R(164, 120, 176, 124, YEL[2]);
  shadeRect(c, 155, 124, 190, 156, YEL, 3, 3);
  c.poly([[152, 124], [172, 114], [192, 124]], YEL[1]);
  cable(c, [[152, 124], [172, 114], [192, 124]], YEL[0]);
  c.disc(172, 121, 3, YEL[2]);
  c.disc(172, 121, 2, FACE);
  arch(c, 128, 156, 24, 22, YEL[1], YEL[0]);
  arch(c, 131, 156, 18, 18, WIN);
  arch(c, 161, 156, 24, 26, YEL[1], YEL[0]);
  arch(c, 164, 156, 18, 22, WIN);
  for (let x = 133; x < 147; x += 3) c.R(x, 140, x, 155, YEL[1]);
  for (let x = 166; x < 180; x += 3) c.R(x, 136, x, 155, YEL[1]);
  shadeRect(c, 127, 130, 154, 156, YEL, 2, 3);
  arch(c, 130, 156, 20, 18, WIN, YEL[0]);
  for (let x = 133; x < 148; x += 3) c.R(x, 140, x, 155, YEL[2]);

  // trees (left, right), street lamp and the old shops (right)
  canopy(c, 20, 146, 26, 13, 14, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070");
  canopy(c, 272, 150, 8, 5, 15, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070");
  c.R(296, 118, 320, 158, "#C9A66B");
  c.R(296, 118, 320, 119, "#E8D2A0");
  c.R(296, 138, 320, 139, "#8A6A3C");
  for (let wx = 299; wx < 318; wx += 6) {
    c.R(wx, 124, wx + 2, 130, WIN);
    c.R(wx, 144, wx + 2, 150, WIN);
  }
  c.R(307, 96, 308, 158, "#3A3A3A");
  c.R(292, 98, 308, 98, "#3A3A3A");
  c.R(290, 98, 292, 100, WIN);
}
