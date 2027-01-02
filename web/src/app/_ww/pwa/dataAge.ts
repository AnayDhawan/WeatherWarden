/** The newest data date a page shows, read from the dates the page already prints, so the offline banner can say how old the numbers are. */
import { ageWords } from "@/lib/ww/ageWords";
import { formatDataDate } from "../kit/states";

// The stat cards print their date in .ww-stat__date, the city and ward pages in the .ww-dateline chip.
const DATES = ".ww-stat__date time[datetime], .ww-dateline time[datetime]";

export function newestDataDate(root: ParentNode): string | null {
  let best: { iso: string; at: number } | null = null;
  for (const el of root.querySelectorAll<HTMLTimeElement>(DATES)) {
    const iso = el.getAttribute("datetime") ?? "";
    const at = Date.parse(iso);
    if (Number.isFinite(at) && (!best || at > best.at)) best = { iso, at };
  }
  return best ? best.iso : null;
}

/** What the banner says while there is no connection. The age is against `now`, so it stays right as the minutes pass. */
export function offlineMessage(iso: string | null, now: number): string {
  const lead = "You are offline. This page shows what it had when it loaded.";
  const at = iso === null ? NaN : Date.parse(iso);
  if (!Number.isFinite(at)) return `${lead} Each number keeps its own data date.`;
  return `${lead} Its newest data is ${ageWords(now - at)} old, data date ${formatDataDate(iso as string)}.`;
}
