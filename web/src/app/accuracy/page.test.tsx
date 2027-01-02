import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import AccuracyPage from "./page";
import { loadCities } from "@/lib/ww/config";

afterEach(cleanup);

describe("/accuracy", () => {
  it("has one row per city, each reading unvalidated with a reason and a link to the city", () => {
    render(<AccuracyPage />);
    const cities = loadCities();
    const rows = screen.getAllByTestId("accuracy-row");
    expect(rows).toHaveLength(cities.length);
    for (const c of cities) {
      const row = document.getElementById(c.slug)!;
      expect(row, c.slug).not.toBeNull();
      expect(within(row).getByRole("link", { name: c.name })).toHaveAttribute("href", `/${c.slug}`);
      expect(within(row).getByTestId("state-badge")).toHaveAttribute("data-state", "unvalidated");
      expect(row.textContent).toMatch(/station readings/);
    }
  });

  it("lists the cities by name", () => {
    render(<AccuracyPage />);
    const names = screen.getAllByTestId("accuracy-row").map((r) => r.querySelector("h2")!.textContent!);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  });

  it("states the 200 hour rule and links the methodology, and shows no score", () => {
    const { container } = render(<AccuracyPage />);
    const text = container.textContent ?? "";
    expect(text).toContain("at least 200 paired hours");
    expect(screen.getByRole("link", { name: "methodology" })).toHaveAttribute("href", "/methodology");
    expect(text).not.toMatch(/\d+(\.\d+)?\s?(%|°C)/);
  });
});
