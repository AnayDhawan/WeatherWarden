"use client";
// The home page's city stack: five picture cards fanned in a staircase, the first city in front. Each card is a link to its city page.
// Hover and focus lift a card in CSS. The only script is a one-time "now on screen" flag that plays the fly-in when the stack is scrolled to.
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import CityArt from "../CityArt";
import "./home.css";

export type StackCity = { slug: string; name: string; country: string };

export default function CityStack({ cities }: { cities: StackCity[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="ww-stackwrap" data-seen={seen ? "1" : undefined} data-testid="city-stack">
      <ul className="ww-stack" style={{ "--n": cities.length } as CSSProperties}>
        {cities.map((c, i) => (
          <li key={c.slug} className="ww-stack__item" style={{ "--i": i } as CSSProperties}>
            <Link className="ww-stack__card" href={`/${c.slug}`} data-testid="stack-card">
              <span className="ww-stack__head">
                <strong>{c.name}</strong>
                <span>{c.country}</span>
              </span>
              <CityArt slug={c.slug} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
