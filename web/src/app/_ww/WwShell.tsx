"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { FOOTER_ROUTES, NAV_ROUTES, isActiveRoute } from "@/lib/routes";
import { TAGLINE } from "@/lib/ww/site";
import ConditionGlyph from "./kit/ConditionGlyph";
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

/** True as soon as the visitor has scrolled at all, so the home page's hidden nav (wordmark, links and switch together) can slide in. Server and first paint: false (at the top). */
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

/** The pixel switch: sun on the left, moon on the right, a knob on the current theme. On means day. */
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
      <span className="ww-switch__slot ww-switch__slot--day">
        <ConditionGlyph name="clear-day" />
      </span>
      <span className="ww-switch__slot ww-switch__slot--night">
        <ConditionGlyph name="clear-night" />
      </span>
    </button>
  );
}

/**
 * The frame every route shares: skip link, a sticky header with the wordmark, nav and theme switch, main, and a footer with
 * explore, data and preference columns, then the data credits. Night by default; day is a toggle.
 * On the home page the header stays hidden at the top (the hero carries the logo) and shows solid once the visitor starts scrolling;
 * tabbing into it brings it into view too.
 */
export default function WwShell({ children, credits }: { children: ReactNode; credits?: ReactNode }) {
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
            <Image className="ww-wordmark-img" src={wordmark} alt="" width={185} height={22} unoptimized priority />
          </Link>
          {/* markup order is the reading and Tab order at every width: wordmark, switch, then the links (#44) */}
          <div className="ww-header__actions">
            <ThemeSwitch theme={theme} testId="theme-toggle" />
          </div>
          <nav aria-label="Main">
            {NAV_ROUTES.map(({ path, label }) => (
              <Link key={path} href={path} aria-current={isActiveRoute(pathname, path) ? "page" : undefined}>
                {label}
              </Link>
            ))}
            {/* settings is a page like the others, so it sits in the nav; on a phone that leaves the wordmark and the switch one row to themselves */}
            <Link href="/settings" aria-current={isActiveRoute(pathname, "/settings") ? "page" : undefined} data-testid="settings-link">
              Settings
            </Link>
          </nav>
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
            <Image className="ww-footer__logo ww-footer__logo--night" src="/brand/logo/wordmark-on-dark.svg" alt="WeatherWarden" width={185} height={22} unoptimized />
            <Image className="ww-footer__logo ww-footer__logo--day" src="/brand/logo/wordmark.svg" alt="WeatherWarden" width={185} height={22} unoptimized />
            <p className="ww-tagline" data-testid="footer-tagline">
              {TAGLINE}
            </p>
          </div>
          <nav className="ww-footer__col" aria-label="Footer: explore">
            <p className="ww-footer__head">explore</p>
            <ul className="ww-footer__list">
              <li>
                <Link href="/">Home</Link>
              </li>
              {NAV_ROUTES.map(({ path, label }) => (
                <li key={path}>
                  <Link href={path}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav className="ww-footer__col" aria-label="Footer: data">
            <p className="ww-footer__head">data</p>
            <ul className="ww-footer__list">
              {FOOTER_ROUTES.map(({ path, label }) => (
                <li key={path}>
                  <Link href={path}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ww-footer__col ww-footer__prefs">
            <p className="ww-footer__head">theme</p>
            <ThemeSwitch theme={theme} testId="theme-toggle-footer" />
          </div>
          {credits}
        </div>
      </footer>
    </div>
  );
}
