import Link from "next/link";
import type { ReactNode } from "react";
import { DOCS, type DocSlug } from "@/lib/ww/docs";
import "./docs.css";

/**
 * The frame every docs page sits in: the page header, the body, and previous and next links at the bottom, built from DOCS (the one list of
 * docs pages, in reading order). The hub passes no `current` and gets no links.
 */
export default function DocsFrame({ header, current, children }: { header: ReactNode; current?: DocSlug; children: ReactNode }) {
  const at = current ? DOCS.findIndex((d) => d.slug === current) : -1;
  const prev = at > 0 ? DOCS[at - 1] : null;
  const next = at >= 0 && at < DOCS.length - 1 ? DOCS[at + 1] : null;
  return (
    <div className="ww-docs">
      {header}
      {current ? (
        <nav className="ww-docsnav" aria-label="Docs pages">
          <ul>
            {DOCS.map((doc) => (
              <li key={doc.slug}>
                <Link href={`/docs/${doc.slug}`} aria-current={doc.slug === current ? "page" : undefined}>{doc.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {children}
      {prev || next ? (
        <nav className="ww-docspager" aria-label="Previous and next docs page" data-testid="docs-pager">
          {prev ? (
            <Link href={`/docs/${prev.slug}`} rel="prev" className="ww-docspager__link ww-docspager__link--prev">
              <span className="ww-docspager__dir">previous</span>
              <span className="ww-docspager__title">{prev.title}</span>
            </Link>
          ) : null}
          {next ? (
            <Link href={`/docs/${next.slug}`} rel="next" className="ww-docspager__link ww-docspager__link--next">
              <span className="ww-docspager__dir">next</span>
              <span className="ww-docspager__title">{next.title}</span>
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
