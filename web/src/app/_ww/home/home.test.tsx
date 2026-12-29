import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadCities } from "@/lib/ww/config";
import { PLACEHOLDER, REPO_URL } from "@/lib/ww/site";
import HomeFaq from "./HomeFaq";
import Reveal from "./Reveal";
import StateWheel from "./StateWheel";
import { FAQ_TOPICS } from "./faqTopics";
import { BEYOND, PLATES, STATUS_WORDS } from "./homeFeatures";
import { FEATURED_SLUGS, cityCount, featuredCities, homeFacts } from "./homeData";
import { HomeBeyond, HomeCities, HomeFacts, HomeFeatures, HomeHonest, HomeOpen, HomeRoadmap } from "./HomeSections";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("home data", () => {
  it("the featured cities are five real cities, in the order listed", () => {
    expect(FEATURED_SLUGS).toHaveLength(5);
    expect(featuredCities().map((c) => c.slug)).toEqual([...FEATURED_SLUGS]);
  });

  it("the four counts come from config and the registry", () => {
    const facts = homeFacts();
    expect(facts.map((f) => f.label)).toEqual(["cities", "time zones", "wards and districts", "data sources"]);
    expect(facts[0].value).toBe(loadCities().length);
    expect(cityCount()).toBe(loadCities().length);
    for (const f of facts) expect(f.value).toBeGreaterThan(0);
    expect(facts[1].value).toBeLessThanOrEqual(facts[0].value);
  });
});

describe("feature copy", () => {
  const everything = () => [
    ...PLATES.flatMap((p) => [p.title, p.lede, ...p.items.flatMap((f) => [f.name, f.text])]),
    ...Object.values(BEYOND).flatMap((b) => [b.lead, b.text]),
  ];

  it("the three plates go live, in build, planned, each with a title, a line and features that have a name and a sentence", () => {
    expect(PLATES.map((p) => p.status)).toEqual(["live", "build", "planned"]);
    expect(Object.keys(STATUS_WORDS)).toEqual(["live", "build", "planned"]);
    for (const p of PLATES) {
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.items.length).toBeGreaterThanOrEqual(7);
      for (const f of p.items) {
        expect(f.name.length).toBeGreaterThan(2);
        expect(f.text.length).toBeGreaterThan(20);
        expect(f.text).toMatch(/[.)]$/);
      }
    }
    // no feature is listed twice, and none is claimed in two phases
    const names = PLATES.flatMap((p) => p.items.map((f) => f.name));
    expect(new Set(names).size).toBe(names.length);
  });

  it("follows the writing rules: no em or en dashes, none of the banned vocabulary", () => {
    const banned = /\b(delve|intricate|tapestry|pivotal|underscore|foster|testament|crucial|robust|seamless|unlock|unleash|game-changer|leverage|realm|myriad|plethora|showcase|embark|harness|cutting-edge|state-of-the-art|meticulous|vibrant|bustling)\b/i;
    for (const text of everything()) {
      expect(text).not.toMatch(/[\u2013\u2014]/);
      expect(text).not.toMatch(banned);
    }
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
    // the lede is still an unwritten slot
    expect(document.querySelector("[data-copy-slot='home.cities-lede']")).toHaveTextContent(PLACEHOLDER);
  });

  it("features: a head with a dim second clause, the city count in the lede, and three live cards that each carry a status", () => {
    render(<HomeFeatures />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("A scene for every city. A source for every number.");
    expect(screen.getByTestId("home-features")).toHaveTextContent(`for ${cityCount()} cities`);
    for (const id of ["feature-scenes", "feature-aqi", "feature-source"]) {
      const card = screen.getByTestId(id);
      expect(within(card).getByTestId("feature-status")).toHaveTextContent("live");
      expect(card.querySelector("strong")).not.toBeNull();
    }
    // the air quality card shows the whole six step scale; mocks are decorative and labelled as sample values
    expect(within(screen.getByTestId("feature-aqi")).getAllByTestId("risk-badge")).toHaveLength(6);
    expect(screen.getByTestId("feature-aqi").querySelector(".ww-fcard__desk")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByText("sample values").length).toBeGreaterThanOrEqual(2);
    // every mock number sits next to a state and a date or a reason
    const prov = screen.getByTestId("feature-source");
    expect(within(prov).getAllByTestId("state-badge").map((b) => b.getAttribute("data-state"))).toEqual(["observed", "modelled", "no-live-data"]);
    expect(prov).toHaveTextContent("2026-11-26 14:00 UTC");
    // written copy, not placeholder slots
    expect(screen.queryByTestId("placeholder")).toBeNull();
  });

  it("honest by default: three numbered rows, and a wheel with the seven states", () => {
    render(<HomeHonest />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Honest by default.");
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Seven honest states", "Credits stay visible", "Open source"]);
    expect(within(screen.getByTestId("state-wheel")).getAllByTestId("state-badge")).toHaveLength(7);
    expect(screen.getByTestId("state-wheel").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("beyond the website: three cards, live, in build and planned, from the written copy", () => {
    render(<HomeBeyond />);
    const status = (id: string) => within(screen.getByTestId(id)).getByTestId("feature-status").getAttribute("data-status");
    expect([status("beyond-api"), status("beyond-embed"), status("beyond-mac")]).toEqual(["live", "build", "planned"]);
    expect(screen.getByTestId("beyond-api")).toHaveTextContent(BEYOND.api.lead);
    expect(screen.getByTestId("beyond-mac")).toHaveTextContent(BEYOND.mac.lead);
    // the API mock uses the real field names of the snapshot and names its date
    expect(screen.getByTestId("beyond-api")).toHaveTextContent('"asOf": "2026-11-26T14:00:00Z"');
  });

  it("roadmap: three plates with every feature, then the four figures", () => {
    render(<HomeRoadmap />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("From a website to a Mac app.");
    for (const p of PLATES) {
      const plate = screen.getByTestId(`plate-${p.status}`);
      expect(within(plate).getByRole("heading", { level: 3 })).toHaveTextContent(p.title);
      expect(within(plate).getAllByRole("listitem")).toHaveLength(p.items.length);
      expect(within(plate).getByTestId("feature-status")).toHaveTextContent(STATUS_WORDS[p.status]);
    }
    expect(within(screen.getByTestId("home-facts")).getAllByRole("listitem")).toHaveLength(4);
  });

  it("built in the open: four rows, repo links open in a new tab with noopener, site links stay inside", () => {
    render(<HomeOpen />);
    const links = within(screen.getByTestId("home-open")).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([REPO_URL, `${REPO_URL}/issues/new/choose`, "/docs/api", "/sources"]);
    for (const a of links.slice(0, 2)) {
      expect(a).toHaveAttribute("target", "_blank");
      expect(a.getAttribute("rel")).toContain("noopener");
    }
    for (const a of links.slice(2)) expect(a).not.toHaveAttribute("target");
  });

  it("has no axe structure violations in any section", async () => {
    const { container } = render(
      <>
        <HomeFeatures />
        <HomeHonest />
        <HomeBeyond />
        <HomeRoadmap />
        <HomeOpen />
      </>,
    );
    const run = () => axe.run(container, { rules: { "color-contrast": { enabled: false }, "heading-order": { enabled: false }, "landmark-unique": { enabled: false }, region: { enabled: false } } });
    expect((await run()).violations.map((v) => v.id)).toEqual([]);
  });
});

describe("Reveal", () => {
  let observed: { cb: IntersectionObserverCallback; el: Element }[];
  beforeEach(() => {
    observed = [];
    class FakeIO {
      constructor(private cb: IntersectionObserverCallback) {}
      observe(el: Element) {
        observed.push({ cb: this.cb, el });
      }
      disconnect() {}
      unobserve() {}
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("IntersectionObserver", FakeIO);
  });

  it("hides a block that starts below the fold, then shows it once it is seen", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect);
    render(<Reveal className="x">hello</Reveal>);
    const el = screen.getByText("hello");
    expect(el).toHaveClass("ww-reveal", "x");
    expect(el.dataset.reveal).toBe("hide");
    act(() => observed[0].cb([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver));
    expect(el.dataset.reveal).toBe("seen");
  });

  it("leaves a block that is already on screen alone", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 100 } as DOMRect);
    render(<Reveal>hello</Reveal>);
    expect(screen.getByText("hello").dataset.reveal).toBeUndefined();
    expect(observed).toHaveLength(0);
  });

  it("shows everything at once with ?still=1 and with reduced motion", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top: 5000 } as DOMRect);
    window.history.replaceState(null, "", "/?still=1");
    render(<Reveal>still</Reveal>);
    expect(screen.getByText("still").dataset.reveal).toBeUndefined();
    cleanup();
    window.history.replaceState(null, "", "/");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<Reveal>calm</Reveal>);
    expect(screen.getByText("calm").dataset.reveal).toBeUndefined();
  });
});

describe("StateWheel", () => {
  it("steps the frame down the seven states, wraps, and stops while the pointer is on it", () => {
    vi.useFakeTimers();
    render(<StateWheel />);
    const wheel = screen.getByTestId("state-wheel");
    expect(wheel.style.getPropertyValue("--active")).toBe("0");
    expect(wheel.style.getPropertyValue("--rows")).toBe("7");
    act(() => void vi.advanceTimersByTime(1600));
    expect(wheel.style.getPropertyValue("--active")).toBe("1");
    act(() => void vi.advanceTimersByTime(1600 * 6));
    expect(wheel.style.getPropertyValue("--active")).toBe("0");
    fireEvent.pointerEnter(wheel);
    act(() => void vi.advanceTimersByTime(5000));
    expect(wheel.style.getPropertyValue("--active")).toBe("0");
    fireEvent.pointerLeave(wheel);
    act(() => void vi.advanceTimersByTime(1600));
    expect(wheel.style.getPropertyValue("--active")).toBe("1");
  });

  it("does not move for reduced motion", () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<StateWheel />);
    act(() => void vi.advanceTimersByTime(10000));
    expect(screen.getByTestId("state-wheel").style.getPropertyValue("--active")).toBe("0");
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
