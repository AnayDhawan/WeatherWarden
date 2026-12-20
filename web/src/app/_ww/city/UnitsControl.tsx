"use client";
// A small units select for the city header: the same setting as /settings, saved on this device.
import { browserSettings, useSettings } from "@/lib/settings/browser";
import type { Units } from "@/lib/settings/schema";

export default function UnitsControl({ cityUnits }: { cityUnits: "metric" | "us" }) {
  const units = useSettings().units;
  return (
    <label className="ww-ctl">
      <span className="ww-ctl__label">units</span>
      <select className="ww-select" value={units} onChange={(e) => browserSettings().set({ units: e.target.value as Units })} data-testid="units-control">
        <option value="city">city default ({cityUnits === "us" ? "°F" : "°C"})</option>
        <option value="metric">metric (°C, km/h)</option>
        <option value="imperial">imperial (°F, mph)</option>
      </select>
    </label>
  );
}
