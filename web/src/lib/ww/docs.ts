/**
 * The docs pages: slug, title and the one line shown under it on /docs, in display order. The only list of them.
 * Keep the summaries close in length (60 to 90 characters): the hub shows them in equal cards.
 */
export const DOCS = [
  { slug: "getting-started", title: "Getting started", summary: "Read a city page, make one API call, install a client and set up researcher mode." },
  { slug: "data-and-methods", title: "Data and methods", summary: "Where each number comes from, how fresh it is and what its state means." },
  { slug: "api", title: "API", summary: "Endpoints, parameters, limits, keys and the OpenAPI description." },
  { slug: "mcp", title: "MCP", summary: "Connect an AI tool to the same snapshots the site and the API read." },
  { slug: "recipes", title: "Recipes", summary: "Copy and paste a badge, a chat bot, a Home Assistant sensor, an embed and a curl call." },
  { slug: "faq", title: "FAQ", summary: "Short answers on cost, accounts, privacy, licences and wrong numbers." },
] as const;

export type DocSlug = (typeof DOCS)[number]["slug"];

export function docBySlug(slug: string): (typeof DOCS)[number] | null {
  return DOCS.find((d) => d.slug === slug) ?? null;
}
