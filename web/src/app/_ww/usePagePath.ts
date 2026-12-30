"use client";
import { usePathname } from "next/navigation";

/** "/index" is the home page's internal name. Vercel builds and regenerates the page under it, so the HTML the server sends sees "/index" while the browser sees "/". */
export function pagePath(pathname: string | null): string {
  return pathname === "/index" ? "/" : (pathname ?? "/");
}

/** The path of the page, the same on the server and in the browser. Use this, not usePathname, to ask "is this the home page?". */
export function usePagePath(): string {
  return pagePath(usePathname());
}
