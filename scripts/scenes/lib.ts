// Shared loader for the scene scripts. Run with Node 24 (type stripping): node scripts/scenes/<name>.ts <slug>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parsePix } from "../../web/src/scenes/engine/pix.ts";
import type { SceneAssets, SceneConfig, Sprite } from "../../web/src/scenes/engine/types.ts";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const WEB = path.join(ROOT, "web");
export const CITIES_DIR = path.join(WEB, "src", "scenes", "cities");

/** Cities with a legacy 320 x 72 strip scene (scene.config.ts + .pix sprites). Drawn cities have a draw.ts and are handled by drawn.ts. */
export function citySlugs(): string[] {
  return fs
    .readdirSync(CITIES_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(CITIES_DIR, e.name, "scene.config.ts")) && !fs.existsSync(path.join(CITIES_DIR, e.name, "draw.ts")))
    .map((e) => e.name)
    .sort();
}

export async function loadAssets(slug: string): Promise<SceneAssets> {
  const dir = path.join(CITIES_DIR, slug);
  const mod = await import(pathToFileURL(path.join(dir, "scene.config.ts")).href);
  const config = mod.default as SceneConfig;
  const sprites: Record<string, Sprite> = {};
  const sdir = path.join(dir, "sprites");
  if (fs.existsSync(sdir)) {
    for (const f of fs.readdirSync(sdir).filter((x) => x.endsWith(".pix")).sort()) {
      const name = f.replace(/\.pix$/, "");
      sprites[name] = parsePix(`${slug}/${f}`, fs.readFileSync(path.join(sdir, f), "utf8"));
    }
  }
  return { config, sprites };
}

export function outDir(slug: string): string {
  const d = path.join(WEB, "public", "scenes", slug);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function artDir(): string {
  const d = path.join(ROOT, "_shots", "scenes");
  fs.mkdirSync(d, { recursive: true });
  return d;
}
