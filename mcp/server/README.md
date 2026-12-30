# weatherwarden-mcp

MCP server for [WeatherWarden](https://github.com/AnayDhawan/WeatherWarden): current weather and air quality for 16 cities.

## Run it

Not on npm yet. From a clone:

```bash
cd mcp/server
npm ci
npm run build
```

```json
{
  "mcpServers": {
    "weatherwarden": { "command": "node", "args": ["/absolute/path/to/mcp/server/dist/index.js"] }
  }
}
```

## Tools

| Tool | Returns |
|---|---|
| `get_city_now` | current weather, air quality, heat estimate |
| `get_air_quality` | concentrations and indices |
| `get_accuracy` | validation status (`not-validated` for now) |

Each takes `city` (a slug) and returns the numbers, `provenance` or `attribution`, and `limits`.

## Settings

| Variable | Default |
|---|---|
| `WEATHERWARDEN_BASE_URL` | `https://weather-warden.vercel.app` |
| `WEATHERWARDEN_API_KEY` | none. A developer key raises the rate limit |

Apache-2.0.
