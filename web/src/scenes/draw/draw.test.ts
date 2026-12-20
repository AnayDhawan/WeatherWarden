// @vitest-environment node
import { describe, expect, it } from "vitest";
import { Canvas, H, rpy, UNSET, W } from "./canvas.ts";
import { arch, block, dome, parch, sky, SKY, WIN } from "./kit.ts";
import { cr, jag, organic } from "./nat.ts";
import { Rng } from "./rng.ts";
import { guardViolations, edgeGuard, closeLooks, floaters } from "./guard.ts";

const rows = (c: Canvas, y0: number, y1: number, x0: number, x1: number, col: string): Array<[number, number] | null> => {
  const out: Array<[number, number] | null> = [];
  for (let y = y0; y <= y1; y++) {
    const xs: number[] = [];
    for (let x = x0; x <= x1; x++) if (c.at(x, y) === col) xs.push(x);
    out.push(xs.length ? [Math.min(...xs), Math.max(...xs)] : null);
  }
  return out;
};

describe("canvas", () => {
  it("is 320 x 180 and starts unpainted (black when read)", () => {
    const c = new Canvas();
    expect(c.w).toBe(W);
    expect(c.h).toBe(H);
    expect(c.cells[0]).toBe(UNSET);
    expect(c.at(5, 5)).toBe("#000000");
  });

  it("R fills both ends inclusive, in either order, clipped to the picture", () => {
    const c = new Canvas();
    c.R(5, 3, 2, 1, "#112233");
    expect(rows(c, 0, 4, 0, 8, "#112233")).toEqual([null, [2, 5], [2, 5], [2, 5], null]);
    c.R(-10, -10, 2, 2, "#445566");
    expect(c.at(0, 0)).toBe("#445566");
    c.R(300, 170, 400, 400, "#778899");
    expect(c.at(319, 179)).toBe("#778899");
  });

  it("P truncates like Python int() and ignores points outside", () => {
    const c = new Canvas();
    c.P(3.9, 4.9, "#010203");
    expect(c.at(3, 4)).toBe("#010203");
    c.P(-1, 4, "#010203");
    c.P(320, 4, "#010203");
    expect(c.cells.filter((v) => v !== UNSET)).toHaveLength(1);
  });

  it("go(dy) shifts everything drawn afterwards down, and not what was drawn before", () => {
    const c = new Canvas();
    c.P(10, 5, "#AA0000");
    c.go(12);
    c.P(10, 5, "#00AA00");
    c.R(20, 0, 20, 0, "#0000AA");
    expect(c.at(10, 5)).toBe("#AA0000");
    expect(c.at(10, 17)).toBe("#00AA00");
    expect(c.at(20, 12)).toBe("#0000AA");
  });

  it("line includes both ends and is 1 cell wide for a horizontal and a diagonal", () => {
    const c = new Canvas();
    c.line(2, 2, 9, 2, "#111111");
    c.line(2, 5, 6, 9, "#222222");
    expect(rows(c, 2, 2, 0, 12, "#111111")).toEqual([[2, 9]]);
    for (let i = 0; i <= 4; i++) expect(c.at(2 + i, 5 + i)).toBe("#222222");
  });

  it("poly fills a rectangle exactly like R and a triangle with its corners", () => {
    const a = new Canvas();
    a.poly([[10, 10], [20, 10], [20, 15], [10, 15]], "#333333");
    const b = new Canvas();
    b.R(10, 10, 20, 15, "#333333");
    expect(Array.from(a.cells.map((v) => (v === UNSET ? 0 : 1)))).toEqual(Array.from(b.cells.map((v) => (v === UNSET ? 0 : 1))));
    const t = new Canvas();
    t.poly([[50, 50], [60, 50], [55, 60]], "#444444");
    for (const [x, y] of [[50, 50], [60, 50], [55, 60], [55, 52]]) expect(t.at(x, y)).toBe("#444444");
    expect(t.at(50, 58)).toBe("#000000");
  });

  it("disc matches Pillow's ellipse for the small radii the programs use", () => {
    // row extents (dy = -r..r) measured from PIL ImageDraw.ellipse([cx - r, cy - r, cx + r, cy + r])
    const PIL: Record<number, Array<[number, number]>> = {
      1: [[0, 0], [-1, 1], [0, 0]],
      2: [[-1, 1], [-2, 2], [-2, 2], [-2, 2], [-1, 1]],
      3: [[-1, 1], [-2, 2], [-3, 3], [-3, 3], [-3, 3], [-2, 2], [-1, 1]],
      4: [[-1, 1], [-3, 3], [-3, 3], [-4, 4], [-4, 4], [-4, 4], [-3, 3], [-3, 3], [-1, 1]],
    };
    for (const r of [1, 2, 3, 4]) {
      const c = new Canvas();
      c.disc(50, 50, r, "#555555");
      const got = rows(c, 50 - r, 50 + r, 30, 70, "#555555").map((e) => (e ? ([e[0] - 50, e[1] - 50] as [number, number]) : null));
      expect(got, `r=${r}`).toEqual(PIL[r]);
    }
  });

  it("interns colours: one id per distinct colour, case-insensitive", () => {
    const c = new Canvas();
    c.P(0, 0, "#abcdef");
    c.P(1, 0, "#ABCDEF");
    c.P(2, 0, "#000001");
    expect(c.table).toEqual(["#ABCDEF", "#000001"]);
  });
});

describe("rpy", () => {
  it("rounds halves to even, like Python", () => {
    expect([rpy(0.5), rpy(1.5), rpy(2.5), rpy(3.5), rpy(-0.5), rpy(-1.5), rpy(2.4), rpy(2.6)]).toEqual([0, 2, 2, 4, 0, -2, 2, 3]);
  });
});

describe("Rng", () => {
  it("is deterministic per seed and differs between seeds", () => {
    const a = new Rng(7);
    const b = new Rng(7);
    const c = new Rng(8);
    const sa = Array.from({ length: 20 }, () => a.random());
    expect(Array.from({ length: 20 }, () => b.random())).toEqual(sa);
    expect(Array.from({ length: 20 }, () => c.random())).not.toEqual(sa);
  });

  it("randint includes both ends and choice stays in the list", () => {
    const r = new Rng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(r.randint(3, 6));
    expect([...seen].sort()).toEqual([3, 4, 5, 6]);
    for (let i = 0; i < 50; i++) expect(["a", "b", "c"]).toContain(r.choice(["a", "b", "c"]));
    for (let i = 0; i < 50; i++) {
      const u = r.uniform(-2, 3);
      expect(u).toBeGreaterThanOrEqual(-2);
      expect(u).toBeLessThan(3);
    }
  });
});

describe("organic helpers", () => {
  const sq: Array<[number, number]> = [[10, 10], [60, 10], [60, 40], [10, 40]];
  it("are deterministic per seed", () => {
    expect(jag(sq, 1.5, 4)).toEqual(jag(sq, 1.5, 4));
    expect(organic(sq, 1.2, 3)).toEqual(organic(sq, 1.2, 3));
    expect(organic(sq, 1.2, 3)).not.toEqual(organic(sq, 1.2, 4));
  });

  it("Catmull-Rom gives n samples per control point and passes through the controls", () => {
    const out = cr(sq, 6);
    expect(out).toHaveLength(sq.length * 6);
    expect(out[0]).toEqual([10, 10]);
    expect(out[6]).toEqual([60, 10]);
  });
});

describe("kit", () => {
  it("sky paints the ten day bands top to bottom", () => {
    const c = new Canvas();
    sky(c, 100);
    const first = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => c.at(0, Math.floor(i * 10 + 3)));
    expect(first).toEqual(SKY.map((s) => s.toUpperCase()));
  });

  it("arch and parch leave the opening filled and rim cells around it", () => {
    const c = new Canvas();
    arch(c, 20, 60, 8, 14, "#101010", "#202020");
    parch(c, 60, 60, 9, 20, "#303030", "#404040");
    expect(c.at(24, 58)).toBe("#101010");
    expect(c.at(19, 58)).toBe("#202020");
    expect(c.at(64, 58)).toBe("#303030");
    expect(c.at(59, 58)).toBe("#404040");
  });

  it("dome stands on its base row and block puts lit windows with the window colour", () => {
    const c = new Canvas();
    dome(c, 100, 80, 10, 12, ["#AAAAAA", "#888888", "#666666", "#444444"]);
    expect(c.at(100, 80)).not.toBe("#000000");
    expect(c.at(100, 100)).toBe("#000000");
    const d = new Canvas();
    block(d, 10, 40, 10, 60, ["#EEEEEE", "#CCCCCC", "#999999", "#222222"], new Rng(1), 0.5);
    expect(d.table).toContain(WIN);
  });
});

describe("guard", () => {
  it("darkens a pale landmark cell that touches the sky, once, and leaves far-from-sky cells alone", () => {
    const c = new Canvas();
    sky(c, 60);
    c.R(100, 48, 110, 59, "#A8D8E0"); // pale, close to the pale lower sky bands next to it
    c.R(0, 60, W - 1, H - 1, "#2F6F3F");
    const before = guardViolations(c);
    expect(before.length).toBeGreaterThan(0);
    const n = edgeGuard(c);
    expect(n).toBe(before.length);
    expect(c.at(105, 55)).toBe("#A8D8E0"); // not on the sky edge: unchanged
    expect(c.at(105, 48)).not.toBe("#A8D8E0"); // top edge touches the sky
  });

  it("names the looks in which a colour is too close to a sky colour", () => {
    expect(closeLooks("#0E6F80", "#0E6F80")).toContain("day");
    expect(closeLooks("#FFFFFF", "#0E6F80")).toEqual([]);
  });

  it("floaters: a piece not connected to the bottom row is reported, a grounded one is not", () => {
    const c = new Canvas();
    sky(c, H);
    c.R(100, 150, 120, H - 1, "#2F6F3F");
    c.R(200, 40, 210, 50, "#7F3F2F");
    const f = floaters(c);
    expect(f).toHaveLength(1);
    expect(f[0][1]).toEqual([200, 40, 210, 50]);
  });
});
