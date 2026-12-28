"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { FOOTER_GROUPS, navGroups } from "@/lib/routes";
import { REPO_URL, TAGLINE } from "@/lib/ww/site";
import CopySlot from "./kit/CopySlot";
import NavMenu from "./NavMenu";
import "./ww.css";
import "./kit/kit.css";

type Theme = "night" | "day";

const STORAGE_KEY = "ww-theme";
const listeners = new Set<() => void>();
let current: Theme | null = null;

function readStored(): Theme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "day" ? "day" : "night";
  } catch {
    return "night";
  }
}

function getSnapshot(): Theme {
  if (current === null) current = readStored();
  return current;
}

function getServerSnapshot(): Theme {
  return "night";
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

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

function setTheme(next: Theme) {
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage can be blocked. The choice then lasts for this page view only.
  }
  listeners.forEach((l) => l());
}

/** Sun and moon drawings (lucide style: 24 px grid, 2 px round strokes), kept as inline SVG so there is no icon dependency. */
function SunIcon() {
  return (
    <svg className="ww-switch__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg className="ww-switch__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

/** The theme switch: a sun and a moon on a teal to emerald track, with a charcoal knob under the current one. On means day. It lives in the footer. */
function ThemeSwitch({ theme, testId }: { theme: Theme; testId: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === "day"}
      className="ww-switch"
      data-theme-state={theme}
      onClick={() => setTheme(theme === "night" ? "day" : "night")}
      data-testid={testId}
    >
      <span className="ww-sr">Day theme</span>
      <span className="ww-switch__knob" aria-hidden="true" />
      <span className="ww-switch__slot ww-switch__slot--day" aria-hidden="true">
        <SunIcon />
      </span>
      <span className="ww-switch__slot ww-switch__slot--night" aria-hidden="true">
        <MoonIcon />
      </span>
    </button>
  );
}

/**
 * The frame every route shares: skip link, a sticky header with the wordmark and the nav menus, main, and a footer with the logo, the
 * theme switch, three columns of links and the data credits. Night by default; day is a toggle.
 * On the home page the header stays hidden at the top (the hero carries the logo) and shows solid once the visitor starts scrolling;
 * tabbing into it brings it into view too.
 */
export default function WwShell({ children, credits, cities = [] }: { children: ReactNode; credits?: ReactNode; cities?: { slug: string; name: string }[] }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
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
    <div className="ww-shell" data-theme={theme} data-testid="ww-shell">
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
      <footer className="ww-footer" data-testid="ww-footer">
        <div className="ww-footer__inner">
          <div className="ww-footer__brand">
            {/* both artworks, switched by the theme in CSS: weather off-white and warden emerald at night, charcoal and teal by day */}
            <Image className="ww-footer__logo ww-footer__logo--night" src="/brand/logo/wordmark-on-dark.svg" alt="WeatherWarden" width={1526} height={200} unoptimized />
            <Image className="ww-footer__logo ww-footer__logo--day" src="/brand/logo/wordmark.svg" alt="WeatherWarden" width={1526} height={200} unoptimized />
            <p className="ww-tagline" data-testid="footer-tagline">
              {TAGLINE}
            </p>
            <ThemeSwitch theme={theme} testId="theme-toggle" />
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
