// London: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/london.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "london",
  seed: 7,
  tz: "Europe/London",
  focusX: 230,
  horizonY: 114,
  sun: [
    [28, 76],
    [120, 24],
    [300, 50],
  ],
  moon: [190, 28],
};

export default config;
