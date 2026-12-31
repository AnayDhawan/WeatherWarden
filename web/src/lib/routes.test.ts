import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { loadCities } from "./ww/config";
import { DOCS } from "./ww/docs";
import { FOOTER_GROUPS, ROUTES, navGroups, pageArea } from "./routes";

describe("route registry", () => {
  it("lists each path once, rooted at a slash", () => {
    const paths = ROUTES.map(({ path }) => path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) expect(path.startsWith("/")).toBe(true);
  });

  // lighthouserc.json is plain JSON and cannot import the registry, so this is
  // what stops the two lists drifting apart.
  it("flags for Lighthouse exactly the registry routes that lighthouserc.json audits", () => {
    const config = JSON.parse(
      readFileSync(join(process.cwd(), "lighthouserc.json"), "utf8")
    ) as { ci: { collect: { url: string[] } } };
    const audited = config.ci.collect.url.map((u) => new URL(u).pathname);
    const known = new Set(ROUTES.map(({ path }) => path));

    // Dynamic pages such as /embed/ward/C are audited too but are not registry routes.
    const auditedRoutes = audited.filter((path) => known.has(path));
    const flagged = ROUTES.filter(({ lighthouse }) => lighthouse).map(({ path }) => path);
    expect(flagged.sort()).toEqual(auditedRoutes.sort());
  });

  it("lists the cities in the Cities menu from A to Z, after All cities", () => {
    const labels = navGroups(loadCities())[0].items.map((i) => i.label);
    expect(labels[0]).toBe("All cities");
    const names = labels.slice(1);
    expect(names).toEqual([...names].sort((x, y) => x.localeCompare(y, "en")));
    expect(names.length).toBe(loadCities().length);
  });

  // the header menus and the footer row are written out by hand, so this is what keeps them pointing at pages that exist
  it("sends every menu and footer link to a real page", () => {
    const cities = loadCities();
    const real = new Set<string>([...ROUTES.map((r) => r.path), "/settings", "/docs/api", ...cities.map((c) => `/${c.slug}`), ...DOCS.map((d) => `/docs/${d.slug}`)]);
    for (const g of navGroups(cities)) {
      expect(real.has(g.href), g.label).toBe(true);
      expect(g.items[0].href, `${g.label} opens on its own page`).toBe(g.href);
      for (const i of g.items) expect(real.has(i.href), `${g.label}: ${i.href}`).toBe(true);
    }
    for (const g of FOOTER_GROUPS)
      for (const l of g.links) {
        if (l.external) expect(l.href.startsWith("https://github.com/AnayDhawan/WeatherWarden"), l.href).toBe(true);
        else expect(real.has(l.href), l.href).toBe(true);
      }
    // every page in the nav registry is reachable from a menu
    const inMenus = new Set(navGroups(cities).flatMap((g) => g.items.map((i) => i.href)));
    for (const r of ROUTES.filter((r) => r.nav)) expect(inMenus.has(r.path), r.path).toBe(true);
  });
});

describe("page measure", () => {
  it.each(["sources", "methodology", "about", "settings", "design", "cities"])("%s has full width", (path) => {
    expect(pageArea(`/${path}`, loadCities()).fullWidth).toBe(true);
  });
  it.each(["docs", "docs/api", "mumbai", "mumbai/A"])("%s keeps its reading measure", (path) => {
    expect(pageArea(`/${path}`, loadCities()).fullWidth).toBe(false);
  });
});
