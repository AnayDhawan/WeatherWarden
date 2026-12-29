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

describe("WardPicker", () => {
  it("searches ward names and areas", () => {
    render(<WardPicker city="mumbai" wards={[{ id: "A", name: "A", areas: ["Colaba"] }, { id: "K-W", name: "K/W", areas: ["Juhu"] }]} />);
    fireEvent.change(screen.getByTestId("ward-search"), { target: { value: "juhu" } });
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/mumbai/K-W"]);
    fireEvent.change(screen.getByTestId("ward-search"), { target: { value: "nowhere" } });
    expect(screen.getByTestId("ward-empty")).toBeInTheDocument();
  });
});
