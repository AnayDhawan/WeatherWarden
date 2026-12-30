"use client";

import type { CSSProperties } from "react";
import { useSettings } from "@/lib/settings/browser";
import { resolveUnits, showTemp } from "@/lib/settings/units";
import { tempStep, type ConditionIcon } from "@/lib/ww/cityView";
import ConditionGlyph from "../kit/ConditionGlyph";

export type DayCell = { date: string; day: string; hiC: number; loC: number; icon: ConditionIcon; label: string };

/**
 * One row per forecast day: day, icon, low, a band from the low to the high, high. The bands share one scale across the days, so a warmer day sits
 * further right, and each band runs from the colour of its low to the colour of its high on the temperature ramp. Shows only the days the snapshot has.
 */
export default function DailyList({ days, cityUnits }: { days: DayCell[]; cityUnits: "metric" | "us" }) {
  const system = resolveUnits(useSettings().units, cityUnits);
  const min = Math.min(...days.map((d) => d.loC));
  const max = Math.max(...days.map((d) => d.hiC));
  const span = Math.max(1, max - min);
  return (
    <ol className="ww-days" data-testid="daily-list">
      {days.map((d) => {
        const hi = showTemp(d.hiC, system);
        const lo = showTemp(d.loC, system);
        const left = ((d.loC - min) / span) * 100;
        const width = Math.max(4, ((d.hiC - d.loC) / span) * 100);
        const bandStyle = { left: `${left}%`, width: `${Math.min(width, 100 - left)}%`, "--ww-lo": `var(--ww-temp-${tempStep(d.loC)})`, "--ww-hi": `var(--ww-temp-${tempStep(d.hiC)})` } as CSSProperties;
        return (
          <li key={d.date} className="ww-days__row">
            <span className="ww-days__day">
              <time dateTime={d.date}>{d.day}</time>
            </span>
            <ConditionGlyph name={d.icon} label={d.label} />
            <span className="ww-days__lo" style={{ color: `var(--ww-temp-${tempStep(d.loC)})` }}>
              <span className="ww-sr">low </span>
              {lo.value}
              {lo.unit}
            </span>
            <span className="ww-days__track" aria-hidden="true">
              <i style={bandStyle} />
            </span>
            <span className="ww-days__hi" style={{ color: `var(--ww-temp-${tempStep(d.hiC)})` }}>
              <span className="ww-sr">high </span>
              {hi.value}
              {hi.unit}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
