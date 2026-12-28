import Link from "next/link";
import Placeholder from "../_ww/Placeholder";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import { DOCS } from "@/lib/ww/docs";

export const metadata = {
  title: "Docs | WeatherWarden",
};

export default function DocsPage() {
  return (
    <>
      <PageHeader title="Docs" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "docs" }]} />} />
      <Placeholder />
      <ul className="ww-grid ww-grid--docs" data-testid="docs-list">
        {DOCS.map((d) => (
          <li key={d.slug}>
            <Link className="ww-card" href={`/docs/${d.slug}`}>
              <strong>{d.title}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
