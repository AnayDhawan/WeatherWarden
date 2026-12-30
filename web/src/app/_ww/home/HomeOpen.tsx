// Section five: "Built in the open." Head on the left, four link rows on the right: icon, name, one line, arrow, hairlines.
// No form, no avatars, no star count.
import Link from "next/link";
import type { ReactNode } from "react";
import { REPO_URL } from "@/lib/ww/site";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import "./home.css";

/** 16 px line icons on a 24 unit grid, drawn with straight strokes to sit with the pixel type. */
const ICONS: Record<string, ReactNode> = {
  code: <path d="M8 6 2 12l6 6M16 6l6 6-6 6" />,
  issue: (
    <>
      <path d="M3 3h18v14H8l-5 4z" />
      <path d="M12 7v4M12 13v1" />
    </>
  ),
  api: <path d="M8 3H5v6l-2 3 2 3v6h3M16 3h3v6l2 3-2 3v6h-3" />,
  data: (
    <>
      <path d="M4 5h16v4H4zM4 11h16v4H4zM4 17h16v4H4z" />
      <path d="M7 7h1M7 13h1M7 19h1" />
    </>
  ),
};

const ROWS: { name: string; line: string; href: string; icon: keyof typeof ICONS; external?: boolean }[] = [
  { name: "Source code", line: "Apache 2.0.", href: REPO_URL, icon: "code", external: true },
  { name: "Report an issue", line: "Found a wrong number?", href: `${REPO_URL}/issues/new/choose`, icon: "issue", external: true },
  { name: "API reference", line: "Every endpoint.", href: "/docs/api", icon: "api" },
  { name: "Data sources", line: "Every provider.", href: "/sources", icon: "data" },
];

function Body({ name, line, icon }: { name: string; line: string; icon: keyof typeof ICONS }) {
  return (
    <>
      <svg className="ww-hopen__icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" aria-hidden="true">
        {ICONS[icon]}
      </svg>
      <span className="ww-hopen__name">{name}</span>
      <span className="ww-hopen__line">{line}</span>
      <svg className="ww-hopen__arrow" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M2 8h11M9 4l4 4-4 4" />
      </svg>
    </>
  );
}

export default function HomeOpen() {
  return (
    <section className="ww-home-section ww-hopen" aria-labelledby="home-open" data-ground="b" data-testid="home-open">
      <Reveal>
        <SectionHead id="home-open" first="Built in" second="the open." />
      </Reveal>
      <Reveal delay={0.1}>
        <ul className="ww-hopen__list">
          {ROWS.map((r) => (
            <li key={r.name}>
              {r.external ? (
                <a className="ww-hopen__row" href={r.href} target="_blank" rel="noopener noreferrer">
                  <Body name={r.name} line={r.line} icon={r.icon} />
                </a>
              ) : (
                <Link className="ww-hopen__row" href={r.href}>
                  <Body name={r.name} line={r.line} icon={r.icon} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
