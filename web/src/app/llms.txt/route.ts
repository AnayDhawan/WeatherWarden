// GET /llms.txt: a short map of the data and docs for language models (llmstxt.org).
import { loadCities } from "@/lib/ww/config";
import { SITE_URL } from "@/lib/ww/site";

export const dynamic = "force-static";

export function GET() {
  const lines = [
    "# WeatherWarden",
    "",
    "> E2E Worldwide Weather Data. Weather, air quality and heat numbers for 16 cities, each with its sources.",
    "",
    "Values are for a whole city. Each number says whether it was observed or modelled. Accuracy is not validated yet.",
    "Show the `attribution` lines of an answer wherever its data is shown.",
    "",
    "## API",
    "",
    `- [OpenAPI description](${SITE_URL}/docs/api/openapi.json): every endpoint and field`,
    `- [API page](${SITE_URL}/docs/api): limits and keys`,
    `- [Cities](${SITE_URL}/api/v1/cities): the slugs every endpoint takes`,
    "",
    "## Docs",
    "",
    `- [Recipes](${SITE_URL}/docs/recipes): README badge, chat bot, Home Assistant`,
    `- [MCP server](${SITE_URL}/docs/mcp): get_city_now, get_air_quality, get_accuracy`,
    `- [Sources and licences](${SITE_URL}/sources)`,
    `- [Attribution](${SITE_URL}/attribution): how to credit the data, the art and the code`,
    `- [Terms](${SITE_URL}/terms): limits and fair use`,
    "",
    "## Cities",
    "",
    ...loadCities().map((c) => `- [${c.name}](${SITE_URL}/api/v1/city/${c.slug}): ${c.country}`),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
