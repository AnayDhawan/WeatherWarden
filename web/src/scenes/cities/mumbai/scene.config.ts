// Mumbai: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/mumbai.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "mumbai",
  seed: 4,
  tz: "Asia/Kolkata",
  focusX: 166,
  horizonY: 124,
  sun: [
    [30, 112],
    [150, 20],
    [292, 108],
  ],
  moon: [236, 26],
};

export default config;
