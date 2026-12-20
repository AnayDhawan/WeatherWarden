// Stockholm: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/stockholm.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "stockholm",
  seed: 15,
  tz: "Europe/Stockholm",
  focusX: 160,
  horizonY: 142,
  sun: [
    [26, 66],
    [172, 24],
    [296, 76],
  ],
  moon: [236, 34],
};

export default config;
