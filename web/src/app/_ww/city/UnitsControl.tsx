"use client";
// A small units toggle for the city page: auto (the city's own units), °C or °F. The same setting as /settings, saved on this device.
// Three real radio buttons in one pill, so the arrow keys, the tab stop and the screen reader announcement all come from the browser.
import { browserSettings, useSettings } from "@/lib/settings/browser";
import type { Units } from "@/lib/settings/schema";

/** `cityUnits` names what auto means for one city; left out (a list of cities), auto means each city's own units. */
export default function UnitsControl({ cityUnits }: { cityUnits?: "metric" | "us" }) {
  const units = useSettings().units;
  const options: { value: Units; text: string; label: string }[] = [
    { value: "city", text: "auto", label: cityUnits ? `city default (${cityUnits === "us" ? "°F" : "°C"})` : "each city's own units" },
    { value: "metric", text: "°C", label: "metric (°C, km/h)" },
    { value: "imperial", text: "°F", label: "imperial (°F, mph)" },
  ];
  return (
    <div className="ww-units" role="radiogroup" aria-label="Units" data-testid="units-control">
      {options.map((o) => (
        <label key={o.value} className="ww-units__opt" title={o.label}>
          <input
            type="radio"
            name="ww-units"
            className="ww-units__input"
            value={o.value}
            checked={units === o.value}
            onChange={() => browserSettings().set({ units: o.value })}
            aria-label={o.label}
            data-testid={`units-${o.value}`}
          />
          <span className="ww-units__text" aria-hidden="true">
            {o.text}
          </span>
        </label>
      ))}
    </div>
  );
}
