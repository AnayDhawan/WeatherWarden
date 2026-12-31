// Tile c: share cards. A card for any city, drawn the way docs/specs/FEATURES.md section 5 lays one out: the city picture, the name, a few stats
// that each say what they are, the data date with its source. The numbers are the recorded Singapore snapshot.
// brand/product/ward-card holds template art whose numbers are illustrative and say so, so it is not used here.
// TODO(phase-3): not built yet. The share and embed card route does not exist; this card is drawn from the same components the route will use.
import { AQ_SCOPE } from "@/lib/aqi/scope";
import CityArt from "../CityArt";
import StateBadge from "../kit/StateBadge";
import { formatDataDate } from "../kit/states";
import Tile from "./Tile";
import { aqiNow, liveCity, nowTemp, sourceFor } from "./homeLive";
import "./home.css";

export default async function TileShare() {
  const sg = await liveCity("singapore");
  if (!sg) return null;
  const s = sg.snapshot;
  const temp = nowTemp(sg);
  const aqi = aqiNow(sg);
  const stats = [
    { label: "temperature", value: `${temp.value} ${temp.unit}`, state: temp.state },
    ...(aqi ? [{ label: "air quality", value: String(aqi.value), state: aqi.state }] : []),
  ];

  return (
    <Tile id="feat-share" span={4} delay={0.1} lead="Share cards." rest="A card per city, with its source.">
      <div className="ww-hmock ww-hshare">
        <p className="ww-hshare__name">
          <strong>{sg.city.name}</strong>
        </p>
        <CityArt slug={sg.city.slug} />
        <ul className="ww-hshare__stats">
          {stats.map((x) => (
            <li key={x.label} className="ww-hshare__stat">
              <span className="ww-hshare__label">{x.label}</span>
              <span className="ww-hshare__value">{x.value}</span>
              <StateBadge state={x.state} />
            </li>
          ))}
        </ul>
        {aqi ? <p className="ww-cardnote">{AQ_SCOPE}</p> : null}
        <p className="ww-hshare__foot">
          {sourceFor(sg, "temp-obs") ?? "recorded"}, <time dateTime={s.asOf}>{formatDataDate(s.asOf)}</time>
        </p>
      </div>
    </Tile>
  );
}
