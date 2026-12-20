// McMurdo Station, Antarctica: Observation Hill, the station on the Hut Point peninsula, Mount Erebus and the Royal Society Range over the sea ice,
// with an ice pier and a supply ship in an open-water channel.
// Port of mcmurdo() in design/scenes/illustrations/source/illus7.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, H, type Pt, W } from "../../draw/canvas.ts";
import { dome, sky, WIN } from "../../draw/kit.ts";
import { cr, jag, pmask } from "../../draw/nat.ts";
import { parseHex, toHex } from "../../../lib/sky/looks.ts";
import { Rng } from "../../draw/rng.ts";

/** A polyline with a seeded vertical jitter, sampled every `step` cells. */
function ridge(pts: ReadonlyArray<Pt>, amp: number, seed: number, step = 4): Pt[] {
  const r = new Rng(seed);
  const out: Pt[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const n = Math.max(1, Math.trunc(Math.abs(x1 - x0) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + r.uniform(-amp, amp)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Checker-dithered terminator band along a steep polyline (lit on the left, shade on the right). */
function dith(c: Canvas, line: ReadonlyArray<Pt>, leftCol: string, rightCol: string, w = 2): void {
  for (let i = 0; i + 1 < line.length; i++) {
    const [x0, y0] = line[i];
    const [x1, y1] = line[i + 1];
    for (let y = Math.trunc(y0); y <= Math.trunc(y1); y++) {
      const x = x0 + ((x1 - x0) * (y - y0)) / Math.max(1, y1 - y0);
      for (let dx = -w; dx <= w; dx++) {
        if ((Math.trunc(x) + dx + y) % 2 === 0 && Math.abs(dx) <= w - ((y + dx) % 2)) c.P(Math.trunc(x) + dx, y, dx < 0 ? leftCol : rightCol);
      }
    }
  }
}

const lines = (c: Canvas, pts: ReadonlyArray<Pt>, col: string, dy = 0): void => {
  for (let i = 0; i + 1 < pts.length; i++) c.line(pts[i][0], pts[i][1] + dy, pts[i + 1][0], pts[i + 1][1] + dy, col);
};

export function draw(c: Canvas): void {
  sky(c, 100);
  const rnd = new Rng(88);

  // sea ice first (so the mountains can fade into it): wavy tone bands, cracks and wind-scoured streaks
  for (let y = 100; y < 180; y++) {
    for (let x = 0; x < W; x++) {
      const t = (y - 100) / 80 + 0.035 * Math.sin(x * 0.045 + y * 0.18) + 0.02 * Math.sin(x * 0.13 - y * 0.3);
      c.raw(x, y, t < 0.12 ? "#DDE9F6" : t < 0.3 ? "#CFDEF1" : t < 0.5 ? "#BED2EA" : t < 0.72 ? "#AFC6E3" : "#9FB9DC");
    }
  }
  for (let k = 0; k < 90; k++) {
    const x = rnd.randint(0, 316);
    const y = rnd.randint(104, 178);
    const ln = rnd.randint(3, 16);
    c.R(x, y, x + ln, y, rnd.random() < 0.55 ? "#FFFFFF" : "#8FAAD2");
  }
  const cracks: Pt[][] = [
    [[120, 152], [146, 146], [170, 136], [196, 132], [232, 129]],
    [[20, 172], [60, 166], [100, 158], [130, 152]],
    [[250, 168], [276, 160], [300, 150], [319, 142]],
  ];
  for (const pts of cracks) {
    const rp = ridge(pts, 1.4, pts.length * 7, 4);
    for (let i = 0; i + 1 < rp.length; i++) {
      c.line(rp[i][0], rp[i][1], rp[i + 1][0], rp[i + 1][1], "#7E94B6");
      c.line(rp[i][0], rp[i][1] - 1, rp[i + 1][0], rp[i + 1][1] - 1, "#F4F8FC"); // pressure ridge: dark crack and lit lip
    }
  }

  // Royal Society Range (far): jagged ridge, couloirs, haze foot
  const base = ridge([[0, 98], [10, 90], [20, 92], [30, 84], [40, 80], [48, 86], [56, 82], [64, 88], [74, 82], [84, 90], [94, 86], [104, 92], [120, 95], [140, 98], [160, 100]], 2.0, 3, 4);
  c.poly([...base, [160, 101], [0, 101]], "#C5D4E8");
  for (let i = 0; i < base.length; i += 2) {
    const [x, y] = base[i];
    const ln = rnd.randint(5, 12);
    for (let k = 0; k < ln; k++) c.P(Math.trunc(x) + Math.floor(k / 4), Math.trunc(y) + 1 + k, Math.floor(i / 2) % 2 === 0 ? "#9DB2D0" : "#DDE8F4");
  }
  lines(c, base, "#FFFFFF");

  // Mount Erebus (right): broken flanks, curved terminator with dithering, ribs of glacier, foot dissolving into the ice
  const L = ridge([[130, 104], [160, 98], [190, 86], [214, 70], [232, 58], [246, 51], [253, 47]], 2.6, 5, 4);
  const R = ridge([[255, 47], [266, 54], [284, 66], [302, 80], [320, 91]], 2.6, 6, 4);
  c.poly([...L, ...R, [320, 104], [130, 104]], "#DDE8F4");
  const T1 = ridge([[254, 48], [252, 62], [248, 76], [243, 90], [238, 104]], 1.4, 7, 4);
  const T2: Pt[] = T1.map(([x, y]) => [x + (16 * (y - 47)) / 57, y] as Pt);
  c.poly([...L, ...T1.slice(1), [130, 104]], "#FFFFFF");
  c.poly([...T1, ...[...T2].reverse()], "#C5D4E8");
  c.poly([...R, [320, 104], ...[...T2].reverse(), [255, 47]], "#9DB2D0");
  dith(c, T1, "#FFFFFF", "#C5D4E8");
  dith(c, T2, "#C5D4E8", "#9DB2D0");
  const ribs: Array<[number, number, string, number]> = [[-1, 0.9, "#C5D4E8", 92], [-1, 1.7, "#C5D4E8", 98], [-1, 2.6, "#C5D4E8", 94], [1, 0.6, "#7E94B6", 90], [1, 1.3, "#7E94B6", 98], [1, 2.0, "#7E94B6", 94]];
  ribs.forEach(([sg, drift, col, y1], k) => {
    let x = 254.0;
    let y = 52.0 + k;
    while (y < y1) {
      x += sg * drift * 0.5;
      y += 1.0;
      c.P(Math.trunc(x + 1.5 * Math.sin(y * 0.22 + k)), Math.trunc(y), col);
    }
  });
  lines(c, L, "#FFFFFF");
  lines(c, R.slice(0, 4), "#E6EEF6");
  // foot fade: mountains dissolve into the sea ice over about 9 rows instead of ending on a straight line
  const ice = parseHex("#DDE9F6");
  for (let x = 128; x < W; x++) {
    const s = parseHex(c.at(x, 99));
    const src = toHex(Math.trunc(s[0] * 0.6 + ice[0] * 0.4), Math.trunc(s[1] * 0.6 + ice[1] * 0.4), Math.trunc(s[2] * 0.6 + ice[2] * 0.4));
    for (let y = 100; y < 108; y++) if (rnd.random() < 1 - (y - 99) / 8) c.raw(x, y, src);
  }

  // open-water channel around the pier and ship, with a lit ice lip and drifting floes
  const ch = cr(jag([[196, 127], [214, 123], [240, 122], [268, 125], [296, 131], [319, 137], [319, 153], [300, 159], [268, 157], [240, 153], [214, 147], [200, 139]], 1.6, 11, 9), 5);
  c.poly(ch.map(([x, y]) => [x - 1, y - 1] as Pt), "#F4F8FC");
  c.poly(ch, "#3F6BA6");
  const cm = pmask(ch, true);
  c.poly(ch.map(([x, y]) => [256 + (x - 256) * 0.82, 140 + (y - 140) * 0.72] as Pt), "#2F5890");
  for (let k = 0; k < 46; k++) {
    const x = rnd.randint(198, 318);
    const y = rnd.randint(124, 157);
    if (cm(x, y) && cm(Math.min(W - 1, x + 5), y)) c.R(x, y, x + rnd.randint(2, 5), y, rnd.random() < 0.6 ? "#6E9ACA" : "#1F4A7E");
  }
  for (let k = 0; k < 11; k++) {
    const x = rnd.randint(200, 316);
    const y = rnd.randint(126, 156);
    if (cm(x, y) && cm(x + 3, y + 1) && cm(x - 3, y - 1)) {
      c.R(x - 2, y, x + 3, y + 1, "#F4F8FC");
      c.R(x - 1, y - 1, x + 1, y - 1, "#E6EEF6");
      c.R(x - 2, y + 1, x + 3, y + 1, "#B9CCE2");
    }
  }

  // Hut Point peninsula: organic shoreline, dark volcanic ground with gravel, snow drifts, ice foot and blown dust on the ice
  const gc: Pt[] = [[0, 126], [30, 121], [60, 117], [92, 112], [124, 109], [150, 107], [176, 108], [196, 109], [210, 113], [211, 120], [198, 126], [184, 131], [170, 135], [150, 139], [128, 144], [104, 150], [80, 158], [54, 166], [28, 172], [0, 178]];
  const gnd = cr(jag(gc, 1.5, 21, 9), 5);
  c.poly(gnd, "#4A3A34");
  const gm = pmask(gnd, true);
  for (let k = 0; k < 260; k++) {
    const x = rnd.randint(0, 211);
    const y = rnd.randint(106, 178);
    if (gm(x, y)) {
      const u = (y - 106) / 72;
      c.P(x, y, rnd.random() < 0.5 - u * 0.45 ? "#6E5648" : rnd.random() < 0.5 ? "#8E7262" : "#2E241F");
    }
  }
  const near = (x: number, y: number, ds: ReadonlyArray<readonly [number, number]>) => ds.some(([dx, dy]) => gm(Math.min(W - 1, x + dx), Math.min(H - 1, y + dy)));
  for (let y = 104; y < H; y++) {
    // ice foot, tide crack and dust spilling onto the ice
    for (let x = 1; x < 212; x++) {
      if (!gm(x, y) && near(x, y, [[-1, 0], [1, 0], [0, -1], [0, 1]])) {
        c.P(x, y, rnd.random() < 0.7 ? "#E6EEF6" : "#B9CCE2");
      } else if (!gm(x, y) && near(x, y, [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, 2], [2, 2]]) && rnd.random() < 0.22) {
        c.P(x, y, rnd.random() < 0.5 ? "#8A98B2" : "#5E5468");
      }
    }
  }
  const rp = ridge([[0, 180], [28, 174], [54, 168], [80, 160], [104, 152], [128, 146], [150, 141], [170, 137], [186, 133], [200, 128]], 1.0, 31, 5);
  for (let i = 0; i + 1 < rp.length; i++) {
    const [x0, y0] = rp[i];
    const [x1, y1] = rp[i + 1];
    for (let t = 0; t < 5; t++) {
      const xx = x0 + ((x1 - x0) * t) / 5;
      const yy = y0 + ((y1 - y0) * t) / 5;
      if (!gm(Math.trunc(xx), Math.trunc(yy) - 1)) c.P(Math.trunc(xx), Math.trunc(yy) + 2, "#7E94B6");
    }
  }
  // gravel road threading between the buildings
  const rd = ridge([[0, 168], [26, 160], [52, 150], [72, 144], [96, 138], [124, 132], [150, 127], [176, 122], [198, 119]], 1.0, 41, 4);
  for (let i = 0; i + 1 < rd.length; i++) {
    c.line(rd[i][0], rd[i][1] + 1, rd[i + 1][0], rd[i + 1][1] + 1, "#2E241F");
    c.line(rd[i][0], rd[i][1], rd[i + 1][0], rd[i + 1][1], "#8E7262");
  }
  // snow drifts, ragged with a shaded underside
  for (const [cx_, cy_, rx_, ry_] of [[20, 152, 14, 2], [62, 134, 11, 2], [104, 124, 13, 2], [152, 113, 15, 2], [40, 164, 10, 1], [130, 138, 9, 1]] as const) {
    const h = Math.floor(rx_ / 2);
    const pts = cr(jag([[cx_ - rx_, cy_], [cx_ - h, cy_ - ry_], [cx_ + h, cy_ - ry_], [cx_ + rx_, cy_], [cx_ + h, cy_ + ry_], [cx_ - h, cy_ + ry_]], 1.0, cx_, 5), 4);
    c.poly(pts.map(([x, y]) => [x + 1, y + 1] as Pt), "#B9CCE2");
    c.poly(pts, "#F4F8FC");
  }

  // Observation Hill: irregular volcanic ridge, sun face and shaded face with a dithered terminator, snow in the gullies, scree fan
  const ob = ridge([[0, 116], [8, 104], [15, 96], [22, 87], [29, 80], [36, 72], [42, 66], [48, 62], [53, 59], [57, 58], [61, 60], [66, 65], [72, 71], [80, 79], [90, 88], [100, 97], [110, 105], [122, 113]], 1.5, 51, 3);
  c.poly([...ob, [122, 134], [0, 134]], "#5A4640");
  let it = 0;
  for (let i = 1; i < ob.length; i++) if (ob[i][1] < ob[it][1]) it = i;
  const To = ridge([[57, 58], [55, 72], [53, 86], [50, 100], [47, 116]], 1.0, 52, 4);
  c.poly([...ob.slice(0, it + 1), ...To.slice(1), [0, 134]], "#8E6E5E");
  c.poly([...ob.slice(it), [122, 134], [47, 134], ...[...To].reverse()], "#34262A");
  dith(c, To, "#8E6E5E", "#5A4640", 2);
  for (let i = 0; i < it; i++) c.line(ob[i][0], ob[i][1], ob[i + 1][0], ob[i + 1][1], "#B89A88");
  for (const [gx, gy] of [[18, 100], [30, 92], [40, 84], [66, 82], [78, 90], [92, 100]] as const) {
    // gullies and snow tongues
    for (let k = 0; k < 16; k++) c.P(gx + Math.floor(k / 3) + Math.trunc(1.5 * Math.sin(k * 0.6 + gx)), gy + k, gx > 55 ? "#2A1C20" : "#6E5446");
    for (let k = 0; k < 7; k++) {
      const w = Math.max(0, 2 - Math.floor(k / 3));
      for (let dx = -w; dx <= w; dx++) c.P(gx + Math.floor(k / 3) + dx + Math.trunc(1.5 * Math.sin(k * 0.6 + gx)), gy + k, dx <= 0 ? "#F4F8FC" : "#B9CCE2");
    }
  }
  for (let k = 0; k < 170; k++) {
    // scree fan at the foot
    const x = rnd.randint(0, 130);
    const y = rnd.randint(100, 134);
    if (y > 96 + x * 0.12 && rnd.random() < (y - 96) / 38) c.P(x, y, rnd.random() < 0.5 ? "#8E6E5E" : "#34262A");
  }
  c.R(56, 49, 57, 58, "#2A1C14");
  c.R(53, 52, 60, 53, "#2A1C14");

  // station buildings on the slope (each with a ground shadow so nothing floats)
  const SN = ["#FFFFFF", "#E6EEF6", "#B9CCE2", "#7E94B6"] as const;
  type Wall = readonly [string, string, string];
  const bld = (x: number, y: number, w_: number, h_: number, wall: Wall, roof: readonly [string, string], wins = true): void => {
    c.R(x, y + h_ + 1, x + w_ + 2, y + h_ + 1, "#2E241F");
    c.R(x, y, x + w_, y + h_, wall[1]);
    c.R(x, y, x, y + h_, wall[0]);
    c.R(x + w_, y, x + w_, y + h_, wall[2]);
    c.R(x - 1, y - 2, x + w_ + 1, y, roof[1]);
    c.R(x - 1, y - 2, x + w_ + 1, y - 2, roof[0]);
    if (wins) for (let wy = y + 3; wy < y + h_ - 1; wy += 4) for (let wx = x + 2; wx < x + w_ - 1; wx += 4) c.R(wx, wy, wx + 1, wy + 1, WIN);
  };
  const GRNW: Wall = ["#7CC090", "#4E9A68", "#2F6E48"];
  const BRNW: Wall = ["#C9966A", "#9E6A44", "#6E4428"];
  const TANW: Wall = ["#EAD7B2", "#CDB88C", "#9E8A62"];
  const REDW: Wall = ["#E4745A", "#B84A34", "#7E2E20"];
  const GRYW: Wall = ["#C9D0D6", "#98A2AC", "#66707C"];
  const BLUW: Wall = ["#8EC0E8", "#5E94C8", "#3A6A9C"];
  const DR = ["#7E8896", "#555E6C"] as const;
  bld(78, 118, 18, 12, TANW, DR);
  bld(98, 114, 22, 16, GRNW, DR);
  bld(122, 112, 18, 14, BRNW, DR);
  bld(142, 110, 24, 10, GRYW, DR);
  bld(60, 128, 22, 14, REDW, DR);
  bld(84, 126, 20, 14, TANW, DR);
  bld(106, 122, 16, 12, BLUW, DR);
  bld(126, 120, 20, 10, BRNW, DR);
  bld(40, 140, 24, 14, GRNW, DR);
  bld(66, 140, 18, 14, GRYW, DR);
  bld(10, 148, 26, 12, TANW, DR);
  bld(170, 108, 14, 8, REDW, DR, false);
  for (const tx of [150, 158, 166]) {
    c.R(tx, 120, tx + 6, 128, "#E8E4DC");
    c.R(tx, 120, tx, 128, "#FFFFFF");
    c.R(tx + 6, 120, tx + 6, 128, "#B5B0A4");
    c.R(tx, 120, tx + 6, 120, "#FFFFFF");
    c.R(tx, 129, tx + 7, 129, "#2E241F");
  }
  dome(c, 190, 112, 6, 6, SN, false);
  c.R(184, 112, 196, 115, "#B9CCE2");
  c.R(198, 113, 208, 119, "#C9A56E");
  c.R(198, 113, 198, 119, "#E3C08C");
  c.poly([[197, 113], [203, 107], [209, 113]], "#6E4E34");
  c.R(202, 115, 204, 119, WIN);
  c.R(198, 120, 209, 120, "#2E241F");
  // ice pier and supply ship floating in the channel (no flags)
  c.R(206, 121, 236, 124, "#6A7482");
  c.R(206, 121, 236, 121, "#9AA4B2");
  c.poly([[210, 130], [262, 130], [256, 140], [216, 140]], "#2E3A4A");
  c.R(210, 128, 262, 130, "#C9482C");
  c.R(228, 114, 246, 128, "#EDF0F2");
  c.R(228, 114, 246, 114, "#FFFFFF");
  c.R(234, 106, 236, 114, "#8E9AA8");
  c.R(232, 120, 242, 123, WIN);
  for (let x = 230; x < 244; x += 3) c.P(x, 118, WIN);
  c.R(216, 141, 256, 141, "#1F4A7E");
}
