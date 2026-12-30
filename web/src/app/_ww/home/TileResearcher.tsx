// Tile d: researcher mode. One mode, opened with a login, that gives API keys, the MCP server, developer tools, exports and a ward dashboard
// (the Mumbai ward dashboard first). The website and the Mac app need no login.
// The mock is a small ward dashboard strip for Mumbai: the city's recorded number once, with its state and date, then three real BMC wards
// (code and first locality, from config/wards/mumbai.yaml), each marked modelled, then the endpoint and the export chips.
// A ward has no value of its own in the recording (docs/WARD_SNAPSHOT.md: a ward shows its city's numbers), so no ward row carries a number.
// TODO(phase-3): not built yet. There is no login, no research mode, no API key tier, no developer tools and no ward dashboard; the ward
// API route and the recorded data are real. The ward values the dashboard will show are modelled from satellite and forecast data.
import { loadWards } from "@/lib/ww/config";
import StateBadge from "../kit/StateBadge";
import { formatDataDate } from "../kit/states";
import Tile from "./Tile";
import { liveCity, nowTemp } from "./homeLive";
import "./home.css";

const ROWS = 3;

export default async function TileResearcher() {
  const mumbai = await liveCity("mumbai");
  if (!mumbai) return null;
  const temp = nowTemp(mumbai);
  const wards = loadWards(mumbai.city.slug).slice(0, ROWS);
  const first = wards[0];
  if (!first) return null;

  return (
    <Tile id="feat-researcher" span={7} delay={0.1} lead="Researcher mode." rest="A login opens API keys, MCP, developer tools and ward dashboards.">
      <div className="ww-hmock ww-hres">
        <div className="ww-hres__head">
          <strong>{mumbai.city.name}</strong>
          <span className="ww-hres__temp">
            {temp.value} {temp.unit}
          </span>
          <StateBadge state={temp.state} />
          <time className="ww-hres__date" dateTime={temp.date}>
            {formatDataDate(temp.date)}
          </time>
        </div>
        <ul className="ww-hres__wards" data-testid="ward-rows">
          {wards.map((w) => (
            <li key={w.id} className="ww-hres__ward">
              <span className="ww-hres__code">{w.name}</span>
              <span className="ww-hres__area">{w.areas[0] ?? w.name}</span>
              <StateBadge state="modelled" />
            </li>
          ))}
        </ul>
        <div className="ww-hres__foot">
          <code className="ww-hres__key">
            GET /api/v1/city/{mumbai.city.slug}/ward/{first.id}
          </code>
          <ul className="ww-hres__chips">
            <li>csv</li>
            <li>json</li>
            <li>citation</li>
          </ul>
        </div>
      </div>
    </Tile>
  );
}
