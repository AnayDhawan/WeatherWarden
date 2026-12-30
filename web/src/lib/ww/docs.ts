/** The docs pages: slug, title and the one line shown under it on /docs, in display order. The only list of them. */
export const DOCS = [
  { slug: "getting-started", title: "Getting started", summary: "Read a city page, make one API call and find the developer tools." },
  { slug: "data-and-methods", title: "Data and methods", summary: "Where each number comes from, how fresh it is and what its state means." },
  { slug: "api", title: "API", summary: "Endpoints, parameters, limits and the OpenAPI description." },
  { slug: "mcp", title: "MCP", summary: "Connect an AI tool to the same data the site shows." },
  { slug: "recipes", title: "Recipes", summary: "Copy and paste examples: a README badge, a chat message, Home Assistant, an embed and the terminal." },
  { slug: "faq", title: "FAQ", summary: "Short answers on cost, accounts, privacy, licences and wrong numbers." },
] as const;

export type DocSlug = (typeof DOCS)[number]["slug"];

export function docBySlug(slug: string): (typeof DOCS)[number] | null {
  return DOCS.find((d) => d.slug === slug) ?? null;
}
