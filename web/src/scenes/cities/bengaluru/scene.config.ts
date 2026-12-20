// Bengaluru: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/bengaluru.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "bengaluru",
  seed: 6,
  tz: "Asia/Kolkata",
  focusX: 160,
  horizonY: 128,
  sun: [
    [24, 50],
    [170, 20],
    [298, 52],
  ],
  moon: [60, 30],
};

export default config;
