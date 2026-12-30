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
<iframe src="${SITE_URL}/embed/mumbai" title="Mumbai weather" width="400" height="380" style="border:0"></iframe>`,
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

/**
 * The client packages, shown on /docs/getting-started: an install line and a three line example each. The names are decided in
 * docs/decisions/PACKAGES.md and the examples are the ones in clients/typescript/README.md, clients/python/README.md and mcp/server/README.md.
 * TODO(publish): packages are not on npm or PyPI yet. Nothing on screen says so; delete this note when the first publish is done.
 */
export type ClientPackage = { id: string; title: string; install: Recipe; example: Recipe };

export const CLIENT_PACKAGES: readonly ClientPackage[] = [
  {
    id: "client-typescript",
    title: "TypeScript",
    install: { id: "client-typescript-install", title: "Install the TypeScript client", language: "sh", code: "npm install weatherwarden" },
    example: {
      id: "client-typescript-use",
      title: "Use the TypeScript client",
      language: "ts",
      code: `import { WeatherWarden } from "weatherwarden";
const mumbai = await new WeatherWarden().city("mumbai"); // new WeatherWarden({ apiKey }) with a researcher mode key
console.log(mumbai.now, mumbai.attribution);`,
    },
  },
  {
    id: "client-python",
    title: "Python",
    install: { id: "client-python-install", title: "Install the Python client", language: "sh", code: "pip install weatherwarden" },
    example: {
      id: "client-python-use",
      title: "Use the Python client",
      language: "python",
      code: `from weatherwarden import WeatherWarden
mumbai = WeatherWarden().city("mumbai")  # WeatherWarden(api_key=...) with a researcher mode key
print(mumbai["now"], mumbai["attribution"])`,
    },
  },
  {
    id: "client-mcp",
    title: "MCP server",
    install: { id: "client-mcp-install", title: "Run the MCP server", language: "sh", code: "npx weatherwarden-mcp" },
    example: {
      id: "client-mcp-use",
      title: "Add the MCP server to a client",
      language: "json",
      code: `{ "mcpServers": { "weatherwarden": { "command": "npx", "args": ["weatherwarden-mcp"] } } }`,
    },
  },
];
