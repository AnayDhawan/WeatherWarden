// Dubai: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/dubai.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "dubai",
  seed: 10,
  tz: "Asia/Dubai",
  focusX: 158,
  horizonY: 152,
  sun: [
    [28, 80],
    [60, 30],
    [290, 70],
  ],
  moon: [230, 30],
};

export default config;
