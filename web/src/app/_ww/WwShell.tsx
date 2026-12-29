"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { navGroups } from "@/lib/routes";
import { THEME_PREPAINT, useTheme } from "@/lib/ww/theme";
import DitherEdge from "./kit/DitherEdge";
import HeroScenery from "./kit/HeroScenery";
import NavMenu from "./NavMenu";
import ScrollThumb from "./ScrollThumb";
import SiteFooter from "./footer/SiteFooter";
import "./ww.css";
import "./kit/kit.css";

/** True as soon as the visitor has scrolled at all, so the home page's hidden nav (wordmark and links together) can slide in. Server and first paint: false (at the top). */
function subscribeScroll(cb: () => void) {
  window.addEventListener("scroll", cb, { passive: true });
  window.addEventListener("resize", cb);
  return () => {
    window.removeEventListener("scroll", cb);
    window.removeEventListener("resize", cb);
  };
}
const getScrolled = () => window.scrollY > 0;
const getScrolledServer = () => false;

/**
 * The frame every route shares: skip link, a sticky header with the wordmark and the nav menus, main, and the footer (SiteFooter: a call to action,
 * the lit wordmark, the logo and theme control, three columns of links, the data credits). The theme is system (the device decides), day or dark; the footer is always charcoal.
 * On the home page the header stays hidden at the top (the hero carries the logo) and shows solid once the visitor starts scrolling;
 * tabbing into it brings it into view too.
 */
export default function WwShell({ children, credits, cities = [] }: { children: ReactNode; credits?: ReactNode; cities?: { slug: string; name: string }[] }) {
  const theme = useTheme();
  const scrolled = useSyncExternalStore(subscribeScroll, getScrolled, getScrolledServer);
  const pathname = usePathname() ?? "/";
  const isHome = pathname === "/";
  // Inner pages (about, cities, docs, settings and the like) start with a thin scenery strip and the nav on top of it. City and ward pages have
  // their own full scene, and the home page its hero, so neither gets the strip.
  const firstSegment = pathname.split("/")[1] ?? "";
  const hasStrip = !isHome && !cities.some((c) => c.slug === firstSegment);
  // The page scrollbar belongs to <html>, outside the shell, so it gets the theme too (night is the :root default).
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const over = isHome && !scrolled;
  // On a strip page the bar is clear over the picture at the top (night colours, the strip is always night art) and turns solid on the first scroll.
  const onStrip = hasStrip && !scrolled;
  // Brand rule: the wordmark goes in headers, never next to the monogram.
  const wordmark = theme === "night" || over || onStrip ? "/brand/logo/wordmark-on-dark.svg" : "/brand/logo/wordmark.svg";

  return (
    <div className="ww-shell" data-theme={theme} data-testid="ww-shell" suppressHydrationWarning>
      {/* sets the theme before the first paint, so a light device or a saved day pick never flashes night */}
      <script dangerouslySetInnerHTML={{ __html: THEME_PREPAINT }} />
      <a className="ww-skip" href="#main">
        Skip to content
      </a>
      {hasStrip ? (
        <div className="ww-strip" aria-hidden="true" data-testid="page-strip">
          <HeroScenery band night />
          <DitherEdge />
        </div>
      ) : null}
      <header
        className={`ww-header${over ? " ww-header--over" : ""}${hasStrip ? " ww-header--strip" : ""}`}
        data-home={isHome ? "1" : undefined}
        data-strip={hasStrip ? (onStrip ? "top" : "solid") : undefined}
        data-theme={over || onStrip ? "night" : undefined}
        data-testid="ww-header"
      >
        <div className="ww-header__inner">
          <Link href="/" className="ww-home-link" aria-label="WeatherWarden home" tabIndex={over ? -1 : undefined}>
            <Image className="ww-wordmark-img" src={wordmark} alt="" width={1526} height={200} unoptimized priority />
          </Link>
          <NavMenu groups={navGroups(cities)} />
        </div>
      </header>
      <div className="ww-wrap">
        <main className="ww-main" id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <SiteFooter credits={credits} />
      <ScrollThumb />
    </div>
  );
}
