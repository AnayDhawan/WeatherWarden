// Stockholm: the Royal Palace and Storkyrkan on the waterfront of Gamla Stan, with quay boats.
// Port of stockholm() in design/scenes/illustrations/source/illus4.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, type Pt, W } from "../../draw/canvas.ts";
import { arch, cable, canopy, dome, GOLD, GREEN, type Ramp, sea2, shadeRect, sky, WIN } from "../../draw/kit.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  const HOR = 134;
  sky(c, HOR + 8 + 4);
  c.go(8);
  const rnd = new Rng(31);
  const PAL: Ramp = ["#EBCB9C", "#D6AB78", "#A97F55", "#5C4330"];
  const CH: Ramp = ["#E8B09A", "#CB8D78", "#9A6252", "#5A3328"];
  sea2(c, 140, 172, ["#5C93D6", "#4F86CC", "#4378BE", "#386AAE", "#2F5E9E"], 5, "#8FBCF0", "#5C8ED0");
  c.R(0, HOR, W - 1, 140, "#8F8A84");
  c.R(0, HOR, W - 1, HOR, "#B5B0A8");
  c.R(0, 139, W - 1, 140, "#5E5A55");

  // left apartment blocks
  shadeRect(c, 0, 100, 16, HOR - 1, ["#F3EAD6", "#E0D2B4", "#B5A585", "#6B5E48"], 2, 3);
  for (const yy of [104, 112, 120, 128]) for (const xx of [3, 8, 13]) c.R(xx, yy, xx + 1, yy + 3, WIN);
  c.R(6, 94, 8, 100, "#8F6F5A");

  // palace: main block, projecting pavilions, pediments
  shadeRect(c, 61, 88, 255, HOR - 1, PAL, 2, 3);
  for (const [x0, x1] of [[121, 155], [188, 222], [226, 254]] as const) {
    shadeRect(c, x0, 88, x1, 125, PAL, 2, 3);
    const mid = Math.floor((x0 + x1) / 2);
    c.poly([[x0, 88], [mid, 81], [x1, 88]], PAL[1]);
    cable(c, [[x0, 88], [mid, 81], [x1, 88]] as Pt[], PAL[0]);
  }
  c.R(61, 84, 255, 87, "#E8DCC6");
  for (let x = 63; x < 255; x += 3) c.R(x, 85, x, 87, "#BFB19A");
  for (let x = 70; x < 255; x += 22) c.R(x, 81, x + 1, 84, "#9E907A");
  for (let x = 61; x < 255; x += 19) {
    c.R(x, 90, x + 1, 125, PAL[0]);
    c.R(x + 2, 90, x + 2, 125, PAL[2]);
  }
  for (let x = 65; x < 252; x += 6) c.R(x, 91, x + 1, 96, WIN);
  c.R(61, 98, 255, 98, PAL[0]);
  c.R(61, 99, 255, 99, PAL[2]);
  for (let x = 65; x < 252; x += 6) c.R(x, 102, x + 2, 108, WIN);
  for (let x = 65; x < 252; x += 12) c.R(x - 1, 101, x + 3, 101, PAL[0]);
  c.R(61, 110, 255, 110, PAL[0]);
  c.R(61, 111, 255, 111, PAL[2]);
  for (let x = 65; x < 252; x += 8) arch(c, x, 124, 4, 11, WIN, PAL[3]);
  c.R(61, 125, 255, 125, PAL[0]);
  c.R(61, 126, 255, HOR - 1, PAL[2]);
  for (let yy = 128; yy < HOR; yy += 3) c.R(61, yy, 255, yy, PAL[3]);
  for (let x = 65; x < 252; x += 8) arch(c, x, 133, 3, 6, WIN, PAL[3]);

  // front lower block and right wing with green copper roofs
  shadeRect(c, 104, 112, 157, HOR - 1, ["#F0D4AA", "#DDB586", "#B08760", "#5C4330"], 2, 3);
  c.poly([[102, 108], [108, 98], [153, 98], [159, 108]], "#6FA08E");
  cable(c, [[102, 108], [108, 98], [153, 98], [159, 108]], "#9AD0BC");
  c.R(100, 108, 161, 111, "#E8DCC6");
  for (let x = 108; x < 154; x += 6) c.R(x, 115, x + 1, 120, WIN);
  for (let x = 108; x < 154; x += 8) arch(c, x, 130, 4, 9, WIN, PAL[3]);
  shadeRect(c, 236, 108, 294, HOR - 1, ["#EBCB9C", "#D6AB78", "#A97F55", "#5C4330"], 2, 3);
  c.poly([[234, 110], [240, 102], [290, 102], [296, 110]], "#6FA08E");
  cable(c, [[234, 110], [240, 102], [290, 102], [296, 110]], "#9AD0BC");
  c.R(262, 94, 264, 102, "#A8644B");
  for (let x = 240; x < 292; x += 6) {
    c.R(x, 113, x + 1, 118, WIN);
    c.R(x, 122, x + 1, 127, WIN);
  }

  // Storkyrkan: church and brick tower with a green cupola
  shadeRect(c, 24, 110, 58, HOR - 1, CH, 2, 3);
  c.poly([[22, 110], [41, 100], [60, 110]], "#5A4A56");
  c.poly([[22, 110], [41, 100], [41, 110]], "#7A6A76");
  c.disc(40, 121, 3, "#F0E2CC");
  c.disc(40, 121, 2, WIN);
  arch(c, 28, 132, 4, 9, WIN, CH[3]);
  arch(c, 49, 132, 4, 9, WIN, CH[3]);
  shadeRect(c, 45, 88, 57, 110, CH, 2, 3);
  for (const xx of [47, 51, 54]) arch(c, xx, 102, 2, 7, WIN, CH[3]);
  dome(c, 51, 88, 6, 8, GREEN, false);
  c.R(50, 76, 52, 81, GREEN[1]);
  dome(c, 51, 77, 2, 3, GREEN, false);
  c.R(51, 64, 51, 74, GOLD);
  c.R(50, 70, 52, 70, GOLD);

  // trees (right)
  canopy(c, 306, 126, 16, 10, 6);

  // boats along the quay
  const ferry2 = (x: number, y: number, w: number, stripe = "#C8372D"): void => {
    c.R(x, y - 4, x + w, y, "#FFFFFF");
    c.R(x, y - 2, x + w, y - 1, stripe);
    for (let wx = x + 3; wx < x + w - 2; wx += 4) c.P(wx, y - 3, "#2A4A6A");
    c.R(x + 4, y - 9, x + w - 6, y - 5, "#FFFFFF");
    for (let wx = x + 6; wx < x + w - 8; wx += 4) c.R(wx, y - 8, wx + 2, y - 7, "#2A4A6A");
    c.R(x + 3, y - 10, x + w - 5, y - 10, "#4A5568");
    const mid = x + Math.floor(w / 2);
    c.R(mid - 1, y - 14, mid + 1, y - 10, stripe);
    c.R(mid - 1, y - 14, mid + 1, y - 14, "#1F2937");
    c.R(x + 1, y + 1, x + w - 1, y + 1, "#2F5E9E");
  };
  ferry2(70, 143, 44);
  ferry2(122, 143, 30, "#2F7FD0");
  ferry2(182, 143, 50);
  ferry2(248, 143, 48, "#2F7FD0");
  c.R(160, 138, 182, 143, "#C8372D");
  c.R(160, 138, 182, 138, "#E86A5E");
  c.R(164, 134, 176, 137, "#FFFFFF");
  for (let k = 0; k < 40; k++) {
    const x = rnd.randint(61, 255);
    const y = rnd.randint(146, 160);
    c.R(x, y, x, y + rnd.randint(1, 3), "#8C93AE");
  }
}
