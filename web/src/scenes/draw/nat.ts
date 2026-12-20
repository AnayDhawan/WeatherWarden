// Organic-edge helpers: natural shorelines, lawn edges and blobs. Port of design/scenes/illustrations/source/nat.py.
import { Canvas, rpy, type Pt, UNSET, W } from "./canvas.ts";
import { Rng } from "./rng.ts";

/** Subdivide a closed polygon and jitter each point. */
export function jag(pts: ReadonlyArray<Pt>, amp: number, seed: number, step = 6): Pt[] {
  const r = new Rng(seed);
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.trunc(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([x0 + (x1 - x0) * t + r.uniform(-amp, amp), y0 + (y1 - y0) * t + r.uniform(-amp * 0.6, amp * 0.6)]);
    }
  }
  return out;
}

/** Closed Catmull-Rom through the points, n samples per segment. */
export function cr(pts: ReadonlyArray<Pt>, n = 6): Pt[] {
  const out: Pt[] = [];
  const m = pts.length;
  for (let i = 0; i < m; i++) {
    const p0 = pts[(i - 1 + m) % m];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % m];
    const p3 = pts[(i + 2) % m];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (j: 0 | 1) =>
        0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}

/** Closed control polygon to an irregular smooth outline. */
export function organic(pts: ReadonlyArray<Pt>, amp = 1.2, seed = 1, step = 5, n = 4): Pt[] {
  return cr(jag(pts, amp, seed, step), n);
}

export function blob(c: Canvas, pts: ReadonlyArray<Pt>, col: string, amp = 1.2, seed = 1, step = 5, n = 4): void {
  c.poly(organic(pts, amp, seed, step, n), col);
}

/** Mirror a point list about the vertical line x = cx. */
export function mirror(pts: ReadonlyArray<Pt>, cx: number): Pt[] {
  return pts.map(([x, y]) => [2 * cx - x, y] as Pt);
}

/**
 * A polygon as a hit test on picture coordinates (no y offset). The points are rounded like Python's round (nat.py), or truncated
 * like int() when `trunc` is set (the local pmask in illus7.py).
 */
export function pmask(pts: ReadonlyArray<Pt>, trunc = false): (x: number, y: number) => boolean {
  const mk = new Canvas();
  mk.poly(pts.map(([a, b]) => (trunc ? [Math.trunc(a), Math.trunc(b)] : [rpy(a), rpy(b)]) as Pt), "#FFFFFF");
  return (x, y) => x >= 0 && x < W && y >= 0 && y < mk.h && mk.cells[y * W + x] !== UNSET;
}
