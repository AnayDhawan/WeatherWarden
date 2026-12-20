import Link from "next/link";
import type { ReactNode } from "react";

/** A small lowercase label with a border. Pass `href` to make it a link. */
export default function Chip({ children, href, className }: { children: ReactNode; href?: string; className?: string }) {
  const cls = `ww-chip${className ? ` ${className}` : ""}`;
  if (href) {
    return (
      <Link className={cls} href={href}>
        {children}
      </Link>
    );
  }
  return <span className={cls}>{children}</span>;
}
