// Turn the units setting plus the city's default into what a page shows.
import { roundHalfAway, tempForDisplay } from "../data/units";
import type { Units } from "./schema";

export type UnitSystem = "metric" | "imperial";

/** "city" follows the city config: "us" means imperial, anything else metric. */
export function resolveUnits(setting: Units, cityDefault: "metric" | "us"): UnitSystem {
  if (setting === "city") return cityDefault === "us" ? "imperial" : "metric";
  return setting;
}

export function showTemp(storedC: number, system: UnitSystem): { value: number; unit: string } {
  return system === "imperial" ? { value: tempForDisplay(storedC, "F"), unit: "°F" } : { value: tempForDisplay(storedC, "C"), unit: "°C" };
}

export function showWind(kmh: number, system: UnitSystem): { value: number; unit: string } {
  return system === "imperial" ? { value: roundHalfAway(kmh / 1.609344), unit: "mph" } : { value: roundHalfAway(kmh), unit: "km/h" };
}
