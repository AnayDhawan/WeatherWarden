// Tile a: top headlines and the reasons behind the weather. A city leads with one plain line, then the parts that drive it, each with its value,
// its honest state and its data date. Every field is read from the recorded Singapore snapshot.
// TODO(phase-3): not built yet. There is no verdict engine and no headline text anywhere in the repo (docs/specs/FEATURES.md section 1 only specifies it).
// The headline below is composed from two real fields, the US AQI category and the NEA heat band, and uses no level word of its own.
import { AQ_SCOPE } from "@/lib/aqi/scope";
import RiskBadge, { AQI_WORDS } from "../kit/RiskBadge";
import StateBadge from "../kit/StateBadge";
import { formatDataDate } from "../kit/states";
import Tile from "./Tile";
import { aqiNow, inCityUnits, liveCity } from "./homeLive";
import "./home.css";

export default async function TileHeadlines() {
  const sg = await liveCity("singapore");
  if (!sg) return null;
  const s = sg.snapshot;
  const aqi = aqiNow(sg);
  // a heat band exists only where an agency published one (Singapore); "unclassified" is not a band
  const heat = s.wbgt && s.wbgt.band !== "unclassified" ? { band: s.wbgt.band, shade: inCityUnits(sg, s.wbgt.shadeC) } : null;
  const parts = [aqi ? `${AQI_WORDS[aqi.level]} air` : null, heat ? `${heat.band} heat stress` : null].filter((p): p is string => p !== null);
  if (parts.length === 0) return null;
  const line = parts.join(", ");
  const headline = `${line.charAt(0).toUpperCase()}${line.slice(1)}.`;

  return (
    <Tile id="feat-headlines" span={8} lead="Headlines and reasons." rest="A plain line, then what drives it.">
      <div className="ww-hmock ww-hhead">
        <p className="ww-hhead__line">{headline}</p>
        <p className="ww-hhead__why">why</p>
        <ul className="ww-hhead__list">
          {aqi ? (
            <li className="ww-hhead__row" data-testid="driver-row">
              <span className="ww-hhead__label">air quality</span>
              <RiskBadge kind="aqi" level={aqi.level} value={aqi.value} />
              <StateBadge state={aqi.state} />
              <time className="ww-hhead__date" dateTime={aqi.date}>
                {formatDataDate(aqi.date)}
              </time>
            </li>
          ) : null}
          {heat ? (
            <li className="ww-hhead__row" data-testid="driver-row">
              <span className="ww-hhead__label">heat stress</span>
              <span className="ww-hhead__value">
                {heat.shade.value} {heat.shade.unit} <span className="ww-hhead__sub">in shade</span>
              </span>
              <StateBadge state="unvalidated" whyHref="/methodology" />
              <time className="ww-hhead__date" dateTime={s.asOf}>
                {formatDataDate(s.asOf)}
              </time>
            </li>
          ) : null}
        </ul>
        {aqi ? <p className="ww-cardnote">{AQ_SCOPE}</p> : null}
      </div>
    </Tile>
  );
}
