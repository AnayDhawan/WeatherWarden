/** Scene engine types: plain data, so the same code runs in the browser, in tests and in the Node scripts under scripts/scenes/. */

/** One cell = 6 CSS px (brand/backgrounds/README.md). */
export const CELL_PX = 6;
export const DEFAULT_W = 320;
export const DEFAULT_H = 72;

export type Hex = string;
/** [day, night]. Night is derived from the day colour when omitted. */
export type PaletteEntry = [Hex, Hex?];

export type FloraVariant = "leafy" | "turning" | "bare" | "blossom" | "dry" | "lush";
export const FLORA_VARIANTS: readonly FloraVariant[] = ["leafy", "turning", "bare", "blossom", "dry", "lush"];

export type SeasonLook = {
  id: string;
  /** Local date MM-DD, inclusive. May wrap New Year (from > to). */
  from: string;
  to: string;
  /** Palette recolour: slot -> [target colour, amount 0..1]. */
  slots?: Record<string, [Hex, number]>;
  flora: FloraVariant;
  water?: { waveAmp: number };
  /** Ambient ids shown in this season (counts toward the 4-ambient cap). */
  ambient?: string[];
};

export type TerrainKind = "coast" | "flat" | "hills" | "desert" | "river" | "islands";

export type LandmarkRef = {
  sprite: string;
  /** Left cell of the sprite. */
  x: number;
  /** Base (bottom) row. Defaults to the ground row. */
  y?: number;
  /** 0 far, 1 mid, 2 near. Fog fades far first. */
  layer: 0 | 1 | 2;
  litAtNight?: boolean;
};

export type FloraRef = {
  sprite: string;
  count: number;
  x0?: number;
  x1?: number;
  /** Row range for the base of the instances. */
  y0?: number;
  y1?: number;
  sway?: boolean;
  flip?: boolean;
};

export type AmbientRef = {
  id: string;
  sprite: string;
  /** Row of the sprite top. */
  y: number;
  /** Cells per second; sign = direction. */
  speed: number;
  /** Frame advance in ms (sprite has up to 4 frames). */
  frameMs?: number;
  /** Vertical bob amplitude in cells. */
  bob?: number;
  /** Column range the sprite travels in (default: the whole width). It enters and leaves at the edges. */
  x0?: number;
  x1?: number;
};

export type SceneConfig = {
  id: string;
  seed: number;
  tz: string;
  /** Cell column the mobile crop centres on. */
  focusX: number;
  horizonY: number;
  /** Sun and moon centre. Default: 82% across, row 12. */
  orb?: { x: number; y: number };
  width?: number;
  height?: number;
  palette: Record<string, PaletteEntry>;
  /** Weather tints: [colour, strength 0..1 at full effect]. */
  tint: Partial<Record<"rain" | "snow" | "fog" | "smoke" | "heat" | "storm" | "overcast", [Hex, number]>>;
  terrain: {
    kind: TerrainKind;
    /** Far terrain amplitude in cells, noise period in cells. */
    amp: number;
    period: number;
    /** Row where the mid ground starts. */
    groundY: number;
    /** Water body: columns [x0,x1) from row y down to the ground (or the bottom if bottom:true). */
    water?: { x0: number; x1: number; y: number; bottom?: boolean };
    /** Full-width ground bands painted over the ground: [y0, y1, palette slot]. */
    bands?: Array<[number, number, string]>;
  };
  skyline?: {
    x0: number;
    x1: number;
    /** Share of the span covered by filler buildings, 0..1. */
    density: number;
    minW: number;
    maxW: number;
    minH: number;
    maxH: number;
    /** Base row of the filler (defaults to groundY). */
    baseY?: number;
    layer: 0 | 1 | 2;
    /** Taller buildings around a column: height += boost * exp(-((x - cx) / w)^2), clamped to the filler limit. */
    bias?: { cx: number; w: number; boost: number };
    /** Palette slots for shade, mid, light of the filler. */
    tones: [string, string, string];
  };
  landmarks: LandmarkRef[];
  flora: FloraRef[];
  ambient: AmbientRef[];
  weatherBias: {
    rainStyle: "monsoon" | "shower" | "drizzle";
    snowLive: boolean;
    /** Dust instead of leaves when windy. */
    dust: boolean;
    fogBase: number;
  };
  seasons: SeasonLook[];
  expectedHaze?: { from: string; to: string };
  wind: { breeze: number; windy: number; gale: number };
};

export type Sprite = {
  w: number;
  h: number;
  /** char -> palette slot name. */
  legend: Record<string, string>;
  /** Up to 4 frames, each h rows of w chars. '.' is transparent. */
  frames: string[][];
};

export type SceneAssets = {
  config: SceneConfig;
  sprites: Record<string, Sprite>;
};

export type Tier = "lite" | "standard";

/** Mutable effect parameters the renderer reads each frame. Owned by the state machine. */
export type Fx = {
  /** 0..1 share of cloud sprites shown. */
  cov: number;
  /** 0..1 grey blanket over the sky. */
  blanket: number;
  /** Rain level 0..3 (float while transitioning). */
  rain: number;
  /** Snow level 0..3. */
  snow: number;
  /** Share of precip that is sleet (rain particles that are pale, plus some flakes). */
  sleet: number;
  fog: number;
  storm: number;
  smog: number;
  heat: number;
  windKmh: number;
  windDirDeg: number;
  /** Wind band index 0 calm, 1 breeze, 2 windy, 3 gale. */
  windBand: number;
  /** 0..1 snow cap on roofs and trees. */
  snowCover: number;
};

export function newFx(): Fx {
  return { cov: 0.2, blanket: 0, rain: 0, snow: 0, sleet: 0, fog: 0, storm: 0, smog: 0, heat: 0, windKmh: 0, windDirDeg: 270, windBand: 0, snowCover: 0 };
}

/** Per-frame inputs besides Fx. */
export type FrameInput = {
  /** 0 = night, 1 = day (smoothed over +-30 min at twilight). */
  tod: number;
  /** Season weights, one per config.seasons entry, summing to 1. */
  seasonW: ArrayLike<number>;
  /** Milliseconds on any monotonic clock. Frozen in tests. */
  timeMs: number;
};
