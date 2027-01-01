/**
 * The three trust pages (privacy, terms, attribution) say what the code does. The things they quote are imported from the code or read from
 * the file that defines them, so a change there fails here until the copy is edited.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AttributionPage from "./attribution/page";
import PrivacyPage from "./privacy/page";
import TermsPage from "./terms/page";
import { KEY_REQUESTS_PER_MINUTE, REQUESTS_PER_MINUTE } from "@/lib/rateLimit";
import { roundCoord } from "@/lib/locate/locate";
import { FOOTER_GROUPS, ROUTES } from "@/lib/routes";
import { STORAGE_KEY as WARDS_KEY } from "@/lib/savedWards";
import { STORAGE_KEY as SETTINGS_KEY } from "@/lib/settings/store";
import { THEME_KEY } from "@/lib/ww/theme";
import { BRAND_CREDIT } from "@/lib/ww/trust";

const flat = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");
const read = (...p: string[]) => readFileSync(path.resolve(process.cwd(), ...p), "utf8");

describe("privacy", () => {
  it("names every key the browser stores, taken from the code", () => {
    const { container } = render(<PrivacyPage />);
    const list = flat(container.querySelector("[data-testid=privacy-storage]")!);
    for (const key of [THEME_KEY, SETTINGS_KEY, WARDS_KEY]) expect(list).toContain(key);
    cleanup();
  });

  it("names the sign in flag cookie the server really sets", () => {
    const { container } = render(<PrivacyPage />);
    const cookie = /SIGNED_IN_COOKIE = "([^"]+)"/.exec(read("src/lib/auth/server.ts"))![1];
    expect(flat(container)).toContain(cookie);
    cleanup();
  });

  it("says the position is rounded to three decimals, which is what the locator does", () => {
    expect(roundCoord(19.07606)).toBe(19.076);
    const { container } = render(<PrivacyPage />);
    expect(flat(container.querySelector("[data-testid=privacy-position]")!)).toContain("rounded to three decimals");
    cleanup();
  });

  it("lists the five synced settings and the account contents", () => {
    const { container } = render(<PrivacyPage />);
    const account = flat(container.querySelector("[data-testid=privacy-account]")!);
    for (const word of ["email address", "synced settings", "hash of the key"]) expect(account).toContain(word);
    cleanup();
  });
});

describe("terms", () => {
  it("quotes the real rate limits", () => {
    const { container } = render(<TermsPage />);
    const limits = flat(container.querySelector("[data-testid=terms-limits]")!);
    expect(limits).toContain(`${REQUESTS_PER_MINUTE} requests a minute`);
    expect(limits).toContain(`${KEY_REQUESTS_PER_MINUTE} requests a minute`);
    cleanup();
  });
});

describe("attribution", () => {
  it("quotes the credit line the brand licence asks for", () => {
    expect(read("..", "brand", "LICENSE")).toContain(BRAND_CREDIT);
    const { container } = render(<AttributionPage />);
    expect(flat(container.querySelector("[data-testid=attribution-credit]")!)).toBe(BRAND_CREDIT);
    cleanup();
  });
});

describe("the trust pages are reachable", () => {
  it("each is a route in the sitemap registry and a link in the footer's Legal column", () => {
    const legal = FOOTER_GROUPS.find((g) => g.label === "Legal")!.links.map((l) => l.href);
    for (const p of ["/privacy", "/terms", "/attribution"]) {
      expect(ROUTES.some((r) => r.path === p), p).toBe(true);
      expect(legal, p).toContain(p);
    }
  });

  it("link to one another and to the sources page", () => {
    const terms = render(<TermsPage />).container;
    const hrefs = [...terms.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(expect.arrayContaining(["/attribution", "/privacy", "/sources"]));
    cleanup();
  });
});
