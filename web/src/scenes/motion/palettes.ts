// Colour tables by look (night, dawn, day, dusk) shared by the live hero and the city motion layer.
import type { LookName } from "../../lib/sky/looks.ts";
import type { Rgb } from "./px.ts";

export type Table = Record<LookName, Rgb>;

export const CLOUD_LIGHT: Table = { night: [96, 112, 150], dawn: [255, 226, 206], day: [255, 255, 255], dusk: [255, 206, 182] };
export const CLOUD_BODY: Table = { night: [70, 84, 120], dawn: [246, 198, 186], day: [232, 241, 248], dusk: [240, 170, 158] };
export const CLOUD_SHADE: Table = { night: [48, 58, 92], dawn: [214, 150, 150], day: [196, 214, 230], dusk: [208, 130, 134] };
export const BIRD: Table = { night: [20, 24, 40], dawn: [72, 52, 72], day: [34, 46, 62], dusk: [74, 44, 64] };
/** Foam, spray and contrails. */
export const FOAM: Table = { night: [150, 176, 214], dawn: [255, 240, 226], day: [255, 255, 255], dusk: [255, 226, 200] };
/** Sparkle on water. */
export const GLINT: Table = { night: [196, 220, 255], dawn: [255, 236, 210], day: [255, 255, 255], dusk: [255, 214, 170] };
export const DUST: Table = { night: [120, 130, 150], dawn: [226, 196, 170], day: [236, 216, 180], dusk: [228, 178, 140] };
export const MIST: Table = { night: [108, 122, 152], dawn: [236, 220, 226], day: [248, 250, 252], dusk: [238, 204, 204] };
export const SMOG: Table = { night: [96, 92, 100], dawn: [196, 160, 140], day: [204, 178, 140], dusk: [196, 140, 112] };

export const SMOKE: Table = { night: [58, 64, 84], dawn: [120, 100, 112], day: [104, 110, 124], dusk: [120, 94, 100] };
