import { AQ_SCOPE } from "@/lib/aqi/scope";
import { WMO_DESCRIPTION } from "@/lib/data/wmo";
import { cityHour, freshness, tempKind } from "@/lib/ww/cityView";
import type { CitySnapshot } from "@/lib/data/types";
import type { City } from "@/lib/ww/config";
import type { CityData } from "@/lib/ww/snapshots";
import DrawnScene from "@/scenes/ui/DrawnScene";
import { hasDrawnScene } from "@/scenes/cities";
import LocalClock from "../city/LocalClock";
import UnitStat from "../city/UnitStat";
import PixelPanel from "../kit/PixelPanel";
import Sparkline from "../kit/Sparkline";
import Stat from "../kit/Stat";
import { formatDataDate, type HonestState } from "../kit/states";

const HOUR = 3_600_000;

/** "Partly cloudy. US AQI 58, moderate." from the snapshot alone. */
function summary(s: CitySnapshot): string {
  const sky = WMO_DESCRIPTION[s.now.code] ?? "Conditions unavailable";
  return s.aq.usAqi ? `${sky}. US AQI ${s.aq.usAqi.value}, ${s.aq.usAqi.band.toLowerCase()}.` : `${sky}.`;
}

/**
 * One dashboard place: a still frame of the whole city scene at its own scale, a one line summary, one dated temperature, the next 24 hours and the local time.
 * The summary is built from the snapshot (sky and US AQI), so it carries no wording of its own.
 * TODO(phase-3): not built yet. The verdict level that belongs in this line (best window, drivers) needs the verdict engine.
 */
export default function PlaceTile({ city, data }: { city: City; data: CityData }) {
  const s = data.status === "ok" ? data.snapshot : null;
  const fresh = s ? freshness(s, data.clock) : null;
  const live = s && fresh && fresh.state !== "no-live-data" ? s : null;
  const state: HonestState = live && fresh?.state === "stale" ? "stale" : live ? tempKind(live) : "no live data";
  const clockMs = Date.parse(data.clock);
  const points = live
    ? live.hourly
        .filter((h) => Date.parse(h.t) > clockMs - HOUR)
        .slice(0, 24)
        .map((h) => ({ label: cityHour(h.t, live.tz), value: Math.round(h.tempC) }))
    : [];
  return (
    <PixelPanel as="article" title={city.name} className="ww-dashtile" badge={data.replay ? <span className="ww-label">recorded</span> : undefined}>
      <div className="ww-dashtile__scene" aria-hidden="true">
        {hasDrawnScene(city.slug) ? <DrawnScene slug={city.slug} lat={city.geo.lat} lon={city.geo.lon} animate={false} /> : null}
      </div>
      <p data-testid="tile-summary">{live ? summary(live) : `${city.name} has no fresh data.`}</p>
      {live?.aq.usAqi ? <p className="ww-cardnote">{AQ_SCOPE}</p> : null}
      {live ? (
        <UnitStat kind="temp" label="temperature" value={live.now.tempC} cityUnits={city.default_units} state={state} date={live.asOf} />
      ) : (
        <Stat label="temperature" value={null} state="no live data" date={null} />
      )}
      {points.length > 1 ? <Sparkline points={points} unit="°C" caption={`Temperature in ${city.name}, next 24 hours, °C`} /> : null}
      <p className="ww-cardnote">
        <LocalClock tz={city.timezone} />
        {s ? `, data from ${formatDataDate(s.generatedAt)}` : ""}
      </p>
    </PixelPanel>
  );
}
