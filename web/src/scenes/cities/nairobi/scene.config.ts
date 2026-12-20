// Nairobi: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/nairobi.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "nairobi",
  seed: 11,
  tz: "Africa/Nairobi",
  focusX: 150,
  horizonY: 120,
  sun: [
    [40, 96],
    [60, 30],
    [290, 100],
  ],
  moon: [230, 30],
};

export default config;
