// Sydney: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/sydney.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "sydney",
  seed: 12,
  tz: "Australia/Sydney",
  focusX: 130,
  horizonY: 140,
  sun: [
    [26, 70],
    [236, 22],
    [298, 62],
  ],
  moon: [60, 30],
};

export default config;
