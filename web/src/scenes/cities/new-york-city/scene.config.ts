// New York City: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/new-york-city.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "new-york-city",
  seed: 3,
  tz: "America/New_York",
  focusX: 163,
  horizonY: 86,
  sun: [
    [24, 66],
    [258, 20],
    [296, 62],
  ],
  moon: [60, 26],
};

export default config;
