// Draw kit canvas: a 320 x 180 grid of palette ids and the five primitives the approved illustration programs use
// (point, rect, filled polygon, line, disc), plus the global y offset the programs use to make the sky taller.
// Ported from design/scenes/illustrations/source/illus.py (class C) and illus2.py (class CO). Pure, no DOM.
// Colours are "#RRGGBB" strings; each distinct colour gets an id the first time it is painted.

export const W = 320;
export const H = 180;
export const UNSET = 0xffff;

export type Pt = readonly [number, number];

/** Python's int(): truncate toward zero. */
export const ipy = (v: number): number => Math.trunc(v);

/** Python's round(): halves go to the even neighbour. */
export function rpy(v: number): number {
  const f = Math.floor(v);
  const d = v - f;
  if (d < 0.5) return f;
  if (d > 0.5) return f + 1;
  return f % 2 === 0 ? f : f + 1;
}

export class Canvas {
  readonly w = W;
  readonly h = H;
  /** Colour id per cell, UNSET where nothing was painted. */
  readonly cells = new Uint16Array(W * H).fill(UNSET);
  /** Colour id to "#RRGGBB". */
  readonly table: string[] = [];
  private readonly ids = new Map<string, number>();
  private readonly seen = new Map<string, number>();
  private dyNow = 0;

  /** Shift everything drawn from now on down by `dy` rows. The programs draw the sky first, then call go(dy), so the sky can be taller. */
  go(dy: number): void {
    this.dyNow = dy;
  }

  get dy(): number {
    return this.dyNow;
  }

  colour(c: string): number {
    // the programs paint with a few hundred distinct string literals thousands of times: look the literal up first
    let id = this.seen.get(c);
    if (id !== undefined) return id;
    const key = c.toUpperCase();
    id = this.ids.get(key);
    if (id === undefined) {
      id = this.table.length;
      this.table.push(key);
      this.ids.set(key, id);
    }
    this.seen.set(c, id);
    return id;
  }

  private put(x: number, y: number, id: number): void {
    if (x >= 0 && x < W && y >= 0 && y < H) this.cells[y * W + x] = id;
  }

  /** Paint one cell at absolute coordinates, ignoring the y offset (the programs that write into the picture directly). */
  raw(x: number, y: number, c: string): void {
    this.put(x, y, this.colour(c));
  }

  P(x: number, y: number, c: string): void {
    const yy = y + this.dyNow;
    if (x >= 0 && x < W && yy >= 0 && yy < H) this.cells[ipy(yy) * W + ipy(x)] = this.colour(c);
  }

  R(x0: number, y0: number, x1: number, y1: number, c: string): void {
    let a = ipy(x0);
    let b = ipy(x1);
    if (a > b) [a, b] = [b, a];
    let e = ipy(y0 + this.dyNow);
    let f = ipy(y1 + this.dyNow);
    if (e > f) [e, f] = [f, e];
    const id = this.colour(c);
    for (let y = Math.max(0, e); y <= Math.min(H - 1, f); y++) {
      for (let x = Math.max(0, a); x <= Math.min(W - 1, b); x++) this.cells[y * W + x] = id;
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string): void {
    this.bres(ipy(x0), ipy(y0 + this.dyNow), ipy(x1), ipy(y1 + this.dyNow), this.colour(c));
  }

  private bres(x0: number, y0: number, x1: number, y1: number, id: number): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (let n = 0; n < 4096; n++) {
      this.put(x, y, id);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  /** Filled polygon, edges included (scanline fill over an active edge list, plus the outline). */
  poly(pts: ReadonlyArray<Pt>, c: string): void {
    const n = pts.length;
    if (n === 0) return;
    const id = this.colour(c);
    const px = new Int32Array(n);
    const py = new Int32Array(n);
    let ymin = Infinity;
    let ymax = -Infinity;
    for (let i = 0; i < n; i++) {
      px[i] = ipy(pts[i][0]);
      py[i] = ipy(pts[i][1] + this.dyNow);
      if (py[i] < ymin) ymin = py[i];
      if (py[i] > ymax) ymax = py[i];
    }
    // non-horizontal edges, sorted by their top row
    const order: number[] = [];
    for (let i = 0; i < n; i++) if (py[i] !== py[(i + 1) % n]) order.push(i);
    const top = (i: number) => Math.min(py[i], py[(i + 1) % n]);
    order.sort((a, b) => top(a) - top(b));
    const active: number[] = [];
    const xs: number[] = [];
    let next = 0;
    for (let y = Math.max(0, ymin); y <= Math.min(H - 1, ymax); y++) {
      while (next < order.length && top(order[next]) <= y) active.push(order[next++]);
      xs.length = 0;
      for (let k = active.length - 1; k >= 0; k--) {
        const i = active[k];
        const ya = py[i];
        const yb = py[(i + 1) % n];
        const hi = Math.max(ya, yb);
        if (y >= hi) {
          active[k] = active[active.length - 1];
          active.pop();
          continue;
        }
        const xa = px[i];
        const xb = px[(i + 1) % n];
        xs.push(xa + ((y - ya) * (xb - xa)) / (yb - ya));
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const l = Math.round(xs[k]);
        const r = Math.round(xs[k + 1]);
        for (let x = Math.max(0, l); x <= Math.min(W - 1, r); x++) this.cells[y * W + x] = id;
      }
    }
    for (let i = 0; i < n; i++) this.bres(px[i], py[i], px[(i + 1) % n], py[(i + 1) % n], id);
  }

  /**
   * Filled disc of radius r (the ellipse of the box cx-r..cx+r). Pillow's ellipse is a little smaller than the full circle:
   * dx^2 + dy^2 <= r^2 + 0.8 r reproduces it exactly for r up to 9 (every disc the approved programs draw except a few large ones).
   */
  disc(cx: number, cy: number, r: number, c: string): void {
    const id = this.colour(c);
    const y0 = cy + this.dyNow;
    const lim = r * r + 0.8 * r;
    for (let y = Math.floor(y0 - r - 1); y <= Math.ceil(y0 + r + 1); y++) {
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const dx = x - cx;
        const dy = y - y0;
        if (dx * dx + dy * dy <= lim) this.put(x, y, id);
      }
    }
  }

  /** Filled ellipse inscribed in the box (x0, y0) to (x1, y1), like Pillow's ellipse; the box may have fractional edges. */
  ellipse(x0: number, y0: number, x1: number, y1: number, c: string): void {
    const id = this.colour(c);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2 + this.dyNow;
    const rx = (x1 - x0) / 2 + 0.4;
    const ry = (y1 - y0) / 2 + 0.4;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const u = (x - cx) / rx;
        const v = (y - cy) / ry;
        if (u * u + v * v <= 1) this.put(x, y, id);
      }
    }
  }

  /** Colour of a cell as "#RRGGBB", black where nothing was painted (the Python canvas starts black). */
  at(x: number, y: number): string {
    const id = this.cells[y * W + x];
    return id === UNSET ? "#000000" : this.table[id];
  }
}
