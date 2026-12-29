#!/usr/bin/env node
/**
 * Renders every drawn city scene to a small picture for the home page and the cities page: one day and one night PNG per city,
 * 320 x 180, one pixel per cell, in web/public/city-art/<slug>-day.png and <slug>-night.png. The scenes are drawn in code, so these
 * files are only a snapshot of them; src/scenes/engine/cityArt.test.ts fails when a scene changes and its pictures are out of date.
 *
 *   npm run city:art
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCENES = path.join(WEB, "src", "scenes");
const OUT = path.join(WEB, "public", "city-art");
const load = (p) => import(pathToFileURL(path.join(SCENES, p)).href);

const { DRAWN_SLUGS, loadDrawnScene } = await load("cities/index.ts");
const { bakeDrawn, renderDrawn, pureLook } = await load("engine/drawn.ts");
const { W, H } = await load("draw/canvas.ts");
const { encodePng } = await load("engine/png.ts");

fs.mkdirSync(OUT, { recursive: true });
let bytes = 0;
for (const slug of DRAWN_SLUGS) {
  const scene = await loadDrawnScene(slug);
  const baked = bakeDrawn(scene);
  for (const look of ["day", "night"]) {
    const cells = renderDrawn(baked, pureLook(scene.config, look), scene.config.moon);
    const png = encodePng(cells, W, H);
    fs.writeFileSync(path.join(OUT, `${slug}-${look}.png`), png);
    bytes += png.length;
  }
}
console.log(`city-art: ${DRAWN_SLUGS.length * 2} pictures, ${(bytes / 1024).toFixed(0)} kB, in public/city-art`);
