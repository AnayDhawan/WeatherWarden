// The footer, a copy of Zephium's in WeatherWarden's brand: a call to action (the home page only) over a pointer-lit wordmark, then the brand block and
// three link columns, and a base bar. The data credits and the notes about the data live on /sources (one link in the Resources column). Always the night palette, in both themes.
import Image from "next/image";
import Link from "next/link";
import { FOOTER_GROUPS } from "@/lib/routes";
import { ABOUT, AUTHOR, FOOTER_SAFETY, REPO_URL, TAGLINE } from "@/lib/ww/site";
import ThemeControl from "../ThemeControl";
import FooterCta from "./FooterCta";
import FooterMark from "./FooterMark";
import "./footer.css";

export default function SiteFooter() {
  return (
    <footer className="ww-footer" data-theme="night" data-testid="ww-footer">
      <FooterCta />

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
        <div className="ww-footer__inner ww-footer__base">
          <div className="ww-footer__legal">
            <p>
              © WeatherWarden. Code under the{" "}
              <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">
                Apache License 2.0
              </a>
            </p>
            <p className="ww-footer__safety" data-testid="footer-safety">
              {FOOTER_SAFETY}
            </p>
          </div>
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
