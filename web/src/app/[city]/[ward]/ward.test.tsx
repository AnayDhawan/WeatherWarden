import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { loadWards } from "@/lib/ww/config";
import WardPage from "./page";

async function show(ward: string) {
  return render(await WardPage({ params: Promise.resolve({ city: "mumbai", ward }) }));
}

describe("ward page", () => {
  it("every Mumbai ward has a route", () => {
    expect(loadWards("mumbai")).toHaveLength(24);
  });

  it("keeps the honesty line exactly, labels sample data, and every number says it is city-level", async () => {
    const { container } = await show("F-S");
    expect(screen.getByTestId("honesty-line")).toHaveTextContent(
      "Nothing on this page is measured. Neighbourhood values are modelled from satellite and forecast data, not measured on your street."
    );
    expect(screen.getByTestId("sample-label")).toHaveTextContent("sample data");
    expect(screen.getByTestId("station-line")).toHaveTextContent("city level");
    // the snapshot carries the temperature station distance (Mumbai: the airport METAR), so the page prints it instead of the placeholder
    expect(container.textContent).toMatch(/nearest temperature station \d+(\.\d)? km/);
    expect(container.querySelector('[data-copy-slot="ward.temperature-station"]')).toBeNull();
    expect(screen.getByTestId("ward-banner")).toBeInTheDocument();
    expect(screen.getByTestId("hourly-strip")).toBeInTheDocument();
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it("an archetype not decided yet shows the copy placeholder, never a guessed icon", async () => {
    await show("A");
    expect(screen.getByTestId("ward-archetype")).toHaveTextContent("Placeholder: final copy not written yet.");
    expect(screen.getByTestId("ward-archetype").querySelector("img")).toBeNull();
  });
});
