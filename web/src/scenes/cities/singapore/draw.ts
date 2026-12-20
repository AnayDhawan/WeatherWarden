// Singapore: Marina Bay Sands, the Supertrees' gardens, the Esplanade domes, the CBD towers and the colonial waterfront.
// Port of singapore() in design/scenes/illustrations/source/illus6.py (the approved illustration is reference only).
// The reference's Singapore Flyer is left out on the owner's call (2026-12-18).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, W } from "../../draw/canvas.ts";
import { BEI, BLU, canopy, type Crown, DRK, FACE, FAR1, FAR2, type Ramp, sea2, shadePoly, sky, skyTower, TEAL, WHT, WIN } from "../../draw/kit.ts";

export function draw(c: Canvas): void {
  sky(c, 112 + 8 + 4);
  c.go(8);
  sea2(c, 100, 172, ["#8EC4E8", "#80B8E2", "#72AADA", "#659CD0", "#5890C4"], 19, "#D2EBFA", "#4F86C0");
  c.R(0, 100, W - 1, 101, "#B5D4EA");
  for (const [x, y, w_] of [[10, 103, 6], [30, 104, 8], [96, 102, 5], [120, 103, 7], [186, 102, 6]] as const) {
    c.R(x, y, x + w_, y, "#5A6A7A");
    c.R(x + 1, y - 1, x + w_ - 1, y - 1, "#8A98A8");
  }
  c.poly([[60, 100], [90, 98], [120, 100], [150, 101], [60, 101]], "#7FA0B8");

  // Gardens by the Bay park and the flower dome
  c.poly([[60, 118], [100, 108], [160, 106], [215, 112], [215, 124], [60, 124]], "#6FAF5A");
  for (let x = 64; x < 214; x += 6) c.disc(x, 110 + (x % 4), 3, "#4F9A48");
  c.poly([[86, 116], [96, 110], [124, 110], [134, 116]], "#9AB4C4");
  c.line(86, 116, 96, 110, "#D5E6EE");
  c.line(96, 110, 124, 110, "#D5E6EE");

  // CBD skyline: hazy far row, then tall hero towers, then low office blocks
  type T = [number, number, number, Ramp, Crown];
  const far: T[] = [
    [166, 176, 88, FAR1, "flat"], [178, 187, 80, FAR2, "step"], [192, 202, 84, FAR1, "flat"], [209, 217, 78, FAR2, "spire"],
    [230, 239, 72, FAR1, "flat"], [252, 261, 76, FAR2, "step"], [270, 279, 70, FAR1, "pyramid"], [294, 302, 72, FAR2, "flat"],
    [306, 314, 66, FAR1, "step"],
  ];
  for (const [x0, x1, top, ramp, cr] of far) skyTower(c, x0, x1, top, 122, ramp, cr, 1);
  const hero: T[] = [
    [181, 192, 58, BLU, "step"], [194, 204, 46, TEAL, "flat"], [205, 214, 64, DRK, "pointed"], [216, 226, 34, WHT, "spire"],
    [228, 238, 52, BLU, "pyramid"], [240, 249, 42, TEAL, "step"], [251, 261, 60, DRK, "flat"], [263, 273, 30, BLU, "spire"],
    [275, 285, 50, WHT, "slant"], [287, 297, 38, TEAL, "step"], [299, 308, 56, BLU, "flat"], [309, 320, 24, WHT, "spire"],
  ];
  for (const [x0, x1, top, ramp, cr] of hero) skyTower(c, x0, x1, top, 124, ramp, cr, 2);
  const low: Array<[number, number, number, Ramp]> = [
    [176, 188, 96, WHT], [196, 210, 102, BEI], [222, 236, 94, TEAL], [240, 252, 100, WHT],
    [256, 268, 92, DRK], [270, 284, 90, BLU], [288, 302, 96, WHT], [302, 318, 92, TEAL],
  ];
  for (const [x0, x1, top, ramp] of low) skyTower(c, x0, x1, top, 127, ramp, "flat", 3);

  // colonial buildings, clock tower, roads and trees (right foreground)
  c.R(268, 130, 320, 146, "#F5EBD8");
  c.R(268, 130, 320, 131, "#FFFFFF");
  c.R(268, 139, 320, 140, "#D9C9A8");
  c.poly([[264, 130], [272, 120], [316, 120], [322, 130]], "#E8794F");
  for (let wx = 272; wx < 318; wx += 5) {
    c.R(wx, 134, wx + 1, 137, WIN);
    c.R(wx, 142, wx + 1, 145, WIN);
  }
  c.R(294, 108, 300, 130, "#FFFFFF");
  c.R(294, 108, 294, 130, "#E5E8EC");
  c.R(299, 108, 300, 130, "#C9D0D6");
  c.poly([[293, 108], [297, 102], [301, 108]], "#C9D0D6");
  c.disc(297, 115, 2, FACE);
  c.R(180, 124, 266, 130, "#F5EBD8");
  c.R(180, 124, 266, 124, "#FFFFFF");
  for (let wx = 183; wx < 264; wx += 5) c.R(wx, 126, wx + 1, 128, WIN);
  c.poly([[176, 132], [320, 132], [320, 138], [176, 138]], "#DCCDAE");
  c.R(176, 132, 320, 132, "#F0E4C8");
  c.R(176, 138, 320, 139, "#8E9AA8");
  canopy(c, 205, 138, 22, 8, 25, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070");
  canopy(c, 250, 140, 18, 8, 26, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070");

  // Marina Bay Sands: three leaning towers and the SkyPark
  const tower3 = (xb0: number, xb1: number, xt0: number, xt1: number, top: number, base: number): void => {
    shadePoly(c, [[xb0, base], [xt0, top], [xt1, top], [xb1, base]], ["#B5D5E4", "#5E8FAE", "#3F6A88", "#26445C"], 0.25, 0.3);
    for (let y = top + 2; y < base; y += 3) {
      const xl = xt0 + ((xb0 - xt0) * (y - top)) / (base - top);
      const xr = xt1 + ((xb1 - xt1) * (y - top)) / (base - top);
      c.R(Math.trunc(xl) + 2, y, Math.trunc(xr) - 2, y, "#3F6A88");
    }
  };
  tower3(18, 38, 24, 40, 68, 112);
  tower3(46, 64, 48, 62, 68, 112);
  tower3(72, 92, 72, 86, 68, 112);
  c.poly([[6, 66], [100, 61], [106, 64], [94, 70], [10, 70]], "#EDF0F2");
  c.poly([[6, 66], [100, 61], [100, 63], [10, 68]], "#FFFFFF");
  c.R(18, 59, 92, 61, "#3E8A4A");
  for (let x = 20; x < 92; x += 4) c.P(x, 58, "#4F9A48");
  c.R(10, 70, 94, 70, "#8E9AA8");

  // shoreline, the ArtScience lotus and the Esplanade domes
  c.poly([[0, 112], [60, 110], [96, 114], [100, 120], [50, 126], [0, 122]], "#C9C2B2");
  c.R(0, 118, 100, 119, "#8E9AA8");
  c.R(32, 118, 52, 122, "#EDF0F2");
  for (let k = 0; k < 5; k++) {
    c.poly([[34 + k * 4, 118], [36 + k * 4, 108 - (k % 2) * 2], [38 + k * 4, 118]], "#FFFFFF");
    c.line(36 + k * 4, 110, 36 + k * 4, 118, "#C9D0D6");
  }
  c.R(104, 116, 186, 124, "#6A8FA8");
  c.R(104, 116, 186, 116, "#C5DCE6");
  for (let x = 106; x < 184; x += 5) c.R(x, 118, x + 2, 120, WIN);
  const esp = (cx: number, by: number, rx: number, ry: number): void => {
    for (let y = by - ry; y <= by; y++) {
      const t = (by - y) / ry;
      const hw = rx * Math.sqrt(Math.max(0, 1 - t * t));
      for (let x = Math.trunc(cx - hw); x <= Math.trunc(cx + hw); x++) {
        const u = (x - cx) / Math.max(1, hw);
        let col = u < -0.3 ? "#B5D5DE" : u < 0.5 ? "#7FA8B6" : "#5A8294";
        if ((x + y) % 4 === 0 || (((x - y) % 4) + 4) % 4 === 0) col = "#E3F0F4";
        c.P(x, y, col);
      }
    }
  };
  esp(118, 176, 34, 28);
  esp(58, 176, 26, 20);
}

