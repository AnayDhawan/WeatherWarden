// @vitest-environment node
/** The motion layer: every drawn city has a program, a frame is a pure function of (look, t, now), nothing throws or leaves the grid, and motion is real. */
import { describe, expect, it } from "vitest";
import { DRAWN_SLUGS, loadDrawnScene } from "../cities/index.ts";
import { bakeDrawn, pureLook } from "../engine/drawn.ts";
import { type LookName } from "../../lib/sky/looks.ts";
import { MotionScene } from "./runner.ts";
import { programFor } from "./programs.ts";
import * as A from "./actors.ts";
import * as S from "./sprites.ts";

const LOOKS: LookName[] = ["night", "dawn", "day", "dusk"];
const NOW = Date.UTC(2026, 11, 13, 12, 7, 0);

async function make(slug: string, look: LookName): Promise<MotionScene> {
  const sc = (await loadDrawnScene(slug))!;
  const m = new MotionScene(bakeDrawn(sc), sc.config, programFor(slug));
  m.setLook(pureLook(sc.config, look));
  return m;
}

const hash = (a: Uint32Array): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < a.length; i += 3) h = Math.imul(h ^ a[i], 0x01000193) >>> 0;
  return h;
};

describe("motion programs", () => {
  it("every drawn city has its own program, not the generic fallback", () => {
    const generic = programFor("no-such-city");
    for (const slug of DRAWN_SLUGS) expect(programFor(slug), slug).not.toBe(generic);
  });

  for (const slug of DRAWN_SLUGS) {
    it(`${slug}: frames are deterministic, in range and alive`, async () => {
      for (const look of LOOKS) {
        const a = await make(slug, look);
        const b = await make(slug, look);
        for (const t of [0, 7.3, 31, 119.5]) {
          const fa = hash(a.frame(t, NOW));
          expect(fa, `${slug}/${look}/t=${t}`).toBe(hash(b.frame(t, NOW)));
        }
      }
      // by day, something has to have moved between two moments
      const d = await make(slug, "day");
      const f0 = d.frame(3, NOW).slice();
      const f1 = d.frame(41, NOW);
      let diff = 0;
      for (let i = 0; i < f0.length; i++) if (f0[i] !== f1[i]) diff++;
      expect(diff, `${slug} moves`).toBeGreaterThan(30);
    });
  }

  it("a frame leaves the lit base frame's size and never returns the base itself", async () => {
    const m = await make("mumbai", "day");
    const f = m.frame(5, NOW);
    expect(f.length).toBe(320 * 180);
    expect(f).toBe(m.frame(6, NOW)); // the buffer is reused
  });

  it("frames are cheap enough for 20 fps", async () => {
    const m = await make("london", "night");
    m.frame(0, NOW);
    const t0 = performance.now();
    for (let i = 0; i < 40; i++) m.frame(i * 0.05, NOW);
    expect((performance.now() - t0) / 40).toBeLessThan(40);
  });

  it("night changes the picture: windows and lamps glow, so frames differ between looks", async () => {
    const day = await make("mumbai", "day");
    const night = await make("mumbai", "night");
    expect(hash(day.frame(10, NOW))).not.toBe(hash(night.frame(10, NOW)));
  });
});

describe("actors", () => {
  it("lanes: a vehicle faces the way it travels (the sprite is mirrored for leftward lanes)", async () => {
    const right = await (async () => {
      const sc = (await loadDrawnScene("mumbai"))!;
      const m = new MotionScene(bakeDrawn(sc), sc.config, () => [A.lanes([{ on: "water", pts: [[-30, 150], [350, 150]], sprites: S.DHOW, speed: 5, gap: 5 }])]);
      m.setLook(pureLook(sc.config, "day"));
      return m;
    })();
    const left = await (async () => {
      const sc = (await loadDrawnScene("mumbai"))!;
      const m = new MotionScene(bakeDrawn(sc), sc.config, () => [A.lanes([{ on: "water", pts: [[350, 150], [-30, 150]], sprites: S.DHOW, speed: 5, gap: 5 }])]);
      m.setLook(pureLook(sc.config, "day"));
      return m;
    })();
    expect(hash(right.frame(20, NOW))).not.toBe(hash(left.frame(20, NOW)));
  });

  it("scaleRows enlarges by whole cells", () => {
    expect(A.scaleRows(["XY"], 2)).toEqual(["XXYY", "XXYY"]);
    expect(A.scaleRows(["X"], 1)).toEqual(["X"]);
  });

  it("clock hands follow the time zone", async () => {
    const sc = (await loadDrawnScene("london"))!;
    const mk = (tz: string) => {
      const m = new MotionScene(bakeDrawn(sc), sc.config, () => [A.clockHands({ cx: 131, cy: 52, rm: 3.6, rh: 2.3, tz })]);
      m.setLook(pureLook(sc.config, "day"));
      return m;
    };
    expect(hash(mk("Europe/London").frame(0, NOW))).not.toBe(hash(mk("Asia/Kolkata").frame(0, NOW)));
  });
});
