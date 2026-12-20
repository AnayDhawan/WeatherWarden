import Link from "next/link";

export type Crumb = { label: string; href?: string };

/** Where you are. The last item is the current page and is not a link. */
export default function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav className="ww-crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${c.label}-${i}`}>
              {last || !c.href ? <span aria-current={last ? "page" : undefined}>{c.label}</span> : <Link href={c.href}>{c.label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
