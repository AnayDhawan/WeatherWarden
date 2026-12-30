/** No visitor ever reads a TODO or a raw code: every city page, a ward page with and without an archetype, /methodology and /dashboard. */
import { cleanup, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CityPage from "@/app/[city]/page";
import WardPage from "@/app/[city]/[ward]/page";
import MethodologyPage from "@/app/methodology/page";
import DashboardPage from "@/app/dashboard/page";
import SourcesPage from "@/app/sources/page";
import FooterCredits from "./FooterCredits";
import SiteFooter from "./footer/SiteFooter";
import { loadCities } from "@/lib/ww/config";
import { LABELLED_CODES, plainCode } from "@/lib/ww/labels";
import { leaks, textOutsideCode } from "@/lib/ww/visibleText";

// the footer shows its call to action on the home page only: pretend to be there, so its words are checked too
vi.mock("next/navigation", async (orig) => ({ ...(await orig<typeof import("next/navigation")>()), usePathname: () => "/" }));

const check = (label: string, el: Element) => {
  expect(leaks(textOutsideCode(el)), label).toEqual([]);
  cleanup();
};

describe("no TODO and no raw codes on public pages", () => {
  it("the rule catches what it should and lets English through", () => {
    expect(leaks("note: baseline-model-unavailable")).toEqual(["baseline-model-unavailable"]);
    expect(leaks("skipped: OPENAQ_API_KEY is not set")).toEqual(["OPENAQ_API_KEY"]);
    expect(leaks("PM2.5 and PM10, US AQI, O3, NO2, WBGT, CPCB, GODL-India")).toEqual([]);
    expect(leaks("archetype: TODO")).toEqual(["TODO"]);
    expect(leaks("waits for R-8X, see P8-01, QW4 and W1-13")).toEqual(["R-8X", "P8-01", "QW4", "W1-13"]);
    expect(leaks("PM2.5 and PM10, US AQI, O3, NO2")).toEqual([]);
    expect(leaks("Open-Meteo forecast (multi-model), real-time data, Delhi-NCR, 2026-11-26 14:15 UTC")).toEqual([]);
  });

  it("every labelled code reads as words", () => {
    for (const c of LABELLED_CODES) expect(leaks(plainCode(c)), c).toEqual([]);
    expect(plainCode("some-new-code")).toBe("some new code");
  });

  for (const c of loadCities()) {
    it(`city page: ${c.slug}`, async () => {
      const { container } = render(await CityPage({ params: Promise.resolve({ city: c.slug }) }));
      check(c.slug, container);
    });
  }

  it("ward pages, with and without an archetype", async () => {
    for (const ward of ["A", "F-S"]) {
      const { container } = render(await WardPage({ params: Promise.resolve({ city: "mumbai", ward }) }));
      check(`mumbai/${ward}`, container);
    }
  });

  it("ward pages of the other cities with a registry", async () => {
    for (const [city, ward] of [["singapore", "ang-mo-kio"], ["new-york-city", "staten-island-3"], ["san-francisco", "district-11"]]) {
      const { container } = render(await WardPage({ params: Promise.resolve({ city, ward }) }));
      check(`${city}/${ward}`, container);
    }
  });

  it("every city page shows a skipped key as words, never as a setting name (the 11 San Francisco ward pages included)", async () => {
    const { container } = render(await CityPage({ params: Promise.resolve({ city: "san-francisco" }) }));
    expect(container.textContent).toContain("skipped: no access key is set");
    check("san-francisco", container);
    for (let n = 1; n <= 11; n++) check(`san-francisco/district-${n}`, render(await WardPage({ params: Promise.resolve({ city: "san-francisco", ward: `district-${n}` }) })).container);
  });

  it("the footer credits and /sources, rendered from the registry, carry no code and no setting name", () => {
    check("footer credits", render(<FooterCredits />).container);
    // the whole footer, with its credits where the layout puts them: the call to action, the link columns, the disclaimer and the base bar
    check("site footer", render(<SiteFooter credits={<FooterCredits />} />).container);
    check("sources", render(<SourcesPage />).container);
  });

  it("methodology and dashboard", async () => {
    check("methodology", render(<MethodologyPage />).container);
    check("dashboard", render(await DashboardPage()).container);
  });
});
