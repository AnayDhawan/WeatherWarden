import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import CityDirectory, { type CityItem } from "./CityDirectory";
import WardPicker from "./WardPicker";

const city = (slug: string, name: string, tz: string, areas: string | null = null): CityItem => ({ slug, name, country: "X", areas, tz, lat: 0, lon: 0, units: "metric", temp: null });
const CITIES = [city("mumbai", "Mumbai", "Asia/Kolkata", "24 wards"), city("berlin", "Berlin", "Europe/Berlin"), city("dubai", "Dubai", "Asia/Dubai")];

describe("CityDirectory", () => {
  it("lists every city once in the default order with its picture and area count, filters by search, and offers to clear an empty search", () => {
    render(<CityDirectory cities={CITIES} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/mumbai", "/berlin", "/dubai"]);
    // one day picture and one night picture per card, both decorative; only the area count that exists is shown
    expect(document.querySelectorAll("img.ww-cityart--day")).toHaveLength(3);
    expect(document.querySelectorAll("img.ww-cityart--night")).toHaveLength(3);
    expect(document.querySelector('img[src="/city-art/mumbai-day.png"]')).not.toBeNull();
    expect(screen.getByText("24 wards")).toBeInTheDocument();
    expect(document.querySelectorAll(".ww-citycard__areas")).toHaveLength(1);
    fireEvent.change(screen.getByTestId("city-search"), { target: { value: "dub" } });
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/dubai"]);
    fireEvent.change(screen.getByTestId("city-search"), { target: { value: "atlantis" } });
    expect(screen.getByTestId("city-empty")).toBeInTheDocument();
    fireEvent.click(screen.getByText("clear search"));
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });

  it("sorts by name (flat) and by local time once the clock is known", () => {
    vi.useFakeTimers({ now: new Date("2026-12-18T06:00:00Z") });
    render(<CityDirectory cities={CITIES} />);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    fireEvent.change(screen.getByTestId("city-sort"), { target: { value: "name" } });
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/berlin", "/dubai", "/mumbai"]);
    fireEvent.change(screen.getByTestId("city-sort"), { target: { value: "time" } });
    // 07:00 Berlin, 10:00 Dubai, 11:30 Mumbai
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/berlin", "/dubai", "/mumbai"]);
    expect(screen.getAllByTestId("city-time")[0]).toHaveTextContent("07:00");
    vi.useRealTimers();
  });

  it("a city with no snapshot says no live data; no axe structure violations", async () => {
    const { container } = render(<CityDirectory cities={CITIES} />);
    expect(screen.getAllByText("no live data")).toHaveLength(3);
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("CityDirectory with data", () => {
  const withData = (c: CityItem): CityItem => ({ ...c, temp: { c: 20, date: "2026-11-26T14:15:00Z", state: "observed", recorded: true } });

  it("puts the cities with data first, marks them recorded, and gives the others a reason", () => {
    render(<CityDirectory cities={[CITIES[0], withData(CITIES[1]), CITIES[2]]} />);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/berlin", "/mumbai", "/dubai"]);
    expect(screen.getByTestId("city-source")).toHaveTextContent("recorded");
    expect(screen.getAllByTestId("city-reason")).toHaveLength(2);
    expect(screen.getByRole("status")).toHaveTextContent("3 of 3 cities, 1 with data");
  });

  it("has the shared units control before the first card", () => {
    render(<CityDirectory cities={CITIES} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    const first = screen.getAllByRole("link")[0];
    expect(radios[2].compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("WardPicker", () => {
  it("searches ward names and areas", () => {
    render(<WardPicker city="mumbai" wards={[{ id: "A", name: "A", areas: ["Colaba"] }, { id: "K-W", name: "K/W", areas: ["Juhu"] }]} />);
    fireEvent.change(screen.getByTestId("ward-search"), { target: { value: "juhu" } });
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/mumbai/K-W"]);
    fireEvent.change(screen.getByTestId("ward-search"), { target: { value: "nowhere" } });
    expect(screen.getByTestId("ward-empty")).toBeInTheDocument();
  });

  it("groups New York's community districts under borough headings with short labels, and shows no heading for a city without groups", () => {
    const nyc = [
      { id: "manhattan-1", name: "Manhattan Community District 1", areas: [] },
      { id: "manhattan-2", name: "Manhattan Community District 2", areas: [] },
      { id: "bronx-1", name: "Bronx Community District 1", areas: [] },
    ];
    const { unmount } = render(<WardPicker city="new-york-city" wards={nyc} />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Manhattan", "Bronx"]);
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(["CD 1, Manhattan Community District 1", "CD 2, Manhattan Community District 2", "CD 1, Bronx Community District 1"]);
    fireEvent.change(screen.getByTestId("ward-search"), { target: { value: "bronx" } });
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Bronx"]);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 3 wards");
    unmount();
    render(<WardPicker city="singapore" wards={[{ id: "bedok", name: "Bedok", areas: [] }]} />);
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("is one Tab stop: only one tile is tabbable, and the arrow keys move between all of them", () => {
    const wards = ["a", "b", "c"].map((id) => ({ id, name: id.toUpperCase(), areas: [] }));
    render(<WardPicker city="mumbai" wards={wards} />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    links[0].focus();
    fireEvent.keyDown(links[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(links[1]);
    expect(links.map((l) => l.getAttribute("tabindex"))).toEqual(["-1", "0", "-1"]);
    fireEvent.keyDown(links[1], { key: "End" });
    expect(document.activeElement).toBe(links[2]);
    fireEvent.keyDown(links[2], { key: "Home" });
    expect(document.activeElement).toBe(links[0]);
  });
});
