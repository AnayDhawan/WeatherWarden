// Build scene assets: node scripts/scenes/build.ts [slug ...] (all cities when none given).
// Legacy strip scenes (scene.config.ts + .pix): writes web/public/scenes/<slug>/{scene.json, poster-day.png, poster-night.png},
// validates the scene and fails if a city's assets exceed 40 kB gzip or a poster exceeds 8 kB.
// Drawn scenes (draw.ts): nothing is built or shipped (the program is the asset). Validates the palette cap and writes the review sheets into
// _shots/scenes/ (see drawn.ts).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { citySlugs, loadAssets, outDir } from "./lib.ts";
import { drawnSlugs, sheets } from "./drawn.ts";
import { encodePngIndexed } from "./png.ts";
import { artColourCount, validateAssets } from "../../web/src/scenes/engine/validate.ts";
import { renderOnce } from "../../web/src/scenes/state/renderOnce.ts";

const KB = 1024;
const given = process.argv.slice(2);
const drawn = given.length ? given.filter((s) => drawnSlugs().includes(s)) : drawnSlugs();
const slugs = (given.length ? given : citySlugs()).filter((s) => !drawn.includes(s));
let failed = false;
for (const slug of drawn) if (!(await sheets(slug))) failed = true;
for (const slug of slugs) {
  const assets = await loadAssets(slug);
  const problems = validateAssets(assets);
  if (assets.config.id !== slug) problems.push(`config.id "${assets.config.id}" does not match folder "${slug}"`);
  if (problems.length) {
    failed = true;
    console.error(`${slug}: FAIL\n  ${problems.join("\n  ")}`);
    continue;
  }
  const dir = outDir(slug);
  const json = JSON.stringify(assets);
  fs.writeFileSync(path.join(dir, "scene.json"), json);
  let total = zlib.gzipSync(json, { level: 9 }).length;
  const lines: string[] = [`art colours ${artColourCount(assets)}/32`, `scene.json ${(zlib.gzipSync(json).length / KB).toFixed(1)} kB gz`];
  for (const time of ["day", "night"] as const) {
    const { renderer } = renderOnce(assets, { state: "clear", time, seconds: 0.2 });
    const png = encodePngIndexed(renderer.w, renderer.h, renderer.out);
    fs.writeFileSync(path.join(dir, `poster-${time}.png`), png);
    total += png.length;
    lines.push(`poster-${time}.png ${(png.length / KB).toFixed(1)} kB`);
    if (png.length > 8 * KB) {
      failed = true;
      console.error(`${slug}: poster-${time}.png is ${png.length} bytes, over 8 kB`);
    }
  }
  // Only the visited theme's poster is fetched, so the per-city budget counts scene.json + one poster.
  const visited = total - Math.max(fs.statSync(path.join(dir, "poster-day.png")).size, fs.statSync(path.join(dir, "poster-night.png")).size) + 0;
  const ok = visited <= 40 * KB;
  if (!ok) failed = true;
  console.log(`${ok ? "ok  " : "FAIL"} ${slug}: ${lines.join(", ")}; fetched for one visit ${(visited / KB).toFixed(1)} kB / 40 kB`);
}
if (failed) process.exit(1);
