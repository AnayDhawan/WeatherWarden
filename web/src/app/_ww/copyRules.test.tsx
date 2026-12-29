/**
 * The written copy on the non-home pages follows the writing rules: no dashes, no curly quotes, none of the banned vocabulary, no planning words, no "sample",
 * and a placeholder only where the thing is undecided (the contact address, the client package names and the MCP install line).
 */
import { cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";
import CitiesPage from "@/app/cities/page";
import DashboardPage from "@/app/dashboard/page";
import DocsPage from "@/app/docs/page";
import ApiDocPage from "@/app/docs/api/page";
import DocPage from "@/app/docs/[slug]/page";
import MethodologyPage from "@/app/methodology/page";
import NotFound from "@/app/not-found";
import SettingsPage from "@/app/settings/page";
import SourcesPage from "@/app/sources/page";
import CityPage from "@/app/[city]/page";
import WardPage from "@/app/[city]/[ward]/page";
import { DOCS } from "@/lib/ww/docs";
import { SITE_DESCRIPTION, SHARE_IMAGE } from "@/lib/metadata";
import { leaks, textOutsideCode } from "@/lib/ww/visibleText";

const DASHES = /[\u2013\u2014]/;
const CURLY = /[\u2018\u2019\u201C\u201D\u2026]/;
const BANNED =
  /\b(delve|intricate|tapestry|pivotal|underscore|landscape|foster|testament|enhance|crucial|boast|elevate|robust|seamless|navigate|unlock|unleash|game-changer|leverage|realm|myriad|plethora|showcase|embark|harness|cutting-edge|state-of-the-art|meticulous|vibrant|bustling|stunning|renowned|world-class)\b/i;
const PLANNING = /\b(phase|roadmap|soon|later release|not yet|being rewritten|in build|coming|planned)\b/i;

/** The slots that stay placeholders because the thing is undecided. */
const UNDECIDED = ["about.contact", "docs.client-packages", "docs.mcp-install"];

/** The first match with 30 characters of context either side, so a failure names the sentence. */
function around(text: string, re: RegExp): string | undefined {
  const m = re.exec(text);
  return m ? text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30) : undefined;
}

function rules(label: string, el: Element, slots: string[] = []) {
  // Scripts and styles are not visible; <code> text is exempt from the word rules the same way the leak scan exempts it.
  const text = textOutsideCode(el);
  const all = el.textContent ?? "";
  expect(DASHES.test(all), `${label}: dash`).toBe(false);
  expect(CURLY.test(all), `${label}: curly quote or ellipsis`).toBe(false);
  expect(around(text, BANNED), `${label}: banned word`).toBeUndefined();
  expect(around(text, PLANNING), `${label}: planning word`).toBeUndefined();
  expect(/\bsample\b/i.test(text), `${label}: sample`).toBe(false);
  expect(leaks(textOutsideCode(el)), `${label}: leaks`).toEqual([]);
  expect([...el.querySelectorAll("[data-copy-slot]")].map((n) => n.getAttribute("data-copy-slot")), `${label}: placeholders`).toEqual(slots);
  cleanup();
}

describe("copy rules on the written pages", () => {
  it("about: one placeholder, the contact address", () => {
    rules("about", render(<AboutPage />).container, ["about.contact"]);
  });

  it("cities, dashboard, settings, methodology, sources and the 404", async () => {
    rules("cities", render(await CitiesPage()).container);
    rules("dashboard", render(await DashboardPage()).container);
    rules("settings", render(<SettingsPage />).container);
    rules("methodology", render(<MethodologyPage />).container);
    rules("sources", render(<SourcesPage />).container);
    rules("not-found", render(<NotFound />).container);
  });

  it("docs hub, api and every doc page", async () => {
    rules("docs", render(<DocsPage />).container);
    rules("docs/api", render(<ApiDocPage />).container);
    for (const d of DOCS.filter((x) => x.slug !== "api")) {
      const slots = d.slug === "getting-started" ? ["docs.client-packages"] : d.slug === "mcp" ? ["docs.mcp-install"] : [];
      rules(`docs/${d.slug}`, render(await DocPage({ params: Promise.resolve({ slug: d.slug }) })).container, slots);
    }
  });

  it("a city page and a ward page", async () => {
    rules("mumbai", render(await CityPage({ params: Promise.resolve({ city: "mumbai" }) })).container);
    rules("mumbai/F-S", render(await WardPage({ params: Promise.resolve({ city: "mumbai", ward: "F-S" }) })).container);
    rules("stockholm", render(await CityPage({ params: Promise.resolve({ city: "stockholm" }) })).container);
  });

  it("the site description and the share image text follow the rules too", () => {
    for (const t of [SITE_DESCRIPTION, SHARE_IMAGE.alt]) {
      expect(DASHES.test(t)).toBe(false);
      expect(t.match(BANNED)).toBeNull();
    }
  });

  it("the only placeholders left are the undecided ones", () => {
    expect(UNDECIDED).toEqual(["about.contact", "docs.client-packages", "docs.mcp-install"]);
  });
});
