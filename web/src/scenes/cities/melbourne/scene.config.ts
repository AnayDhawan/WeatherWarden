// Melbourne: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/melbourne.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "melbourne",
  seed: 13,
  tz: "Australia/Melbourne",
  focusX: 170,
  horizonY: 166,
  sun: [
    [24, 40],
    [150, 18],
    [300, 48],
  ],
  moon: [80, 30],
};

export default config;
