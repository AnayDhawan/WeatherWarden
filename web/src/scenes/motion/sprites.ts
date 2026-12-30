// Pixel sprites for the city motion layer: boats, vehicles, birds, aircraft, animals. Rows of characters; a space or '.' is clear.
// Every sprite is drawn facing right (bow, nose or cab on the right-hand side) and every row has the same length, so a mirror is exact.
// The runner mirrors a sprite for leftward travel, which keeps every vehicle moving the way it faces (facing.test.ts checks the art and the motion).
// Colours are written for full daylight. The runner tints them to the look (night, dawn, day, dusk); the special entries glow instead:
// "lamp" is a warm window or deck light, "glass" a window that is dark glass by day and lit after dusk, "red" and "green" are navigation lights (all three dark by day, bright after dusk), "wake" is foam.
import type { Rgb, Sprite } from "./px.ts";

export type SpriteDef = { rows: Sprite; pal: Readonly<Record<string, Rgb | "lamp" | "glass" | "red" | "green" | "white">> };

const K: Rgb = [28, 32, 44];
const W: Rgb = [244, 247, 249];
const G1: Rgb = [196, 204, 212];
const G2: Rgb = [140, 152, 168];
const G3: Rgb = [84, 96, 116];
const RED: Rgb = [206, 62, 52];
const RED2: Rgb = [146, 38, 34];
const BLU: Rgb = [48, 104, 184];
const BLU2: Rgb = [30, 68, 128];
const YEL: Rgb = [246, 190, 60];
const ORG: Rgb = [238, 124, 48];
const TEAL: Rgb = [38, 150, 150];
const GRN: Rgb = [56, 150, 84];
const BRN: Rgb = [128, 88, 56];
const BRN2: Rgb = [86, 58, 40];
const SAIL: Rgb = [250, 250, 246];
const SAIL2: Rgb = [212, 216, 224];

const def = (rows: Sprite, pal: SpriteDef["pal"]): SpriteDef => ({ rows, pal });

// ---------------------------------------------------------------- boats (bow to the right; the runner flips them for the other way)
export const FERRY: SpriteDef = def(
  [
    "      WWWWWWWWWWWW    ",
    "     wWwWwWwWwWwWW    ",
    "  WWWWWWWWWWWWWWWWWW  ",
    " WwWwWwWwWwWwWwWwWWWW ",
    "WWWWWWWWWWWWWWWWWWWWWW",
    "RRRRRRRRRRRRRRRRRRRRRR",
    " rrrrrrrrrrrrrrrrrrr  ",
  ],
  { W, w: "lamp", R: BLU, r: BLU2 },
);
export const FERRY_ORG: SpriteDef = def(FERRY.rows, { W, w: "lamp", R: ORG, r: RED2 });
export const FERRY_SMALL: SpriteDef = def(
  [
    "    WWWWWW   ",
    "  WWwWwWwWW  ",
    " WWWWWWWWWWW ",
    "RRRRRRRRRRRRR",
    " rrrrrrrrrr  ",
  ],
  { W, w: "lamp", R: RED, r: RED2 },
);
export const TUG: SpriteDef = def(
  [
    "   KK    ",
    "  WWWW   ",
    "  WwWW   ",
    "RRRRRRRR.",
    " rrrrrrr ",
  ],
  { K, W, w: "lamp", R: RED, r: RED2 },
);
export const SAILBOAT: SpriteDef = def(
  [
    "     S  ",
    "    SS  ",
    "   SSS  ",
    "  SSSS  ",
    " SSSSS  ",
    "SSSSSS  ",
    "  s  ss ",
    "hhhhhhhh",
    ".hhhhhh.",
  ],
  { S: SAIL, s: SAIL2, h: BRN2 },
);
export const SAILBOAT2: SpriteDef = def(
  [
    "    R   ",
    "   RR   ",
    "  RRR   ",
    " RRRR   ",
    "RRRRR   ",
    "  r  rr ",
    "WWWWWWWW",
    ".WWWWWW.",
  ],
  { R: RED, r: RED2, W },
);
export const SAIL_FAR: SpriteDef = def(["  S ", " SS ", "SSS ", "hhhh"], { S: SAIL, h: BRN2 });
// bridge toward the stern (left), containers stacked lower toward the bow (right), raked keel at the bow
export const CARGO: SpriteDef = def(
  [
    "              W                  ",
    "            WWWYBRTYBR           ",
    "            WwWTYBRTYBR          ",
    "          WWYTBRYTBRYTBRYTBR     ",
    "          WWTRYBTRYBTRYBTRYB     ",
    " HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH",
    " hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh",
    ".RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR.",
  ],
  { H: K, h: G3, R: RED, B: BLU, Y: YEL, T: TEAL, W, w: "lamp" },
);
export const TANKER: SpriteDef = def(
  [
    "   W                 ",
    "   WW  GGGGGGGG      ",
    "  HHHHHHHHHHHHHHHHHHH",
    " hhhhhhhhhhhhhhhhhhhh",
    " .RRRRRRRRRRRRRRRRRR.",
  ],
  { H: G3, h: G2, G: G1, R: RED2, W, K },
);
export const SHIP_FAR: SpriteDef = def([" W   ", "HHHHH", ".HHH."], { H: G3, W });
export const SPEEDBOAT: SpriteDef = def(
  [
    "  WW  ",
    "WWWWWW",
    ".RRRR.",
  ],
  { W, R: RED },
);
export const DHOW: SpriteDef = def(
  [
    "        S      ",
    "       SS      ",
    "      SSS      ",
    "     SSSS      ",
    "    SSSSS      ",
    "   SSSSSS      ",
    "  SSSSSSS      ",
    " ssssssss      ",
    "BBBBBBBBBBBBB  ",
    ".BBBBBBBBBBB.  ",
  ],
  { S: [250, 240, 220], s: [220, 200, 170], B: BRN },
);
export const BUMBOAT: SpriteDef = def(
  [
    "  YYYYYY  ",
    "  rRRRRr  ",
    "BBBBBBBBBB",
    ".BBBBBBBB.",
  ],
  { Y: YEL, R: RED, r: RED2, B: BLU2 },
);
export const RIVERBUS: SpriteDef = def(
  [
    "  WWWWWWWWWWWW  ",
    " WwWwWwWwWwWwWW ",
    "WWWWWWWWWWWWWWWW",
    "BBBBBBBBBBBBBBBB",
    ".bbbbbbbbbbbbb. ",
  ],
  { W, w: "lamp", B: BLU, b: BLU2 },
);
export const BATEAU: SpriteDef = def(
  [
    "   gggggggggggggg   ",
    "  gWgWgWgWgWgWgWgg  ",
    " gggggggggggggggggg ",
    "WWWWWWWWWWWWWWWWWWWW",
    ".WWWWWWWWWWWWWWWWWW.",
  ],
  { g: [168, 214, 230], W },
);
export const KAYAK: SpriteDef = def([" R  ", "RRRR"], { R: ORG });

// ---------------------------------------------------------------- road, rail, cable
export const CAR_RED: SpriteDef = def([" CC ", "CCCC", "k..k"], { C: RED, k: K });
export const CAR_BLUE: SpriteDef = def([" CC ", "CCCC", "k..k"], { C: BLU, k: K });
export const CAR_WHITE: SpriteDef = def([" CC ", "CCCC", "k..k"], { C: W, k: K });
export const CAR_YEL: SpriteDef = def([" CC ", "CCCC", "k..k"], { C: YEL, k: K });
export const CAR_BLK: SpriteDef = def([" CC ", "CCCC", "k..k"], { C: [56, 60, 74], k: K });
/** London double-decker, 30 x 14, facing right: dark roof, two decks of windows, the door behind the front wheels, wheels on the bottom row. */
export const BUS_DD: SpriteDef = def(
  [
    " KKKKKKKKKKKKKKKKKKKKKKKKKKKK ",
    "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
    "RggggRggggRggggRggggRggggRgggR",
    "RggggRggggRggggRggggRggggRgggR",
    "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
    "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr",
    "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
    "RggggRggggRggggRggggRggRgggggR",
    "RggggRggggRggggRggggRggRgggggR",
    "RRRRRRRRRRRRRRRRRRRRRggRRRRRRR",
    "RRRRRRRRRRRRRRRRRRRRRggRRRRRRR",
    "rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr",
    " rkhhkrrrrrrrrrrrrrrrkhhkrrrr ",
    "  kkkk               kkkk     ",
  ],
  { R: RED, r: RED2, K: [40, 40, 48], g: "glass", k: K, h: [150, 152, 160] },
);
export const CAB_BLK: SpriteDef = def([" KKK ", "KKKKK", "k...k"], { K: [40, 44, 56], k: K });
export const TAXI_YEL: SpriteDef = def([" CCC ", "CCCCC", "k...k"], { C: YEL, k: K });
export const AUTORICK: SpriteDef = def([" GG ", "YYYY", "k..k"], { G: [40, 120, 70], Y: YEL, k: K });
export const TRAM: SpriteDef = def(
  [
    "YYYYYYYYYYYYYY",
    "YwYwYwYwYwYwYY",
    "GGGGGGGGGGGGGG",
    ".k..k....k..k.",
  ],
  { Y: YEL, G: GRN, w: "lamp", k: K },
);
export const TRAIN_RED: SpriteDef = def(
  [
    "RRRRRRRRRRRRRRRRRR",
    "RwRwRwRwRwRwRwRwRR",
    "RRRRRRRRRRRRRRRRRR",
    ".k.k..k.k..k.k.k..",
  ],
  { R: RED, w: "lamp", k: K },
);
export const CABLECAR: SpriteDef = def(
  [
    " K    ",
    "RRRRRR",
    "RwRwRR",
    "RRRRRR",
  ],
  { K, R: RED, w: "lamp" },
);
export const TRUCK: SpriteDef = def(["WWWWWCC", "WWWWWCC", "k.kk..k"], { W: G1, C: BLU, k: K });

// ---------------------------------------------------------------- air
export const BIRD_FLAP_A: Sprite = ["X...X", ".X.X.", "..X.."];
export const BIRD_FLAP_B: Sprite = ["..X..", ".XXX.", "X...X"];
export const BIRD_SMALL_A: Sprite = ["X.X", ".X."];
export const BIRD_SMALL_B: Sprite = [".X.", "X.X"];
export const GLIDER_A: Sprite = ["XX...XX", ".XXXXX.", "..XXX.."];
export const GLIDER_B: Sprite = ["X.....X", ".XXXXX.", "..XXX.."];
// seen from above: the wing tips trail behind the wing roots, so the nose is on the right
export const PLANE: SpriteDef = def(
  [
    "   W      ",
    "WWWWWWWWWW",
    "   WWWW   ",
    "   W      ",
  ],
  { W, K },
);
export const PLANE_SMALL: SpriteDef = def(["  W  ", "WWWWW", "  WW "], { W });
// rotor on top, lamp window in the nose (right), tail boom and fin behind (left)
export const HELI: SpriteDef = def(
  [
    " RRRRRRRRR",
    "      K   ",
    " K  WWWWW ",
    "KKKWWWWWwW",
    "     k  k ",
  ],
  { R: G3, K, W: RED, w: "lamp", k: K },
);
export const KITE_DIAMOND = (c: Rgb): SpriteDef => def([" X ", "XXX", " X "], { X: c });
export const BALLOON: SpriteDef = def(
  [
    " RRRR ",
    "RYRYRR",
    "RRYRYR",
    "RYRYRR",
    " RRRR ",
    "  kk  ",
  ],
  { R: RED, Y: YEL, k: BRN2 },
);

// ---------------------------------------------------------------- animals (no people in the scenes)
export const PENGUIN: SpriteDef = def([" K ", "KWK", "KWK", " O "], { K, W, O: ORG });

// ---------------------------------------------------------------- clouds (X = body; the runner tones the top light and the bottom shade)
export const CLOUD_SPRITES: readonly Sprite[] = [
  ["        XXXX            ", "      XXXXXXXX   XXXX   ", "    XXXXXXXXXXXXXXXXXX  ", "  XXXXXXXXXXXXXXXXXXXXXX", " XXXXXXXXXXXXXXXXXXXXXXX", "XXXXXXXXXXXXXXXXXXXXXXXX", "  XXXXXXXXXXXXXXXXXXXX  "],
  ["    XXXX      ", "  XXXXXXXX    ", " XXXXXXXXXXXX ", "XXXXXXXXXXXXXX", " XXXXXXXXXXXX "],
  ["      XXX  XXX      ", "    XXXXXXXXXXXX    ", "   XXXXXXXXXXXXXX   ", " XXXXXXXXXXXXXXXXXX ", "XXXXXXXXXXXXXXXXXXXX", " XXXXXXXXXXXXXXXXXX "],
  ["  XXXXXX  ", "XXXXXXXXXX", " XXXXXXXX "],
  ["   XXXXXXXXXX     ", " XXXXXXXXXXXXXXXX ", "XXXXXXXXXXXXXXXXXXX", " XXXXXXXXXXXXXXXX  "],
];

// ---------------------------------------------------------------- far vehicles and gliders
/** Cars seen from far away: two cells, a warm lamp in front. */
export const TINY_CAR_RED: SpriteDef = def(["XL"], { X: RED, L: "lamp" });
export const TINY_CAR_WHITE: SpriteDef = def(["XL"], { X: W, L: "lamp" });
export const TINY_CAR_BLUE: SpriteDef = def(["XL"], { X: BLU, L: "lamp" });
export const TINY_CAR_YEL: SpriteDef = def(["XL"], { X: YEL, L: "lamp" });
export const TINY_BUS: SpriteDef = def(["XXL"], { X: ORG, L: "lamp" });
export const HANG_RED: SpriteDef = def(["  X  ", " XXX ", "XX XX", "  K  "], { X: RED, K });
export const HANG_YEL: SpriteDef = def(["  X  ", " XXX ", "XX XX", "  K  "], { X: YEL, K });
export const HANG_BLU: SpriteDef = def(["  X  ", " XXX ", "XX XX", "  K  "], { X: BLU, K });
