"use client";

import { AQ_SCOPE } from "@/lib/aqi/scope";
import type { CitySnapshot } from "@/lib/data/types";
import { useSettings } from "@/lib/settings/browser";
import PixelPanel from "../kit/PixelPanel";
import RiskBadge, { type AqiLevel } from "../kit/RiskBadge";
import Stat from "../kit/Stat";
import StateBadge, { type StateBadgeProps } from "../kit/StateBadge";
import { formatDataDate, type HonestState } from "../kit/states";
import { MetricRule } from "./MetricBits";

export type AqBlock = { aq: CitySnapshot["aq"]; level: AqiLevel | null; date: string };

const RAW: Array<{ key: "pm25" | "pm10" | "o3" | "no2" | "so2" | "co"; label: string; unit: string }> = [
  { key: "pm25", label: "PM2.5", unit: "µg/m³" },
  { key: "pm10", label: "PM10", unit: "µg/m³" },
  { key: "o3", label: "O₃", unit: "µg/m³" },
  { key: "no2", label: "NO₂", unit: "µg/m³" },
  { key: "so2", label: "SO₂", unit: "µg/m³" },
  { key: "co", label: "CO", unit: "mg/m³" },
];

/** A raw concentration to at most two decimals, so a float tail such as 30.439999999999998 never reaches the page. */
export function roundRaw(v: number): number {
  return Number(v.toFixed(2));
}

/** The source the settings pick, if this city has it, else the blend. */
function pick(blocks: Record<string, AqBlock>, wanted: string): string {
  return blocks[wanted] ? wanted : "blend";
}

/** The dominant pollutant's key in words and symbols. */
const POLLUTANT: Record<string, string> = { pm25: "PM2.5", pm10: "PM10", o3_8h: "O₃ (8 h)", o3_1h: "O₃ (1 h)", o3: "O₃", no2: "NO₂", so2: "SO₂", co: "CO" };

/**
 * The air quality number for the metric row: the index the settings ask for (US AQI by default), then its band as the coloured risk badge (the same badge as
 * on the ward page), then state and data date. A local index has no risk level, so its band stays a plain note. The card's top rule takes the risk colour.
 */
export function AqStat({ blocks, stale, badge, compact = false }: { blocks: Record<string, AqBlock>; stale: { ageMin: number } | null; badge?: Omit<StateBadgeProps, "state">; compact?: boolean }) {
  const s = useSettings();
  const { aq, level, date } = blocks[pick(blocks, s.aqiSource)];
  const state: HonestState = aq.kind === "none" ? "no live data" : stale ? "stale" : aq.kind;
  const local = s.aqiStandard === "local" && aq.local ? aq.local : null;
  if (aq.kind === "none" || (!local && !aq.usAqi))
    return (
      <>
        <MetricRule color="var(--ww-border-strong)" />
        <Stat label="air quality" value={null} state="no live data" date={null} />
      </>
    );
  const label = local ? local.scale : "US AQI";
  const value = local ? local.value : aq.usAqi!.value;
  const band = local ? local.band : aq.usAqi!.band;
  const risk = !local && level ? level : null;
  return (
    <div className="ww-aqstat" data-testid="aq-stat">
      <MetricRule color={risk ? `var(--ww-risk-${risk})` : "var(--ww-border-strong)"} />
      <Stat label={label} value={value} state={state} date={date} badge={stale ? { ageMin: stale.ageMin } : badge} compact={compact} extra={risk ? <RiskBadge kind="aqi" level={risk} /> : <p className="ww-cardnote">{band.toLowerCase()}</p>} />
      <p className="ww-cardnote" data-testid="aq-scope">{AQ_SCOPE}</p>
    </div>
  );
}

/** Air quality: raw values first, then the index the settings ask for (US AQI by default), observed or modelled, and where it came from. */
export default function AqCard({ blocks, names, stale, as = "section" }: { blocks: Record<string, AqBlock>; names: Record<string, string>; stale: { ageMin: number } | null; as?: "div" | "section" }) {
  const s = useSettings();
  const picked = pick(blocks, s.aqiSource);
  const { aq, level, date } = blocks[picked];
  const none = aq.kind === "none";
  const state: HonestState = aq.kind === "none" ? "no live data" : stale ? "stale" : aq.kind;
  const raw = RAW.filter((r) => aq[r.key] !== undefined);
  const wantLocal = s.aqiStandard === "local";

  return (
    <PixelPanel as={as} title="air quality" badge={<StateBadge state={state} ageMin={stale?.ageMin} />} className="ww-card-aq">
      <p className="ww-cardnote" data-testid="aq-source">
        source: {picked === "blend" ? "blend of all sources" : names[picked] ?? picked}
        {s.aqiSource !== picked ? ` (${names[s.aqiSource] ?? s.aqiSource} has no data for this city)` : ""}
      </p>
      {!none ? <p className="ww-cardnote">{AQ_SCOPE}</p> : null}
      {none ? (
        <Stat label="air quality" value={null} state="no live data" date={null} />
      ) : (
        <>
          <dl className="ww-raw" data-testid="aq-raw">
            {raw.map((r) => (
              <div key={r.key}>
                <dt>{r.label}</dt>
                <dd>
                  {roundRaw(aq[r.key]!)} <span className="ww-muted">{r.unit}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="ww-cardnote">
            data date <time dateTime={date}>{formatDataDate(date)}</time>
          </p>
          {wantLocal ? (
            aq.local ? (
              <div className="ww-aqindex" data-testid="aq-local">
                <Stat label={aq.local.scale} value={aq.local.value} state={state} date={date} />
                <span className="ww-chip">{aq.local.band.toLowerCase()}</span>
              </div>
            ) : (
              <p className="ww-cardnote" data-testid="aq-local-missing">
                local index: not available for this city, showing US AQI
              </p>
            )
          ) : null}
          {!wantLocal || !aq.local ? (
            aq.usAqi ? (
              <div className="ww-aqindex" data-testid="aq-us">
                {level ? <RiskBadge kind="aqi" level={level} value={aq.usAqi.value} /> : <span className="ww-chip">{aq.usAqi.band}</span>}
                <span className="ww-cardnote">dominant: {POLLUTANT[aq.usAqi.pollutant] ?? aq.usAqi.pollutant}</span>
              </div>
            ) : (
              <p className="ww-cardnote">US AQI: not enough data</p>
            )
          ) : null}
          <p className="ww-cardnote">
            {aq.kind === "observed" ? `${aq.stationsUsed} station${aq.stationsUsed === 1 ? "" : "s"}` : "model estimate, no station"}
            {aq.nearestStationKm !== undefined ? `, nearest ${aq.nearestStationKm.toFixed(1)} km` : ""}
          </p>
        </>
      )}
    </PixelPanel>
  );
}
