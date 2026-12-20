// Event flags only: nothing here changes a value. Series are hourly, newest first, ug/m3. Thresholds are [PROPOSED].
// pm-surge: PM2.5 >= 3x median of hours 3..11 and >= 50. possible-smoke: surge with PM2.5/PM10 >= 0.7. possible-dust: PM10 >= 150 and PM2.5/PM10 <= 0.3.
// window:<id>: `now` inside a window the caller supplies (no dates are built in).
import { median, isValidConc } from "../../aqi/math";

export type KnownEventWindow = { id: string; from: string; to: string };
export type EventSeries = {
  pm25?: ReadonlyArray<number | null | undefined>;
  pm10?: ReadonlyArray<number | null | undefined>;
};

export function detectAqEvents(series: EventSeries, ctx: { now: Date; knownWindows?: readonly KnownEventWindow[] }): string[] {
  const flags: string[] = [];
  const p25 = series.pm25?.[0];
  const p10 = series.pm10?.[0];

  let surge = false;
  if (series.pm25 && isValidConc(p25) && p25 >= 50) {
    const ref = series.pm25.slice(3, 12).filter(isValidConc);
    if (ref.length >= 4 && p25 >= 3 * median(ref)) surge = true;
  }
  if (surge) flags.push("event:pm-surge");
  const ratio = isValidConc(p25) && isValidConc(p10) && p10 > 0 ? p25 / p10 : null;
  if (surge && ratio !== null && ratio >= 0.7) flags.push("event:possible-smoke");
  if (isValidConc(p10) && p10 >= 150 && ratio !== null && ratio <= 0.3) flags.push("event:possible-dust");

  const t = ctx.now.getTime();
  for (const w of ctx.knownWindows ?? []) {
    if (t >= Date.parse(w.from) && t <= Date.parse(w.to)) flags.push(`event:window:${w.id}`);
  }
  return flags;
}
