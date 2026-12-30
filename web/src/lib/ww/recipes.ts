// Copy and paste examples for the public API, shown on /docs/recipes and /docs/mcp.
import { SITE_URL } from "./site";

const API = `${SITE_URL}/api/v1`;
const badgeQuery = new URLSearchParams({ url: `${API}/city/singapore`, query: "$.now.tempC", suffix: " C", label: "Singapore" });

export type Recipe = { id: string; title: string; language: string; code: string };

export const RECIPES: readonly Recipe[] = [
  {
    id: "readme-badge",
    title: "README badge",
    language: "markdown",
    code: `[![Singapore temperature](https://img.shields.io/badge/dynamic/json?${badgeQuery})](${SITE_URL}/singapore)
Weather data by [Open-Meteo.com](https://open-meteo.com/), all sources: ${SITE_URL}/sources`,
  },
  {
    id: "chat-bot",
    title: "Slack or Discord message",
    language: "js",
    code: `// bot.mjs: WEBHOOK_URL=<incoming webhook> node bot.mjs singapore
const city = process.argv[2] ?? "singapore";
const s = await (await fetch("${API}/city/" + city)).json();
if (!s.now) throw new Error(s.error ?? "no data");
const air = s.aq.usAqi ? ", US AQI " + s.aq.usAqi.value + " (" + s.aq.kind + ")" : "";
const text = city + ": " + s.now.tempC + " C" + air + ", " + s.asOf + "\\n" + s.attribution.join("; ");
const url = process.env.WEBHOOK_URL;
const body = url.includes("discord") ? { content: text.slice(0, 2000) } : { text };
await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });`,
  },
  {
    id: "home-assistant",
    title: "Home Assistant sensor",
    language: "yaml",
    code: `# configuration.yaml
rest:
  - resource: ${API}/city/singapore
    scan_interval: 900
    sensor:
      - name: "Singapore temperature"
        value_template: "{{ value_json.now.tempC }}"
        unit_of_measurement: "°C"
        device_class: temperature
      - name: "Singapore US AQI"
        value_template: "{{ value_json.aq.usAqi.value }}"
        device_class: aqi`,
  },
  {
    id: "embed",
    title: "Embed widget",
    language: "html",
    code: `<!-- add ?theme=day for the light version -->
<iframe src="${SITE_URL}/embed/mumbai" title="Mumbai weather" width="320" height="420" style="border:0"></iframe>`,
  },
  {
    id: "terminal",
    title: "Terminal",
    language: "sh",
    code: `curl ${SITE_URL.replace("https://", "")}/mumbai -L`,
  },
];

export const MCP_SETUP: Recipe = {
  id: "mcp-setup",
  title: "Run the MCP server",
  language: "json",
  code: `// git clone, then: cd mcp/server && npm ci && npm run build
{
  "mcpServers": {
    "weatherwarden": { "command": "node", "args": ["/absolute/path/to/mcp/server/dist/index.js"] }
  }
}`,
};
