// The sections of /methodology and the method each one names. Method ids are the code's own constants where the code exports one,
// so a renamed method shows up here; the temperature ids are the strings lib/data/fusion/temp-now.ts writes (methodology.test.ts checks them).
import { CPCB_METHOD } from "@/lib/aqi/cpcb";
import { DAQI_METHOD } from "@/lib/aqi/daqi";
import { EAQI_METHOD } from "@/lib/aqi/eaqi";
import { US_METHOD } from "@/lib/aqi/us";
import { WBGT_METHOD } from "@/lib/heat/wbgt";
import type { HonestState } from "../kit/states";

export type Method = {
  /** The method in plain words, shown first. */
  name: string;
  /** Method id as the data carries it, shown as a small secondary label. */
  id: string;
  /** What it is, as a label. */
  what: string;
  state: HonestState;
  /** The method note, a path in the repo such as docs/methods/aqi-us.md. web/ cannot read ../docs, so the page links to it on GitHub. */
  note?: string;
  /** One line shown in place of a note link when the method has no note file. */
  text?: string;
};

/** Where the repo's files can be read; a method note's link is this plus its path. */
export const REPO_FILE_URL = "https://github.com/AnayDhawan/WeatherWarden/blob/main/";

export type Section = { id: string; title: string; /** The paragraphs under the heading, before the method card. */ body: string[]; methods: Method[] };

export const SECTIONS: Section[] = [
  {
    id: "temperature",
    title: "Temperature",
    body: [
      "The temperature on a city page is the median of the stations around the city that pass quality checks: range, flatline, freshness and a comparison with neighbouring stations. A reading older than 60 minutes is not used. Stations at different heights are adjusted to the city's reference height.",
      "Where no station passes, the page shows a model value and calls it modelled. A measured value and a modelled value are never averaged into one number labelled measured. When the stations differ by more than 3 degrees C, the page says so.",
      "The hourly forecast is the equal weight mean of eight open weather models from Open-Meteo. WeatherWarden does not run a forecast model of its own.",
    ],
    methods: [
      { name: "station median", id: "obs-median/1", what: "median of two or more stations that pass the quality checks", state: "observed", note: "docs/methods/temp-now.md" },
      { name: "single station", id: "obs-single/1", what: "one station that passes the quality checks", state: "observed", note: "docs/methods/temp-now.md" },
      { name: "model fill", id: "model-fill", what: "forecast model value where no station reports", state: "modelled", note: "docs/methods/temp-now.md" },
    ],
  },
  {
    id: "air-quality",
    title: "Air quality",
    body: [
      "Every city uses one headline scale, the US AQI, so cities can be compared. It is computed from raw concentrations. PM2.5 and PM10 use the NowCast average of recent hours, and the 2024 US PM2.5 breakpoints apply.",
      "Raw concentrations, their units and the averaging window sit next to every index. The city value is the median of the quality checked stations inside the city radius. Where there are none, a model value from the CAMS air quality model is shown and labelled modelled.",
      "A city AQI is not a street or personal exposure estimate. Local traffic, industrial plumes, indoor air, and missing pollutants are not resolved. Modelled instantaneous PM is an approximate index, not a measured NowCast.",
      "Settings can switch the headline to a national index (India NAQI, European AQI or UK DAQI) or pick one source instead of the blend. A national index is computed by WeatherWarden from the same concentrations and is named as such.",
    ],
    methods: [
      { name: "US AQI", id: US_METHOD, what: "US AQI, the headline index for every city", state: "observed", note: "docs/methods/aqi-us.md" },
      { name: "NowCast", id: "nowcast", what: "NowCast for PM2.5 and PM10", state: "observed", note: "docs/methods/aqi-nowcast.md" },
      { name: "India NAQI", id: CPCB_METHOD, what: "India national AQI (CPCB)", state: "observed", note: "docs/methods/aqi-cpcb.md" },
      { name: "European AQI", id: EAQI_METHOD, what: "European AQI (EEA)", state: "observed", note: "docs/methods/aqi-eaqi.md" },
      { name: "UK DAQI", id: DAQI_METHOD, what: "UK Daily AQI", state: "observed", note: "docs/methods/aqi-daqi.md" },
      // TODO(phase-3): not built yet. The PSI calculator and the Queensland and New South Wales bands are not shown on any page; researcher mode lists them.
      { name: "PSI and Australian bands", id: "psi-bands", what: "Singapore PSI calculator, Queensland and New South Wales category bands, in researcher mode", state: "partial", note: "docs/methods/aqi-psi-qld.md" },
    ],
  },
  {
    id: "heat",
    title: "Heat stress",
    body: [
      "Heat stress is shown as WBGT, the wet bulb globe temperature, in the sun and in the shade. It is estimated from air temperature, humidity, wind and solar radiation with the Liljegren method. It is not measured where you stand.",
      "A band (low, moderate or high) appears only where a published advisory gives one. Singapore uses the NEA advisory: below 31 degrees C is low, 31 up to 33 is moderate and 33 and above is high. Every other city shows its WBGT values with the band marked unclassified.",
    ],
    methods: [{ name: "WBGT, Liljegren model", id: WBGT_METHOD, what: "wet bulb globe temperature, estimated from weather data", state: "unvalidated", note: "docs/verdict-sources.md" }],
  },
  {
    id: "verdict",
    title: "The verdict",
    body: [
      "The verdict summarises how the day looks outside. Each part, air quality, heat stress, UV, rain and wind, is rated on a published scale. The overall level is the worst part, and the two main drivers are named.",
      "If a part is missing, the verdict is marked partial and names what is missing. If nothing fresh is available there is no level. Health wording is the agency's own wording, never WeatherWarden's.",
    ],
    methods: [
      // TODO(phase-3): not built yet. There is no verdict engine; no level is rendered on any page.
      { name: "verdict rules", id: "verdict", what: "the worst of the sourced bands, with the two main drivers named", state: "partial", note: "docs/verdict-sources.md" },
    ],
  },
  {
    id: "accuracy",
    title: "Accuracy",
    body: [
      "An offline accuracy check compares past forecasts with station readings for each city and publishes the results as data. Its metrics include mean error, bias, error on hot extremes and whether the 80 percent interval holds 80 percent of the time.",
      "A metric appears only with at least 200 paired hours behind it. A city with no usable ground truth is marked unvalidated, never hidden and never given a made up score.",
    ],
    methods: [
      // TODO(phase-3): not built yet. The accuracy results are not published; every city reads unvalidated.
      { name: "accuracy check", id: "eval", what: "forecast against station truth, per city", state: "unvalidated", text: "The check runs offline and publishes its results as data, one file per city." },
    ],
  },
];

/**
 * The closing section, styled as a limits block.
 * TODO(phase-3): not built yet. The redistribution rule (a value is left out when its source forbids it) is part of researcher mode.
 */
export const LIMITS = {
  id: "limits",
  title: "What we cannot know",
  items: [
    "Neighbourhood values are modelled from satellite and forecast data, not measured on your street.",
    "Airport stations read differently from the city centre. In Mumbai every temperature reading comes from an airport.",
    "Heat stress is estimated and unvalidated. Only Singapore has a published band to apply to it.",
    "Forecasts come from open models and can be wrong. Accuracy results appear only where there is ground truth to check them against.",
    "Source licences differ. A value whose source does not allow redistribution is left out and the answer says so.",
    "A number is as old as its date says. Past 60 minutes it is replaced by no live data.",
  ],
} as const;
