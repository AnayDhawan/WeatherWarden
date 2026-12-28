import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Placeholder from "../../_ww/Placeholder";
import Breadcrumb from "../../_ww/kit/Breadcrumb";
import PageHeader from "../../_ww/kit/PageHeader";
import { DOCS, docBySlug } from "@/lib/ww/docs";

export const dynamicParams = false;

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
  if (!doc) notFound();
  return (
    <>
      <PageHeader title={doc.title} breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "docs", href: "/docs" }, { label: doc.title }]} />} />
      <Placeholder />
    </>
  );
}
