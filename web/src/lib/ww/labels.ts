// Plain words for the codes the data carries (source roles, flags, notes, reasons), so a visitor never reads "baseline-model-unavailable".
// A code that is not in the list still comes out as words (hyphens and underscores become spaces); labels.test.ts checks the list.

const LABELS: Record<string, string> = {
  // source roles
  "temp-obs": "temperature from stations",
  "temp-model": "temperature from a forecast model",
  "aq-obs": "air quality from stations",
  "aq-model": "air quality from a model",
  "wbgt-obs": "heat stress measured at stations",
  // flags and notes
  "single-station": "one station only",
  "colocated-collapsed": "the same station in two sources, counted once",
  "sources-disagree": "the sources disagree",
  "elevation-adjusted": "adjusted for height",
  "obs-overrides-model-precip": "stations override the model on rain",
  "impossible-weather-downgraded": "an impossible weather code was corrected",
  "instantaneous-modelled": "a modelled value for this moment",
  "modelled-no-nowcast": "modelled, no NowCast",
  "modelled-fallback": "modelled, stations missing",
  "hourly-sampled": "sampled once an hour",
  "partial-day": "part of a day",
  "low-cost": "low-cost sensor",
  "outside-radius": "outside the station radius",
  "fewer-than-3-pollutants": "fewer than three pollutants",
  "qc-pass-rate": "share of readings that passed checks",
  // reasons a source or a number is missing
  "baseline-model-unavailable": "the baseline forecast model was not available",
  "sun-times-unavailable": "sunrise and sunset times were not available",
  "no-reliable-sources": "no reliable source",
  "no-live-data": "no live data",
  "no-data": "no data",
  "no-wind": "no wind reading",
  "no-weather-code": "no weather code",
  "no-temperature": "no temperature",
  "no-particulate-matter": "no particle readings",
  "insufficient-data": "not enough data",
  "unknown-city": "unknown city",
  "unknown-code": "unknown code",
};

/** A code as words. Text that is already a sentence (it has a space) is returned as it is. */
export function plainCode(code: string): string {
  if (/\s/.test(code)) return code;
  return LABELS[code] ?? code.replace(/[-_]+/g, " ");
}

/** A source's note as a visitor reads it. A missing key is the operator's business: the name of the setting never shows. */
export function plainNote(note: string): string {
  return plainCode(note.replace(/^skipped: [A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+ is not set$/, "skipped: no access key is set").replace(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g, "a setting"));
}

/** The codes with a written label, for tests. */
export const LABELLED_CODES: readonly string[] = Object.keys(LABELS);
