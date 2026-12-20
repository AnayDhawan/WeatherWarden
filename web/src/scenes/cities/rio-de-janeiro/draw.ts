// Rio de Janeiro: Christ the Redeemer on Corcovado above the Lagoa, the Two Brothers, the city strip and the bay islands.
// Port of rio() in design/scenes/illustrations/source/illus7.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage
// (the statue is a monument, drawn as in the approved illustration).
import { type Canvas, type Pt, rpy, W } from "../../draw/canvas.ts";
import { cable, canopy, cyl, sea2, shadeRect, sky, vshade, WIN } from "../../draw/kit.ts";
import { cr, jag, pmask } from "../../draw/nat.ts";
import { Rng } from "../../draw/rng.ts";

const rad = (deg: number) => (deg * Math.PI) / 180;

export function draw(c: Canvas): void {
  sky(c, 66);
  const rnd = new Rng(71);
  // ocean and islands
  sea2(c, 66, 120, ["#4F86C8", "#4478BC", "#386AAE", "#2F5E9E", "#295390"], 4, "#7FB0E4", "#3A6CB0");
  c.R(0, 66, W - 1, 67, "#8FB8E0");
  for (const [x0, x1, y0, h_] of [[20, 52, 86, 7], [46, 94, 78, 5], [66, 112, 82, 4], [150, 170, 80, 3]] as const) {
    c.poly([[x0, y0 + h_], [x0 + 6, y0], [x1 - 6, y0 - Math.floor(h_ / 2)], [x1, y0 + h_]], "#4A5A44");
    c.line(x0 + 6, y0, x1 - 6, y0 - Math.floor(h_ / 2), "#7E8E6A");
    c.line(x0 + 7, y0 + 1, x1 - 8, y0 - Math.floor(h_ / 2) + 1, "#5E6E52");
  }
  // city strip along the coast
  for (let x0 = 0; x0 < 215; x0 += 5) {
    const h_ = 20 < x0 && x0 < 190 ? rnd.randint(5, 14) : rnd.randint(4, 8);
    const tone = rnd.choice(["#E8DCCB", "#D6C8B2", "#F2EADB", "#C9B9A2"]);
    c.R(x0, 108 - h_, x0 + 4, 112, tone);
    c.R(x0 + 3, 108 - h_, x0 + 4, 112, "#A89880");
    for (let wy = 108 - h_ + 2; wy < 111; wy += 3) if (rnd.random() < 0.6) c.P(x0 + 1, wy, WIN);
  }
  c.R(0, 111, 215, 113, "#E3D8C2");

  // Two Brothers: rounded twin peaks, sun-lit left faces, curved ridges and gullies, forest creeping up the base
  const mtn: Pt[] = [
    [196, 112], [206, 102], [218, 92], [230, 84], [240, 77], [248, 71], [254, 67], [259, 65], [264, 65], [267, 68], [269, 73], [271, 78], [273, 80],
    [276, 77], [279, 72], [283, 69], [287, 68], [291, 70], [294, 74], [299, 81], [306, 89], [314, 96], [320, 100], [320, 112],
  ];
  c.poly(mtn, "#7A4E34");
  const Lr: Pt[] = [[260, 65], [259, 72], [257, 80], [254, 88], [251, 96], [247, 104], [243, 112]]; // L ridge (curved)
  const Rr: Pt[] = [[287, 68], [286, 74], [284, 82], [282, 90], [279, 98], [275, 106], [271, 112]]; // R ridge
  c.poly([...mtn.slice(0, 9), ...[...Lr].reverse().slice(0, -1), [196, 112]], "#D49A66");
  c.poly([[196, 112], [206, 102], [218, 92], [230, 84], [240, 77], [232, 92], [222, 104], [212, 112]], "#C48A5A");
  c.poly([[240, 77], [248, 71], [254, 67], [251, 76], [244, 86], [236, 94], [232, 92]], "#E2AC78"); // sun-struck upper left shoulder
  c.poly([...Lr, [271, 112], [273, 80], [271, 78], [269, 73], [267, 68], [264, 65], [260, 65]], "#93603F"); // L peak shaded flank
  c.poly([[273, 80], [276, 77], [279, 72], [283, 69], [287, 68], ...Rr.slice(1), [271, 112], [275, 100]], "#BE8456"); // R peak lit face
  c.poly([...mtn.slice(13), [320, 112], ...[...Rr].reverse(), [287, 68]], "#7A4E34"); // R peak deep shade
  c.poly([[291, 70], [294, 74], [299, 81], [306, 89], [314, 96], [320, 100], [320, 106], [308, 98], [296, 86]], "#8E5A3C"); // sky-lit rim
  // dithered ridge transitions (no hard geometric edges)
  for (const [ridge, lit, shd] of [[Lr, "#D49A66", "#93603F"], [Rr, "#BE8456", "#7A4E34"]] as const) {
    for (let i = 0; i + 1 < ridge.length; i++) {
      const [x0, y0] = ridge[i];
      const [x1, y1] = ridge[i + 1];
      for (let y = y0; y <= y1; y++) {
        const x = x0 + ((x1 - x0) * (y - y0)) / Math.max(1, y1 - y0);
        for (let dx = -2; dx <= 2; dx++) {
          if ((Math.trunc(x) + dx + y) % 2 === 0 && Math.abs(dx) <= 2 - ((y + dx) % 2)) c.P(Math.trunc(x) + dx, y, dx < 0 ? lit : shd);
        }
      }
    }
  }
  for (let i = 0; i < 9; i++) c.line(mtn[i][0], mtn[i][1], mtn[i + 1][0], mtn[i + 1][1], "#F0C79A");
  for (let i = 10; i < 14; i++) c.line(mtn[i][0], mtn[i][1], mtn[i + 1][0], mtn[i + 1][1], "#E3A877");
  // gullies, curved, and a few bare-rock streaks
  for (const [gx, gy0, gy1, col] of [[232, 86, 110, "#A8703F"], [240, 80, 108, "#B07A4A"], [250, 84, 106, "#7A4E34"], [264, 80, 110, "#5E3A28"], [268, 84, 108, "#6A4430"], [278, 86, 108, "#9A6840"], [291, 80, 108, "#5E3A28"], [302, 90, 108, "#5E3A28"], [220, 94, 110, "#B07A4A"]] as const) {
    for (let k = 0; k < gy1 - gy0; k++) c.P(gx - Math.trunc(k * 0.12) + Math.trunc(2 * Math.sin(k * 0.35 + gx)), gy0 + k, col);
  }
  for (let k = 0; k < 54; k++) {
    const x = rnd.randint(204, 316);
    const y = rnd.randint(72, 104);
    if (y > 66 + Math.abs(x - 272) * 0.5) c.P(x, y, rnd.random() < 0.5 ? "#4F8A48" : x < 266 ? "#E3A877" : "#5E3A28");
  }
  // forest belt rising into the rock in tongues along the gullies
  for (const gx of [214, 226, 238, 248, 258, 266, 276, 288, 298, 308]) {
    const h_ = rnd.randint(8, 18);
    for (let k = 0; k < h_; k++) {
      const w = Math.trunc((h_ - k) * 0.45) + 1;
      for (let dx = -w; dx <= w; dx++) {
        if (rnd.random() < 0.78) c.P(gx + dx + Math.trunc(1.5 * Math.sin(k * 0.5 + gx)), 112 - k, rnd.random() < 0.6 ? "#3F7A44" : "#2F6B34");
      }
    }
  }
  c.poly([[176, 114], [206, 112], [240, 108], [284, 108], [320, 112], [320, 180], [176, 180]], "#2F6B34");
  for (let k = 0; k < 260; k++) {
    const x = rnd.randint(180, 319);
    const y = rnd.randint(110, 178);
    c.disc(x, y, rnd.randint(2, 4), rnd.random() < 0.5 ? "#2A6030" : "#3F8A44");
  }
  for (let k = 0; k < 90; k++) {
    const x = rnd.randint(184, 318);
    const y = rnd.randint(112, 150);
    c.disc(x - 1, y - 1, rnd.randint(1, 2), "#7CC24F");
  }
  for (let k = 0; k < 46; k++) {
    const x = rnd.randint(250, 314);
    const y = rnd.randint(108, 134);
    const tone = rnd.choice(["#F2EADB", "#E8A33C", "#D9755A", "#8FD0E0"]);
    c.R(x, y, x + 2, y + 1, tone);
  }
  c.disc(246, 124, 10, "#6DB851");
  c.R(236, 118, 256, 130, "#6DB851");
  for (let a = 0; a < 360; a += 12) c.P(246 + rpy(Math.cos(rad(a)) * 10), 124 + rpy(Math.sin(rad(a)) * 6), "#E3D8C2");

  // ground behind the lagoon: lawn, then the wooded hill under the platform (edge broken up into tree clumps)
  c.poly([[0, 112], [150, 112], [150, 180], [0, 180]], "#4F9A3F");
  c.R(0, 112, 150, 114, "#6E9A5A");
  for (let k = 0; k < 200; k++) {
    const x = rnd.randint(0, 148);
    const y = rnd.randint(116, 178);
    c.R(x, y, x + rnd.randint(1, 3), y, rnd.random() < 0.5 ? "#5BA847" : "#438A35");
  }
  c.poly([[116, 118], [150, 114], [206, 112], [240, 112], [270, 146], [270, 180], [126, 180], [120, 150]], "#2F6B34");
  for (let k = 0; k < 120; k++) {
    const x = rnd.randint(124, 230);
    const y = rnd.randint(114, 150);
    c.disc(x, y, rnd.randint(2, 3), rnd.random() < 0.5 ? "#2A6030" : "#4F9A48");
  }
  for (let k = 0; k < 70; k++) {
    // ragged left edge of the hill: tree clumps spilling onto the lawn
    const y = rnd.randint(118, 178);
    const x = Math.trunc(116 + (y - 118) * 0.12 + rnd.randint(-9, 5));
    c.disc(x, y, rnd.randint(2, 4), rnd.choice(["#2A6030", "#2F6B34", "#3F8A44", "#4F9A48"]));
    c.P(x - 1, y - 1, "#79BF52");
  }

  // the lagoon: irregular water body, sandy city side, reedy and wooded banks, depth bands, reflections, headland, sailboats
  const ctrl: Pt[] = [[0, 116], [20, 115], [44, 119], [68, 116], [94, 119], [114, 125], [130, 132], [142, 141], [140, 151], [130, 158], [112, 163], [100, 158], [90, 153], [80, 157], [66, 164], [46, 170], [22, 168], [0, 170]];
  const lag = cr(jag(ctrl, 1.6, 5, 10), 5);
  c.poly(lag, "#7DB4E2");
  const cx0 = 72;
  const cy0 = 146;
  for (const [sc, col] of [[0.93, "#6AA2D6"], [0.82, "#5790CA"], [0.7, "#487DB8"], [0.57, "#3A68A3"], [0.42, "#2F5890"]] as const) {
    c.poly(lag.map(([x, y]) => [cx0 + (x - cx0) * sc, cy0 + (y - cy0) * sc * 0.92 - (1 - sc) * 3] as Pt), col);
  }
  const wm = pmask(lag, true);
  for (let k = 0; k < 95; k++) {
    const x = rnd.randint(2, 142);
    const y = rnd.randint(118, 164);
    const ln = rnd.randint(2, 6);
    if ([0, ln].every((d) => x + d >= 0 && x + d < W && wm(x + d, y))) c.R(x, y, x + ln, y, rnd.random() < 0.6 ? "#9CC8EE" : "#2F5890");
  }
  for (let x = 126; x < 143; x += 3) {
    for (let y = 130; y < 158; y += 4) {
      if (wm(x, y) && wm(x, y + 2) && rnd.random() < 0.45) c.R(x, y, x, y + rnd.randint(1, 3), "#2F5A6A");
    }
  }
  for (let x = 6; x < 120; x += 4) {
    if (wm(x, 119) && rnd.random() < 0.75) {
      c.R(x, 118, x, 121 + rnd.randint(0, 3), rnd.random() < 0.6 ? "#CFC2AA" : "#B8A98E");
      if (rnd.random() < 0.5) c.P(x, 120, WIN);
    }
  }
  // banks: foam inside, then (sand on the city side, dark green and reeds elsewhere), then a second ragged ring of grass clumps
  for (let y = 114; y < 174; y++) {
    for (let x = 1; x < 150; x++) {
      if (wm(x, y) && !(wm(x - 1, y) && wm(x + 1, y) && wm(x, y - 1) && wm(x, y + 1))) {
        c.P(x, y, rnd.random() < 0.8 ? "#B5DBF2" : "#7DB4E2");
      } else if (!wm(x, y) && (wm(x - 1, y) || wm(x + 1, y) || wm(x, y - 1) || wm(x, y + 1))) {
        if (y < 124) c.P(x, y, rnd.random() < 0.7 ? "#E3D8C2" : "#CFC2AA");
        else c.P(x, y, rnd.random() < 0.6 ? "#2F6B34" : rnd.random() < 0.6 ? "#438A35" : "#E3D8C2");
      }
    }
  }
  for (let y = 114; y < 174; y++) {
    for (let x = 2; x < 148; x++) {
      if (!wm(x, y) && (wm(x - 2, y) || wm(x + 2, y) || wm(x, y - 2) || wm(x, y + 2)) && y > 123 && rnd.random() < 0.35) {
        c.P(x, y, rnd.random() < 0.5 ? "#2A6030" : "#79BF52");
      }
    }
  }
  for (let k = 0; k < 36; k++) {
    // reeds poking out of the shallows
    const x = rnd.randint(4, 140);
    const y = rnd.randint(120, 164);
    if (wm(x, y) && !(wm(x - 3, y) && wm(x + 3, y) && wm(x, y - 3) && wm(x, y + 3))) {
      c.R(x, y - rnd.randint(1, 3), x, y, "#2F6B34");
      c.P(x, y - 3, "#79BF52");
    }
  }
  // wooded headland reaching into the lagoon
  const pen = cr(jag([[0, 128], [14, 126], [30, 129], [46, 134], [57, 141], [58, 150], [48, 157], [32, 158], [14, 157], [0, 160]], 1.2, 9, 8), 5);
  c.poly(pen, "#2A6030");
  c.poly(pen.filter(([, y]) => y < 150).map(([x, y]) => [x - 1, y - 2] as Pt), "#3B7D3F");
  const pm = pmask(pen, true);
  for (let y = 124; y < 162; y++) {
    for (let x = 1; x < 66; x++) {
      if (pm(x, y) && !(pm(x - 1, y) && pm(x + 1, y) && pm(x, y - 1) && pm(x, y + 1)) && rnd.random() < 0.7) c.P(x, y, rnd.random() < 0.4 ? "#CFE3B0" : "#E3D8C2");
    }
  }
  for (let k = 0; k < 34; k++) c.disc(rnd.randint(4, 52), rnd.randint(131, 153), rnd.randint(2, 3), rnd.random() < 0.5 ? "#2F6B34" : "#4F9A48");
  for (let k = 0; k < 18; k++) c.disc(rnd.randint(6, 48), rnd.randint(130, 150), 1, "#8ED058");
  for (const [x, y] of [[14, 140], [28, 136], [40, 144]] as const) {
    c.disc(x, y, 3, "#3F8A44");
    c.disc(x - 1, y - 1, 2, "#79BF52");
    c.P(x - 1, y - 2, "#C4EE80");
  }
  for (const [bx, by, k] of [[92, 134, 1.0], [116, 148, 0.8], [74, 150, 0.8]] as const) {
    const h = Math.trunc(8 * k);
    c.R(bx - 4, by + 1, bx + 4, by + 2, "#243050");
    c.R(bx - 3, by + 2, bx + 3, by + 2, "#3A4A70");
    c.R(bx, by - h, bx, by, "#9AA4B8");
    c.poly([[bx - 1, by - h + 1], [bx - 1, by - 1], [bx - Math.trunc(5 * k) - 1, by - 1]], "#FFFFFF");
    c.poly([[bx + 1, by - h + 3], [bx + 1, by - 1], [bx + Math.trunc(4 * k) + 1, by - 1]], "#DCE6F2");
  }
  cable(c, [[0, 167], [40, 164], [80, 161], [112, 155], [126, 145]], "#E3D8C2");

  // rock-face platform
  c.poly([[132, 164], [144, 150], [172, 138], [240, 136], [264, 148], [272, 180], [132, 180]], "#8A8478");
  for (let k = 0; k < 9; k++) c.line(150 + k * 13, 152, 146 + k * 14, 180, "#6A645A");
  c.poly([[144, 150], [170, 138], [240, 136], [262, 146], [236, 150], [172, 150]], "#C9C4B8");
  c.R(172, 138, 242, 138, "#F2EEE4");
  for (let x = 172; x < 242; x += 4) c.R(x, 138, x, 141, "#F2EEE4");
  c.R(172, 142, 242, 142, "#9A9488");
  c.poly([[144, 150], [122, 154], [110, 158], [118, 162], [140, 160], [150, 158]], "#C9C4B8");
  cable(c, [[150, 148], [122, 152], [108, 156]], "#F2EEE4");
  cable(c, [[150, 158], [122, 162]], "#6A645A");

  // Christ the Redeemer: complete figure (head, neck, shoulders, both arms with hands, robe), soapstone, warm light and cool shade
  const PED = ["#5A5A64", "#3A3A44", "#26262E", "#14141A"] as const;
  c.poly([[220, 136], [252, 144], [236, 150], [206, 142]], "#6E6A60");
  shadeRect(c, 188, 106, 218, 134, PED, 4, 5);
  c.R(186, 104, 220, 107, "#6E6E78");
  c.R(186, 104, 220, 104, "#9A9AA6");
  c.R(186, 107, 220, 107, "#26262E");
  c.R(196, 114, 210, 130, "#2E2E38");
  c.poly([[199, 130], [199, 120], [203, 116], [207, 120], [207, 130]], "#14141A");
  c.R(190, 130, 216, 136, "#4A4A54");
  c.R(186, 134, 220, 138, "#8A8478");
  c.R(186, 134, 220, 134, "#B5B0A4");
  const [SL, LM, SM, SC, SD, SO] = ["#FFF7DC", "#F0E8CE", "#E3DBC0", "#B3B2B6", "#7C7E92", "#4A4A5E"];
  const CUT = [0.1, 0.34, 0.54, 0.76, 0.93];
  // robe (long column flaring to the hem) with creases
  const body: Pt[] = [[197, 42], [212, 42], [213, 60], [215, 82], [218, 104], [190, 104], [193, 82], [195, 60]];
  cyl(c, body, [SL, LM, SM, SC, SD, "#5C5E74"], CUT);
  for (const [fx, col] of [[199, SM], [202, LM], [205, SC], [208, SM], [211, SD]] as const) c.line(fx, 54, fx + Math.trunc((fx - 204) * 0.5), 103, col);
  c.line(196, 54, 190, 104, SO);
  c.line(213, 54, 218, 104, SO);
  c.R(190, 100, 218, 104, SC);
  c.R(190, 103, 218, 104, SD);
  // shoulders / yoke and neck
  cyl(c, [[201, 36], [207, 36], [212, 40], [212, 46], [197, 46], [197, 40]], [SL, LM, SM, SC, SD, "#5C5E74"], CUT);
  cyl(c, [[202, 33], [206, 33], [207, 37], [201, 37]], [SL, SM, SC, SD], [0.25, 0.6, 0.85]);
  c.R(202, 36, 206, 36, SC);
  // hair: shoulder-length, wavy, centre-parted, falling past the ears onto the shoulders (same soapstone, deeper carved strands)
  const [HL_, HM_, HD_, HO_] = ["#D9D0B4", "#B4AB94", "#8C8778", "#5E5C70"];
  const hair: Pt[] = [[201, 18], [207, 18], [209, 19], [210, 22], [210, 31], [211, 37], [197, 37], [198, 31], [198, 22], [199, 19]];
  const hp = pmask(hair, true);
  for (let yy = 18; yy < 39; yy++) {
    for (let xx = 196; xx < 213; xx++) {
      if (!hp(xx, yy)) continue;
      const wv = rpy(1.2 * Math.sin(yy * 0.85 + (xx < 204 ? 0 : 2)));
      const k = (((xx + wv) % 3) + 3) % 3; // carved wavy strands
      const u = (xx - 198) / 13;
      let col = u < 0.45 ? (k === 0 ? HL_ : k === 1 ? HM_ : HD_) : k === 0 ? HM_ : k === 1 ? HD_ : HO_;
      if (yy <= 20) col = xx < 205 ? HL_ : HM_; // lit crown
      c.P(xx, yy, col);
    }
  }
  for (let xx = 199; xx < 211; xx++) c.P(xx, 37 + (xx % 2), xx < 205 ? HD_ : HO_); // wavy hair ends on the shoulders
  const outR: Pt[] = [[201, 17], [207, 17], [209, 18], [210, 21], [210, 31], [211, 37], [211, 38]];
  for (let i = 0; i + 1 < outR.length; i++) c.line(outR[i][0], outR[i][1], outR[i + 1][0], outR[i + 1][1], SO);
  const outL: Pt[] = [[201, 17], [199, 18], [198, 21], [198, 31], [197, 37], [197, 38]];
  for (let i = 0; i + 1 < outL.length; i++) c.line(outL[i][0], outL[i][1], outL[i + 1][0], outL[i + 1][1], SO);
  c.line(204, 18, 204, 23, HO_); // centre parting
  // neck
  for (let y = 34; y < 39; y++) {
    for (let x = 202; x < 207; x++) {
      const u = (x - 202) / 4;
      c.P(x, y, u < 0.3 ? SM : u < 0.7 ? SC : SD);
    }
  }
  // face (oval, turned a little to the light): fringe, brows, deep-set eyes, nose, moustache, short beard
  const hws = [2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1];
  hws.forEach((hw, i) => {
    const y = 22 + i;
    for (let x = 204 - hw; x <= 204 + hw; x++) {
      const u = (x - (204 - hw)) / Math.max(1, 2 * hw);
      c.P(x, y, u < 0.25 ? SL : u < 0.5 ? LM : u < 0.8 ? SM : SC);
    }
  });
  for (let x = 201; x < 208; x++) {
    c.P(x, 22, x % 2 ? HM_ : HD_);
    c.P(x, 23, x < 204 ? HD_ : HO_);
  }
  c.P(204, 22, HO_);
  c.P(204, 23, HO_);
  c.R(201, 26, 203, 26, SC);
  c.R(205, 26, 207, 26, SD); // brows
  c.P(202, 27, SO);
  c.P(206, 27, SO);
  c.P(203, 27, SD);
  c.P(205, 27, SD); // deep-set eyes
  c.P(204, 27, SC);
  c.P(204, 28, SC);
  c.P(204, 29, SC);
  c.P(205, 29, SD);
  c.P(204, 30, SD); // nose
  c.R(202, 31, 206, 31, SC);
  c.R(203, 32, 205, 32, SD); // moustache and mouth
  c.poly([[202, 33], [206, 33], [205, 36], [204, 37], [203, 36]], SC); // short beard
  c.P(203, 34, SM);
  c.P(203, 35, SM);
  c.P(205, 34, SD);
  c.P(205, 35, SD);
  c.P(204, 36, SD);
  // arms (mirrored about the body axis), sleeves flare toward the cuffs, top-lit with shadowed undersides
  const LA: Pt[] = [[197, 38], [188, 39], [180, 41], [175, 42], [175, 47], [181, 48], [197, 50]];
  const RA: Pt[] = LA.map(([x, y]) => [409 - x, y] as Pt);
  vshade(c, LA, [SL, LM, SM, SC, SD], [0.16, 0.38, 0.62, 0.84]);
  vshade(c, RA, [SL, LM, SM, SC, SD], [0.16, 0.38, 0.62, 0.84]);
  for (const ax of [182, 187, 192]) {
    c.R(ax, 40, ax, 47, SC);
    c.R(ax + 1, 40, ax + 1, 44, SL);
  }
  for (const ax of [227, 222, 217]) {
    c.R(ax, 40, ax, 47, SC);
    c.R(ax + 1, 40, ax + 1, 44, SL);
  }
  for (let i = 0; i < 4; i++) c.line(LA[i][0], LA[i][1] - 1, LA[i + 1][0], LA[i + 1][1] - 1, SO);
  for (let i = 0; i < 4; i++) c.line(RA[i][0], RA[i][1] - 1, RA[i + 1][0], RA[i + 1][1] - 1, SO);
  c.line(175, 48, 197, 51, SO);
  c.line(234, 48, 212, 51, SO);
  // hands: straight continuation of the arms, open palm forward, fingers together and straight, thumb up along the top
  const hand = (sg: number): void => {
    const X = (u: number) => (sg < 0 ? 175 - u : 234 + u);
    const pix = new Map<string, [number, number, string]>();
    const put = (u: number, y: number, col: string) => pix.set(`${u},${y}`, [u, y, col]);
    for (let u = 0; u < 6; u++) {
      // palm and heel
      [SL, LM, SM, SM, SC, SD].forEach((col, i) => put(u, 42 + i, col));
    }
    for (let u = 1; u < 8; u++) put(u, 41, u < 5 ? SL : LM); // thumb, lying along the top
    for (let u = 6; u < 10; u++) put(u, 42, SD); // crevice between thumb and first finger
    for (const [y, L, col] of [[43, 5, LM], [44, 6, SC], [45, 5, LM], [46, 4, SC]] as const) {
      // index, middle, ring, little finger (alternating tone = separate fingers)
      for (let u = 6; u < 6 + L; u++) put(u, y, col);
      put(5 + L, y, col !== SC ? SL : SM); // lit fingertip
    }
    for (const [u, y, col] of pix.values()) c.P(X(u), y, col);
    for (const [u, y] of pix.values()) {
      // outline every exposed edge
      for (const [du, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0]] as const) {
        const n: [number, number] = [u + du, y + dy];
        if (!pix.has(`${n[0]},${n[1]}`) && n[0] >= 0) c.P(X(n[0]), n[1], SO);
      }
    }
    for (let y = 42; y < 48; y++) c.P(X(0), y, SC); // cuff edge
  };
  hand(-1);
  hand(1);
  // shadow of the arms on the robe
  c.R(198, 50, 211, 51, SC);
  c.R(199, 52, 210, 52, SM);

  // foreground forest canopy over the cliff base
  for (const [cx_, cy_, rx_, seed] of [[40, 172, 40, 5], [110, 176, 46, 6], [180, 176, 40, 7], [250, 176, 44, 8], [310, 174, 30, 9]] as const) {
    canopy(c, cx_, cy_, rx_, 9, seed, "#1F5A2A", "#2E8B3A", "#79BF52", "#C4EE80");
  }
  for (const [dx_, dy_, dr_] of [[104, 168, 12], [116, 164, 13], [128, 168, 12], [110, 175, 12], [124, 175, 12]] as const) c.disc(dx_, dy_, dr_, "#1F5A2A");
  c.R(96, 172, 136, 180, "#1F5A2A");
  for (const [cx_, cy_, rx_, seed] of [[108, 168, 16, 21], [126, 170, 16, 22]] as const) {
    canopy(c, cx_, cy_, rx_, 8, seed, "#1F5A2A", "#2E8B3A", "#79BF52", "#C4EE80");
  }
}
