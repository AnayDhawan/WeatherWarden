"use client";
// The footer's call to action: the headline with the two pills. It belongs to the home page only, so it renders nothing anywhere else.
// The page path is known while the page is built (usePagePath maps Vercel's "/index" to "/"), so the right page is in the HTML the visitor first sees and nothing flashes in or out.
import Link from "next/link";
import { usePagePath } from "../usePagePath";
import { DOWNLOAD_URL, FOOTER_NOTE } from "@/lib/ww/site";

export default function FooterCta() {
  if (usePagePath() !== "/") return null;
  return (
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
  );
}
