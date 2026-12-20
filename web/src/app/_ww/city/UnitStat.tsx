"use client";

import { useSettings } from "@/lib/settings/browser";
import { resolveUnits, showTemp, showWind } from "@/lib/settings/units";
import Stat, { type StatProps } from "../kit/Stat";

export type UnitStatProps = Omit<StatProps, "value" | "unit"> & {
  kind: "temp" | "wind";
  /** Stored value: degrees C for temp, km/h for wind. null means none. */
  value: number | null;
  cityUnits: "metric" | "us";
};

/** A Stat whose number follows the units setting (city default, metric or imperial). */
export default function UnitStat({ kind, value, cityUnits, ...rest }: UnitStatProps) {
  const system = resolveUnits(useSettings().units, cityUnits);
  if (value === null) return <Stat {...rest} value={null} />;
  const shown = kind === "temp" ? showTemp(value, system) : showWind(value, system);
  return <Stat {...rest} value={shown.value} unit={shown.unit} />;
}
