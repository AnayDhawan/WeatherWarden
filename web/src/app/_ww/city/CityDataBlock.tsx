import type { ReactNode } from "react";
import { WMO_DESCRIPTION } from "@/lib/data/wmo";
import { getSource } from "@/lib/data/registry/sources";
import { sunAt } from "@/lib/sky/sun";
import { cityDay, cityHour, codeIcon, freshness, missingParts, tempKind, usAqiLevel } from "@/lib/ww/cityView";
import type { City } from "@/lib/ww/config";
import { plainCode } from "@/lib/ww/labels";
import type { CityData } from "@/lib/ww/snapshots";
import PixelPanel from "../kit/PixelPanel";
import Stat from "../kit/Stat";
import StateBadge from "../kit/StateBadge";
import { formatDataDate, type HonestState } from "../kit/states";
import AqCard, { AqStat, type AqBlock } from "./AqCard";
import DailyList, { type DayCell } from "./DailyList";
import HourlyStrip, { type HourCell } from "./HourlyStrip";
import ProvenanceList from "./ProvenanceList";
import UnitStat from "./UnitStat";
import "./city.css";

const HOUR = 3_600_000;
const describe = (code: number) => WMO_DESCRIPTION[code] ?? `weather code ${code}`;

/**
 * The data part of a city page, one calm column: a row of four key numbers (temperature, air quality, humidity, wind), the forecast,
 * then sources and status folded away. Ward mode leaves out the key numbers and the days (a ward has no numbers of its own).
 */
export default function CityDataBlock({ city, data, plain = false, ward = false }: { city: City; data: CityData; plain?: boolean; ward?: boolean }) {
  const units = city.default_units;
  // plain: no landmarks, for pages that show several blocks (the /design drills)
  const as = plain ? "div" : "section";
  const replay = data.replay ? (
    <p className="ww-replay" data-testid="replay-label">
      recorded {formatDataDate(data.status === "ok" ? data.snapshot.generatedAt : data.clock)}, replayed
    </p>
  ) : null;

  if (data.status === "no-live-data") return <NoLiveData city={city} data={data} replay={replay} as={as} />;

  const s = data.snapshot;
  const fresh = freshness(s, data.clock);
  if (fresh.state === "no-live-data")
    return (
      <NoLiveData
        city={city}
        data={{ status: "no-live-data", reason: "older than the stale limit", provenance: s.provenance, clock: data.clock, replay: data.replay }}
        replay={replay}
        as={as}
      />
    );

  const stale = fresh.state === "stale" ? { ageMin: fresh.ageMin } : null;
  const staleBadge = stale ? { ageMin: stale.ageMin } : undefined;
  const nowState: HonestState = stale ? "stale" : tempKind(s);
  // humidity and wind come from a station or the model; the snapshot does not record which
  const mixedBadge = stale ? staleBadge : { detail: "station or model, not recorded" };
  const missing = missingParts(s);
  const clockMs = Date.parse(data.clock);
  const sunUp = (t: string) => sunAt(new Date(t), city.geo.lat, city.geo.lon).altitudeDeg > 0;

  const hours: HourCell[] = s.hourly
    .filter((h) => Date.parse(h.t) > clockMs - HOUR)
    .slice(0, 24)
    .map((h) => ({
      t: h.t,
      hour: cityHour(h.t, s.tz),
      tempC: h.tempC,
      icon: codeIcon(h.code, sunUp(h.t)),
      label: describe(h.code).toLowerCase(),
      ...(h.precipProb !== undefined ? { precipProb: h.precipProb } : {}),
    }));
  const days: DayCell[] = s.daily.slice(0, 7).map((d) => ({ date: d.date, day: cityDay(d.date), hiC: d.hiC, loC: d.loC, icon: codeIcon(d.code, true), label: describe(d.code).toLowerCase() }));

  const aqDate = (aq: AqBlock["aq"]) => new Date(Date.parse(s.generatedAt) - aq.ageMin * 60_000).toISOString();
  const blocks: Record<string, AqBlock> = {};
  const names: Record<string, string> = {};
  for (const [id, aq] of Object.entries(data.aqBySource)) {
    blocks[id] = { aq, level: aq.usAqi ? usAqiLevel(aq.usAqi.band) : null, date: aqDate(aq) };
    if (id !== "blend") names[id] = getSource(id).name;
  }
  const Group = as;

  return (
    <div className="ww-citydata" data-testid="city-data">
      {replay}
      {ward ? null : (
        <Group className="ww-metrics" aria-label={plain ? undefined : "now"} data-testid="metrics">
          <PixelPanel className="ww-metric">
            <UnitStat kind="temp" label="temperature" value={s.now.tempC} cityUnits={units} state={nowState} date={s.asOf} badge={staleBadge} />
          </PixelPanel>
          <PixelPanel className="ww-metric">
            <AqStat blocks={blocks} stale={stale} />
          </PixelPanel>
          <PixelPanel className="ww-metric">
            <Stat label="humidity" value={s.now.rhPct ?? null} unit="%" state={stale ? "stale" : "partial"} date={s.now.rhPct === undefined ? null : s.asOf} badge={mixedBadge} />
          </PixelPanel>
          <PixelPanel className="ww-metric">
            <UnitStat kind="wind" label="wind" value={s.now.windKmh} cityUnits={units} state={stale ? "stale" : "partial"} date={s.asOf} badge={mixedBadge} />
          </PixelPanel>
        </Group>
      )}

      <Group className="ww-forecast" aria-label={plain ? undefined : "forecast"}>
        <h2 className="ww-blockhead">forecast</h2>
        <PixelPanel title="next 24 hours" badge={<StateBadge state="modelled" />}>
          <HourlyStrip hours={hours} cityUnits={units} />
          <p className="ww-cardnote">
            forecast issued <time dateTime={s.generatedAt}>{formatDataDate(s.generatedAt)}</time>, times in {s.tz}
          </p>
        </PixelPanel>
        {ward ? null : (
          <PixelPanel title={`next ${days.length} days`} badge={<StateBadge state="modelled" />}>
            <DailyList days={days} cityUnits={units} />
            <p className="ww-cardnote">
              forecast issued <time dateTime={s.generatedAt}>{formatDataDate(s.generatedAt)}</time>, {days.length} full days in the snapshot
            </p>
          </PixelPanel>
        )}
      </Group>

      <details className="ww-status" data-testid="status-panel">
        <summary>sources and status</summary>
        <div className="ww-status__grid">
          <PixelPanel title="status">
            <p className="ww-verdict__line" data-testid="verdict-line">
              no verdict level: a level needs a published band for every part, and heat stress has one only in Singapore
            </p>
            {/* TODO(phase-3): not built yet. There is no verdict engine; this line says why no level is shown. */}
            <p className="ww-cardnote" data-testid="status-note">
              Each part of this status uses a published scale: US AQI categories for air, advisory bands for heat. Where a part has no published scale, its values are shown without
              a level.
            </p>
            <p className="ww-cardnote">
              accuracy: <StateBadge state="unvalidated" whyHref="/methodology" />
            </p>
            {missing.length ? (
              <p className="ww-cardnote" data-testid="partial">
                <StateBadge state="partial" detail={missing.join(", ")} />
              </p>
            ) : null}
            <p className="ww-cardnote" data-testid="temp-basis">
              temperature: {tempKind(s)}, {s.now.temp.n} source{s.now.temp.n === 1 ? "" : "s"}
              {s.now.temp.flags.includes("single-station") ? ", single station" : ""}
            </p>
            <div className="ww-statrow">
              <UnitStat kind="temp" label="feels like" value={s.now.feelsC ?? null} cityUnits={units} state="modelled" date={s.asOf} />
              <Stat label="sky" value={describe(s.now.code).toLowerCase()} state="modelled" date={s.asOf} />
            </div>
          </PixelPanel>
          <AqCard blocks={blocks} names={names} stale={stale} as="div" />
          <PixelPanel title="heat" badge={<StateBadge state={s.wbgt ? "unvalidated" : "no live data"} whyHref="/methodology" />}>
            {s.wbgt ? (
              <>
                <div className="ww-statrow">
                  <UnitStat kind="temp" label="WBGT in sun" value={s.wbgt.sunC} cityUnits={units} state="unvalidated" date={s.asOf} badge={{ whyHref: "/methodology" }} />
                  <UnitStat kind="temp" label="WBGT in shade" value={s.wbgt.shadeC} cityUnits={units} state="unvalidated" date={s.asOf} badge={{ whyHref: "/methodology" }} />
                </div>
                <p className="ww-cardnote" data-testid="heat-band">
                  heat band: {s.wbgt.band}, {s.wbgt.kind}, {s.wbgt.method}
                </p>
              </>
            ) : (
              <Stat label="WBGT" value={null} state="no live data" date={null} />
            )}
          </PixelPanel>
          <PixelPanel title="sources and method">
            <ProvenanceList provenance={s.provenance} snapshot={s} clock={data.clock} />
          </PixelPanel>
        </div>
      </details>
    </div>
  );
}

/** No snapshot, or one past the stale limit: no numbers at all, and the list of what was tried, folded away. */
function NoLiveData({ city, data, replay, as }: { city: City; data: Extract<CityData, { status: "no-live-data" }>; replay: ReactNode; as: "div" | "section" }) {
  const allDown = data.provenance.length > 0 && data.provenance.every((p) => !p.ok);
  return (
    <div className="ww-citydata" data-testid="city-no-live-data">
      {replay}
      <PixelPanel as={as} title={`${city.name} now`} badge={<StateBadge state="no live data" />}>
        <p className="ww-verdict__line" data-testid="no-live-reason">
          {allDown ? "all sources down" : `no live data: ${plainCode(data.reason)}`}
        </p>
        <p className="ww-cardnote" data-testid="no-live-note">
          A number is shown only when a source has reported it within the last 60 minutes. Until one does, this page shows none rather than an old or invented value.
        </p>
      </PixelPanel>
      <details className="ww-status" data-testid="status-panel">
        <summary>what was tried</summary>
        <PixelPanel title="sources">
          <ProvenanceList provenance={data.provenance} clock={data.clock} />
        </PixelPanel>
      </details>
    </div>
  );
}
