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

  it("says ward values are modelled and the city panel is the city's own reading, labels the recording, and dates every number", async () => {
    const { container } = await show("F-S");
    expect(screen.getByTestId("honesty-line")).toHaveTextContent(
      "Ward values are modelled from satellite and forecast data, not measured on your street. The panel marked city level is Mumbai's own reading, observed or modelled as its badges say, with its date."
    );
    // no sentence claims nothing is measured while an observed value is on the page
    expect(container.textContent).not.toMatch(/nothing on this page is measured/i);
    expect(screen.getByTestId("replay-label")).toHaveTextContent(/^recorded 2026-11-26 \d{2}:\d{2} UTC, replayed/);
    expect(container.textContent).not.toMatch(/sample/i);
    expect(screen.getByTestId("scope-line")).toHaveTextContent("Mumbai's own reading, not a value for this ward.");
    expect(screen.getByText(/^city level, (observed|modelled|stale)/)).toBeInTheDocument();
    // the snapshot carries the temperature station distance (Mumbai: the airport METAR), so the page prints it
    expect(screen.getByTestId("temp-station-line")).toHaveTextContent(/^temperature: nearest station \d+(\.\d)? km$/);
    expect(screen.getByTestId("station-line")).toHaveTextContent(/^air quality: /);
    expect(container.querySelector("[data-copy-slot]")).toBeNull();
    // the header is the dashboard's: the city's art strip, then breadcrumb, title (no "Ward " prefix for a named ward), lede
    expect(screen.getByTestId("ward-strip")).toHaveAttribute("data-ww-hero");
    expect(screen.getByTestId("ward-strip").querySelector('img[src="/city-art/mumbai-day.png"]')).not.toBeNull();
    expect(screen.getByTestId("page-head")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ward F/S");
    expect(screen.getByTestId("ward-lede")).toHaveTextContent("Ward in Mumbai");
    expect(screen.getByTestId("hourly-strip")).toBeInTheDocument();
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it("a named ward is the whole title, and its lede names the city's own unit", async () => {
    render(await WardPage({ params: Promise.resolve({ city: "singapore", ward: "bukit-timah" }) }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Bukit Timah$/);
    expect(screen.getByTestId("ward-lede")).toHaveTextContent("Planning area in Singapore");
  });

  it("a ward with no archetype says none is assigned, never a guessed icon", async () => {
    await show("A");
    expect(screen.getByTestId("ward-archetype")).toHaveTextContent("archetype: none assigned");
    expect(screen.queryByTestId("placeholder")).toBeNull();
    expect(screen.getByTestId("ward-archetype").querySelector("img")).toBeNull();
  });
});
