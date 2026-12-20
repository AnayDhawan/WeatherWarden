// Dubai: the Burj Khalifa among the Downtown towers, a lake, white domes and palms in the foreground.
// Port of dubai2() in design/scenes/illustrations/source/illus6.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas, type Pt, W } from "../../draw/canvas.ts";
import { canopy, dome, type Ramp, sky, towerBox, WIN } from "../../draw/kit.ts";
import { blob, organic, pmask } from "../../draw/nat.ts";
import { Rng } from "../../draw/rng.ts";

export function draw(c: Canvas): void {
  sky(c, 144 + 8 + 4);
  c.go(8);
  const rnd = new Rng(61);
  const GL: Ramp = ["#DDE8F4", "#9FB6D0", "#6A82A4", "#3E5272"];
  c.R(0, 144, W - 1, 172, "#E4DDD0");
  // distant haze row
  for (let x = 0; x < W; x += 5) {
    const h_ = 128 + rnd.randint(0, 8);
    c.R(x, h_, x + 4, 146, "#C4CCDC");
    c.R(x, h_, x, 146, "#D6DCE8");
  }
  // left cluster: several mid-rise towers
  const cluster: Array<[number, number, number, string, number]> = [
    [0, 9, 128, "grey", 0], [10, 18, 124, "white", 0], [19, 27, 130, "beige", 0], [28, 40, 122, "glass", 0],
    [41, 50, 130, "white", 0], [51, 59, 124, "dark", 3], [60, 67, 132, "grey", 0], [68, 78, 116, "glass", 8],
    [79, 88, 128, "white", 0], [89, 98, 134, "beige", 0], [99, 106, 130, "grey", 0], [108, 114, 124, "dark", 4],
    [116, 123, 122, "glass", 0], [124, 131, 130, "white", 0],
  ];
  for (const [x0, x1, top, kind, sp] of cluster) towerBox(c, x0, x1, top, 148, kind, rnd, sp);
  // pointed dark tower left of the Burj
  c.poly([[136, 148], [136, 124], [139, 114], [142, 124], [142, 148]], "#2E3E5C");
  c.R(136, 124, 136, 148, "#5A7298");
  c.R(139, 106, 139, 114, "#C9D1D8");
  // Address Sky View: twin towers joined by a 3-storey sky-bridge near the top
  for (const [x0, x1, top] of [[172, 182, 116], [190, 200, 118]] as const) {
    c.R(x0, top + 3, x1, 148, "#9FB0C8");
    c.R(x0, top + 3, x0 + 1, 148, "#E3ECF6");
    c.R(x1 - 1, top + 3, x1, 148, "#5E6E8A");
    c.poly([[x0, top + 3], [x0 + 2, top], [x1, top], [x1, top + 3]], "#C9D6E8");
    c.R(x0 + 2, top, x1, top, "#FFFFFF");
    for (let y = top + 6; y < 147; y += 3) c.R(x0 + 2, y, x1 - 2, y, "#7E90AE");
    for (let x = x0 + 3; x < x1 - 1; x += 3) c.R(x, top + 4, x, 147, "#B9C8DC");
  }
  c.R(181, 124, 191, 130, "#3E4E6A");
  c.R(181, 124, 191, 124, "#E3ECF6");
  c.R(181, 127, 191, 127, "#6E7E9C");
  c.R(181, 130, 191, 130, "#2A3650");
  for (let x = 183; x < 190; x += 2) {
    c.P(x, 125, WIN);
    c.P(x, 128, WIN);
  }
  towerBox(c, 198, 208, 130, 148, "dark", rnd);
  // blue curved-roof tower
  c.R(218, 134, 240, 152, "#3F6EB8");
  c.R(218, 134, 220, 152, "#8EC0E8");
  c.R(238, 134, 240, 152, "#2A4C8A");
  c.poly([[218, 134], [222, 128], [236, 128], [240, 134]], "#5C8AD0");
  c.R(222, 128, 236, 128, "#BFD8F2");
  for (let y = 136; y < 152; y += 3) c.R(221, y, 237, y, "#2A4C8A");
  // stepped-crown tower (right)
  const stepped = (cx: number, base: number, top: number): void => {
    const tiers: Array<[number, number]> = [[0.0, 1], [0.1, 2], [0.18, 4], [0.3, 6], [0.45, 8], [0.6, 9]];
    for (let y = top; y <= base; y++) {
      const t = (y - top) / (base - top);
      let h_ = 1;
      for (const [thr, hh] of tiers) if (t >= thr) h_ = hh;
      for (let x = cx - h_; x <= cx + h_; x++) {
        const u = (x - cx + h_) / Math.max(1, 2 * h_);
        c.P(x, y, u < 0.25 ? "#EDE3D0" : u < 0.7 ? "#C9B898" : "#8E7A5A");
      }
      if (y > top + 6 && (y - top) % 5 === 0) c.R(cx - h_, y, cx + h_, y, "#6E5E44");
    }
    c.R(cx, top - 8, cx, top, "#C9D1D8");
  };
  stepped(266, 150, 90);
  // gold and brown tower (far right)
  c.R(286, 122, 314, 160, "#A8784A");
  c.R(286, 122, 289, 160, "#E8B880");
  c.R(312, 122, 314, 160, "#6E4A2C");
  c.R(284, 120, 316, 122, "#D8A878");
  c.R(290, 116, 310, 120, "#8E5E36");
  for (let y = 126; y < 160; y += 3) c.R(291, y, 310, y, "#8E6038");
  for (let x = 292; x < 311; x += 4) c.R(x, 124, x, 160, "#C9966A");
  c.R(316, 134, 320, 160, "#2E3E5C");
  c.R(316, 134, 316, 160, "#5A7298");
  // warm low city (Downtown blocks)
  const lowrow = (base: number, x0: number, x1: number, wr: readonly [number, number], hr: readonly [number, number], skip?: (a: number, b: number) => boolean): void => {
    let x = x0;
    while (x < x1) {
      const w_ = rnd.randint(wr[0], wr[1]);
      const h_ = rnd.randint(hr[0], hr[1]);
      if (skip && skip(x, x + w_)) {
        x += w_ + 1;
        continue;
      }
      c.R(x, base - h_, x + w_, base, "#E8DECE");
      c.R(x + w_ - 2, base - h_, x + w_, base, "#C9BEAA");
      c.R(x, base - h_, x + w_, base - h_, "#FFFFFF");
      for (let wy = base - h_ + 2; wy < base - 1; wy += 3) {
        for (let wx = x + 2; wx < x + w_ - 2; wx += 3) if (rnd.random() < 0.45) c.P(wx, wy, WIN);
      }
      x += w_ + rnd.randint(1, 2);
    }
  };
  lowrow(152, 0, W, [8, 13], [6, 10], (a) => 130 < a && a < 190);

  // Burj Khalifa: Y-plan with spiral setbacks (left and right edges step at different heights), telescoping spire
  const cx = 158;
  const base = 152;
  const top = 3;
  const HL: Array<[number, number]> = [[0.0, 0], [0.17, 1], [0.3, 2], [0.41, 3], [0.52, 4], [0.62, 6], [0.72, 7], [0.82, 9], [0.91, 10]];
  const half = (t: number, shift: number): number => {
    let h_ = 0;
    for (const [thr, hh] of HL) if (t - shift >= thr) h_ = hh;
    return h_;
  };
  for (let y = top; y <= base; y++) {
    const t = (y - top) / (base - top);
    let hl_ = half(t, 0.0);
    let hr_ = half(t, 0.045);
    if (y >= base - 7) {
      hl_ += 2;
      hr_ += 2;
    }
    const xl = cx - hl_;
    const xr = cx + hr_;
    for (let x = xl; x <= xr; x++) {
      const u = (x - xl) / Math.max(1, xr - xl);
      let col = u < 0.28 ? GL[0] : u < 0.7 ? GL[1] : GL[2];
      if (hl_ + hr_ >= 5) {
        if (x === cx) col = u < 0.5 ? GL[0] : GL[1];
        if (x === cx - Math.floor(hl_ / 2) || x === cx + Math.floor(hr_ / 2)) col = u < 0.5 ? GL[1] : GL[2];
      }
      if (x === xl || x === xr) col = GL[3];
      c.P(x, y, col);
    }
  }
  for (const [thr] of HL.slice(2)) {
    for (const sh of [0.0, 0.045]) {
      const y = top + Math.trunc((thr + sh) * (base - top));
      c.R(cx - half(thr + sh, 0.0) - 1, y, cx + half(thr + sh, 0.045) + 1, y, GL[3]);
    }
  }
  for (let y = top + 40; y < base - 6; y += 5) {
    c.P(cx - 1, y, "#FFFFFF");
    c.P(cx + 2, y + 2, WIN);
  }
  c.R(cx, top - 1, cx, top + 20, "#DDE4EC");
  c.P(cx, top + 22, "#FFFFFF");
  c.R(cx, top + 8, cx, top + 8, GL[3]);

  // foreground: podium, roads, lake, drum, domes
  c.R(0, 152, W - 1, 172, "#DCD3C2");
  // irregular sandy podium edge, then a natural lake: wet sand, shallow, deep, ragged banks
  blob(c, [[-6, 152], [60, 151], [118, 150], [132, 156], [122, 164], [112, 174], [-6, 174]], "#DCD3C2", 1.4, 51, 5);
  const ctrl: Pt[] = [[6, 158], [24, 154], [52, 152], [84, 152], [108, 155], [120, 160], [114, 167], [98, 173], [70, 175], [30, 175], [4, 172]];
  const lake = organic(ctrl, 1.7, 52, 5, 4);
  const ring = (r: number, col: string): void => {
    for (const [dx, dy] of [[0, -r], [-r, 0], [r, 0], [-r, -r], [r, -r], [0, r], [r, r], [-r, r]] as const) c.poly(lake.map(([x, y]) => [x + dx, y + dy] as Pt), col);
  };
  ring(3, "#C9BDA2");
  ring(2, "#9FDCEA");
  c.poly(lake, "#4FC0DC");
  const lk = pmask(lake);
  for (let k = 0; k < 70; k++) {
    const x = rnd.randint(8, 112);
    const y = rnd.randint(156, 172);
    if (lk(x, y) && lk(Math.min(W - 1, x + 5), y)) c.R(x, y, x + rnd.randint(2, 5), y, "#A8E8F4");
  }
  for (let k = 0; k < 6; k++) {
    const x = 22 + k * 14;
    const y = 162 + (k % 3) * 3;
    if (lk(x, y)) c.P(x, y, WIN);
  }
  blob(c, [[-6, 148], [40, 148], [62, 152], [50, 158], [22, 161], [-6, 161]], "#4E8A46", 1.3, 53, 5);
  blob(c, [[32, 147], [70, 146], [88, 151], [72, 155], [46, 155]], "#3F7A44", 1.3, 54, 5);
  for (const [x, y, rx_, ry_, sd_] of [[14, 154, 9, 4, 55], [52, 150, 10, 4, 56], [78, 150, 8, 3, 57]] as const) canopy(c, x, y, rx_, ry_, sd_, "#2F6A2A", "#4F9A3E", "#7CC24F", "#B4E070");
  const DM: Ramp = ["#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8"];
  c.R(88, 150, 112, 158, "#E4E8EC");
  c.R(88, 150, 112, 150, "#FFFFFF");
  dome(c, 100, 150, 11, 7, DM, false);
  blob(c, [[170, 168], [184, 163], [200, 162], [214, 166], [216, 176], [170, 176]], "#4E8A46", 1.3, 58, 5);
  blob(c, [[176, 170], [190, 166], [206, 167], [194, 172]], "#6AAE4E", 1.0, 59, 4);
  const palm = (px: number, by: number, h: number, lean: number): void => {
    const tp: Pt[] = [];
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      tp.push([px + lean * (t * t) * h, by - t * h]);
    }
    for (let i = 0; i + 1 < tp.length; i++) {
      c.line(tp[i][0], tp[i][1], tp[i + 1][0], tp[i + 1][1], "#8A6A4A");
      c.line(tp[i][0] + 1, tp[i][1], tp[i + 1][0] + 1, tp[i + 1][1], "#B5906A");
    }
    for (let i = 1; i < 12; i += 2) c.P(tp[i][0] + 1, tp[i][1], "#6A4E34");
    const [tx, ty] = tp[tp.length - 1];
    for (const [ang, ln] of [[160, 9], [135, 9], [110, 8], [90, 7], [70, 8], [45, 9], [20, 9]] as const) {
      const r_ = (ang * Math.PI) / 180;
      const pts: Pt[] = [];
      for (let i = 0; i < 9; i++) {
        const s = i / 8;
        pts.push([tx + Math.cos(r_) * ln * s, ty - Math.sin(r_) * ln * s * 0.8 + ln * 0.55 * s * s]);
      }
      for (let i = 0; i + 1 < pts.length; i++) {
        c.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], "#2F6A2A");
        c.line(pts[i][0], pts[i][1] + 1, pts[i + 1][0], pts[i + 1][1] + 1, "#4F9A3E");
      }
      c.P(pts[3][0], pts[3][1] - 1, "#7CC24F");
    }
    c.disc(Math.trunc(tx), Math.trunc(ty), 1, "#6A4E34");
  };
  palm(184, 172, 20, 0.12);
  palm(196, 171, 15, -0.08);
  palm(208, 172, 22, 0.1);
  dome(c, 252, 172, 24, 12, DM, false);
  // roads with light-trail dots
  c.poly([[118, 158], [136, 158], [180, 172], [150, 172]], "#7A8494");
  c.poly([[208, 152], [230, 152], [270, 172], [220, 172]], "#7A8494");
  for (let k = 0; k < 10; k++) {
    c.P(132 + k * 5, 160 + k, WIN);
    c.P(236 + k * 4, 154 + k * 2, WIN);
  }
  canopy(c, 150, 156, 14, 5, 41, "#2F6A2A", "#4F9A3E", "#7CC24F", "#B4E070");
  canopy(c, 292, 164, 20, 6, 42, "#2F6A2A", "#4F9A3E", "#7CC24F", "#B4E070");
}
