import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Breadcrumb from "../../_ww/kit/Breadcrumb";
import PageHeader from "../../_ww/kit/PageHeader";
import { DOC_BODIES } from "../../_ww/docs/DocContent";
import { DOCS, docBySlug } from "@/lib/ww/docs";
import { MCP_SETUP, RECIPES, type Recipe } from "@/lib/ww/recipes";
import CodeRecipe from "../../_ww/docs/CodeRecipe";
import DocsFrame from "../../_ww/docs/DocsFrame";

export const dynamicParams = false;

const CODE: Record<string, readonly Recipe[]> = { recipes: RECIPES, mcp: [MCP_SETUP] };

// "api" has its own page at /docs/api.
export function generateStaticParams() {
  return DOCS.filter((d) => d.slug !== "api").map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const doc = docBySlug(slug);
  return { title: doc ? `${doc.title} | WeatherWarden` : "WeatherWarden" };
}

export default async function DocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = docBySlug(slug);
  const body = DOC_BODIES[slug];
  if (!doc || !body) notFound();
  return (
    <DocsFrame
      current={doc.slug}
      header={
        <PageHeader
          title={doc.title}
          breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "docs", href: "/docs" }, { label: doc.title }]} />}
          lede={<p data-testid="doc-lede">{doc.summary}</p>}
        />
      }
    >
      {body()}
      {(CODE[slug] ?? []).map((r) => (
        <CodeRecipe key={r.id} recipe={r} />
      ))}
    </DocsFrame>
  );
}
