// The shapes the state explorer passes from the server page to the client picker. Kept apart from stateExamples.ts, which reads the recorded
// snapshots, so the client file imports no data code at all (src/lib/data/no-secrets.test.ts follows every import, type imports included).
import type { HonestState } from "../kit/states";

/** The pieces of a Stat, as plain data so they can cross from the server page to the client picker. */
export type ExampleStat = {
  label: string;
  value: number | string | null;
  unit?: string;
  date: string | null;
  badge?: { detail?: string; whyHref?: string };
  /** Who reported the value, as the source registry names it. Only where the snapshot says which source it was. */
  source?: string;
};

export type StateExample = {
  state: HonestState;
  meaning: string;
  /** The city the example is from, or null when there is no example. */
  where: string | null;
  /** The value to show, or null: then the card shows the badge and the meaning only. */
  stat: ExampleStat | null;
  /** The quiet provenance line, only under a recorded number. */
  recorded: string | null;
};
