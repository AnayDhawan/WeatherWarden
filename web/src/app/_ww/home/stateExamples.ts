// What the state explorer shows for each of the seven honest states: a real recorded value where one exists, otherwise only the state's meaning.
// A number is never made up. Stale and outside coverage have no recorded example (every recorded snapshot is fresh and inside a covered city),
// so they carry the badge and the meaning and no number.
import { HONEST_STATES, type HonestState } from "../kit/states";
import type { ExampleStat, StateExample } from "./stateTypes";
import { inCityUnits, recordedLine, sourceFor, type Live } from "./homeLive";
import { tempKind } from "@/lib/ww/cityView";

export type { ExampleStat, StateExample } from "./stateTypes";

/** One line each, for the explorer card. The longer wording is on the data docs page. */
export const STATE_MEANING: Record<HonestState, string> = {
  observed: "A station reported it recently.",
  modelled: "A model's estimate, not a measurement.",
  partial: "Some inputs are missing or mixed, and the badge says what.",
  stale: "An older value, shown with its age.",
  unvalidated: "Estimated from weather data, with nothing to check it against.",
  "no live data": "No source answered in the last hour, so there is no number.",
  "outside coverage": "The place is outside every covered city. The nearest city is offered.",
};

const src = (live: Live, role: Parameters<typeof sourceFor>[1]) => {
  const source = sourceFor(live, role);
  return source ? { source } : {};
};

/**
 * `sg` is a city with a full recorded snapshot (Singapore), `none` a city the recording does not cover (Nairobi).
 * Each example is checked against the data before it is offered: if the data stops matching the state, the example is dropped.
 */
export function stateExamples(sg: Live | null, none: { name: string } | null): StateExample[] {
  const s = sg?.snapshot;
  const recorded = sg ? recordedLine(sg) : null;
  const make = (state: HonestState, stat: ExampleStat | null, where: string | null, line: string | null = recorded): StateExample => ({
    state,
    meaning: STATE_MEANING[state],
    where: stat ? where : null,
    stat,
    recorded: stat && stat.value !== null ? line : null,
  });

  const stats: Partial<Record<HonestState, ExampleStat | null>> = {};
  if (sg && s) {
    if (tempKind(s) === "observed") stats.observed = { label: "temperature", ...inCityUnits(sg, s.now.tempC), date: s.asOf, ...src(sg, "temp-obs") };
    if (s.now.feelsC !== undefined) stats.modelled = { label: "feels like", ...inCityUnits(sg, s.now.feelsC), date: s.asOf, ...src(sg, "temp-model") };
    // the city page calls humidity partial: a station or the model gave it and the snapshot does not record which
    if (s.now.rhPct !== undefined) stats.partial = { label: "humidity", value: s.now.rhPct, unit: "%", date: s.asOf, badge: { detail: "station or model, not recorded" } };
    if (s.wbgt) stats.unvalidated = { label: "WBGT in shade", ...inCityUnits(sg, s.wbgt.shadeC), date: s.asOf, badge: { whyHref: "/methodology" } };
  }

  return HONEST_STATES.map((state) => {
    if (state === "no live data") {
      return make(state, none ? { label: "temperature", value: null, date: null } : null, none?.name ?? null, null);
    }
    return make(state, stats[state] ?? null, sg?.city.name ?? null);
  });
}
