/**
 * The city scene as a share card picture: the drawn scene at the look the sun gives at the data time, scaled 4x with
 * nearest neighbour (1280 x 720, whole cells, so the pixels stay sharp), as a palette PNG data URI. Server only.
 */
import { loadDrawnScene } from "@/scenes/cities";
import { W, H } from "@/scenes/draw/canvas";
import { bakeDrawn, lookAtTime, renderDrawn } from "@/scenes/engine/drawn";
import { encodePng } from "@/scenes/engine/png";

export const SCENE_SCALE = 4;

export async function sceneSrc(slug: string, at: Date, lat: number, lon: number): Promise<string | null> {
  const scene = await loadDrawnScene(slug);
  if (!scene) return null;
  const cells = renderDrawn(bakeDrawn(scene), lookAtTime(scene.config, at, lat, lon), scene.config.moon);
  const w = W * SCENE_SCALE;
  const big = new Uint32Array(w * H * SCENE_SCALE);
  for (let y = 0; y < H * SCENE_SCALE; y++) {
    const row = Math.floor(y / SCENE_SCALE) * W;
    for (let x = 0; x < w; x++) big[y * w + x] = cells[row + Math.floor(x / SCENE_SCALE)];
  }
  return `data:image/png;base64,${encodePng(big, w, H * SCENE_SCALE).toString("base64")}`;
}
