// Shared data-layer types. Changing the CitySnapshot contract means updating BUILD_PLAN 4.2 and BUILD_STATUS. Time is UTC ISO 8601.

/** What the scene and the weather text both show, derived once in the data layer. */
export type SceneCondition = {
  sky: "clear" | "partly" | "cloudy" | "overcast";
  /** "sleet" covers freezing drizzle and freezing rain. */
  precip: "none" | "rain" | "snow" | "sleet";
  /** 0 = none, 1 = light, 2 = moderate, 3 = heavy. Always 0 when precip is "none". */
  intensity: 0 | 1 | 2 | 3;
  fog: boolean;
  /** Thunderstorm. */
  storm: boolean;
  /** Data-quality notes, e.g. "unknown-code", "impossible-weather-downgraded". */
  flags: string[];
};

export type Basis = "observed" | "modelled";

export type CitySnapshot = {
  schema: 1;
  /** City slug, e.g. "new-york-city". */
  city: string;
  /** Time the newest data in this snapshot describes (UTC ISO). */
  asOf: string;
  /** Time this snapshot was built (UTC ISO). */
  generatedAt: string;
  /** IANA time zone of the city. */
  tz: string;
  now: {
    tempC: number;
    feelsC?: number;
    rhPct?: number;
    windKmh: number;
    gustKmh?: number;
    windDirDeg: number;
    precipMmH?: number;
    /** WMO weather interpretation code. */
    code: number;
    isDay: boolean;
    /** UTC ISO. */
    sunrise: string;
    /** UTC ISO. */
    sunset: string;
    condition: SceneCondition;
    temp: {
      /** Number of independent sources/stations behind tempC. */
      n: number;
      /** Highest minus lowest contributing value, degrees C. */
      spreadC: number;
      /** Age of the newest contributing observation, minutes. */
      ageMin: number;
      /** Method id, e.g. "obs-median/1", "model-fill/best_match". */
      method: string;
      flags: string[];
      /** Distance from the city reference point to the nearest station behind tempC, km. Absent when tempC is modelled. */
      nearestStationKm?: number;
    };
    /** Whether each headline value is a station reading or a model value. */
    basis?: { temp: Basis; wind: Basis; rh?: Basis };
  };
  hourly: Array<{
    /** UTC ISO, start of the hour. */
    t: string;
    tempC: number;
    code: number;
    precipProb?: number;
    windKmh: number;
    /** 80 % band from the harness. */
    tempLo?: number;
    tempHi?: number;
  }>;
  daily: Array<{
    /** City-local date, YYYY-MM-DD. */
    date: string;
    hiC: number;
    loC: number;
    code: number;
  }>;
  aq: {
    /** Raw concentrations, all in ug/m3 (gases converted per the agency's reference conditions). */
    pm25?: number;
    pm10?: number;
    o3?: number;
    no2?: number;
    so2?: number;
    /** CO in mg/m3. */
    co?: number;
    stationsUsed: number;
    nearestStationKm?: number;
    ageMin: number;
    kind: "observed" | "modelled" | "none";
    usAqi?: { value: number; band: string; pollutant: string; method: string };
    local?: { scale: string; value: number; band: string; method: string };
  };
  wbgt?: { sunC: number; shadeC: number; band: string; method: string; kind: "estimated" | "observed" };
  /** UV index (unitless). */
  uv?: number;
  provenance: Provenance[];
  accuracy?: { ref: string };
};

export type Provenance = {
  /** Source id from the source registry. */
  id: string;
  /** What the source contributed, e.g. "temp-obs", "temp-model", "aq-obs", "aq-model". */
  role: string;
  license: string;
  attribution: string;
  /** UTC ISO. */
  fetchedAt: string;
  ok: boolean;
  /** Free-form note: stale age, circuit open, lapse-rate adjustment applied, etc. */
  note?: string;
};

/** How a source stamps its values. Misreading this is the most common silent accuracy bug. */
export type TimestampSemantics = "instant" | "hour-ending" | "hour-beginning" | "backward-avg-1h" | "backward-avg-24h";

export type Variable =
  | "temp_c"
  | "rh_pct"
  | "wind_kmh"
  | "gust_kmh"
  | "wind_dir_deg"
  | "precip_mm_h"
  | "pressure_hpa"
  | "pm25_ugm3"
  | "pm10_ugm3"
  | "o3_ugm3"
  | "no2_ugm3"
  | "so2_ugm3"
  | "co_mgm3"
  | "wbgt_c"
  | "weather_code"
  // Model and forecast inputs used by fusion, WBGT and the scene.
  | "dewpoint_c"
  | "feels_like_c"
  | "cloud_cover_pct"
  | "shortwave_wm2"
  | "is_day"
  | "uv_index";

/** One normalised record from any adapter. Values already converted to the unit in `variable`. */
export type Observation = {
  variable: Variable;
  value: number;
  /** UTC ISO instant the value is valid for, after applying the source's timestamp semantics. */
  validAt: string;
  /** Averaging window in minutes the value represents (0 = instantaneous). */
  windowMin: number;
  /** Source id from the registry. */
  source: string;
  stationId: string;
  stationName?: string;
  lat: number;
  lon: number;
  /** Station elevation in metres, if the source says. */
  elevM?: number;
  /** Quality flags set by the adapter or QC. QC never drops silently: it sets a flag. */
  flags: string[];
};

export type SourceLicense = {
  license: string;
  attribution: string;
  commercialUse: boolean | "unclear";
  redistribution: boolean | "unclear";
};

export type SourceMeta = SourceLicense & {
  id: string;
  name: string;
  /** What it gives, in a few words. */
  provides: Variable[];
  kind: "observation" | "model" | "forecast";
  auth: "none" | "key" | "user-agent";
  /** Env var names only, never values. */
  envVars: string[];
  timestamp: TimestampSemantics;
  /** Typical update cadence in minutes. */
  cadenceMin: number;
  /** Data older than this is dropped from fusion and noted in provenance. */
  staleAfterMin: number;
  /** Documented rate limit, human readable. */
  rateLimit: string;
  /** Source URL for the licence/terms, and the date CC checked it (YYYY-MM-DD). */
  termsUrl: string;
  checkedOn: string;
  /** Optional (A-adapters, P1). "active" when omitted. "blocked" sources never get an adapter. */
  status?: "active" | "planned" | "blocked";
  /** Per-variable override where one source stamps variables differently (e.g. Open-Meteo precip is backward-averaged). */
  variableSemantics?: Partial<Record<Variable, TimestampSemantics>>;
  /** Caveats: precision, known quirks, what is unverified. */
  notes?: string;
};

export type FetchContext = {
  /** Injected so tests need no network. In CI this is the fixture replayer. */
  fetch: typeof fetch;
  now: () => Date;
  env: Readonly<Record<string, string | undefined>>;
};

export type CityQuery = {
  slug: string;
  lat: number;
  lon: number;
  elevM: number;
  tz: string;
  /** Station search radius in km. */
  radiusKm: number;
};

export type AdapterResult = {
  source: string;
  fetchedAt: string;
  ok: boolean;
  observations: Observation[];
  error?: string;
  /** Optional (A-adapters, P1): things that are not point values. */
  extras?: {
    /** Daily sun times, UTC ISO, keyed by city-local date. */
    sun?: Array<{ date: string; sunrise: string; sunset: string }>;
    /** Request URLs actually fetched (no secrets: keys are headers or redacted). */
    requestUrls?: string[];
    /** Rate-limit cost the source reported or we computed. */
    cost?: number;
    /** Grid or station elevation the source used, metres. */
    modelElevationM?: number;
    /** Free-form notes for provenance: stations skipped, licences filtered, etc. */
    notes?: string[];
  };
};

/** Every source adapter implements this. Adapters never throw: they return ok:false with an error. */
export interface SourceAdapter {
  readonly meta: SourceMeta;
  fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult>;
}
