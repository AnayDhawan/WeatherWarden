// What moves in each city. Every program is a list of actors from ./actors.ts with numbers read off the drawn scene (320 x 180 cells):
// where the water is, where the road runs, which birds belong there. The shared layer (clouds, stars, windows, wind) comes first; a city adds its own.
import type { DrawnBaked, DrawnConfig } from "../engine/drawn.ts";
import { DUST, MIST, SMOG, SMOKE } from "./palettes.ts";
import type { Actor, MotionProgram } from "./runner.ts";
import * as A from "./actors.ts";
import type { Lane } from "./actors.ts";
import * as S from "./sprites.ts";

type Common = {
  clouds?: Parameters<typeof A.clouds>[0] | null;
  wind?: Parameters<typeof A.wind>[0] | null;
  /** Skip lit-window flicker (cities with no lit windows to speak of). */
  noWindows?: boolean;
};

/** Clouds behind everything, stars, the window switches, and wind. Every city gets these. */
function common(cfg: DrawnConfig, o: Common = {}): Actor[] {
  const seed = cfg.seed * 31 + 7;
  const list: Actor[] = [];
  if (o.clouds !== null) list.push(A.clouds({ n: 6, y: [5, 70], speed: [1.2, 3.2], seed, big: true, ...(o.clouds ?? {}) }));
  list.push(A.stars(seed + 1));
  if (!o.noWindows) list.push(A.windows(seed + 2));
  if (o.wind !== null) list.push(A.wind({ n: 9, y: [8, 95], speed: 9, seed: seed + 3, ...(o.wind ?? {}) }));
  return list;
}

/** Golden Gate deck, top edge of the road, traced from the baked scene (it climbs away from the near tower, so a straight lane would float in the sky). */
const GG_DECK: [number, number][] = [[47, 129], [54, 129], [70, 127], [80, 124.5], [90, 123], [100, 120.5], [110, 119], [120, 118], [130, 117], [140, 116], [150, 115], [160, 114], [180, 114], [190, 113.5], [205, 113], [236, 113], [250, 112], [285, 112], [300, 111]];
/** The two tower portals and the bridge ends: cars vanish behind them. */
const GG_HIDE: [number, number, number, number][] = [[54, 100, 70, 140], [206, 100, 235, 125], [284, 95, 330, 125], [0, 100, 48, 180]];

/** San Francisco: the two headlands and the rocks in the bay, which boats pass behind. */
const SF_FRONT = ["#5A4650", "#6A5260", "#6B5A55", "#8A7870", "#B5A59C", "#B86A38", "#8E4E28", "#F2B070", "#E39A5C"];

/** Sydney: a row on the Harbour Bridge deck (0 is its top edge, 3 its underside), x 44 to 282. The deck drops 3 rows from x 38 to x 276. */
const deck = (row: number): [number, number][] => [
  [44, 119.08 + row - 0.49],
  [276, 122 + row - 0.49],
  [282, 122 + row - 0.49],
];

/** Sydney: the two stone pylons (with the moored ferry's funnel) and the Opera House stand in front of the bridge deck. */
const SYD_HIDE: [number, number, number, number][] = [[20, 100, 40, 130], [68, 100, 202, 127], [262, 100, 300, 130]];
const SYD_OPERA = ["#FFFFFF", "#F0E9DA", "#D3C9B6", "#A89D8A", "#E3DAC6"];

/** London's road, read off london/draw.ts: asphalt rows 119 to 134 across the whole width, the row under the wheels in each lane, and the two trees in front of it. */
const LONDON = { laneUp: 124, laneDown: 131, trees: ["#1B4F2A", "#2E8B3A", "#79BF52", "#B4DE74", "#5A3A22", "#7A5230"] } as const;
const BUS_SPEED = 12;
/** Seconds a bus takes to cross (352 cells of path, the 30-cell bus starting and ending off screen). */
const BUS_PASS = 352 / BUS_SPEED;
/** Seconds of empty road between one bus and the next. */
const BUS_GAP = 40;

/**
 * Every vehicle in every city, as data so the tests can sample each path against the drawing (paths.test.ts).
 * Road and water lanes take their y from the drawn road or water rows of that city's draw.ts; the y is the row under the wheels or the hull.
 */
export const LANES: Record<string, readonly Lane[]> = {
  mumbai: [
    { on: "water", pts: [[350, 154], [-30, 154]], sprites: [S.FERRY_SMALL, S.TUG], speed: 3.8, gap: 24, offset: 6, wake: true, seed: 3 },
    { on: "water", pts: [[-30, 160], [350, 160]], sprites: S.DHOW, speed: 3.0, gap: 28, wake: true, bob: true, offset: 14, seed: 2 },
    { on: "water", pts: [[-50, 175], [370, 175]], sprites: [S.FERRY, S.FERRY_ORG], scale: 2, speed: 5.5, gap: 20, wake: true, bob: true, lights: true, seed: 1 },
    { on: "water", pts: [[370, 179], [-50, 179]], sprites: S.SPEEDBOAT, scale: 2, speed: 11, gap: 38, wake: true, offset: 9, seed: 4 },
  ],
  singapore: [
    { on: "water", pts: [[-30, 139], [350, 139]], sprites: S.BUMBOAT, speed: 4, gap: 14, wake: true, bob: true, lights: true, seed: 1, hide: [[178, 126, 320, 153]] },
    { on: "water", pts: [[350, 148], [-30, 148]], sprites: [S.FERRY_SMALL, S.TUG], speed: 3.4, gap: 22, offset: 8, wake: true, seed: 2, hide: [[176, 126, 320, 153], [26, 154, 136, 180]] },
    { on: "water", pts: [[-40, 168], [370, 168]], sprites: [S.FERRY, S.FERRY_ORG], speed: 5, gap: 18, wake: true, bob: true, lights: true, seed: 3, hide: [[26, 154, 136, 180]] },
    { on: "water", pts: [[370, 176], [-40, 176]], sprites: S.SPEEDBOAT, scale: 2, speed: 11, gap: 40, offset: 5, wake: true, seed: 4, hide: [[26, 154, 136, 180]] },
  ],
  "new-york-city": [
    // the statue stands in the middle of the harbour, so every boat keeps to one side of it and turns round in open water
    { on: "water", pts: [[350, 110], [200, 110], [196, 107], [350, 107]], sprites: S.FERRY_ORG, speed: 5, gap: 22, wake: true, bob: true, lights: true, seed: 1 },
    { on: "water", pts: [[-30, 114], [116, 114], [-30, 114]], sprites: [S.TUG, S.FERRY_SMALL], speed: 3.2, gap: 26, offset: 11, wake: true, seed: 2 },
    { on: "water", pts: [[350, 90], [200, 90], [198, 88], [350, 88]], sprites: [S.SAILBOAT2, S.SAILBOAT], speed: 2, gap: 30, bob: true, offset: 12, seed: 3 },
    { on: "air", pts: [[-20, 70], [340, 58]], sprites: S.HELI, speed: 13, gap: 34, offset: 18, seed: 4 },
  ],
  bengaluru: [
    // the paved cross path, rows 153 to 158; the green bollards on its near edge stand in front of the near lane
    { on: "road", pts: [[-30, 158], [350, 158]], sprites: [S.AUTORICK, S.CAR_WHITE, S.AUTORICK, S.CAR_RED], scale: 2, speed: 17, gap: 5, count: 2, lights: true, seed: 1, front: ["#1F7A3A", "#3FB05A", "#14501F"] },
    { on: "road", pts: [[350, 154], [-30, 154]], sprites: [S.CAR_YEL, S.AUTORICK, S.CAR_BLUE, S.AUTORICK], scale: 2, speed: 14, gap: 7, count: 2, offset: 9, lights: true, seed: 2 },
  ],
  dubai: [
    // the lake has no outlet, so its boat circles inside it; cars keep to the right-hand road (rows 160 to 179, widening towards the viewer)
    { on: "water", pts: [[28, 177], [96, 177], [104, 174], [96, 171], [28, 171], [22, 174], [28, 177]], sprites: [S.DHOW, S.BUMBOAT], speed: 2.4, gap: 0, wake: true, bob: true, seed: 1 },
    { on: "road", pts: [[215, 160], [241, 186]], sprites: [S.CAR_WHITE, S.CAR_BLK, S.TAXI_YEL, S.CAR_RED], speed: 8, gap: 4, count: 2, lights: true, seed: 2 },
    { on: "road", pts: [[264, 186], [223, 160]], sprites: [S.CAR_BLUE, S.CAR_WHITE, S.TAXI_YEL, S.CAR_BLK], speed: 8, gap: 5, count: 2, offset: 6, lights: true, seed: 3 },
  ],
  // one red double-decker at a time, alternating lanes, BUS_GAP seconds of empty road between two buses; no cars
  london: [
    { on: "road", pts: [[-16, LONDON.laneDown], [336, LONDON.laneDown]], sprites: S.BUS_DD, speed: BUS_SPEED, gap: BUS_PASS + 2 * BUS_GAP, lights: true, seed: 1, front: LONDON.trees },
    { on: "road", pts: [[336, LONDON.laneUp], [-16, LONDON.laneUp]], sprites: S.BUS_DD, speed: BUS_SPEED, gap: BUS_PASS + 2 * BUS_GAP, offset: BUS_PASS + BUS_GAP, lights: true, seed: 2, front: LONDON.trees },
  ],
  melbourne: [
    // the tram runs along the quay in front of the station (row 166), behind the bushes and the corner building
    { on: "rail", pts: [[-30, 166], [350, 166]], sprites: S.TRAM, speed: 9, gap: 14, lights: true, seed: 1, hide: [[296, 100, 330, 180]], front: ["#3E9A3A", "#1F6A2A"] },
    { on: "water", pts: [[350, 172], [-30, 172]], sprites: S.RIVERBUS, speed: 4, gap: 16, wake: true, lights: true, seed: 2 },
    { on: "water", pts: [[-30, 178], [350, 178]], sprites: [S.KAYAK, S.KAYAK], speed: 2.4, gap: 8, count: 2, wake: true, seed: 3 },
  ],
  paris: [{ on: "air", pts: [[70, 98], [70, 52], [70, 98]], sprites: A.big(S.BALLOON, 2), speed: 1.4, gap: 1, seed: 1 }],
  "rio-de-janeiro": [
    // the lagoon is closed, so its sailboats turn round inside it; ships on the open sea pass behind the statue and the hills
    { on: "water", pts: [[8, 122], [96, 122], [8, 122]], sprites: S.SAILBOAT, speed: 1.8, gap: 0, bob: true, seed: 1 },
    { on: "water", pts: [[134, 140], [64, 140], [134, 140]], sprites: [S.SAILBOAT2, S.SAIL_FAR], speed: 1.4, gap: 0, bob: true, offset: 8, seed: 2 },
    { on: "water", pts: [[-60, 74], [340, 74]], sprites: [S.CARGO, S.SHIP_FAR], speed: 1.6, gap: 40, seed: 3, hide: [[192, 30, 330, 110]] },
    { on: "water", pts: [[-30, 70], [340, 70]], sprites: [S.SAIL_FAR, S.SHIP_FAR], speed: 1.1, gap: 26, offset: 15, seed: 4, hide: [[192, 30, 330, 110]] },
    { on: "air", pts: [[250, 34], [150, 102]], sprites: [S.HANG_RED, S.HANG_YEL, S.HANG_BLU], speed: 5, gap: 14, count: 2, seed: 5 },
    { on: "air", pts: [[-20, 46], [340, 40]], sprites: S.HELI, speed: 10, gap: 40, offset: 11, seed: 6 },
  ],
  "san-francisco": [
    { on: "road", pts: GG_DECK.map(([x, y]) => [x, y + 0.6] as [number, number]), sprites: [S.TINY_CAR_RED, S.TINY_CAR_WHITE, S.TINY_CAR_BLUE, S.TINY_BUS, S.TINY_CAR_YEL], speed: 10, gap: 1.6, count: 6, seed: 1, hide: GG_HIDE },
    { on: "road", pts: GG_DECK.map(([x, y]) => [x, y + 1] as [number, number]).reverse(), sprites: [S.TINY_CAR_WHITE, S.TINY_CAR_RED, S.TINY_CAR_BLUE, S.TINY_CAR_YEL], speed: 9, gap: 1.8, count: 6, offset: 3, seed: 2, hide: GG_HIDE },
    // the bay is open water from row 155; the headlands and the rocks stand in front of it
    { on: "water", pts: [[-40, 156], [350, 156]], sprites: S.CARGO, speed: 1.6, gap: 50, offset: 30, seed: 5, front: SF_FRONT },
    { on: "water", pts: [[-30, 159], [350, 159]], sprites: [S.SAILBOAT2, S.SAILBOAT], speed: 2.4, gap: 14, bob: true, seed: 3, front: SF_FRONT },
    { on: "water", pts: [[350, 165], [76, 165], [350, 165]], sprites: [S.FERRY_SMALL, S.TUG], speed: 4.2, gap: 20, wake: true, lights: true, offset: 10, seed: 4, front: SF_FRONT },
  ],
  stockholm: [
    { on: "water", pts: [[-40, 154], [360, 154]], sprites: [S.RIVERBUS, S.BATEAU], speed: 4.2, gap: 16, wake: true, lights: true, seed: 1 },
    { on: "water", pts: [[360, 165], [-40, 165]], sprites: [S.SAILBOAT2, S.SAILBOAT], speed: 2, gap: 18, bob: true, offset: 9, seed: 2 },
    { on: "water", pts: [[-30, 176], [350, 176]], sprites: [S.KAYAK, S.KAYAK], speed: 2.2, gap: 8, count: 2, wake: true, offset: 4, seed: 3 },
  ],
  sydney: [
    // cars and the train ride the bridge deck, which drops 3 rows from x 38 to x 276 (sydney/draw.ts deckY); the Opera House stands in front
    { on: "road", pts: deck(1), sprites: [S.TINY_CAR_RED, S.TINY_CAR_WHITE, S.TINY_CAR_BLUE, S.TINY_CAR_YEL], speed: 11, gap: 1.8, count: 6, seed: 1, hide: SYD_HIDE, front: SYD_OPERA },
    { on: "road", pts: deck(2).reverse(), sprites: [S.TINY_CAR_WHITE, S.TINY_CAR_RED, S.TINY_BUS], speed: 10, gap: 2, count: 6, offset: 2, seed: 2, hide: SYD_HIDE, front: SYD_OPERA },
    { on: "rail", pts: deck(3), sprites: S.TRAIN_RED, speed: 12, gap: 38, offset: 14, seed: 3, clip: [42, 284], hide: SYD_HIDE, front: SYD_OPERA },
    { on: "water", pts: [[-50, 164], [370, 164]], sprites: [S.FERRY, S.FERRY_ORG], scale: 2, speed: 5.4, gap: 24, wake: true, bob: true, lights: true, seed: 4 },
    { on: "water", pts: [[350, 150], [-30, 150]], sprites: [S.SAILBOAT, S.SAILBOAT2], speed: 2.6, gap: 8, count: 2, bob: true, seed: 5 },
    { on: "water", pts: [[-30, 157], [350, 157]], sprites: [S.SAILBOAT2, S.SAILBOAT], speed: 2.2, gap: 12, count: 2, bob: true, offset: 8, seed: 6 },
    { on: "water", pts: [[350, 176], [-30, 176]], sprites: S.SPEEDBOAT, scale: 2, speed: 11, gap: 36, wake: true, offset: 4, seed: 7 },
  ],
};

const PROGRAMS: Record<string, MotionProgram> = {
  mumbai: (cfg) => [
    ...common(cfg),
    A.shimmer({ box: [0, 128, 320, 180], density: 34, seed: 11, ripples: 9 }),
    A.uplight({ box: [118, 34, 214, 112], color: [255, 196, 108], alpha: 0.34 }),
    A.lampGlow({ pts: [24, 66, 113, 219, 250, 296].map((x) => [x, 100] as const), r: 9 }),
    A.glimmer({ xs: [24, 66, 113, 219, 250, 296, 146, 153, 179, 186], y0: 128, y1: 152, seed: 21 }),
    A.lanes(LANES["mumbai"]),
    A.plane({ y: [14, 26], period: 72, dur: 46, offset: 12, dir: 1, seed: 5 }),
    A.circlers({ cx: 166, cy: 104, rx: 52, ry: 9, n: 9, w: 0.7, kind: "small", seed: 6 }),
    A.circlers({ cx: 120, cy: 40, rx: 80, ry: 12, n: 3, w: 0.2, kind: "glide", seed: 7 }),
    A.birds({ y: [70, 118], gap: [6, 14], speed: [10, 14], count: [3, 6], seed: 8 }),
    A.beacon({ x: 218, y: 39, phase: 0.4 }),
    A.haze({ y: [96, 126], color: MIST, alpha: 0.1, seed: 9 }),
  ],

  singapore: (cfg) => [
    ...common(cfg),
    A.shimmer({ box: [0, 128, 320, 180], density: 34, seed: 31, ripples: 9 }),
    A.glimmer({ xs: [60, 80, 100, 130, 150], y0: 128, y1: 150, seed: 33, color: [150, 255, 220] }),
    A.lanes(LANES["singapore"]),
    A.fireworks({ box: [20, 28, 190, 74], period: 11, seed: 35, offset: 3, chance: 0.9 }),
    A.searchlight({ x: 52, y: 63, n: 3, len: 64, speed: 0.55, seed: 1, color: [170, 255, 220] }),
    A.searchlight({ x: 118, y: 63, n: 2, len: 56, speed: 0.4, seed: 2, color: [255, 170, 230] }),
    A.plane({ y: [10, 24], period: 84, dur: 50, offset: 20, dir: -1, seed: 36 }),
    A.birds({ y: [30, 100], gap: [8, 16], speed: [10, 14], count: [3, 6], seed: 37 }),
    A.beacon({ x: 221, y: 21 }),
    A.beacon({ x: 268, y: 16, phase: 0.7 }),
    A.beacon({ x: 314, y: 11, phase: 1.3 }),
    A.haze({ y: [96, 130], color: MIST, alpha: 0.09, seed: 38 }),
  ],

  "new-york-city": (cfg) => [
    ...common(cfg),
    A.shimmer({ box: [0, 88, 320, 180], density: 36, seed: 41, ripples: 10 }),
    A.uplight({ box: [132, 24, 176, 108], color: [140, 240, 200], alpha: 0.3 }),
    A.lanes(LANES["new-york-city"]),
    A.flame({ x: 151, y: 22, seed: 7 }),
    A.beacon({ x: 194, y: 46 }),
    A.beacon({ x: 246, y: 42, phase: 0.3 }),
    A.beacon({ x: 278, y: 41, phase: 1.1 }),
    A.plane({ y: [12, 26], period: 70, dur: 44, offset: 6, dir: 1, seed: 42 }),
    A.birds({ y: [40, 100], gap: [6, 12], speed: [10, 15], count: [3, 7], seed: 43 }),
    A.circlers({ cx: 150, cy: 112, rx: 46, ry: 8, n: 6, w: 0.5, kind: "small", seed: 44 }),
    A.haze({ y: [60, 90], color: MIST, alpha: 0.12, seed: 45 }),
  ],

  bengaluru: (cfg) => [
    ...common(cfg),
    A.uplight({ box: [80, 40, 240, 142], color: [255, 200, 120], alpha: 0.32 }),
    A.lanes(LANES["bengaluru"]),
    A.circlers({ cx: 160, cy: 50, rx: 66, ry: 12, n: 4, w: 0.18, kind: "glide", seed: 51 }),
    A.circlers({ cx: 160, cy: 100, rx: 80, ry: 8, n: 9, w: 0.6, kind: "small", seed: 52 }),
    A.birds({ y: [20, 90], gap: [7, 14], speed: [10, 14], count: [3, 6], seed: 53 }),
    A.plane({ y: [10, 24], period: 90, dur: 52, offset: 30, dir: 1, seed: 54 }),
    A.specks({ n: 24, box: [0, 100, 320, 160], vx: 4, vy: 1.5, color: DUST, seed: 55, alpha: 0.55 }),
  ],

  berlin: (cfg) => [
    ...common(cfg),
    A.uplight({ box: [100, 28, 215, 142], color: [255, 204, 130], alpha: 0.3 }),
    A.circlers({ cx: 155, cy: 44, rx: 52, ry: 12, n: 7, w: 0.55, kind: "small", seed: 61 }),
    A.circlers({ cx: 262, cy: 60, rx: 30, ry: 10, n: 3, w: 0.2, kind: "glide", seed: 62 }),
    A.birds({ y: [20, 100], gap: [7, 14], speed: [10, 14], count: [3, 6], seed: 63 }),
    A.beacon({ x: 262, y: 25 }),
    A.plane({ y: [10, 24], period: 76, dur: 48, offset: 14, dir: -1, seed: 64 }),
    A.specks({ n: 20, box: [0, 110, 320, 170], vx: 5, vy: 2.5, color: DUST, seed: 65, alpha: 0.5 }),
  ],

  "delhi-ncr": (cfg) => [
    ...common(cfg, { wind: { n: 10, y: [8, 70], speed: 11, seed: 3 } }),
    A.haze({ y: [56, 150], color: SMOG, alpha: 0.2, scale: 60, speed: 2.4, seed: 71 }),
    A.uplight({ box: [0, 56, 320, 168], color: [255, 150, 80], alpha: 0.3 }),
    A.kites({ n: 8, box: [30, 14, 290, 60], anchorY: 170, colors: [[238, 64, 90], [250, 190, 40], [60, 160, 235], [60, 200, 120], [255, 120, 30], [180, 90, 230], [255, 255, 255]], seed: 72 }),
    A.circlers({ cx: 160, cy: 46, rx: 110, ry: 14, n: 6, w: 0.2, kind: "glide", seed: 73 }),
    A.circlers({ cx: 85, cy: 70, rx: 38, ry: 8, n: 8, w: 0.6, kind: "small", seed: 74 }),
    A.circlers({ cx: 250, cy: 70, rx: 38, ry: 8, n: 8, w: 0.6, kind: "small", seed: 75 }),
    A.plane({ y: [10, 22], period: 60, dur: 44, offset: 8, dir: 1, seed: 76, trail: true }),
    A.specks({ n: 30, box: [0, 80, 320, 170], vx: 6, vy: 0.8, color: DUST, seed: 77, alpha: 0.55 }),
  ],

  dubai: (cfg) => [
    ...common(cfg),
    A.haze({ y: [96, 150], color: DUST, alpha: 0.16, scale: 70, speed: 2, seed: 81 }),
    A.shimmer({ box: [0, 150, 130, 180], density: 20, seed: 82, ripples: 5 }),
    A.lanes(LANES["dubai"]),
    A.beacon({ x: 156, y: 9 }),
    A.sparkle({ box: [150, 14, 162, 132], seed: 83, density: 60 }),
    A.fireworks({ box: [96, 22, 214, 64], period: 26, seed: 84, chance: 0.5 }),
    A.plane({ y: [8, 24], period: 66, dur: 46, offset: 10, dir: -1, seed: 85 }),
    A.birds({ y: [30, 110], gap: [8, 16], speed: [10, 14], count: [3, 5], seed: 86 }),
  ],

  london: (cfg) => [
    ...common(cfg),
    A.uplight({ box: [234, 4, 258, 114], color: [255, 200, 130], alpha: 0.34 }),
    A.uplight({ box: [262, 56, 320, 114], color: [255, 190, 110], alpha: 0.3 }),
    A.lampGlow({ pts: [[80, 78], [160, 80], [228, 78]], r: 7 }),
    A.lanes(LANES["london"]),
    A.clockHands({ cx: 246, cy: 56, rm: 5, rh: 3.3, tz: cfg.tz }),
    A.circlers({ cx: 246, cy: 30, rx: 38, ry: 11, n: 8, w: 0.55, kind: "small", seed: 91 }),
    A.birds({ y: [20, 90], gap: [7, 14], speed: [10, 14], count: [3, 6], seed: 92 }),
    A.plane({ y: [8, 22], period: 52, dur: 42, offset: 12, dir: 1, seed: 93 }),
  ],

  "mcmurdo-antarctica": (cfg) => [
    ...common(cfg, { noWindows: false, wind: { n: 16, y: [8, 110], speed: 16, seed: 3 } }),
    A.aurora({ y: [6, 40], seed: 101 }),
    A.shimmer({ box: [205, 122, 300, 152], density: 14, seed: 102, ripples: 3 }),
    A.plume({ x: 236, y: 106, drift: 0.7, rise: 16, color: SMOKE, alpha: 0.75 }),
    A.walkers({ frames: [S.PENGUIN, S.PENGUIN], y: 176, x0: 130, x1: 300, speed: 1.6, n: 4, seed: 103, yJitter: 6 }),
    A.walkers({ frames: [S.PENGUIN, S.PENGUIN], y: 166, x0: 190, x1: 310, speed: 1.1, n: 2, seed: 104, yJitter: 4 }),
    A.specks({ n: 90, box: [0, 0, 320, 180], vx: 7, vy: 9, color: MIST, seed: 105, alpha: 0.7, sway: 3 }),
    A.circlers({ cx: 200, cy: 70, rx: 60, ry: 10, n: 3, w: 0.25, kind: "glide", seed: 106 }),
  ],

  melbourne: (cfg) => [
    ...common(cfg),
    A.uplight({ box: [60, 100, 265, 162], color: [255, 200, 110], alpha: 0.32 }),
    A.shimmer({ box: [0, 164, 320, 180], density: 20, seed: 111, ripples: 6 }),
    A.glimmer({ xs: [100, 140, 200, 240], y0: 164, y1: 180, seed: 112 }),
    A.lanes(LANES["melbourne"]),
    A.birds({ y: [20, 100], gap: [7, 14], speed: [10, 14], count: [3, 6], seed: 113 }),
    A.plane({ y: [8, 22], period: 70, dur: 46, offset: 22, dir: 1, seed: 114 }),
    A.beacon({ x: 232, y: 26 }),
    A.beacon({ x: 140, y: 80, phase: 0.8 }),
  ],

  nairobi: (cfg) => [
    ...common(cfg),
    A.haze({ y: [128, 172], color: DUST, alpha: 0.14, scale: 60, speed: 2.2, seed: 121 }),
    A.birds({ y: [30, 90], gap: [6, 12], speed: [9, 13], count: [7, 12], seed: 124, kind: "small", spread: 5 }),
    A.circlers({ cx: 230, cy: 70, rx: 46, ry: 10, n: 3, w: 0.22, kind: "glide", seed: 125 }),
    A.plane({ y: [10, 26], period: 64, dur: 44, offset: 5, dir: -1, seed: 126 }),
    A.specks({ n: 26, box: [0, 110, 320, 175], vx: 6, vy: 0.6, color: DUST, seed: 127, alpha: 0.6 }),
  ],

  paris: (cfg) => [
    ...common(cfg),
    A.sparkle({ box: [152, 32, 170, 104], seed: 131, density: 80 }),
    A.searchlight({ x: 160, y: 31, n: 2, len: 70, speed: 0.4, seed: 3, color: [255, 236, 170], arc: 2.4 }),
    A.beacon({ x: 160, y: 30 }),
    A.lanes(LANES["paris"]),
    A.circlers({ cx: 160, cy: 66, rx: 54, ry: 16, n: 9, w: 0.55, kind: "small", seed: 132 }),
    A.birds({ y: [20, 90], gap: [7, 14], speed: [10, 14], count: [3, 6], seed: 133 }),
    A.plane({ y: [8, 24], period: 58, dur: 44, offset: 16, dir: 1, seed: 134 }),
  ],

  "rio-de-janeiro": (cfg) => [
    ...common(cfg),
    A.uplight({ box: [165, 34, 247, 100], color: [230, 244, 255], alpha: 0.38 }),
    A.shimmer({ box: [0, 62, 320, 100], density: 24, seed: 141, ripples: 5 }),
    A.shimmer({ box: [22, 112, 140, 156], density: 24, seed: 142, ripples: 4 }),
    A.lanes(LANES["rio-de-janeiro"]),
    A.circlers({ cx: 205, cy: 32, rx: 54, ry: 10, n: 4, w: 0.2, kind: "glide", seed: 143 }),
    A.birds({ y: [90, 150], gap: [6, 12], speed: [9, 13], count: [3, 6], seed: 144, kind: "small" }),
    A.plane({ y: [6, 20], period: 80, dur: 48, offset: 24, dir: -1, seed: 145 }),
  ],

  "san-francisco": (cfg) => [
    ...common(cfg, { wind: { n: 15, y: [8, 140], speed: 12, seed: 3 } }),
    A.haze({ y: [56, 150], color: MIST, alpha: 0.5, scale: 90, speed: 2.2, seed: 151 }),
    A.shimmer({ box: [0, 150, 320, 180], density: 22, seed: 152, ripples: 7 }),
    A.lanes(LANES["san-francisco"]),
    A.beacon({ x: 220, y: 13 }),
    A.beacon({ x: 62, y: 62, phase: 0.9 }),
    A.birds({ y: [135, 175], gap: [8, 14], speed: [8, 12], count: [3, 5], seed: 153, kind: "glide" }),
    A.plane({ y: [8, 22], period: 62, dur: 46, offset: 3, dir: 1, seed: 154 }),
  ],

  stockholm: (cfg) => [
    ...common(cfg),
    A.uplight({ box: [88, 62, 290, 142], color: [255, 196, 120], alpha: 0.3 }),
    A.shimmer({ box: [0, 148, 320, 180], density: 24, seed: 161, ripples: 8 }),
    A.glimmer({ xs: [100, 160, 220, 260], y0: 148, y1: 170, seed: 162 }),
    A.lanes(LANES["stockholm"]),
    A.birds({ y: [30, 130], gap: [6, 12], speed: [9, 13], count: [3, 6], seed: 163 }),
    A.plane({ y: [8, 22], period: 74, dur: 46, offset: 18, dir: -1, seed: 164 }),
  ],

  sydney: (cfg) => [
    ...common(cfg),
    A.uplight({ box: [60, 98, 152, 134], color: [255, 232, 190], alpha: 0.34 }),
    A.shimmer({ box: [0, 138, 320, 180], density: 34, seed: 171, ripples: 9 }),
    A.glimmer({ xs: [80, 120, 150, 210, 270], y0: 140, y1: 162, seed: 172, color: [255, 230, 190] }),
    A.lanes(LANES["sydney"]),
    A.fireworks({ box: [70, 12, 262, 68], period: 12, seed: 173, offset: 4, chance: 0.88 }),
    A.birds({ y: [30, 130], gap: [6, 12], speed: [9, 13], count: [3, 7], seed: 174 }),
    A.plane({ y: [8, 22], period: 70, dur: 46, offset: 20, dir: 1, seed: 175 }),
  ],
};

/** Programs not written yet get the shared layer and a pair of birds, so every city moves while its own scene is being authored. */
const GENERIC: MotionProgram = (cfg) => [
  ...common(cfg),
  A.plane({ y: [14, 26], period: 80, dur: 50, offset: cfg.seed * 7, dir: cfg.seed % 2 === 0 ? 1 : -1, seed: cfg.seed }),
  A.birds({ y: [30, 90], gap: [8, 16], speed: [10, 14], count: [3, 6], seed: cfg.seed + 1 }),
];

export function programFor(slug: string): MotionProgram {
  return PROGRAMS[slug] ?? GENERIC;
}

export { DUST, SMOG, type DrawnBaked };
