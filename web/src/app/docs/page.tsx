import Link from "next/link";
import Placeholder from "../_ww/Placeholder";
import { DOCS } from "@/lib/ww/docs";

export const metadata = {
  title: "Docs | WeatherWarden",
};

export default function DocsPage() {
  return (
    <>
      <h1>Docs</h1>
      <Placeholder />
      <ul className="ww-list" data-testid="docs-list">
        {DOCS.map((d) => (
          <li key={d.slug}>
            <Link href={`/docs/${d.slug}`}>{d.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
