import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it } from "vitest";
import { browserSettings } from "@/lib/settings/browser";
import UnitsControl from "./UnitsControl";

beforeEach(() => {
  act(() => {
    browserSettings().reset();
  });
});

describe("UnitsControl", () => {
  it("is one radio group with three options, auto first, and auto is on by default", () => {
    render(<UnitsControl cityUnits="metric" />);
    const group = screen.getByRole("radiogroup", { name: "Units" });
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(group).toContainElement(radios[0]);
    expect(radios.map((r) => r.getAttribute("value"))).toEqual(["city", "metric", "imperial"]);
    expect(screen.getByTestId("units-city")).toBeChecked();
    expect(screen.getByTestId("units-metric")).not.toBeChecked();
  });

  it("names the auto option after the city's own unit so a screen reader hears what auto means", () => {
    const { unmount } = render(<UnitsControl cityUnits="metric" />);
    expect(screen.getByRole("radio", { name: "city default (°C)" })).toBeInTheDocument();
    unmount();
    render(<UnitsControl cityUnits="us" />);
    expect(screen.getByRole("radio", { name: "city default (°F)" })).toBeInTheDocument();
  });

  it("saves the choice to the shared settings, the same value /settings reads", () => {
    render(<UnitsControl cityUnits="metric" />);
    fireEvent.click(screen.getByTestId("units-imperial"));
    expect(browserSettings().get().units).toBe("imperial");
    expect(screen.getByTestId("units-imperial")).toBeChecked();
    fireEvent.click(screen.getByTestId("units-metric"));
    expect(browserSettings().get().units).toBe("metric");
    fireEvent.click(screen.getByTestId("units-city"));
    expect(browserSettings().get().units).toBe("city");
  });

  it("picks up a change made elsewhere (the settings page)", () => {
    render(<UnitsControl cityUnits="metric" />);
    act(() => {
      browserSettings().set({ units: "imperial" });
    });
    expect(screen.getByTestId("units-imperial")).toBeChecked();
  });

  it("has no axe violations", async () => {
    const { container } = render(<UnitsControl cityUnits="metric" />);
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});
