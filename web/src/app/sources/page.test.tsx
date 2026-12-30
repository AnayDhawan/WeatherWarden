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

  it("says what each source allows: commercial use in a chip, redistribution in the text", () => {
    const { container } = render(<SourcesPage />);
    const metar = container.querySelector("li#aviationweather-metar")!;
    expect(flat(metar.querySelector(".ww-sources__chips")!)).toContain("commercial use: unclear");
    expect(flat(metar)).toContain("Redistribution: unclear.");
    expect(flat(container.querySelector("li#open-meteo-forecast .ww-sources__chips")!)).toContain("commercial use: no");
    cleanup();
  });

  it("opens every card with two chips: whether the source is in use and whether commercial use is allowed, each with its word and a marker", () => {
    const { container } = render(<SourcesPage />);
    for (const s of SOURCES) {
      const card = container.querySelector(`li#${s.id}`)!;
      const head = card.querySelector(".ww-sources__head")!;
      // the chips come before the credit, in the head of the card
      const chips = [...head.querySelectorAll(".ww-chip")];
      expect(chips, s.id).toHaveLength(2);
      const [status, commercial] = chips;
      const use = s.commercialUse === "unclear" ? "unclear" : s.commercialUse ? "yes" : "no";
      expect(flat(commercial), s.id).toBe(`commercial use: ${use}`);
      expect(commercial.getAttribute("data-tone"), s.id).toBe(use);
      const active = (s.status ?? "active") === "active";
      expect(flat(status), s.id).toMatch(active ? /^in use$/ : /^not in use/);
      expect(status.getAttribute("data-tone"), s.id).toBe(active ? "yes" : "no");
    }
    // the reason a source is not used is in the chip, in words
    expect(flat(container.querySelector("li#bom-au .ww-sources__chips")!)).toContain("not in use, blocked by its terms");
    expect(flat(container.querySelector("li#met-office-datahub .ww-sources__chips")!)).toContain("not in use");
    cleanup();
  });

  it("keeps the words a visitor should not read out of the chips (no planning words)", () => {
    const { container } = render(<SourcesPage />);
    expect(flat(container)).not.toMatch(/\b(planned|roadmap|soon|coming|not yet|phase)\b/i);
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
