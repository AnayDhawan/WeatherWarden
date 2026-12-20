// Mumbai: the Gateway of India on the waterfront, the Taj Mahal Palace hotel, the Taj Tower, ferries and harbour boats.
// Port of mumbai() in design/scenes/illustrations/source/illus2.py (the approved illustration is reference only).
// Light from the top-left; every object is three tones and an outline. No people, flags, text or signage.
import { type Canvas } from "../../draw/canvas.ts";
import { arch, canopy, dome, ferry, GLOW, parch, type Ramp, reflect, ROOF, SEE, sky, smallBoat, STONE, water, WHITE, WIN } from "../../draw/kit.ts";


/** Window with a framed surround: light left and head, dark right and sill. `round` rounds the head. */
function awin(c: Canvas, x: number, y: number, w: number, h: number, light: string, dark: string, round = false): void {
  c.R(x - 1, y - 1, x + w, y + h, light);
  c.R(x + w, y - 1, x + w, y + h, dark);
  c.R(x - 1, y + h, x + w, y + h, dark);
  c.R(x, y, x + w - 1, y + h - 1, WIN);
  if (round) {
    c.P(x, y, light);
    c.P(x + w - 1, y, dark);
  }
}

/** Projecting bay window (jharokha): a cream box with narrow lit slits and a red cap. */
function oriel(c: Canvas, x: number, y: number, ramp: readonly string[]): void {
  const [tl, tm, td, to] = ramp;
  c.R(x - 1, y, x + 5, y, ROOF[1]);
  c.R(x - 1, y, x + 5, y, ROOF[1]);
  c.P(x - 1, y, ROOF[2]);
  c.P(x + 5, y, ROOF[2]);
  c.R(x, y + 1, x + 4, y + 6, to);
  c.R(x + 1, y + 1, x + 3, y + 6, tl);
  c.R(x, y + 1, x, y + 6, tm);
  c.R(x + 4, y + 1, x + 4, y + 6, td);
  c.R(x + 1, y + 2, x + 1, y + 5, WIN);
  c.R(x + 3, y + 2, x + 3, y + 5, WIN);
  c.R(x + 2, y + 2, x + 2, y + 5, tm);
  c.R(x, y + 6, x + 4, y + 6, td);
}

/** The Taj Mahal Palace, after the harbour-side view: a long flat-roofed buff facade trimmed in cream, vertical strips of
 *  red-capped bay windows, a deep arched arcade, domed corner towers and a central tower under the great red dome. */
function hotel(c: Canvas): void {
  const ramp = ["#F4E9D2", "#E3CCA8", "#BE9C78", "#6E5642"] as const;
  const [tl, tm, td, to] = ramp;
  const X0 = 42;
  const X1 = 125;
  const top = 85;
  const base = 112;
  const inPav = (x: number) => x >= 69 && x <= 98;
  // body, flat roofline with a low parapet
  c.R(X0, top - 1, X1, base + 1, to);
  c.R(X0 + 1, top, X1 - 1, base, tm);
  c.R(54, top - 3, 113, top - 1, to);
  c.R(54, top - 2, 113, top - 2, tl);
  for (let px = 55; px < 113; px += 3) c.R(px, top - 4, px + 1, top - 3, to);
  // floor bands
  for (const fy of [92, 99]) {
    c.R(54, fy, 113, fy, tl);
    c.R(54, fy + 1, 113, fy + 1, td);
  }
  // wings: framed rectangular windows, with strips of bay windows in the outer bays
  for (let wx = 57; wx < 112; wx += 5) {
    if (inPav(wx) || inPav(wx + 3)) continue;
    const bay = wx === 57 || wx === 62 || wx === 102 || wx === 107;
    for (const y0 of [86, 93]) {
      if (bay) oriel(c, wx - 1, y0, ramp);
      else awin(c, wx, y0 + 1, 3, 4, tl, td);
    }
  }
  // ground arcade
  c.R(43, 100, X1 - 1, 101, tl);
  for (let ax = 55; ax < 113; ax += 6) {
    if (inPav(ax) || inPav(ax + 4)) continue;
    arch(c, ax, base - 1, 4, 10, WIN, to);
    c.R(ax - 1, 101, ax + 5, 101, td);
  }
  // end towers under red domes, both the same height
  const tower = (x0: number, x1: number) => {
    const cx = Math.floor((x0 + x1) / 2);
    c.R(x0 - 1, 76, x1 + 1, base + 1, to);
    c.R(x0, 77, x1, base, tm);
    c.R(x0, 77, x0 + 1, base, tl);
    c.R(x1 - 1, 77, x1, base, td);
    for (const y0 of [86, 93]) oriel(c, cx - 2, y0, ramp);
    awin(c, cx - 1, 79, 3, 4, tl, td, true);
    c.R(x0 - 1, 76, x1 + 1, 77, tl);
    arch(c, cx - 2, base - 1, 5, 10, WIN, to);
    c.R(x0 - 1, 100, x1 + 1, 101, tl);
    dome(c, cx, 76, 5, 6, ROOF, true);
  };
  tower(43, 53);
  tower(114, 124);
  // central tower: projecting block, framed bays, a short upper stage, drum and a smaller red dome
  c.R(68, 68, 99, base + 1, to);
  c.R(69, 69, 98, base, tm);
  c.R(69, 69, 71, base, tl);
  c.R(96, 69, 98, base, td);
  for (const wx of [73, 79, 85, 91]) awin(c, wx, 80, 3, 4, tl, td, true);
  c.R(69, 85, 98, 85, tl);
  c.R(69, 86, 98, 86, td);
  c.R(69, 92, 98, 92, tl);
  c.R(69, 93, 98, 93, td);
  for (const wx of [73, 79, 85, 91]) awin(c, wx, 87, 3, 4, tl, td);
  // balcony floor: tall round-headed doors with a rail
  for (const wx of [73, 79, 85, 91]) {
    awin(c, wx, 94, 3, 5, tl, td, true);
    for (let rx = wx - 1; rx <= wx + 3; rx += 2) c.P(rx, 99, to);
  }
  // portico: three deep arches
  c.R(69, 100, 98, 101, tl);
  parch(c, 80, base - 1, 9, 12, WIN, to);
  parch(c, 82, base - 1, 5, 8, "#A98E5E");
  arch(c, 72, base - 1, 6, 10, WIN, to);
  arch(c, 91, base - 1, 6, 10, WIN, to);
  // upper stage with three arched openings and corner pinnacles
  c.R(72, 61, 95, 69, to);
  c.R(73, 62, 94, 69, tm);
  c.R(73, 62, 75, 69, tl);
  c.R(92, 62, 94, 69, td);
  c.R(71, 69, 96, 70, tl);
  for (const ax of [76, 82, 88]) parch(c, ax, 68, 4, 5, WIN, to);
  c.R(72, 60, 95, 61, tl);
  for (const fx of [71, 96]) {
    c.R(fx - 1, 63, fx + 1, 69, to);
    c.R(fx, 64, fx, 69, tm);
    dome(c, fx, 63, 2, 3, ROOF, true);
  }
  dome(c, 84, 60, 9, 11, ROOF, true);
  for (const rx of [-5, -2, 0, 2, 5]) c.line(84 + rx, 59, 84 + Math.round(rx * 0.55), 50, ROOF[2]);
}


/** The same canvas, drawn `dx` right and `dy` down: lets a building drawn in its own coordinates be moved without editing it. */
function shifted(c: Canvas, dx: number, dy: number): Canvas {
  return new Proxy(c, {
    get(t, p) {
      if (p === "R") return (x0: number, y0: number, x1: number, y1: number, col: string) => t.R(x0 + dx, y0 + dy, x1 + dx, y1 + dy, col);
      if (p === "P") return (x: number, y: number, col: string) => t.P(x + dx, y + dy, col);
      if (p === "line") return (x0: number, y0: number, x1: number, y1: number, col: string) => t.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, col);
      if (p === "poly") return (pts: ReadonlyArray<readonly [number, number]>, col: string) => t.poly(pts.map(([x, y]) => [x + dx, y + dy] as const), col);
      if (p === "disc") return (x: number, y: number, r: number, col: string) => t.disc(x + dx, y + dy, r, col);
      const v = Reflect.get(t, p) as unknown;
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(t) : v;
    },
  });
}

/** Half width of a pointed arch at row y: straight sides down from `top + rise`, a convex curve closing to a point at `top`. */
function ptw(hw: number, top: number, rise: number, y: number): number {
  if (y < top) return -1;
  const t = y >= top + rise ? 0 : (top + rise - y) / rise;
  return hw * (1 - Math.pow(t, 2.1));
}

/** Filled pointed arch (a flattened ogive, the shape of the Gateway's great arch, niches and doors), centred on column cx. */
function pt(c: Canvas, cx: number, bottom: number, hw: number, top: number, rise: number, fill: string): void {
  for (let y = top; y <= bottom; y++) {
    const w = ptw(hw, top, rise, y);
    c.R(Math.round(cx - w), y, Math.round(cx + w), y, fill);
  }
}

/** Yellow basalt of the Gateway: warmer and more saturated than the shared BASALT ramp, like the stone in the photographs. */
const GW: Ramp = ["#DCC594", "#C2A576", "#98794F", "#5A4430"];

/** Turret cupola: a small bulb on a slim neck, with a pole and a pale ball (no wide cap row, which would read as a cross). */
function cupola(c: Canvas, cx: number, by: number): void {
  const [L, M, D, O] = GW;
  const hw = [5, 5, 5, 4, 4, 3, 3, 2, 1];
  hw.forEach((w, i) => {
    const y = by - i;
    c.R(cx - w - 1, y, cx + w + 1, y, O);
    c.R(cx - w, y, cx + w, y, M);
    c.R(cx - w, y, cx - w + Math.floor(w / 2), y, L);
    c.R(cx + w - Math.floor(w / 2), y, cx + w, y, D);
  });
  const top = by - hw.length;
  c.R(cx - 1, top, cx + 1, top, O);
  c.R(cx, top - 3, cx, top - 1, O);
  c.P(cx, top - 4, L);
}

/** Taj Mahal Palace's neighbour, the white Taj Tower with its blue window band, standing behind and to the right of the Gateway. */
function tajTower(c: Canvas): void {
  const t = shifted(c, 32, 18);
  t.R(168, 34, 206, 93, "#8FA3A8");
  t.R(169, 35, 205, 93, WHITE);
  t.R(169, 35, 171, 93, "#FFFFFF");
  t.R(202, 35, 205, 93, "#C9D6D8");
  t.R(168, 34, 206, 36, "#E6F0F0");
  for (let wx = 171; wx < 203; wx += 3) t.R(wx, 36, wx + 1, 38, "#9AAFB4");
  t.R(170, 43, 204, 49, "#2F6FB8");
  for (let wx = 171; wx < 204; wx += 3) t.R(wx, 44, wx + 1, 48, "#7EC0F0");
  for (let fy = 52; fy < 93; fy += 4) for (let wx = 172; wx < 202; wx += 4) t.R(wx, fy, wx + 1, fy + 1, "#9AAFB4");
  t.R(173, 29, 201, 34, "#8FA3A8");
  t.R(174, 30, 200, 34, WHITE);
  t.R(174, 30, 175, 34, "#FFFFFF");
  t.R(198, 30, 200, 34, "#C9D6D8");
  t.R(173, 29, 201, 29, "#E6F0F0");
  for (let wx = 177; wx < 199; wx += 4) t.R(wx, 31, wx + 1, 32, "#9AAFB4");
  t.R(186, 21, 186, 28, "#8FA3A8");
  t.R(185, 25, 187, 25, "#C9D6D8");
  t.R(181, 26, 191, 28, "#C9D6D8");
  t.R(181, 26, 191, 26, "#E6F0F0");
  for (let fy = 52; fy < 93; fy += 4) t.R(204, fy, 204, fy + 1, "#7E9298");
}

/**
 * The Gateway of India, drawn from the photographs: a wide, flat-topped basalt block. Two low wings (a carved frieze, then a
 * pointed niche with a lattice window over a small doorway) flank a central block three times as tall as the wings' eaves.
 * The block has a deep pointed arch between two broad piers, a row of slender columns above a heavy string course, a plain
 * crowned parapet, and at its corners two small-domed octagonal turrets. There is no big dome from the front.
 * Centred on x = 166, standing on row 111.
 */
function gateway(c: Canvas): void {
  const [L, M, D, O] = GW;
  const G = 166;
  const gy = 111;
  const mx = (x: number) => 2 * G - x;
  const dark = "#2E2114";
  const cream = "#E6D2A0";
  const WL = 119; // outer edge of the wings: the whole front is 95 cells wide
  const wings = [[WL, 141], [mx(141), mx(WL)]] as const;

  // masses: wings, then the central block
  for (const [a, b] of wings) {
    c.R(a - 1, 61, b + 1, gy, O);
    c.R(a, 62, b, gy, M);
    c.R(a - 1, 62, b + 1, 62, L);
    c.R(a, 63, b, 63, D);
  }
  c.R(WL, 64, WL, gy, L);
  c.R(141, 64, 141, gy, D);
  c.R(mx(141), 64, mx(141), gy, L);
  c.R(mx(WL), 64, mx(WL), gy, D);
  c.R(141, 50, mx(141), gy, O);
  c.R(142, 51, mx(142), gy, M);
  c.R(142, 51, 142, gy, L);
  c.R(mx(142), 51, mx(142), gy, D);

  // wings: carved frieze under the parapet, then a pointed niche holding a lattice window and a doorway
  for (const cx of [131, mx(131)]) {
    c.R(cx - 8, 65, cx + 8, 65, D);
    c.R(cx - 8, 66, cx + 8, 70, cream);
    c.R(cx - 8, 71, cx + 8, 71, D);
    for (let x = cx - 7; x <= cx + 7; x += 2) c.P(x, 68, D);
    for (let x = cx - 6; x <= cx + 6; x += 2) {
      c.P(x, 67, "#CDB57F");
      c.P(x, 69, "#CDB57F");
    }
    pt(c, cx, gy - 1, 9, 81, 10, O);
    pt(c, cx, gy - 1, 8, 82, 10, L);
    pt(c, cx, gy - 1, 6, 84, 9, "#7A6244");
    // lattice window: dark ground, light bars and lit diamonds
    pt(c, cx, 96, 4, 86, 5, O);
    pt(c, cx, 96, 3, 87, 5, dark);
    for (let y = 88; y <= 96; y++) {
      const w = ptw(3, 87, 5, y);
      for (let x = Math.ceil(cx - w); x <= Math.floor(cx + w); x++) if ((x + y) % 2 === 0) c.P(x, y, y >= 89 ? WIN : L);
    }
    c.R(cx - 6, 97, cx + 6, 97, L);
    c.R(cx - 6, 98, cx + 6, 98, D);
    // doorway
    pt(c, cx, gy - 1, 4, 99, 5, O);
    pt(c, cx, gy - 1, 3, 100, 5, dark);
    c.R(cx - 3, gy - 1, cx + 3, gy - 1, "#6E5A3C");
  }

  // heavy string course across wings and block, with a toothed underside
  c.R(WL - 1, 75, mx(WL - 1), 75, L);
  c.R(WL, 76, mx(WL), 76, M);
  for (let x = WL; x <= mx(WL); x++) c.P(x, 77, x % 2 === 0 ? D : M);
  c.R(WL, 78, mx(WL), 78, D);

  // central block above the string course: crowned parapet, a recessed panel, the colonnade
  c.R(141, 50, mx(141), 50, O);
  c.R(142, 51, mx(142), 51, L);
  c.R(142, 52, mx(142), 52, M);
  c.R(142, 53, mx(142), 53, D);
  c.R(154, 56, 178, 63, D);
  c.R(155, 57, 177, 62, "#AE9368");
  c.R(155, 63, 178, 63, L);
  c.R(178, 57, 178, 63, L);
  c.R(142, 64, mx(142), 64, L);
  c.R(142, 65, mx(142), 65, D);
  c.R(151, 66, 181, 72, "#4A3A28");
  for (let x = 152; x <= 180; x += 3) {
    c.R(x, 66, x, 72, L);
    c.R(x + 1, 66, x + 1, 72, M);
  }
  c.R(142, 73, mx(142), 73, L);
  c.R(142, 74, mx(142), 74, D);

  // the great pointed arch: carved ring, moulding, face, dark soffit and the opening, with the plaza and sky beyond
  pt(c, G, gy, 14, 78, 16, O);
  pt(c, G, gy, 13, 79, 16, L);
  pt(c, G, gy, 12, 80, 16, D);
  pt(c, G, gy, 11, 81, 15, M);
  for (let y = 86; y <= 104; y += 3) {
    c.P(G - 11, y, L);
    c.P(G + 11, y, L);
    c.P(G - 10, y + 1, D);
    c.P(G + 10, y + 1, D);
  }
  pt(c, G, gy, 10, 84, 15, "#3A2C1C");
  for (let y = 90; y <= gy; y++) {
    const w = ptw(10, 84, 15, y);
    c.P(Math.round(G + w), y, "#6E5A3C");
  }
  for (let y = 87; y <= 106; y++) {
    const w = ptw(8, 86, 14, y);
    c.R(Math.round(G - w) + 1, y, Math.round(G + w), y, y >= 103 ? "#A5B59E" : SEE);
  }
  c.R(G - 7, 107, G + 9, gy, "#D2C093");
  c.R(G - 7, 107, G + 9, 107, "#B9A57C");

  // turrets: pointed-window lantern under a small dome, a balcony ring, and the shaft down the pier
  for (const cx of [146, 186]) {
    c.R(cx - 5, 47, cx + 5, 53, O);
    c.R(cx - 4, 48, cx + 4, 53, M);
    c.R(cx - 4, 48, cx - 3, 53, L);
    c.R(cx + 3, 48, cx + 4, 53, D);
    pt(c, cx, 52, 1, 49, 3, dark);
    c.P(cx, 51, WIN);
    c.R(cx - 5, 54, cx + 5, 54, L);
    c.R(cx - 5, 55, cx + 5, 55, D);
    c.R(cx - 4, 56, cx + 4, 56, M);
    for (let x = cx - 4; x <= cx + 4; x += 2) c.P(x, 56, D);
    cupola(c, cx, 47);
  }
  c.R(151, 57, 151, 74, D);
  c.R(181, 57, 181, 74, D);

  // pier pilasters and plinths
  for (const [a, b] of [[142, 153], [mx(153), mx(142)]] as const) {
    c.R(a + 2, 79, a + 2, 104, L);
    c.R(a + 3, 79, a + 3, 104, D);
    c.R(b - 3, 79, b - 3, 104, L);
    c.R(b - 2, 79, b - 2, 104, D);
  }
  for (const [a, b] of [[140, 155], [mx(155), mx(140)]] as const) {
    c.R(a, 105, b, 105, L);
    c.R(a, 106, b, 108, M);
    c.R(a, 109, b, 109, D);
    c.R(a, 110, b, gy, O);
  }
  for (const [a, b] of wings) {
    c.R(a, 108, b, 108, L);
    c.R(a, 109, b, 110, D);
  }

  // floodlights: pale lanterns by day, bright once it is dark
  for (const fx of [123, 128, 133, 138, 143, 148, 153, 158]) {
    c.P(fx, 107, GLOW);
    c.P(mx(fx), 107, GLOW);
  }
}

/** Coconut palm: leaning two-tone trunk with ringed bark and a crown of drooping fronds. */
function palm(c: Canvas, x: number, base: number, h: number, lean: number): void {
  const px = (t: number) => Math.round(x + lean * t * t);
  for (let i = 0; i <= h; i++) {
    const t = i / h;
    const xx = px(t);
    const yy = base - i;
    c.R(xx, yy, xx + 1, yy, i % 3 === 0 ? "#8A6A48" : "#6B4E32");
    c.P(xx + 1, yy, "#4A3422");
  }
  const cx = px(1);
  const cy = base - h;
  const fr: Array<[number, number, number]> = [[-9, 3, 5], [-7, -1, 7], [-3, -3, 8], [2, -3, 8], [7, -1, 7], [9, 3, 5], [-4, 2, 6], [5, 2, 6]];
  for (const [dx, dy, droop] of fr) {
    const mx = cx + dx / 2;
    const my = cy + dy - 1;
    const ex = cx + dx;
    const ey = cy + dy + Math.floor(droop / 2);
    c.line(cx, cy, Math.round(mx), Math.round(my), "#16A34A");
    c.line(Math.round(mx), Math.round(my), ex, ey, "#14532D");
    c.P(Math.round(mx), Math.round(my) - 1, "#4ADE80");
    c.P(ex, ey - 1, "#16A34A");
  }
  c.R(cx - 1, cy, cx + 1, cy + 1, "#4A3422");
  c.P(cx - 2, cy + 2, "#8A6A48");
  c.P(cx + 2, cy + 2, "#8A6A48");
}

/** Lamp post on the promenade: dark pole, curved arm and a warm lantern that lights after dark. */
function lamp(c: Canvas, x: number, base: number): void {
  c.R(x, base - 11, x, base, "#2A2A33");
  c.R(x - 1, base - 1, x + 1, base, "#3A3A46");
  c.R(x - 1, base - 12, x + 1, base - 12, "#2A2A33");
  c.R(x - 1, base - 11, x + 1, base - 10, GLOW);
  c.P(x, base - 13, "#2A2A33");
}

export function draw(c: Canvas): void {
  const W = 320;
  const hor = 116;
  sky(c, hor + 12);
  c.go(12);

  // far left low town and trees
  c.R(0, 96, 44, 112, STONE[2]);
  c.R(0, 96, 44, 97, STONE[1]);
  for (let x = 2; x < 42; x += 6) c.R(x, 100, x + 2, 104, WIN);
  canopy(c, 22, 107, 25, 6, 71, "#14532D", "#16A34A", "#4ADE80", "#86EFAC");

  hotel(shifted(c, -14, 0));

  // Taj Tower (white, blue window band), standing right of the Gateway
  tajTower(c);

  // right: old red-roofed building and trees
  c.R(238, 90, 300, 112, "#C9B79A");
  c.R(238, 90, 300, 92, "#E5D9C2");
  c.R(297, 90, 300, 112, "#9C8B70");
  for (let wx = 241; wx < 296; wx += 5) {
    c.R(wx, 97, wx + 2, 100, WIN);
    c.R(wx, 104, wx + 2, 107, WIN);
  }
  c.R(238, 94, 300, 94, "#6B3A24");
  c.R(238, 101, 300, 101, "#6B3A24");
  for (const [gx, gw] of [[246, 9], [272, 11]] as const) {
    // gables
    c.poly([[gx - gw, 90], [gx, 80], [gx + gw, 90]], ROOF[1]);
    c.line(gx - gw, 90, gx, 80, ROOF[0]);
    c.line(gx, 80, gx + gw, 90, ROOF[2]);
  }
  c.poly([[292, 90], [297, 80], [302, 90]], ROOF[1]);
  c.R(297, 76, 297, 80, "#5A2316");
  c.R(238, 88, 300, 90, ROOF[1]);
  c.R(238, 88, 300, 88, ROOF[0]);
  canopy(c, 232, 107, 22, 6, 72, "#14532D", "#16A34A", "#4ADE80", "#86EFAC");
  canopy(c, 292, 107, 32, 6, 73, "#14532D", "#16A34A", "#4ADE80", "#86EFAC");

  // low quay wall across the whole width
  c.R(0, 112, W - 1, 126, "#7B7261");
  c.R(0, 112, W - 1, 113, "#A49A86");
  for (let yy = 116; yy < 126; yy += 4) c.R(0, yy, W - 1, yy, "#625A4B");
  for (let row = 0; row < 3; row++) {
    const y0 = row === 0 ? 114 : 116 + (row - 1) * 4 + 1;
    const y1 = row === 0 ? 115 : y0 + 2;
    for (let xx = 3 + (row % 2) * 4; xx < W; xx += 9) c.R(xx, y0, xx, y1, "#625A4B");
  }
  for (let xx = 0; xx < W; xx += 7) c.P(xx, 125, (xx * 3) % 5 < 3 ? "#5E6B4A" : "#4F4A3E");
  for (let xx = 2; xx < W; xx += 11) c.P(xx, 119, "#8C8370");

  const G = 166; // mirror axis of the Gateway
  gateway(c);

  // wide stone steps from the Gateway down to the water
  for (let k = 0; k < 5; k++) {
    const hw = 17 + k * 3;
    const y0 = 112 + k * 3;
    c.R(G - hw, y0, G + hw, y0 + 1, k % 2 === 0 ? "#D6CCB8" : "#C9BDA6");
    c.R(G - hw, y0 + 2, G + hw, y0 + 2, "#6B604F");
    c.R(G - hw, y0, G - hw, y0 + 2, "#A49A86");
    c.R(G + hw, y0, G + hw, y0 + 2, "#625A4B");
  }
  // promenade: lamp posts and mooring bollards
  for (const lx of [24, 66, 113, 219, 250, 296]) lamp(c, lx, 112);
  for (let bx = 8; bx < W; bx += 17) {
    if (bx > 136 && bx < 196) continue;
    c.R(bx, 110, bx + 1, 112, "#3A3A46");
    c.P(bx, 110, "#8F8878");
  }
  // coconut palms
  palm(c, 12, 112, 25, -5);
  palm(c, 229, 111, 27, 6);
  palm(c, 308, 112, 23, -4);

  // water, boats and reflections
  water(c, 126);
  for (let fx = 0; fx < W; fx += 3) if ((fx * 7) % 11 < 5) c.P(fx, 127, "#C9F3EC");
  for (let fx = 1; fx < W; fx += 4) if ((fx * 5) % 9 < 4) c.P(fx, 128, "#8FE0D6");
  reflect(c, 142, 190, 128, "#9CC4AE", 14, 9);
  reflect(c, 150, 182, 129, "#C7D9B8", 8, 13);
  reflect(c, 44, 130, 128, "#C99A8A", 9, 15);
  reflect(c, 172, 206, 128, "#CFE4E2", 6, 17);
  reflect(c, 140, 230, 127, "#7AD3C9", 10, 4);
  reflect(c, 240, 316, 127, "#7AD3C9", 8, 5);
  ferry(c, 46, 136);
  smallBoat(c, 150, 125, 30, "#F5B83D", "#2F7FD0");
  smallBoat(c, 232, 122, 26, "#FFFFFF", "#0EA5B3");
  smallBoat(c, 262, 121, 24, "#F5B83D", "#2F7FD0");
  smallBoat(c, 292, 123, 28, "#FFFFFF", "#F59E0B");
  smallBoat(c, 10, 124, 26, "#FFFFFF", "#2F7FD0");
}

