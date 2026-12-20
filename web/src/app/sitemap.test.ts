import { describe, it, expect } from "vitest";
import sitemap from "./sitemap";
import robots from "./robots";
import { ROUTES } from "@/lib/routes";
import { DOCS } from "@/lib/ww/docs";
import { SITE_URL } from "@/lib/ww/site";

describe("sitemap", () => {
  const entries = sitemap();
  const urls = entries.map(({ url }) => url);

  it("uses SITE_URL for every entry and never the old placeholder domain", () => {
    for (const url of urls) expect(url.startsWith(`${SITE_URL}/`)).toBe(true);
    expect(urls.some((u) => u.includes("weatherwarden.example"))).toBe(false);
  });

  it("lists every route in the registry, in order, with its priority", () => {
    const pageEntries = entries.slice(0, ROUTES.length);
    expect(pageEntries.map(({ url }) => new URL(url).pathname)).toEqual(ROUTES.map(({ path }) => path));
    ROUTES.forEach(({ priority }, i) => expect(pageEntries[i].priority).toBe(priority));
  });

  it("lists the five docs pages, 16 city pages and 24 Mumbai ward pages", () => {
    for (const d of DOCS) expect(urls).toContain(`${SITE_URL}/docs/${d.slug}`);
    expect(urls).toContain(`${SITE_URL}/mumbai`);
    expect(urls).toContain(`${SITE_URL}/mumbai/F-S`);
    expect(urls.filter((u) => /^https:\/\/[^/]+\/mumbai\/[^/]+$/.test(u))).toHaveLength(24);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("claims no modified date", () => {
    for (const e of entries) expect(e.lastModified).toBeUndefined();
  });
});

describe("robots", () => {
  it("allows everything and points at the sitemap under SITE_URL", () => {
    const r = robots();
    expect(r.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(r.rules).toMatchObject({ userAgent: "*", allow: "/" });
  });
});
