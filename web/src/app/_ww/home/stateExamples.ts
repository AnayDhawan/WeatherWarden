// What the state explorer shows for each of the seven honest states: a real recorded value where one exists, otherwise only the state's meaning.
// A number is never made up. Stale and outside coverage have no example value (a snapshot past the stale limit is not offered at all),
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
 * `sg` is the city the examples come from first (Singapore). `others` are tried in order for any state `sg` cannot show a real value for, so the
 * explorer is not left empty when one city has nothing fresh (a model filled its temperature, or its snapshot is gone). `none` is a city with nothing
 * to show, for the "no live data" example. Each example is checked against the data before it is offered: if the data stops matching the state,
 * the example is dropped.
 */
export function stateExamples(sg: Live | null, none: { name: string } | null, others: readonly Live[] = []): StateExample[] {
  const cities = [sg, ...others].filter((c): c is Live => c !== null);
  const make = (state: HonestState, stat: ExampleStat | null, where: string | null, line: string | null): StateExample => ({
    state,
    meaning: STATE_MEANING[state],
    where: stat ? where : null,
    stat,
    recorded: stat && stat.value !== null ? line : null,
  });

  /** The first city whose snapshot can show this state, with the stat it shows. */
  const firstFor = (state: HonestState): { live: Live; stat: ExampleStat } | null => {
    for (const live of cities) {
      const s = live.snapshot;
      let stat: ExampleStat | null = null;
      if (state === "observed" && tempKind(s) === "observed") stat = { label: "temperature", ...inCityUnits(live, s.now.tempC), date: s.asOf, ...src(live, "temp-obs") };
      else if (state === "modelled" && s.now.feelsC !== undefined) stat = { label: "feels like", ...inCityUnits(live, s.now.feelsC), date: s.asOf, ...src(live, "temp-model") };
      // the city page calls humidity partial: a station or the model gave it and the snapshot does not record which
      else if (state === "partial" && s.now.rhPct !== undefined) stat = { label: "humidity", value: s.now.rhPct, unit: "%", date: s.asOf, badge: { detail: "station or model, not recorded" } };
      else if (state === "unvalidated" && s.wbgt) stat = { label: "WBGT in shade", ...inCityUnits(live, s.wbgt.shadeC), date: s.asOf, badge: { whyHref: "/methodology" } };
      if (stat) return { live, stat };
    }
    return null;
  };

  return HONEST_STATES.map((state) => {
    if (state === "no live data") {
      return make(state, none ? { label: "temperature", value: null, date: null } : null, none?.name ?? null, null);
    }
    const hit = firstFor(state);
    return hit ? make(state, hit.stat, hit.live.city.name, recordedLine(hit.live)) : make(state, null, null, null);
  });
}
