// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadStations, parseStations, stationsByDistance } from "./stations";

describe("parseStations", () => {
  const ok = `
city: x
stations:
  - id: "A1"
    source: nws
    name: "Alpha"
    type: airport
    lat: 10
    lon: 20
    elev_m: 5
    checked: 2026-11-26
    from: https://example.test/a
  - id: "B2"
    source: nea
    name: "Beta"
    type: unclassified
    lat: 11
    lon: 21
    elev_m: null
    checked: 2026-11-26
    from: https://example.test/b
`;
  it("parses entries and keeps null elevation as undefined", () => {
    const r = parseStations("x", ok);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ id: "A1", source: "nws", type: "airport", lat: 10, lon: 20, elevM: 5 });
    expect(r[1].elevM).toBeUndefined();
  });

  it("rejects an unknown type, out-of-range coordinates, a missing source URL and duplicate ids", () => {
    expect(() => parseStations("x", ok.replace("type: airport", "type: hilltop"))).toThrow(/type/);
    expect(() => parseStations("x", ok.replace("lat: 10", "lat: 100"))).toThrow(/lat/);
    expect(() => parseStations("x", ok.replace("from: https://example.test/a", "from: ''"))).toThrow(/from/);
    expect(() => parseStations("x", ok.replace('id: "B2"', 'id: "A1"'))).toThrow(/duplicate/);
  });

  it("rejects a city name that does not match the file", () => {
    expect(() => parseStations("y", ok)).toThrow(/city/);
  });
});

describe("stationsByDistance", () => {
  it("orders by distance from the city centre and reports km", () => {
    const list = parseStations("x", `
city: x
stations:
  - { id: far, source: s, name: F, type: unclassified, lat: 0.5, lon: 0, elev_m: null, checked: 2026-11-26, from: "u" }
  - { id: near, source: s, name: N, type: unclassified, lat: 0.1, lon: 0, elev_m: null, checked: 2026-11-26, from: "u" }
`);
    const r = stationsByDistance(list, 0, 0);
    expect(r.map((s) => s.id)).toEqual(["near", "far"]);
    expect(r[0].distanceKm).toBeCloseTo(11.1, 0);
  });
});

describe("generated station config (anchor cities)", () => {
  it("every anchor city file loads; types are only airport or unclassified, never guessed", () => {
    for (const slug of ["new-york-city", "berlin", "singapore", "mumbai"]) {
      const s = loadStations(slug);
      expect(s.length).toBeGreaterThan(0);
      for (const st of s) expect(["airport", "unclassified"]).toContain(st.type);
    }
  });
  it("NYC lists the four NWS stations with the published heights", () => {
    const s = loadStations("new-york-city");
    expect(s.map((x) => x.id).sort()).toEqual(["KEWR", "KJFK", "KLGA", "KNYC"]);
    expect(s.find((x) => x.id === "KNYC")?.elevM).toBeCloseTo(46.9, 1);
    expect(s.find((x) => x.id === "KLGA")?.type).toBe("airport");
  });
  it("Singapore has the 16 stations of the NEA air temperature feed and no invented elevations", () => {
    const s = loadStations("singapore");
    expect(s).toHaveLength(16);
    expect(s.every((x) => x.elevM === undefined)).toBe(true);
  });
  it("a city with no file returns an empty list", () => {
    expect(loadStations("atlantis")).toEqual([]);
  });
});
