// Tile d: research mode and developer mode. The app needs no login; signing in unlocks both (docs/specs/RESEARCHER_MODE.md and DEV_MODE.md).
// Left, what research mode exports. Right, what developer mode returns: the recorded Singapore snapshot as the API sends it, cut to five lines.
// TODO(phase-3): not built yet. There is no login, no research mode and no API key tier; the API itself is live. The MCP server's tool names
// come from DEV_MODE.md section 3 (get_city_now); mcp/server still exposes the older tool set.
import Tile from "./Tile";
import { liveCity, type Live } from "./homeLive";
import "./home.css";

/** The recorded snapshot as the API sends it, cut to five lines: the field names and values are the snapshot's own. */
function jsonExcerpt(live: Live): string {
  const s = live.snapshot;
  return ["{", `  "city": ${JSON.stringify(s.city)},`, `  "asOf": ${JSON.stringify(s.asOf)},`, `  "now": { "tempC": ${JSON.stringify(s.now.tempC)} }`, "}"].join("\n");
}

export default async function TileModes() {
  const sg = await liveCity("singapore");
  if (!sg) return null;
  return (
    <Tile id="feat-modes" span={7} delay={0.1} lead="Research and developer modes." rest="Sign in for exports, API keys and MCP.">
      <div className="ww-hmodes">
        <div className="ww-hmock ww-hmodes__pane">
          <p className="ww-hmodes__title">research</p>
          <ul className="ww-hmodes__chips">
            <li>csv</li>
            <li>json</li>
            <li>citation</li>
          </ul>
        </div>
        <pre className="ww-hmock ww-hcode ww-hmodes__pane" tabIndex={0}>
          <code>
            <span className="ww-hcode__dim">GET /api/v1/city/{sg.city.slug}</span>
            {"\n"}
            {jsonExcerpt(sg)}
            {"\n"}
            <span className="ww-hcode__dim">mcp get_city_now {sg.city.slug}</span>
          </code>
        </pre>
      </div>
    </Tile>
  );
}
