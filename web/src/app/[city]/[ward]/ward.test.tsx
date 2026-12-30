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

  it("keeps the honesty line exactly, labels the recording, and every number says it is city-level", async () => {
    const { container } = await show("F-S");
    expect(screen.getByTestId("honesty-line")).toHaveTextContent(
      "The numbers here are for the whole city, not measured on your street. Neighbourhood values are modelled from satellite and forecast data."
    );
    expect(screen.getByTestId("replay-label")).toHaveTextContent(/^recorded 2026-11-26 \d{2}:\d{2} UTC, replayed$/);
    expect(container.textContent).not.toMatch(/sample/i);
    expect(screen.getByTestId("station-line")).toHaveTextContent("city level");
    // the snapshot carries the temperature station distance (Mumbai: the airport METAR), so the page prints it
    expect(screen.getByTestId("temp-station-line")).toHaveTextContent(/^nearest temperature station \d+(\.\d)? km$/);
    expect(container.querySelector("[data-copy-slot]")).toBeNull();
    expect(screen.getByTestId("ward-banner")).toBeInTheDocument();
    expect(screen.getByTestId("hourly-strip")).toBeInTheDocument();
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

  it("a ward with no archetype says none is assigned, never a guessed icon", async () => {
    await show("A");
    expect(screen.getByTestId("ward-archetype")).toHaveTextContent("archetype: none assigned");
    expect(screen.queryByTestId("placeholder")).toBeNull();
    expect(screen.getByTestId("ward-archetype").querySelector("img")).toBeNull();
  });
});
