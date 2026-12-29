import Link from "next/link";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import { DOCS } from "@/lib/ww/docs";

export const metadata = {
  title: "Docs | WeatherWarden",
};

export default function DocsPage() {
  return (
    <>
      <PageHeader
        title="Docs"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "docs" }]} />}
        lede={
          <p data-testid="docs-lede">
            How to read the numbers, call the API and connect an AI tool. The site, the API and the MCP server read the same snapshots, so they never disagree.
          </p>
        }
      />
      <ul className="ww-grid ww-grid--docs" data-testid="docs-list">
        {DOCS.map((d) => (
          <li key={d.slug}>
            <Link className="ww-card" href={`/docs/${d.slug}`}>
              <strong>{d.title}</strong>
              <span className="ww-muted">{d.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
