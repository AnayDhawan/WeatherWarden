// San Francisco: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/san-francisco.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "san-francisco",
  seed: 9,
  tz: "America/Los_Angeles",
  focusX: 150,
  horizonY: 153,
  sun: [
    [30, 92],
    [118, 34],
    [150, 76],
  ],
  moon: [170, 30],
};

export default config;
