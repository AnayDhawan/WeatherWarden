"use client";

import { useSettings } from "@/lib/settings/browser";
import { resolveUnits, showTemp } from "@/lib/settings/units";
import type { ConditionIcon } from "@/lib/ww/cityView";
import ConditionGlyph from "../kit/ConditionGlyph";

export type DayCell = { date: string; day: string; hiC: number; loC: number; icon: ConditionIcon; label: string };

/** One column per forecast day: icon, high and low. Shows only the days the snapshot has. */
export default function DailyList({ days, cityUnits }: { days: DayCell[]; cityUnits: "metric" | "us" }) {
  const system = resolveUnits(useSettings().units, cityUnits);
  return (
    <ol className="ww-days" data-testid="daily-list">
      {days.map((d) => {
        const hi = showTemp(d.hiC, system);
        const lo = showTemp(d.loC, system);
        return (
          <li key={d.date} className="ww-days__cell">
            <span className="ww-days__day">
              <time dateTime={d.date}>{d.day}</time>
            </span>
            <ConditionGlyph name={d.icon} label={d.label} />
            <span className="ww-days__hi">
              <span className="ww-sr">high </span>
              {hi.value}
              {hi.unit}
            </span>
            <span className="ww-days__lo">
              <span className="ww-sr">low </span>
              {lo.value}
              {lo.unit}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
