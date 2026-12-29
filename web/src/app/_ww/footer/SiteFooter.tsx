// The footer, a copy of Zephium's in WeatherWarden's brand: a call to action over a pointer-lit wordmark, then the brand block and three link
// columns, the data notes and credits, and a base bar. Always the night palette, in both themes.
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { FOOTER_GROUPS } from "@/lib/routes";
import { ABOUT, AUTHOR, DOWNLOAD_URL, FOOTER_DISCLAIMER, FOOTER_NOTE, REPO_URL, SOCIALS, TAGLINE } from "@/lib/ww/site";
import ThemeControl from "../ThemeControl";
import FooterMark from "./FooterMark";
import "./footer.css";

export default function SiteFooter({ credits }: { credits?: ReactNode }) {
  return (
    <footer className="ww-footer" data-theme="night" data-testid="ww-footer">
      <section className="ww-footer__inner ww-footer__cta" aria-labelledby="ww-footer-cta" data-testid="footer-cta">
        <h2 id="ww-footer-cta" className="ww-footer__headline">
          Weather you can check.
          <span> Every number, with its source.</span>
        </h2>
        <div className="ww-footer__get">
          <div className="ww-footer__pills">
            {/* TODO(phase-3): the Mac app is not built yet; DOWNLOAD_URL is the Releases page until it is */}
            <a className="ww-footer__pill ww-footer__pill--primary" href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer" data-testid="footer-download">
              Download for Mac
            </a>
            <Link className="ww-footer__pill" href="/docs/api" data-testid="footer-api">
              Read the API docs
            </Link>
          </div>
          <p className="ww-footer__note">{FOOTER_NOTE}</p>
        </div>
      </section>

      <FooterMark />

      <div className="ww-footer__rule">
        <div className="ww-footer__inner ww-footer__top">
          <div className="ww-footer__brand">
            <Link href="/" className="ww-footer__home" aria-label="WeatherWarden home">
              <Image className="ww-footer__logo" src="/brand/logo/wordmark-on-dark.svg" alt="WeatherWarden" width={1526} height={200} unoptimized />
            </Link>
            <p className="ww-footer__tagline" data-testid="footer-tagline">
              {TAGLINE}
            </p>
            <p className="ww-footer__about" data-testid="footer-about">
              {ABOUT}
            </p>
            <ul className="ww-footer__social" aria-label="WeatherWarden on the web">
              {SOCIALS.map((s) => (
                <li key={s.label}>
                  <a href={s.href} aria-label={s.label} target="_blank" rel="noopener noreferrer">
                    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                      <path d={s.path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
            <div className="ww-footer__themebox" data-testid="footer-themebox">
              <p className="ww-footer__head">Theme</p>
              <ThemeControl />
            </div>
          </div>
          <div className="ww-footer__cols">
            {FOOTER_GROUPS.map((group) => (
              <nav className="ww-footer__links" aria-label={group.label} key={group.label}>
                <h2 className="ww-footer__head">{group.label}</h2>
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
              </nav>
            ))}
          </div>
        </div>
      </div>

      <div className="ww-footer__rule ww-footer__rule--soft">
        <div className="ww-footer__inner ww-footer__data">
          <div className="ww-footer__notes">
            <p className="ww-footer__head">About the data</p>
            <p className="ww-footer__disclaimer" data-testid="footer-disclaimer">
              {FOOTER_DISCLAIMER}
            </p>
          </div>
          {credits}
        </div>
      </div>

      <div className="ww-footer__rule ww-footer__rule--soft">
        <div className="ww-footer__inner ww-footer__base">
          <p>
            © WeatherWarden. Code under the{" "}
            <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">
              Apache License 2.0
            </a>
          </p>
          <p>
            Made by{" "}
            <a href={AUTHOR.href} target="_blank" rel="noopener noreferrer">
              {AUTHOR.name}
            </a>{" "}
            and the WeatherWarden team
          </p>
        </div>
      </div>
    </footer>
  );
}
