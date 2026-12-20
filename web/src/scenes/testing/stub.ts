/** Tiny in-memory cities for engine tests: no files, no network. */
import { parsePix } from "../engine/pix.ts";
import type { SceneAssets, SceneConfig, SeasonLook } from "../engine/types.ts";

const house = parsePix(
  "house",
  `@ 1 = ol
@ 2 = b1
@ 3 = b2
@ 4 = b3
@ w = win
.....44.....
...444334...
..44333332..
.4333333332.
.33ww33ww32.
.33ww33ww32.
.33333333321
.33333333321`,
);
const tree = parsePix(
  "tree",
  `@ a = leaf1
@ b = leaf2
@ c = leaf3
@ t = tr
..aab..
.abbbc.
abbbbbc
.bbbcc.
...t...
...t...`,
);
const bird = parsePix("bird", `@ w = cloud1\nw.w\n.w.\n---\n.w.\nw.w`);

const FOUR: SeasonLook[] = [
  { id: "spring", from: "03-01", to: "05-31", flora: "blossom" },
  { id: "summer", from: "06-01", to: "08-31", flora: "leafy" },
  { id: "autumn", from: "09-01", to: "11-30", flora: "turning", slots: { g2: ["#9A8A4A", 0.5] } },
  { id: "winter", from: "12-01", to: "02-29", flora: "bare", slots: { g2: ["#9FB0B0", 0.6] } },
];
const MONSOON: SeasonLook[] = [
  { id: "dry", from: "03-01", to: "05-31", flora: "dry", water: { waveAmp: 0.5 } },
  { id: "monsoon", from: "06-01", to: "09-30", flora: "lush", water: { waveAmp: 1.8 }, slots: { w2: ["#3E6A6B", 0.6] } },
  { id: "cool", from: "10-01", to: "02-29", flora: "leafy", water: { waveAmp: 0.4 } },
];

export function stubConfig(id: string, seasons: SeasonLook[], over: Partial<SceneConfig> = {}): SceneConfig {
  return {
    id,
    seed: 7,
    tz: "UTC",
    focusX: 160,
    horizonY: 40,
    palette: {},
    tint: {},
    terrain: { kind: "hills", amp: 6, period: 40, groundY: 58, water: { x0: 200, x1: 320, y: 42 } },
    skyline: { x0: 0, x1: 200, density: 0.8, minW: 6, maxW: 12, minH: 8, maxH: 30, layer: 1, tones: ["b1", "b2", "b3"] },
    landmarks: [{ sprite: "house", x: 100, y: 57, layer: 1, litAtNight: true }],
    flora: [{ sprite: "tree", count: 10, y0: 62, y1: 70, sway: true }],
    ambient: [{ id: "bird", sprite: "bird", y: 20, speed: 6, frameMs: 200 }],
    weatherBias: { rainStyle: "shower", snowLive: true, dust: false, fogBase: 0 },
    seasons,
    wind: { breeze: 10, windy: 25, gale: 40 },
    ...over,
  };
}

export function stubFourSeasons(): SceneAssets {
  return { config: stubConfig("stub-four", FOUR), sprites: { house, tree, bird } };
}
export function stubMonsoon(): SceneAssets {
  return { config: stubConfig("stub-monsoon", MONSOON, { weatherBias: { rainStyle: "monsoon", snowLive: false, dust: false, fogBase: 0 }, tz: "Asia/Kolkata" }), sprites: { house, tree, bird } };
}
