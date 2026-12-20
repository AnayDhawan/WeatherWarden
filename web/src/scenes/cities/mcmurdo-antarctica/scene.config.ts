// McMurdo Station, Antarctica: config for the drawn scene (draw.ts). Sun and moon cells are drawing data from the approved illustration,
// not astronomy: the sun on screen follows the real altitude (lib/sky), so at the pole it can stay up or down all day.
// tz and seed equal config/cities/mcmurdo-antarctica.yaml.
import type { DrawnConfig } from "../../engine/drawn.ts";

const config: DrawnConfig = {
  id: "mcmurdo-antarctica",
  seed: 16,
  tz: "Antarctica/McMurdo",
  focusX: 150,
  horizonY: 100,
  sun: [
    [30, 80],
    [120, 20],
    [176, 46],
  ],
  moon: [110, 30],
};

export default config;
