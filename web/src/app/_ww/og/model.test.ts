// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadCity } from "@/lib/ww/config";
import { loadCityData, replayService } from "@/lib/ww/snapshots";
import { formatDataDate } from "../kit/states";
import { shareModel, shortSourceName, sourceSummary } from "./model";

const model = async (slug: string, ward?: { title: string; kind: string }) => {
  const city = loadCity(slug)!;
  const data = await loadCityData(slug, replayService());
  return { city, data, m: shareModel(city, data, ward) };
};

describe("share card model", () => {
  it("a city with data gets temperature and air quality, each with how it is known, and the recording date", async () => {
    const { data, m } = await model("singapore");
    if (data.status !== "ok") throw new Error("no data");
    expect(m.name).toBe("Singapore");
    expect(m.stats.map((s) => s.label)).toEqual(["Temperature, observed", "Air quality, observed"]);
    expect(m.stats[0].value).toBe(`${Math.round(data.snapshot.now.tempC)} °C`);
    expect(m.stats[1].value).toBe(`AQI ${data.snapshot.aq.usAqi?.value}`);
    expect(m.dateLine).toBe(`Recorded ${formatDataDate(data.snapshot.generatedAt)} and replayed`);
    expect(m.asOf).toBe(data.snapshot.asOf);
    expect(m.provenanceLine).toMatch(/^Sources: /);
  });

  it("every number on the card comes from the snapshot, none is typed in", async () => {
    for (const slug of ["singapore", "berlin", "new-york-city", "mumbai"]) {
      const { data, m } = await model(slug);
      if (data.status !== "ok") throw new Error("no data");
      const source = JSON.stringify(data.snapshot);
      for (const stat of m.stats) for (const n of stat.value.match(/\d+/g) ?? []) expect(source, `${slug} ${stat.value}`).toContain(n);
    }
  });

  it("a US city shows Fahrenheit", async () => {
    const { m } = await model("new-york-city");
    expect(m.stats[0].value).toMatch(/°F$/);
  });

  it("a ward card names the ward and labels the numbers as city level", async () => {
    const { city, m } = await model("mumbai", { title: "Ward L", kind: "Ward" });
    expect(m.name).toBe("Ward L");
    expect(m.country).toBe(`Ward in ${city.name}`);
    expect(m.stats.map((s) => s.label)).toEqual(["City level temperature, observed", "City level air quality, modelled"]);
    expect(m.alt).toContain("Ward L, Mumbai");
  });

  it("a city with no live data shows no number and no date, and says so", async () => {
    const { m } = await model("stockholm");
    expect(m.stats).toEqual([]);
    expect(m.dateLine).toBeNull();
    expect(m.asOf).toBeNull();
    expect(m.provenanceLine).toBe("A number shows only with its source and date.");
  });

  it("copy has no dashes, and the alt text carries the date", async () => {
    for (const slug of ["singapore", "stockholm"]) {
      const { m } = await model(slug);
      expect([m.name, m.country, m.dateLine ?? "", m.provenanceLine, m.alt, ...m.stats.flatMap((s) => [s.label, s.value, s.word])].join(" ")).not.toMatch(/[\u2013\u2014]/);
    }
    expect((await model("singapore")).m.alt).toContain("Recorded 2026-11-26");
  });
});

describe("source names on the card", () => {
  it("drops the brackets, the host and the trailing kind", () => {
    expect(shortSourceName("Open-Meteo forecast (multi-model)")).toBe("Open-Meteo forecast");
    expect(shortSourceName("NEA Singapore via data.gov.sg (real-time APIs)")).toBe("NEA Singapore");
    expect(shortSourceName("NWS api.weather.gov station observations")).toBe("NWS api.weather.gov");
  });

  it("lists up to three, then counts the rest, and counts a repeated name once", () => {
    expect(sourceSummary(["A", "B"])).toBe("A, B");
    expect(sourceSummary(["A", "B", "C", "D", "E"])).toBe("A, B, C and 2 more");
    expect(sourceSummary(["A", "A", "B"])).toBe("A, B");
    expect(sourceSummary([])).toBe("");
  });
});
