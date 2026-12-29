"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { FOOTER_GROUPS, navGroups } from "@/lib/routes";
import { REPO_URL, TAGLINE } from "@/lib/ww/site";
import { THEME_PREPAINT, useTheme } from "@/lib/ww/theme";
import CopySlot from "./kit/CopySlot";
import NavMenu from "./NavMenu";
import ThemeControl from "./ThemeControl";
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
 * The frame every route shares: skip link, a sticky header with the wordmark and the nav menus, main, and a footer with the logo, the
 * theme control, three columns of links and the data credits. The theme is system (the device decides), day or dark; the footer is always charcoal.
 * On the home page the header stays hidden at the top (the hero carries the logo) and shows solid once the visitor starts scrolling;
 * tabbing into it brings it into view too.
 */
export default function WwShell({ children, credits, cities = [] }: { children: ReactNode; credits?: ReactNode; cities?: { slug: string; name: string }[] }) {
  const theme = useTheme();
  const scrolled = useSyncExternalStore(subscribeScroll, getScrolled, getScrolledServer);
  const pathname = usePathname() ?? "/";
  const isHome = pathname === "/";
  // The page scrollbar belongs to <html>, outside the shell, so it gets the theme too (night is the :root default).
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const over = isHome && !scrolled;
  // Brand rule: the wordmark goes in headers, never next to the monogram.
  const wordmark = theme === "night" || over ? "/brand/logo/wordmark-on-dark.svg" : "/brand/logo/wordmark.svg";

  return (
    <div className="ww-shell" data-theme={theme} data-testid="ww-shell" suppressHydrationWarning>
      {/* sets the theme before the first paint, so a light device or a saved day pick never flashes night */}
      <script dangerouslySetInnerHTML={{ __html: THEME_PREPAINT }} />
      <a className="ww-skip" href="#main">
        Skip to content
      </a>
      <header className={`ww-header${over ? " ww-header--over" : ""}`} data-home={isHome ? "1" : undefined} data-theme={over ? "night" : undefined} data-testid="ww-header">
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
      <footer className="ww-footer" data-theme="night" data-testid="ww-footer">
        <div className="ww-footer__inner">
          <div className="ww-footer__brand">
            <Image className="ww-footer__logo" src="/brand/logo/wordmark-on-dark.svg" alt="WeatherWarden" width={1526} height={200} unoptimized />
            <p className="ww-tagline" data-testid="footer-tagline">
              {TAGLINE}
            </p>
            <ThemeControl />
          </div>
          <nav className="ww-footer__links" aria-label="Footer">
            {FOOTER_GROUPS.map((group) => (
              <div className="ww-footer__col" key={group.label}>
                <p className="ww-footer__head">{group.label}</p>
                <ul>
                  {group.links.map((l) => (
                    <li key={l.href}>
                      {l.external ? (
                        <a href={l.href} target="_blank" rel="noopener noreferrer">
                          {l.label}
                        </a>
                      ) : (
                        <Link href={l.href}>{l.label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="ww-footer__bottom">
            <CopySlot id="footer.disclaimer" className="ww-footer__disclaimer" />
            {credits}
            <p className="ww-footer__legal">
              © WeatherWarden. Code under the <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">Apache License 2.0</a>.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
