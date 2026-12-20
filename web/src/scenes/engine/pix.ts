// .pix sprite format: "# comment" lines, "@ c = slotName" legend lines, then grid rows of equal width ('.' = transparent).
// "---" starts the next animation frame (up to 4, same size). Reserved slot names: leaf1..leaf3 (flora variants),
// win (lit or dark by seed), snow (snow-capped surface).
import type { Sprite } from "./types.ts";

export const MAX_FRAMES = 4;

export function parsePix(name: string, src: string): Sprite {
  const legend: Record<string, string> = {};
  const frames: string[][] = [[]];
  let lineNo = 0;
  for (const raw of src.split(/\r?\n/)) {
    lineNo++;
    const line = raw.replace(/\s+$/, "");
    if (line === "" || line.startsWith("#")) continue;
    if (line.startsWith("@")) {
      const m = /^@\s*(\S)\s*=\s*([A-Za-z0-9_]+)\s*$/.exec(line);
      if (!m) throw new Error(`${name}:${lineNo}: bad legend line "${line}"`);
      if (m[1] === ".") throw new Error(`${name}:${lineNo}: "." is transparent and cannot be remapped`);
      legend[m[1]] = m[2];
      continue;
    }
    if (line === "---") {
      frames.push([]);
      continue;
    }
    frames[frames.length - 1].push(line);
  }
  if (frames.length > MAX_FRAMES) throw new Error(`${name}: ${frames.length} frames, max ${MAX_FRAMES}`);
  const first = frames[0];
  if (first.length === 0) throw new Error(`${name}: no grid rows`);
  const w = first[0].length;
  const h = first.length;
  for (let f = 0; f < frames.length; f++) {
    if (frames[f].length !== h) throw new Error(`${name}: frame ${f} has ${frames[f].length} rows, expected ${h}`);
    for (let y = 0; y < h; y++) {
      const row = frames[f][y];
      if (row.length !== w) throw new Error(`${name}: frame ${f} row ${y} is ${row.length} wide, expected ${w}`);
      for (const ch of row) {
        if (ch !== "." && !(ch in legend)) throw new Error(`${name}: frame ${f} row ${y} uses "${ch}" which is not in the legend`);
      }
    }
  }
  return { w, h, legend, frames };
}
