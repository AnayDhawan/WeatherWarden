// Rio de Janeiro: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration, not astronomy;
// the site derives where the sun really is from the clock (lib/sky). tz and seed equal config/cities/rio-de-janeiro.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "rio-de-janeiro",
  seed: 14,
  tz: "America/Sao_Paulo",
  focusX: 204,
  horizonY: 66,
  sun: [
    [40, 60],
    [100, 20],
    [300, 40],
  ],
  moon: [60, 24],
};

export default config;
