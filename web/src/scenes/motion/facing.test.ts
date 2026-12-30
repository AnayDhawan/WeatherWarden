// @vitest-environment node
/**
 * Every vehicle moves the way it faces, and never backwards.
 *
 * The rule: every sprite in sprites.ts is drawn facing right, and the runner mirrors it whenever the vehicle travels left. Three things can break it,
 * and each has a test below: a sprite drawn the wrong way round (art), a lane or plane that mirrors the wrong way (motion), and a sprite whose rows
 * have different lengths (a mirror would then shift the rows against each other).
 */
import { describe, expect, it } from "vitest";
import { laneCycle, placeLane, placePlane, prepLane, scaleRows, type Lane, type PlaneOpts } from "./actors.ts";
import { LANES } from "./programs.ts";
import * as S from "./sprites.ts";
import type { SpriteDef } from "./sprites.ts";

type Rows = readonly string[];

const isSprite = (v: unknown): v is SpriteDef => typeof v === "object" && v !== null && Array.isArray((v as SpriteDef).rows) && typeof (v as SpriteDef).rows[0] === "string" && "pal" in v;
const SPRITES = Object.entries(S).filter((e): e is [string, SpriteDef] => isSprite(e[1]));

// ------------------------------------------------------------------------------------------------ the art

/** Mean column of the cells drawn with one of `chars`, optionally only in some rows. */
function meanCol(rows: Rows, chars: string, rowOk: (row: number) => boolean = () => true): number {
  let sum = 0;
  let n = 0;
  rows.forEach((r, j) => {
    if (!rowOk(j)) return;
    [...r].forEach((ch, i) => {
      if (chars.includes(ch)) {
        sum += i;
        n++;
      }
    });
  });
  if (n === 0) throw new Error(`no "${chars}" cells in the sprite`);
  return sum / n;
}

/** Positive when the sprite's front is on the right. */
type Cue = (rows: Rows) => number;
const mid = (r: Rows): number => (r[0].length - 1) / 2;
/** A feature that sits toward the stern (a bridge): the bow is on the other side of the hull's middle. */
const sternward =
  (chars: string): Cue =>
  (r) =>
    mid(r) - meanCol(r, chars);
/** A sail's head (its top row, on the mast) is ahead of the end of its boom (its bottom row): the bow is on the mast side. */
const sailHead =
  (chars: string): Cue =>
  (r) => {
    const used = r.map((row, j) => ([...row].some((ch) => chars.includes(ch)) ? j : -1)).filter((j) => j >= 0);
    return meanCol(r, chars, (j) => j === used[0]) - meanCol(r, chars, (j) => j === used[used.length - 1]);
  };
/** Seen from above, the wing tips (top row) trail behind the wing root (the row under the fuselage). */
const wingSweep: Cue = (r) => meanCol(r, "W", (j) => j === 2) - meanCol(r, "W", (j) => j === 0);

/** Sprites whose art says which end is the front, with the cue that says it. Each one must have its front on the right. */
const FRONT: Record<string, Cue> = {
  HELI: (r) => meanCol(r, "w") - meanCol(r, "K"), // lamp window in the nose, tail boom and fin at the other end
  PLANE: wingSweep,
  PLANE_SMALL: wingSweep,
  CARGO: sternward("Ww"),
  TANKER: sternward("W"),
  SHIP_FAR: sternward("W"),
  SAILBOAT: sailHead("S"),
  SAILBOAT2: sailHead("R"),
  SAIL_FAR: sailHead("S"),
  DHOW: sailHead("S"),
  TRUCK: (r) => meanCol(r, "C") - meanCol(r, "W"), // cab ahead of the trailer
  BUS_DD: (r) => meanCol(r, "g", (j) => j >= 9) - mid(r), // the door is in the front half
  TINY_CAR_RED: (r) => meanCol(r, "L") - meanCol(r, "X"), // the lamp is at the front
  TINY_CAR_WHITE: (r) => meanCol(r, "L") - meanCol(r, "X"),
  TINY_CAR_BLUE: (r) => meanCol(r, "L") - meanCol(r, "X"),
  TINY_CAR_YEL: (r) => meanCol(r, "L") - meanCol(r, "X"),
  TINY_BUS: (r) => meanCol(r, "L") - meanCol(r, "X"),
};

/** Sprites with no front to read at this size: the same silhouette either way round (or seen head-on, or nobody steers it). */
const NO_FRONT = [
  "AUTORICK", "BALLOON", "BATEAU", "BUMBOAT", "CABLECAR", "CAB_BLK", "CAR_BLK", "CAR_BLUE", "CAR_RED", "CAR_WHITE", "CAR_YEL", "FERRY", "FERRY_ORG", "FERRY_SMALL",
  "HANG_BLU", "HANG_RED", "HANG_YEL", "KAYAK", "PENGUIN", "RIVERBUS", "SPEEDBOAT", "TAXI_YEL", "TRAIN_RED", "TRAM", "TUG",
];

describe("sprites: the art faces right", () => {
  it("every sprite is either given a front cue or listed as having none", () => {
    const named = new Set([...Object.keys(FRONT), ...NO_FRONT]);
    expect(SPRITES.map(([n]) => n).filter((n) => !named.has(n)), "sprites with no entry in FRONT or NO_FRONT").toEqual([]);
    expect([...named].filter((n) => !SPRITES.some(([m]) => m === n)), "entries that name no sprite").toEqual([]);
    expect(Object.keys(FRONT).filter((n) => NO_FRONT.includes(n))).toEqual([]);
  });

  it.each(Object.keys(FRONT))("%s has its front on the right", (name) => {
    const def = SPRITES.find(([n]) => n === name)![1];
    expect(FRONT[name](def.rows), `${name}: the front is on the left, mirror the art`).toBeGreaterThan(0);
  });

  it("every row of a sprite has the same length, so a mirror is exact", () => {
    for (const [name, def] of SPRITES) expect(new Set(def.rows.map((r) => r.length)).size, `${name} has rows of different lengths`).toBe(1);
  });
});

// ------------------------------------------------------------------------------------------------ the motion

const mirror = (rows: Rows): string[] => rows.map((r) => [...r].reverse().join(""));
const same = (a: Rows, b: Rows): boolean => a.length === b.length && a.every((r, i) => r === b[i]);

/** Which way a drawn vehicle faces: 1 if its rows are the sprite as drawn (front on the right), -1 if mirrored, 0 if mirroring changes nothing. */
function drawnFacing(rows: Rows, def: SpriteDef, scale: number): 1 | -1 | 0 {
  const raw = scaleRows(def.rows, scale);
  const flipped = mirror(raw);
  if (same(raw, flipped)) return 0;
  if (same(rows, raw)) return 1;
  if (same(rows, flipped)) return -1;
  throw new Error("the drawn rows are neither the sprite nor its mirror");
}

const DT = 0.5;
const centre = (p: { sx: number; rows: Rows }): number => p.sx + p.rows[0].length / 2;

/** Follow every vehicle of a lane over four passes and compare which way it moves with which way it is drawn and with `facing` (lights and wake use that). */
function followLane(l: Lane): { checked: number; bad: string[] } {
  const P = prepLane(l);
  const scale = l.scale ?? 1;
  const bad: string[] = [];
  let checked = 0;
  for (let t = 0; t < laneCycle(P) * 4; t += DT) {
    const next = placeLane(P, t + DT);
    for (const a of placeLane(P, t)) {
      const b = next.find((p) => p.v === a.v);
      if (!b || b.def !== a.def || a.facing !== b.facing) continue; // off stage, a new pass, or turning round between the two moments
      const dx = centre(b) - centre(a);
      if (dx === 0 || Math.abs(dx) > l.speed * DT * 2 + 3) continue; // still, or jumped back to the start of the lane
      const heading = dx > 0 ? 1 : -1;
      const drawn = drawnFacing(a.rows, a.def, scale);
      if (a.facing !== heading) bad.push(`t=${t}: moves ${heading > 0 ? "right" : "left"} but facing is ${a.facing}`);
      else if (drawn !== 0 && drawn !== heading) bad.push(`t=${t}: moves ${heading > 0 ? "right" : "left"} but is drawn facing ${drawn > 0 ? "right" : "left"}`);
      checked++;
    }
  }
  return { checked, bad: bad.slice(0, 3) };
}

describe.each(Object.keys(LANES))("%s: every vehicle moves the way it faces", (slug) => {
  LANES[slug].forEach((l, i) => {
    it(`lane ${i} (${l.on})`, () => {
      const { checked, bad } = followLane(l);
      expect(bad).toEqual([]);
      // a lane that only climbs or falls (a balloon) has no left or right to check
      if (l.pts.some((p, k) => k > 0 && p[0] !== l.pts[k - 1][0])) expect(checked, "no vehicle was followed").toBeGreaterThan(0);
    });
  });
});

describe("planes", () => {
  it.each([
    [1, false],
    [-1, false],
    [1, true],
    [-1, true],
  ] as const)("a plane flying %i (small: %s) moves and points the same way", (dir, small) => {
    const o: PlaneOpts = { y: [10, 20], period: 60, dur: 40, offset: 0, dir, seed: 1, small };
    let checked = 0;
    for (let t = 0; t < 60; t += DT) {
      const a = placePlane(o, t, 320);
      const b = placePlane(o, t + DT, 320);
      if (!a || !b) continue;
      expect(Math.sign(b.x - a.x), `t=${t}`).toBe(dir);
      expect(a.facing).toBe(dir);
      expect(drawnFacing(a.rows, a.def, 1), `t=${t}`).toBe(dir);
      checked++;
    }
    expect(checked).toBeGreaterThan(50);
  });
});

describe("left-hand traffic", () => {
  // Seen from the near pavement, the near lane (lower on screen) comes from the right and the far lane from the left.
  it.each(["london", "bengaluru"])("%s drives on the left", (city) => {
    const [far, near] = LANES[city].filter((l) => l.on === "road").sort((a, b) => a.pts[0][1] - b.pts[0][1]);
    expect(far.pts[1][0]).toBeGreaterThan(far.pts[0][0]);
    expect(near.pts[1][0]).toBeLessThan(near.pts[0][0]);
  });
});
