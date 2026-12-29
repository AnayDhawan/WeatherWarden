import { HONEST_STATES, type HonestState } from "../kit/states";

/** What each of the seven honest states means, in the order the site shows them. Used by the data docs page. */
const MEANING: Record<HonestState, string> = {
  observed: "The number is a reading from a station that reported recently.",
  modelled: "The number is an estimate from a weather or air quality model, not an instrument reading.",
  partial: "Some inputs are missing. The page names what is missing.",
  stale: "The last good value, shown with its age.",
  unvalidated: "There is no ground truth to check this number against for this city.",
  "no live data": "Nothing fresh is available. The page shows no number and no level.",
  "outside coverage": "The location is not inside one of the cities. The nearest city is offered.",
};

export const HONEST_STATE_MEANING: ReadonlyArray<readonly [HonestState, string]> = HONEST_STATES.map((s) => [s, MEANING[s]] as const);
