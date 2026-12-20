// Delhi NCR: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/delhi-ncr.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "delhi-ncr",
  seed: 5,
  tz: "Asia/Kolkata",
  focusX: 160,
  horizonY: 132,
  sun: [
    [22, 80],
    [160, 12],
    [298, 80],
  ],
  moon: [36, 26],
};

export default config;
