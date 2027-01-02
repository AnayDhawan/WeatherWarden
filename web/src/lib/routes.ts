/**
 * The site's pages, in one list. The header nav, the footer's Quick links and
 * the sitemap are all built from it, so adding a page is one entry here.
 *
 * Order is display order for the header. Dynamic pages (/[city], /[city]/[ward],
 * /docs/[slug]) are not listed: the sitemap enumerates them from config and docs.ts.
 */
import { DOCS } from "@/lib/ww/docs";
import { REPO_URL } from "@/lib/ww/site";

export type Route = {
  path: string;
  label: string;
  /** Shown in the header nav. */
  nav: boolean;
  /** Shown under the footer's Quick links. */
  footer: boolean;
  /** Audited by Lighthouse CI. lighthouserc.json lists the URLs; routes.test.ts keeps the two in step. */
  lighthouse: boolean;
  /** Sitemap priority, 0 to 1. */
  priority: number;
  /** Shows pipeline data, so the sitemap stamps it with the last data refresh. */
  dataPage?: boolean;
};

export const ROUTES: readonly Route[] = [
  { path: "/", label: "Home", nav: false, footer: false, lighthouse: true, priority: 1 },
  { path: "/cities", label: "Cities", nav: true, footer: false, lighthouse: true, priority: 0.9 },
  { path: "/dashboard", label: "Dashboard", nav: true, footer: false, lighthouse: true, priority: 0.8 },
  { path: "/docs", label: "Docs", nav: true, footer: false, lighthouse: false, priority: 0.7 },
  { path: "/about", label: "About", nav: true, footer: false, lighthouse: false, priority: 0.5 },
  { path: "/methodology", label: "Methodology", nav: false, footer: false, lighthouse: false, priority: 0.5 },
  { path: "/accuracy", label: "Accuracy", nav: false, footer: false, lighthouse: false, priority: 0.4 },
  { path: "/sources", label: "Sources", nav: false, footer: true, lighthouse: false, priority: 0.4 },
  { path: "/privacy", label: "Privacy", nav: false, footer: true, lighthouse: false, priority: 0.3 },
  { path: "/terms", label: "Terms", nav: false, footer: true, lighthouse: false, priority: 0.3 },
  { path: "/attribution", label: "Attribution", nav: false, footer: true, lighthouse: false, priority: 0.3 },
];

export const NAV_ROUTES = ROUTES.filter((r) => r.nav);
export const FOOTER_ROUTES = ROUTES.filter((r) => r.footer);

export type NavItem = { label: string; href: string; availability?: "live" | "recorded" | "none" };
export type NavGroup = {
  label: string;
  /** The page the group opens on. It is also the first item in the menu. */
  href: string;
  /** Which side of the button the menu lines up with, so a menu near the right edge does not run off the page. */
  align: "start" | "end";
  items: NavItem[];
};

/**
 * The header menus. Each group is a button that opens a list of links (a disclosure, not an ARIA menu), and the first item is the group's own page.
 * The Cities group lists the cities too; the shell passes them in from the config, so this file stays free of the config loader.
 */
export function navGroups(cities: readonly { slug: string; name: string; availability?: NavItem["availability"] }[]): NavGroup[] {
  return [
    { label: "Cities", href: "/cities", align: "end", items: [{ label: "All cities", href: "/cities" }, ...[...cities].sort((x, y) => x.name.localeCompare(y.name, "en")).map((c) => ({ label: c.name, href: `/${c.slug}`, ...(c.availability ? { availability: c.availability } : {}) }))] },
    {
      label: "Data",
      href: "/dashboard",
      align: "start",
      items: [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Methodology", href: "/methodology" },
        { label: "Sources", href: "/sources" },
        { label: "Settings", href: "/settings" },
      ],
    },
    {
      label: "Docs",
      href: "/docs",
      align: "end",
      items: [{ label: "Docs home", href: "/docs" }, ...DOCS.map((d) => ({ label: d.title, href: d.slug === "api" ? "/docs/api" : `/docs/${d.slug}` }))],
    },
    {
      label: "About",
      href: "/about",
      align: "end",
      items: [{ label: "About", href: "/about" }],
    },
  ];
}

export type FooterLink = { label: string; href: string; external?: boolean };
export type FooterGroup = { label: string; links: readonly FooterLink[] };

/** The footer's three link columns, to the right of the brand block. External links open in a new tab. */
export const FOOTER_GROUPS: readonly FooterGroup[] = [
  {
    label: "Product",
    links: [
      { label: "Cities", href: "/cities" },
      { label: "Dashboard", href: "/dashboard" },
      { label: "Settings", href: "/settings" },
      { label: "About", href: "/about" },
    ],
  },
  {
    label: "Resources",
    links: [
      { label: "Docs", href: "/docs" },
      { label: "API", href: "/docs/api" },
      { label: "Methodology", href: "/methodology" },
      { label: "Accuracy", href: "/accuracy" },
      { label: "Sources and credits", href: "/sources" },
      { label: "Source code", href: REPO_URL, external: true },
      { label: "Report an issue", href: `${REPO_URL}/issues/new/choose`, external: true },
      { label: "Contributing", href: `${REPO_URL}/blob/main/CONTRIBUTING.md`, external: true },
    ],
  },
  {
    label: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Attribution", href: "/attribution" },
      { label: "Apache License 2.0", href: `${REPO_URL}/blob/main/LICENSE`, external: true },
      { label: "Brand and art licence", href: `${REPO_URL}/blob/main/brand/LICENSE`, external: true },
      { label: "Security policy", href: `${REPO_URL}/blob/main/SECURITY.md`, external: true },
      { label: "Code of conduct", href: `${REPO_URL}/blob/main/CODE_OF_CONDUCT.md`, external: true },
    ],
  },
];

/** Whether `pathname` is on `path` or beneath it. The home page matches only itself. */
export function isActiveRoute(pathname: string, path: string): boolean {
  return path === "/" ? pathname === "/" : pathname.startsWith(path);
}

/** The part of the site a page belongs to. It gives each part a quiet tone of its own: a teal one for docs, an emerald one for the data pages, a blend for the rest. */
export type AreaName = "docs" | "data" | "site";

const DATA_PAGES = new Set(["cities", "dashboard", "sources", "accuracy", "methodology", "embed", "card"]);
/** Pages whose text runs the whole width of the page column instead of stopping at 65 characters. Docs and the data pages with a scene keep the shorter line. */
const FULL_WIDTH_PAGES = new Set(["sources", "accuracy", "methodology", "about", "settings", "design", "cities"]);

/** Which part of the site `pathname` is in, and whether its text uses the full column. A city or a ward page is a data page. */
export function pageArea(pathname: string, cities: readonly { slug: string }[] = []): { name: AreaName; fullWidth: boolean } {
  const first = pathname.split("/")[1] ?? "";
  const name: AreaName = first === "docs" ? "docs" : DATA_PAGES.has(first) || cities.some((c) => c.slug === first) ? "data" : "site";
  return { name, fullWidth: FULL_WIDTH_PAGES.has(first) };
}
