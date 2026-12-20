// Edge guard and floater audit. Port of design/scenes/illustrations/source/guard.py.
// edgeGuard darkens landmark cells that touch the sky and sit too close to the sky colour in any of the four looks.
// floaters finds drawn pieces that do not connect to the bottom of the picture. Both are also tests.
import { FACE, GLOW, LOOKS, parseHex, SEE, SEE_BAND, SKY, SKY_TOD, TINT, WIN, type LookName } from "../../lib/sky/looks.ts";
import { type Canvas, H, UNSET, W } from "./canvas.ts";

const SKYSET = new Set<string>([...SKY.map((s) => s.toUpperCase()), SEE.toUpperCase()]);
const SPECIAL = new Set<string>([WIN, FACE, GLOW, SEE].map((s) => s.toUpperCase()));

export const GUARD_THRESHOLD = 58;
export const GUARD_DARKEN = 0.4;

/** The sky colour a neighbouring sky cell shows in a look. */
function skyIn(hex: string, look: LookName): [number, number, number] {
  const i = (SKY as readonly string[]).indexOf(hex);
  return parseHex(SKY_TOD[look][i >= 0 ? i : SEE_BAND]);
}

function tinted(rgb: readonly [number, number, number], look: LookName): [number, number, number] {
  const t = TINT[look];
  return [0, 1, 2].map((k) => Math.max(0, Math.min(255, Math.trunc(rgb[k] * t[k])))) as [number, number, number];
}

const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The looks in which a landmark colour next to this sky colour is too close to it. */
export function closeLooks(landmark: string, sky: string, thr = GUARD_THRESHOLD): LookName[] {
  const p = parseHex(landmark);
  return LOOKS.filter((look) => dist(tinted(p, look), skyIn(sky, look)) < thr);
}

/** True when a landmark colour next to this sky colour is too close to it in some look. */
export function tooClose(landmark: string, sky: string, thr = GUARD_THRESHOLD): boolean {
  return closeLooks(landmark, sky, thr).length > 0;
}

const isSkyCell = (c: Canvas, i: number): boolean => c.cells[i] !== UNSET && SKYSET.has(c.table[c.cells[i]]);

/** Cells (landmark next to sky) that fail the guard. Used by the guard itself and by the tests. */
export function guardViolations(c: Canvas, thr = GUARD_THRESHOLD): number[] {
  const n = c.table.length;
  // per colour: 1 sky (including see-through), 2 special, 0 an ordinary landmark colour; index n is the unpainted black
  const kind = new Uint8Array(n + 1);
  for (let id = 0; id < n; id++) kind[id] = SKYSET.has(c.table[id]) ? 1 : SPECIAL.has(c.table[id]) ? 2 : 0;
  const hexOf = (id: number) => (id === n ? "#000000" : c.table[id]);
  const memo = new Uint8Array((n + 1) * n); // 0 unknown, 1 fine, 2 too close
  const bad: number[] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const id = c.cells[i] === UNSET ? n : c.cells[i];
      if (kind[id] !== 0) continue;
      for (let k = 0; k < 4; k++) {
        const xx = k === 0 ? x + 1 : k === 1 ? x - 1 : x;
        const yy = k === 2 ? y + 1 : k === 3 ? y - 1 : y;
        if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
        const q = c.cells[yy * W + xx];
        if (q === UNSET || kind[q] !== 1) continue;
        let v = memo[id * n + q];
        if (v === 0) {
          v = tooClose(hexOf(id), c.table[q], thr) ? 2 : 1;
          memo[id * n + q] = v;
        }
        if (v === 2) {
          bad.push(i);
          break;
        }
      }
    }
  }
  return bad;
}

/** Darken landmark cells that fail the guard (one pass, reading the original picture). Returns how many. */
export function edgeGuard(c: Canvas, thr = GUARD_THRESHOLD, dark = GUARD_DARKEN): number {
  const bad = guardViolations(c, thr);
  const next = new Map<number, number>();
  for (const i of bad) {
    const id = c.cells[i];
    const hex = id === UNSET ? "#000000" : c.table[id];
    let to = next.get(id);
    if (to === undefined) {
      const [r, g, b] = parseHex(hex);
      to = c.colour(`#${[r, g, b].map((v) => Math.trunc(v * dark).toString(16).padStart(2, "0")).join("")}`);
      next.set(id, to);
    }
    // collected first and applied after, so the pass reads the original picture
    c.cells[i] = to;
  }
  return bad.length;
}

/** Drawn pieces not connected (8-way) to the bottom row. Returns [area, bbox] for pieces of 1 to maxArea cells. */
export function floaters(c: Canvas, maxArea = 900): Array<[number, [number, number, number, number]]> {
  const sky = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) sky[i] = isSkyCell(c, i) ? 1 : 0;
  const seen = new Uint8Array(W * H);
  const stack: number[] = [];
  for (let x = 0; x < W; x++) {
    const i = (H - 1) * W + x;
    if (!sky[i]) {
      seen[i] = 1;
      stack.push(i);
    }
  }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % W;
    const y = (i - x) / W;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
        const j = yy * W + xx;
        if (!seen[j] && !sky[j]) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
  }
  const out: Array<[number, [number, number, number, number]]> = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (seen[i] || sky[i]) continue;
      const comp = [i];
      seen[i] = 1;
      let x0 = x;
      let x1 = x;
      let y0 = y;
      let y1 = y;
      for (let k = 0; k < comp.length; k++) {
        const cx = comp[k] % W;
        const cy = (comp[k] - cx) / W;
        x0 = Math.min(x0, cx);
        x1 = Math.max(x1, cx);
        y0 = Math.min(y0, cy);
        y1 = Math.max(y1, cy);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = cx + dx;
            const yy = cy + dy;
            if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
            const j = yy * W + xx;
            if (!seen[j] && !sky[j]) {
              seen[j] = 1;
              comp.push(j);
            }
          }
        }
      }
      if (comp.length >= 1 && comp.length <= maxArea) out.push([comp.length, [x0, y0, x1, y1]]);
    }
  }
  return out;
}
