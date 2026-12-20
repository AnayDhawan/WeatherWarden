import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Common = { variant?: "primary" | "ghost"; children: ReactNode; className?: string };
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Common> & { href?: undefined };
type AsLink = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common> & { href: string };

/** Primary (outlined, accent border) or ghost. A button, or a link when `href` is given. Never red. */
export default function Button(props: AsButton | AsLink) {
  const { variant = "primary", children, className, href, ...rest } = props;
  const cls = `ww-btn ww-btn--${variant}${className ? ` ${className}` : ""}`;
  if (href !== undefined) {
    return (
      <Link className={cls} href={href} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      {children}
    </button>
  );
}
