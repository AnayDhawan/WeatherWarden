// Paris: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/paris.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "paris",
  seed: 8,
  tz: "Europe/Paris",
  focusX: 164,
  horizonY: 106,
  sun: [
    [26, 62],
    [250, 30],
    [296, 62],
  ],
  moon: [60, 34],
};

export default config;
