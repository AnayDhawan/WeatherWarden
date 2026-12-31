"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { navGroups, pageArea } from "@/lib/routes";
import { THEME_PREPAINT, useTheme } from "@/lib/ww/theme";
import DitherEdge from "./kit/DitherEdge";
import HeroScenery from "./kit/HeroScenery";
import NavMenu from "./NavMenu";
import ScrollThumb from "./ScrollThumb";
import { usePagePath } from "./usePagePath";
import { useHeaderPeek } from "./useHeaderPeek";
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
 * the lit wordmark, the logo and theme control, three columns of links, a base bar). The theme is system (the device decides), day or dark; the footer is always charcoal.
 * On the home page the header stays hidden at the top (the hero carries the logo) and shows solid once the visitor starts scrolling;
 * tabbing into it, or moving a mouse to the top edge of the window, brings it into view too.
 */
export default function WwShell({ children, cities = [] }: { children: ReactNode; cities?: { slug: string; name: string; availability?: "live" | "recorded" | "none" }[] }) {
  const theme = useTheme();
  const scrolled = useSyncExternalStore(subscribeScroll, getScrolled, getScrolledServer);
  const pathname = usePagePath();
  const isHome = pathname === "/";
  // Inner pages (about, cities, docs, settings and the like) start with a thin scenery strip and the nav on top of it. City pages have their own full
  // scene, and the home page its hero, so neither gets the strip. A ward page (/singapore/bukit-timah) draws the same strip itself with the city's
  // picture in it (WardStrip, first in <main>), so its header takes the strip behaviour (clear at the top, solid after a scroll) but the shell draws no band.
  const [firstSegment = "", secondSegment = ""] = pathname.split("/").filter(Boolean);
  const inCity = cities.some((c) => c.slug === firstSegment);
  const wardPage = inCity && secondSegment !== "";
  const hasStrip = !isHome && (!inCity || wardPage);
  const area = pageArea(pathname, cities);
  // On a phone the header is two rows (the wordmark, then the menus) and about 100 px tall. Once the page scrolls, the wordmark row goes up with the page
  // and only the menu row stays: --ww-hdr-shift is how far the header has moved up (ww.css turns it into a translate on phones). Tabbing to the
  // wordmark brings the whole header back (CSS :has(:focus-visible)), so a keyboard user is never left on a link that is off screen.
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    if (!header || typeof window.matchMedia !== "function") return;
    const phone = window.matchMedia("(max-width: 40rem)");
    let frame = 0;
    const apply = () => {
      frame = 0;
      const nav = header.querySelector("nav");
      const inner = header.firstElementChild;
      if (!phone.matches || !nav || !inner) {
        header.style.removeProperty("--ww-hdr-shift");
        return;
      }
      // the first row is everything above the menu row, less the bar's own top padding, which stays
      const row = Math.max(0, nav.offsetTop - (parseFloat(getComputedStyle(inner).paddingTop) || 0));
      header.style.setProperty("--ww-hdr-shift", `${Math.min(Math.max(window.scrollY, 0), row)}px`);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [pathname]);
  // The page scrollbar belongs to <html>, outside the shell, so it gets the theme too (night is the :root default).
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  // At the top of the home page a mouse can bring the hidden header in by moving to the top edge of the window (useHeaderPeek).
  const peek = useHeaderPeek(isHome && !scrolled, headerRef);
  const over = isHome && !scrolled && !peek;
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
      {hasStrip && !wardPage ? (
        <div className="ww-strip" aria-hidden="true" data-testid="page-strip" data-ww-hero>
          <HeroScenery band night />
          <DitherEdge />
        </div>
      ) : null}
      <header
        ref={headerRef}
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
        <main className="ww-main" id="main" tabIndex={-1} data-area={area.name} data-measure={area.fullWidth ? "full" : undefined}>
          {children}
        </main>
      </div>
      <SiteFooter />
      <ScrollThumb />
    </div>
  );
}
