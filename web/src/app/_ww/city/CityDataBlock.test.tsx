import { act, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it } from "vitest";
import { browserSettings } from "@/lib/settings/browser";
import { loadCity } from "@/lib/ww/config";
import { loadCityData, replayService, type CityData } from "@/lib/ww/snapshots";
import CityDataBlock from "./CityDataBlock";

const ANCHORS = ["singapore", "berlin", "new-york-city", "mumbai"];

async function data(slug: string, wrap?: (f: typeof fetch) => typeof fetch) {
  return loadCityData(slug, replayService(wrap));
}

function show(slug: string, d: CityData) {
  return render(<CityDataBlock city={loadCity(slug)!} data={d} />);
}

/** Move the page clock `min` minutes past the snapshot. */
function later(d: CityData, min: number): CityData {
  if (d.status !== "ok") return d;
  return { ...d, clock: new Date(Date.parse(d.snapshot.generatedAt) + min * 60_000).toISOString() };
}

beforeEach(() => {
  act(() => {
    browserSettings().reset();
  });
});

describe("city data block from the recorded replay", () => {
  it.each(ANCHORS)("%s: every card renders, every number carries a data date, no verdict level is made up", async (slug) => {
    const { container } = show(slug, await data(slug));
    expect(screen.getByTestId("replay-label")).toHaveTextContent("recorded 2026-11-26 14:15 UTC, replayed");
    expect(container.textContent).not.toMatch(/sample|Placeholder/);
    expect(screen.getByTestId("verdict-line")).toHaveTextContent("no verdict level");
    // the temperature station distance is a number for a station reading and words for a model value, never a placeholder line
    expect(screen.getByTestId("temp-station-distance").textContent).toMatch(/^(\d+\.\d km from the city centre|none, the temperature is a model value)$/);
    expect(screen.getByTestId("hourly-strip").querySelectorAll("li")).toHaveLength(24);
    expect(screen.getByTestId("daily-list").querySelectorAll("li").length).toBeGreaterThan(1);
    // Singapore has an official advisory scheme (heat/bands.ts), so its estimated heat gets a band from it; no other city has one yet
    expect(screen.getByTestId("heat-band")).toHaveTextContent(slug === "singapore" ? /heat band: (low|moderate|high), estimated/ : "unclassified");
    for (const stat of screen.getAllByTestId("stat")) {
      const hasNumber = stat.querySelector(".ww-stat__num") !== null;
      expect(stat.querySelector("time") !== null).toBe(hasNumber);
    }
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  }, 20_000); // axe over a whole city page took over the 5 s default in a loaded full run

  it("units setting changes the page at once", async () => {
    show("mumbai", await data("mumbai"));
    const metrics = within(screen.getByTestId("metrics"));
    expect(metrics.getAllByText("°C").length).toBeGreaterThan(0);
    act(() => {
      browserSettings().set({ units: "imperial" });
    });
    expect(metrics.getAllByText("°F").length).toBeGreaterThan(0);
  });

  it("one calm column: four key numbers, then the forecast, then sources and status folded away", async () => {
    show("mumbai", await data("mumbai"));
    const metrics = within(screen.getByTestId("metrics"));
    for (const label of ["temperature", "US AQI", "humidity", "wind"]) expect(metrics.getByText(label)).toBeInTheDocument();
    const status = screen.getByTestId("status-panel");
    expect(status.tagName).toBe("DETAILS");
    expect(status).not.toHaveAttribute("open");
    expect(within(status).getByTestId("provenance-list")).toBeInTheDocument();
    expect(within(status).getByTestId("verdict-line")).toBeInTheDocument();
    expect(within(status).getByTestId("status-note")).toHaveTextContent("published scale");
    expect(screen.getByTestId("replay-label")).toHaveTextContent("recorded 2026-11-26 14:15 UTC, replayed");
  });

  it("AQ settings: local index and a single source", async () => {
    show("mumbai", await data("mumbai"));
    expect(screen.getByTestId("aq-us")).toBeInTheDocument();
    expect(screen.getByTestId("aq-scope")).toHaveTextContent("does not resolve street hotspots or personal exposure");
    act(() => {
      browserSettings().set({ aqiStandard: "local" });
    });
    expect(screen.getByTestId("aq-local")).toHaveTextContent("CPCB NAQI");
    act(() => {
      browserSettings().set({ aqiSource: "open-meteo-aq" });
    });
    expect(screen.getByTestId("aq-source")).toHaveTextContent("Open-Meteo air quality");
    act(() => {
      browserSettings().set({ aqiSource: "airnow" });
    });
    expect(screen.getByTestId("aq-source")).toHaveTextContent("has no data for this city");
  });

  it("stale: numbers stay, marked stale with their age", async () => {
    show("berlin", later(await data("berlin"), 30));
    expect(screen.getAllByText("30 min old").length).toBeGreaterThan(0);
    expect(screen.getByTestId("replay-label")).toHaveTextContent("recorded 2026-11-26 14:15 UTC");
    expect(screen.getAllByTestId("stat").some((s) => s.querySelector(".ww-stat__num"))).toBe(true);
  });

  it("past the stale limit: no live data and no number at all", async () => {
    const { container } = show("berlin", later(await data("berlin"), 61));
    expect(screen.getByTestId("city-no-live-data")).toBeInTheDocument();
    expect(container.querySelector(".ww-stat__num")).toBeNull();
  });

  it("partial: one source down degrades one card and says so", async () => {
    const d = await data("berlin", (f) => (async (u: RequestInfo | URL, i?: RequestInit) => (String(u).includes("air-quality-api") ? new Response("down", { status: 503 }) : f(u, i))) as typeof fetch);
    show("berlin", d);
    expect(screen.getByTestId("partial")).toHaveTextContent("no air quality");
    expect(screen.getByTestId("verdict-line")).toBeInTheDocument();
  });

  it("all sources down: says so, lists every source as failed, shows no number", async () => {
    const d = await data("berlin", () => (async () => new Response("down", { status: 503 })) as typeof fetch);
    const { container } = show("berlin", d);
    expect(screen.getByTestId("no-live-reason")).toHaveTextContent("all sources down");
    expect(container.querySelector(".ww-stat__num")).toBeNull();
    const items = screen.getByTestId("provenance-list").querySelectorAll("li");
    expect(items.length).toBeGreaterThan(0);
    // keyless sources failed; keyed ones were skipped for want of a key; none was used
    const st = [...items].map((li) => li.getAttribute("data-status"));
    expect(st).not.toContain("used");
    expect(st).toContain("failed");
  });

  it("a city with no recordings shows no live data", async () => {
    show("stockholm", await data("stockholm"));
    expect(screen.getByTestId("city-no-live-data")).toBeInTheDocument();
    expect(screen.getByTestId("no-live-note")).toHaveTextContent("within the last 60 minutes");
    expect(screen.queryByTestId("placeholder")).toBeNull();
  });

  it("missing recording is not an outage and links only to available alternatives", async () => {
    const [d, again] = await Promise.all([loadCityData("london"), loadCityData("london")]);
    expect(again).toEqual(d);
    render(<CityDataBlock city={loadCity("london")!} data={d} alternatives={[{ slug: "mumbai", name: "Mumbai" }]} />);
    expect(screen.getByTestId("no-live-reason")).toHaveTextContent("not in the recorded set");
    expect(screen.queryByTestId("replay-label")).toBeNull();
    expect(within(screen.getByTestId("cities-with-data")).getByRole("link", { name: "Mumbai" })).toHaveAttribute("href", "/mumbai");
    expect(screen.getByTestId("provenance-list")).not.toHaveTextContent("HTTP 599");
    expect(screen.getByTestId("provenance-list")).toHaveTextContent("request failed");
  });

  it("hourly strip: one tab stop, arrow keys move between hours", async () => {
    show("singapore", await data("singapore"));
    const cells = screen.getByTestId("hourly-strip").querySelectorAll("li");
    expect([...cells].filter((c) => c.tabIndex === 0)).toHaveLength(1);
    (cells[0] as HTMLElement).focus();
    fireEvent.keyDown(cells[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(cells[1]);
    expect(cells[1].tabIndex).toBe(0);
  });
});
