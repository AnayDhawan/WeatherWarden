// Berlin: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/berlin.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "berlin",
  seed: 2,
  tz: "Europe/Berlin",
  focusX: 156,
  horizonY: 144,
  sun: [
    [20, 100],
    [250, 24],
    [296, 96],
  ],
  moon: [60, 22],
};

export default config;
