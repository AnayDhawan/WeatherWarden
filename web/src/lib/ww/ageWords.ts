// Kept apart from cityView so client code that only needs an age does not pull in the air quality tables.

/** "90 min", "5 h" or "34 days" for an age in milliseconds. */
export function ageWords(ms: number): string {
  const min = Math.max(0, ms) / 60_000;
  if (min < 120) return `${Math.round(min)} min`;
  const h = min / 60;
  if (h < 48) return `${Math.round(h)} h`;
  const d = Math.round(h / 24);
  return `${d} days`;
}
