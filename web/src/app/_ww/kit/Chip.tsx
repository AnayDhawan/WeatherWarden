import Link from "next/link";
import type { ReactNode } from "react";

/** How a chip that answers a yes or no question is marked: a filled square for yes, a hollow one for no, a dashed one for unclear. The word always says it too. */
export type ChipTone = "yes" | "no" | "unclear";

/** A small lowercase label with a border. Pass `href` to make it a link, `tone` to put a small yes, no or unclear marker before the word. */
export default function Chip({ children, href, className, tone }: { children: ReactNode; href?: string; className?: string; tone?: ChipTone }) {
  const cls = `ww-chip${className ? ` ${className}` : ""}`;
  if (href) {
    return (
      <Link className={cls} href={href} data-tone={tone}>
        {children}
      </Link>
    );
  }
  return (
    <span className={cls} data-tone={tone}>
      {children}
    </span>
  );
}
