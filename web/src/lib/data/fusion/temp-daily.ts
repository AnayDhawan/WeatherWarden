// Daily high/low from fused hourly points grouped by city-local date. True extremes can fall between samples, so every day
// carries `hourly-sampled` and days with fewer than 18 hourly points carry `partial-day`.
export type HourlyIn = { t: string; tempC: number; code: number };
export type DailyOut = { date: string; hiC: number; loC: number; code: number; hours: number; flags: string[] };

const MIN_HOURS_FULL_DAY = 18;

/** Severity order for the day's code: any precipitation/fog/storm code outranks 0 to 3, higher code wins. */
function pickCode(codes: number[]): number {
  const severe = codes.filter((c) => c >= 45);
  if (severe.length) return Math.max(...severe);
  const sorted = [...codes].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
}

export function dailyFromHourly(hourly: readonly HourlyIn[], tz: string): DailyOut[] {
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const days = new Map<string, HourlyIn[]>();
  for (const p of hourly) {
    const date = fmt.format(new Date(p.t));
    days.set(date, [...(days.get(date) ?? []), p]);
  }
  return [...days.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, pts]) => {
      const temps = pts.map((p) => p.tempC);
      return {
        date,
        hiC: Math.max(...temps),
        loC: Math.min(...temps),
        code: pickCode(pts.map((p) => p.code)),
        hours: pts.length,
        flags: ["hourly-sampled", ...(pts.length < MIN_HOURS_FULL_DAY ? ["partial-day"] : [])],
      };
    });
}
