"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useSettings } from "@/lib/settings/browser";
import { resolveUnits, showTemp } from "@/lib/settings/units";
import type { ConditionIcon } from "@/lib/ww/cityView";
import ConditionGlyph from "../kit/ConditionGlyph";

export type HourCell = { t: string; hour: string; tempC: number; icon: ConditionIcon; label: string; precipProb?: number };

/** The next 24 hours: one cell per hour, one tab stop (arrow keys move between hours), and the same numbers as a table. */
export default function HourlyStrip({ hours, cityUnits }: { hours: HourCell[]; cityUnits: "metric" | "us" }) {
  const system = resolveUnits(useSettings().units, cityUnits);
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLLIElement | null>>([]);

  const onKey = (e: KeyboardEvent) => {
    const next = e.key === "ArrowRight" ? active + 1 : e.key === "ArrowLeft" ? active - 1 : e.key === "Home" ? 0 : e.key === "End" ? hours.length - 1 : -1;
    if (next < 0 || next >= hours.length) return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <>
      <ol className="ww-hours" aria-label="Next 24 hours" onKeyDown={onKey} data-testid="hourly-strip">
        {hours.map((h, i) => {
          const t = showTemp(h.tempC, system);
          return (
            <li
              key={h.t}
              ref={(el) => {
                refs.current[i] = el;
              }}
              tabIndex={i === active ? 0 : -1}
              className="ww-hours__cell"
              aria-label={`${h.hour}, ${t.value}${t.unit}, ${h.label}`}
              onFocus={() => setActive(i)}
            >
              <span className="ww-hours__time">{h.hour}</span>
              <ConditionGlyph name={h.icon} />
              <span className="ww-hours__temp">{t.value}°</span>
            </li>
          );
        })}
      </ol>
      <details className="ww-tablealt">
        <summary>show as table</summary>
        <table>
          <caption className="ww-sr">Next 24 hours</caption>
          <thead>
            <tr>
              <th scope="col">time</th>
              <th scope="col">temperature</th>
              <th scope="col">sky</th>
              <th scope="col">rain chance</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((h) => {
              const t = showTemp(h.tempC, system);
              return (
                <tr key={h.t}>
                  <td>{h.hour}</td>
                  <td>
                    {t.value} {t.unit}
                  </td>
                  <td>{h.label}</td>
                  <td>{h.precipProb === undefined ? "not given" : `${h.precipProb} %`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </>
  );
}
