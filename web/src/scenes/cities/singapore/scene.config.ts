// Singapore: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/singapore.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "singapore",
  seed: 1,
  tz: "Asia/Singapore",
  focusX: 150,
  horizonY: 108,
  sun: [
    [150, 80],
    [130, 22],
    [292, 44],
  ],
  moon: [180, 36],
};

export default config;
