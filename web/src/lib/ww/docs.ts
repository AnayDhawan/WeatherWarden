/** The docs pages: slug and title, in display order. The only list of them. */
export const DOCS = [
  { slug: "getting-started", title: "Getting started" },
  { slug: "data-and-methods", title: "Data and methods" },
  { slug: "api", title: "API" },
  { slug: "mcp", title: "MCP" },
  { slug: "recipes", title: "Recipes" },
  { slug: "faq", title: "FAQ" },
] as const;

export type DocSlug = (typeof DOCS)[number]["slug"];

export function docBySlug(slug: string): (typeof DOCS)[number] | null {
  return DOCS.find((d) => d.slug === slug) ?? null;
}
