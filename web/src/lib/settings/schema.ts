// Device settings: the fields, their allowed values, the defaults and the schema version (BUILD_PLAN P8-05).
// Plain data only, so a desktop app can share this file.

export const SETTINGS_VERSION = 1;

/** "city" follows each city's own default from config (P2-09). */
export type Units = "city" | "metric" | "imperial";
export type AqiStandard = "us" | "local";
export type Animations = "auto" | "on" | "off";
export type Language = "en";

export type Settings = {
  units: Units;
  aqiStandard: AqiStandard;
  /** "blend" or one source id from the registry. */
  aqiSource: string;
  animations: Animations;
  language: Language;
};

export const UNITS: readonly Units[] = ["city", "metric", "imperial"];
export const AQI_STANDARDS: readonly AqiStandard[] = ["us", "local"];
export const ANIMATIONS: readonly Animations[] = ["auto", "on", "off"];
export const LANGUAGES: readonly Language[] = ["en"];

export const DEFAULT_SETTINGS: Settings = {
  units: "city",
  aqiStandard: "us",
  aqiSource: "blend",
  animations: "auto",
  language: "en",
};

const SOURCE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function pick<T extends string>(allowed: readonly T[], v: unknown, fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

/** Keep every valid field, replace every invalid or missing one with its default. */
export function cleanSettings(raw: unknown): Settings {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_SETTINGS;
  return {
    units: pick(UNITS, r.units, d.units),
    aqiStandard: pick(AQI_STANDARDS, r.aqiStandard, d.aqiStandard),
    aqiSource: typeof r.aqiSource === "string" && (r.aqiSource === "blend" || SOURCE_ID.test(r.aqiSource)) ? r.aqiSource : d.aqiSource,
    animations: pick(ANIMATIONS, r.animations, d.animations),
    language: pick(LANGUAGES, r.language, d.language),
  };
}

/** One step per old version: MIGRATIONS[n] turns version n data into version n + 1 data. */
export const MIGRATIONS: Record<number, (old: Record<string, unknown>) => Record<string, unknown>> = {
  // Version 0 is the flat object with no version field; its fields already match version 1.
  0: (old) => old,
};

/** Read whatever was stored (any version) into current settings. Unknown or broken data gives the defaults. */
export function migrate(stored: unknown): Settings {
  if (!stored || typeof stored !== "object") return { ...DEFAULT_SETTINGS };
  const s = stored as Record<string, unknown>;
  let version = typeof s.version === "number" ? s.version : 0;
  let data: Record<string, unknown> = version === 0 ? s : s.settings && typeof s.settings === "object" ? (s.settings as Record<string, unknown>) : {};
  if (version > SETTINGS_VERSION) return { ...DEFAULT_SETTINGS };
  while (version < SETTINGS_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) return { ...DEFAULT_SETTINGS };
    data = step(data);
    version++;
  }
  return cleanSettings(data);
}

/** The stored and exported form. */
export function serialize(s: Settings): string {
  return JSON.stringify({ version: SETTINGS_VERSION, settings: s }, null, 2);
}
