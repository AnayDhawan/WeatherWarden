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
};

/** Where the repo's files can be read; a method note's link is this plus its path. */
export const REPO_FILE_URL = "https://github.com/AnayDhawan/WeatherWarden/blob/main/";

export type Section = { id: string; title: string; methods: Method[] };

export const SECTIONS: Section[] = [
  {
    id: "temperature",
    title: "temperature",
    methods: [
      { name: "station median", id: "obs-median/1", what: "median of two or more stations, provisional", state: "observed", note: "docs/methods/temp-now.md" },
      { name: "single station", id: "obs-single/1", what: "one station, provisional", state: "observed", note: "docs/methods/temp-now.md" },
      { name: "model fill", id: "model-fill", what: "forecast model where no station reports, provisional", state: "modelled", note: "docs/methods/temp-now.md" },
    ],
  },
  {
    id: "air-quality",
    title: "air quality",
    methods: [
      { name: "US AQI", id: US_METHOD, what: "US AQI, the headline index for every city", state: "observed", note: "docs/methods/aqi-us.md" },
      { name: "NowCast", id: "nowcast", what: "NowCast for PM2.5 and PM10", state: "observed", note: "docs/methods/aqi-nowcast.md" },
      { name: "India NAQI", id: CPCB_METHOD, what: "India national AQI (CPCB)", state: "observed", note: "docs/methods/aqi-cpcb.md" },
      { name: "European AQI", id: EAQI_METHOD, what: "European AQI (EEA)", state: "observed", note: "docs/methods/aqi-eaqi.md" },
      { name: "UK DAQI", id: DAQI_METHOD, what: "UK Daily AQI", state: "observed", note: "docs/methods/aqi-daqi.md" },
      { name: "PSI and Australian bands", id: "psi-bands", what: "Singapore PSI calculator, Queensland and New South Wales category bands; not shown on pages yet", state: "partial", note: "docs/methods/aqi-psi-qld.md" },
    ],
  },
  {
    id: "heat",
    title: "heat stress",
    methods: [{ name: "WBGT, Liljegren model", id: WBGT_METHOD, what: "wet bulb globe temperature, estimated from weather data", state: "unvalidated" }],
  },
  { id: "verdict", title: "the verdict", methods: [{ name: "no verdict method yet", id: "verdict", what: "the verdict engine is not built", state: "no live data" }] },
  { id: "accuracy", title: "accuracy", methods: [{ name: "accuracy harness", id: "eval", what: "forecast against station truth, per city", state: "unvalidated" }] },
];

/** The closing section, styled as a limits block. */
export const LIMITS = { id: "limits", title: "what we cannot know" } as const;
