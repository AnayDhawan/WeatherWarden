"use client";
// The table of contents: a sticky list at 1024 and up, a folded "on this page" panel below that. The link of the section being read is marked
// (aria-current), found with an IntersectionObserver; anchors are plain links, so the keyboard and no-JS both work.
import { useEffect, useState } from "react";

export default function Toc({ items }: { items: Array<{ id: string; title: string }> }) {
  const [current, setCurrent] = useState(items[0]?.id ?? "");
  useEffect(() => {
    // older browsers and tests: no observer, so the first link stays marked
    if (typeof IntersectionObserver === "undefined") return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = items.find((i) => seen.get(i.id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: "-80px 0px -60% 0px" },
    );
    for (const i of items) {
      const el = document.getElementById(i.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [items]);
  const list = (
    <ol className="ww-toc__list">
      {items.map((i) => (
        <li key={i.id}>
          <a href={`#${i.id}`} aria-current={current === i.id ? "true" : undefined}>
            {i.title}
          </a>
        </li>
      ))}
    </ol>
  );
  return (
    <nav className="ww-toc" aria-label="on this page">
      <p className="ww-toc__head">on this page</p>
      <div className="ww-toc__wide">{list}</div>
      <details className="ww-toc__fold">
        <summary>on this page</summary>
        {list}
      </details>
    </nav>
  );
}
