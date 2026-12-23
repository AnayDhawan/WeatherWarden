// The national air quality index each country's cities may show next to the US AQI (BUILD_PLAN section 6).
import type { LocalIndex } from "../data/fusion/aq";
import { loadCity } from "./config";

const LOCAL_INDEX: Record<string, LocalIndex> = { IN: "cpcb", DE: "eaqi", FR: "eaqi", SE: "eaqi", GB: "daqi" };

export function localIndexFor(slug: string): LocalIndex | undefined {
  const c = loadCity(slug);
  return c ? LOCAL_INDEX[c.country_code] : undefined;
}
