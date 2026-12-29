import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it } from "vitest";
import { loadCities } from "@/lib/ww/config";
import { PLACEHOLDER } from "@/lib/ww/site";
import HomeFaq from "./HomeFaq";
import { FAQ_TOPICS } from "./faqTopics";
import { FEATURED_SLUGS, featuredCities, homeFacts } from "./homeData";
import { HomeCities, HomeFacts, HomeFeatures } from "./HomeSections";

afterEach(cleanup);

describe("home data", () => {
  it("the featured cities are five real cities, in the order listed", () => {
    expect(FEATURED_SLUGS).toHaveLength(5);
    expect(featuredCities().map((c) => c.slug)).toEqual([...FEATURED_SLUGS]);
  });

  it("the four counts come from config and the registry", () => {
    const facts = homeFacts();
    expect(facts.map((f) => f.label)).toEqual(["cities", "time zones", "wards and districts", "data sources"]);
    expect(facts[0].value).toBe(loadCities().length);
    for (const f of facts) expect(f.value).toBeGreaterThan(0);
    expect(facts[1].value).toBeLessThanOrEqual(facts[0].value);
  });
});

describe("home sections", () => {
  it("numbers: four items, each a number over a label", () => {
    render(<HomeFacts />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    for (const li of items) expect(li.querySelectorAll("span")).toHaveLength(2);
  });

  it("cities: five picture cards in order, each a link to its city, and one link to all of them", () => {
    render(<HomeCities />);
    expect(screen.getByRole("heading", { name: "Cities" })).toBeInTheDocument();
    expect(screen.getAllByTestId("stack-card").map((a) => a.getAttribute("href"))).toEqual(FEATURED_SLUGS.map((s) => `/${s}`));
    // the name strip is text, so a card reads as the city's name and country
    expect(screen.getAllByTestId("stack-card")[0]).toHaveTextContent("MumbaiIndia");
    expect(screen.getByTestId("view-more-cities")).toHaveAttribute("href", "/cities");
    expect(document.getElementById("cities")).not.toBeNull();
    expect(document.querySelectorAll("img.ww-cityart--day")).toHaveLength(5);
  });

  it("features: four tiles with a title each; every paragraph is an unwritten copy slot", () => {
    const { container } = render(<HomeFeatures />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Drawn scenes", "Air quality", "Every ward", "Live conditions"]);
    const paragraphs = [...container.querySelectorAll("p")];
    expect(paragraphs.length).toBeGreaterThanOrEqual(5);
    for (const p of paragraphs) {
      expect(p.textContent).toBe(PLACEHOLDER);
      expect(p).toHaveAttribute("data-copy-slot");
    }
    // the air quality tile shows the whole six step scale from the kit
    expect(within(screen.getByTestId("feature-aqi")).getAllByTestId("risk-badge")).toHaveLength(6);
  });
});

describe("home FAQ", () => {
  it("every topic is a button; one answer opens at a time; a closed answer is hidden", () => {
    render(<HomeFaq />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(FAQ_TOPICS.length);
    for (const b of buttons) expect(b).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(buttons[0]);
    expect(buttons[0]).toHaveAttribute("aria-expanded", "true");
    const region = document.getElementById(buttons[0].getAttribute("aria-controls")!)!;
    expect(region).not.toHaveAttribute("hidden");
    expect(region).toHaveAttribute("aria-labelledby", buttons[0].id);
    expect(region.textContent).toBe(PLACEHOLDER);
    fireEvent.click(buttons[1]);
    expect(buttons[0]).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(buttons[0].getAttribute("aria-controls")!)).toHaveAttribute("hidden");
    expect(buttons[1]).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(buttons[1]);
    expect(buttons[1]).toHaveAttribute("aria-expanded", "false");
  });

  it("Escape closes the open answer and leaves a closed one alone", () => {
    render(<HomeFaq />);
    const [first] = screen.getAllByRole("button");
    fireEvent.keyDown(first, { key: "Escape" });
    expect(first).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(first, { key: "Escape" });
    expect(first).toHaveAttribute("aria-expanded", "false");
  });

  it("has no axe structure violations, closed and open", async () => {
    const { container } = render(<HomeFaq />);
    const run = () => axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect((await run()).violations.map((v) => v.id)).toEqual([]);
    fireEvent.click(screen.getAllByRole("button")[2]);
    expect((await run()).violations.map((v) => v.id)).toEqual([]);
  });
});
