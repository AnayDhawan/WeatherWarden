"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useSettings } from "@/lib/settings/browser";
import { resolveUnits, showTemp } from "@/lib/settings/units";
import { tempStep, type ConditionIcon } from "@/lib/ww/cityView";
import ConditionGlyph from "../kit/ConditionGlyph";

export type HourCell = { t: string; hour: string; tempC: number; icon: ConditionIcon; label: string; precipProb?: number; /** false for an hour after sunset (a faint tint on the cell) */ day?: boolean };

const metric = (step: number) => ({ "--ww-metric": `var(--ww-temp-${step})` }) as CSSProperties;

/**
 * The next 24 hours: one cell per hour in reading order (12 by 2 on a desktop, fewer columns on a narrow screen, so nothing hides off the edge),
 * one tab stop (arrow keys move between hours), and the same numbers as a table. Each hour has a bar in its temperature colour: taller is warmer
 * within these 24 hours, and the colour is the same ramp as the key number.
 */
export default function HourlyStrip({ hours, cityUnits }: { hours: HourCell[]; cityUnits: "metric" | "us" }) {
  const system = resolveUnits(useSettings().units, cityUnits);
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLLIElement | null>>([]);
  const lo = Math.min(...hours.map((h) => h.tempC));
  const hi = Math.max(...hours.map((h) => h.tempC));
  const height = (c: number) => (hi === lo ? 50 : 15 + ((c - lo) / (hi - lo)) * 85);
  const anyRain = hours.some((h) => h.precipProb !== undefined);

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
              data-night={h.day === false ? "1" : undefined}
              style={metric(tempStep(h.tempC))}
              aria-label={`${h.hour}, ${t.value}${t.unit}, ${h.label}`}
              onFocus={() => setActive(i)}
            >
              <span className="ww-hours__time">{h.hour}</span>
              <ConditionGlyph name={h.icon} />
              <span className="ww-hours__temp">{t.value}°</span>
              <span className="ww-hours__bar" aria-hidden="true">
                <i style={{ height: `${height(h.tempC)}%` }} />
              </span>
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
              {anyRain ? <th scope="col">rain chance</th> : null}
            </tr>
          </thead>
          <tbody>
            {hours.map((h) => {
              const t = showTemp(h.tempC, system);
              return (
                <tr key={h.t}>
                  <td>{h.hour}</td>
                  <td>
                    <span className="ww-dotmark" style={metric(tempStep(h.tempC))} aria-hidden="true" />
                    {t.value} {t.unit}
                  </td>
                  <td>{h.label}</td>
                  {anyRain ? <td>{h.precipProb === undefined ? "not given" : `${h.precipProb} %`}</td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
    </>
  );
}
