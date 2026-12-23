import { cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FooterCredits from "../_ww/FooterCredits";
import SourcesPage from "./page";
import { SOURCES } from "@/lib/data/registry/sources";

const flat = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ");

// A source added to the registry without a credit line fails here (and in registry/sources.test.ts); nothing on these pages is hand-listed.
describe("/sources is the registry", () => {
  it("shows every source's attribution, licence, terms link and an anchor", () => {
    const { container } = render(<SourcesPage />);
    const text = flat(container);
    for (const s of SOURCES) {
      const li = container.querySelector(`li#${s.id}`);
      expect(li, s.id).not.toBeNull();
      const own = flat(li!);
      const credit = s.attribution.replace(/\s+\(https?:\/\/[^)\s]+\)$/, "");
      expect(own, s.id).toContain(credit);
      expect(own, s.id).toContain(s.license);
      expect(li!.querySelector(`a[href="${s.termsUrl}"]`), s.id).not.toBeNull();
    }
    expect(text).toContain("Weather data by Open-Meteo.com");
  });

  it("links the Open-Meteo credit to open-meteo.com, as its terms ask", () => {
    const { getAllByRole } = render(<SourcesPage />);
    const link = getAllByRole("link", { name: "Weather data by Open-Meteo.com" })[0];
    expect(link).toHaveAttribute("href", "https://open-meteo.com/");
  });

  it("says what each source allows: commercial use and redistribution", () => {
    const { container } = render(<SourcesPage />);
    expect(flat(container.querySelector("li#aviationweather-metar")!)).toContain("Commercial use: unclear. Redistribution: unclear.");
    expect(flat(container.querySelector("li#open-meteo-forecast")!)).toContain("Commercial use: no.");
    cleanup();
  });
});

describe("the footer credits the sources that provide data", () => {
  it("has the attribution of every active source and none of the planned or blocked ones", () => {
    const { container } = render(<FooterCredits />);
    const text = flat(container);
    for (const s of SOURCES) {
      const credit = s.attribution.replace(/\s+\(https?:\/\/[^)\s]+\)$/, "");
      if ((s.status ?? "active") === "active") expect(text, s.id).toContain(credit);
      else expect(container.querySelector(`[data-source="${s.id}"]`), s.id).toBeNull();
    }
    expect(text).toContain("CAMS ENSEMBLE");
    expect(text).toContain("Quelle: Deutscher Wetterdienst");
    expect(container.querySelector('a[href="https://open-meteo.com/"]')).not.toBeNull();
  });
});
