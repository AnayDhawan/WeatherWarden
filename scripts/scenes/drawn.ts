// Drawn scenes: node scripts/scenes/drawn.ts <slug ...>
// Bakes the city's draw program and writes, into _shots/scenes/ (dev only, never shipped):
//   <slug>-night.png, -dawn.png, -day.png, -dusk.png  (4x nearest neighbour, 1280 x 720)
//   <slug>-vs-ref.png                                   (the approved illustration left, the rebuild right, same look: day)
// Checks the palette cap and prints bake time and colour count. Exit 1 on a problem.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { artDir, CITIES_DIR, ROOT } from "./lib.ts";
import { decodePng } from "./pngread.ts";
import { encodePng, upscale } from "./png.ts";
import { bakeDrawn, pureLook, renderDrawn, type DrawnScene } from "../../web/src/scenes/engine/drawn.ts";
import { validateDrawn } from "../../web/src/scenes/engine/validate.ts";

export function drawnSlugs(): string[] {
  return fs
    .readdirSync(CITIES_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(CITIES_DIR, e.name, "draw.ts")))
    .map((e) => e.name)
    .sort();
}

export async function loadDrawn(slug: string): Promise<DrawnScene> {
  const dir = path.join(CITIES_DIR, slug);
  const draw = (await import(pathToFileURL(path.join(dir, "draw.ts")).href)).draw;
  const config = (await import(pathToFileURL(path.join(dir, "scene.config.ts")).href)).default;
  return { config, draw };
}

function referencePng(slug: string): string | null {
  const root = path.join(ROOT, "design", "scenes", "illustrations");
  for (const d of fs.readdirSync(root, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === "source") continue;
    const f = path.join(root, d.name, `${slug}.png`);
    if (fs.existsSync(f)) return f;
  }
  return null;
}

export async function sheets(slug: string): Promise<boolean> {
  const scene = await loadDrawn(slug);
  const t0 = performance.now();
  const baked = bakeDrawn(scene);
  const bakeMs = performance.now() - t0;
  const problems = validateDrawn(scene.config, baked);
  const dir = artDir();
  const out = new Uint32Array(baked.w * baked.h);
  let day: ReturnType<typeof upscale> | null = null;
  for (const look of ["night", "dawn", "day", "dusk"] as const) {
    renderDrawn(baked, pureLook(scene.config, look), scene.config.moon, out);
    const big = upscale(out, baked.w, baked.h, 4);
    fs.writeFileSync(path.join(dir, `${slug}-${look}.png`), encodePng(big.w, big.h, big.px));
    if (look === "day") day = big;
  }
  const ref = referencePng(slug);
  if (ref && day) {
    const r = decodePng(fs.readFileSync(ref));
    const w = r.w + day.w + 8;
    const px = new Uint32Array(w * Math.max(r.h, day.h)).fill(((255 << 24) | (39 << 16) | (24 << 8) | 17) >>> 0);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) px[y * w + x] = r.px[y * r.w + x];
    for (let y = 0; y < day.h; y++) for (let x = 0; x < day.w; x++) px[y * w + r.w + 8 + x] = day.px[y * day.w + x];
    fs.writeFileSync(path.join(dir, `${slug}-vs-ref.png`), encodePng(w, Math.max(r.h, day.h), px));
  }
  console.log(`${problems.length ? "FAIL" : "ok  "} ${slug}: ${baked.colours.length} colours (cap 128), bake ${bakeMs.toFixed(1)} ms, edge guard darkened ${baked.guarded} cells, ${baked.stars.length / 3} stars${problems.length ? "\n  " + problems.join("\n  ") : ""}`);
  return problems.length === 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const slugs = process.argv.slice(2).length ? process.argv.slice(2) : drawnSlugs();
  let ok = true;
  for (const s of slugs) ok = (await sheets(s)) && ok;
  if (!ok) process.exit(1);
}
