// Tile e: the macOS desktop app. The menu bar item and its popover, drawn from the same components the site uses, with the recorded snapshots
// of three cities (docs/BUILD_PLAN.md Mac app, D3-03).
// TODO(phase-3): not built yet. The Mac app does not exist; this popover is drawn from the components the app will reuse.
import { AQ_SCOPE } from "@/lib/aqi/scope";
import PixelPanel from "../kit/PixelPanel";
import RiskBadge from "../kit/RiskBadge";
import Tile from "./Tile";
import { aqiNow, liveCity, nowTemp, type Live } from "./homeLive";
import "./home.css";

export default async function TileMac() {
  const cities = (await Promise.all([liveCity("singapore"), liveCity("berlin"), liveCity("mumbai")])).filter((c): c is Live => c !== null);
  const first = cities[0];
  if (!first) return null;
  const bar = nowTemp(first);
  return (
    <Tile id="feat-mac" span={4} lead="A Mac app." rest="Temperature and air quality in your menu bar.">
      <div className="ww-hmac">
        <div className="ww-hmac__bar" data-theme="night">
          <span>WeatherWarden</span>
          <span className="ww-hmac__item">
            {bar.value} {bar.unit}
          </span>
        </div>
        <PixelPanel flat title="favourites" className="ww-hmock ww-hmac__pop">
          <ul className="ww-hmac__list">
            {cities.map((c) => {
              const t = nowTemp(c);
              const a = aqiNow(c);
              return (
                <li key={c.city.slug}>
                  <span>{c.city.name}</span>
                  <span>
                    {t.value} {t.unit}
                  </span>
                  {a ? <RiskBadge kind="aqi" level={a.level} /> : <span />}
                </li>
              );
            })}
          </ul>
          <p className="ww-cardnote">{AQ_SCOPE}</p>
        </PixelPanel>
      </div>
    </Tile>
  );
}
