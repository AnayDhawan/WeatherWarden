/** The seven honest states. Every number, card and chart shows one. */
export type HonestState =
  | "observed"
  | "modelled"
  | "partial"
  | "stale"
  | "unvalidated"
  | "no live data"
  | "outside coverage";

export const HONEST_STATES: readonly HonestState[] = [
  "observed",
  "modelled",
  "partial",
  "stale",
  "unvalidated",
  "no live data",
  "outside coverage",
];

/** "95 min" or "3 h" for an age in minutes. */
export function formatAge(minutes: number): string {
  if (minutes < 120) return `${Math.round(minutes)} min`;
  return `${Math.round(minutes / 60)} h`;
}

/** "2026-11-28 14:00 UTC" for an ISO UTC string. Anything else is shown as given. */
export function formatDataDate(iso: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso);
  return m ? `${m[1]} ${m[2]} UTC` : iso;
}
