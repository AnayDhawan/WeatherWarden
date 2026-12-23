// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadStations, parseStations, stationsByDistance } from "./stations";
import { loadCity } from "../ww/config";
import { distanceKm } from "./fusion/temp-now";
import { DWD_STATIONS, METAR_STATIONS, NWS_STATIONS } from "./sources/stations";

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
  it("NYC lists the five NWS stations with the published heights", () => {
    const s = loadStations("new-york-city");
    expect(s.map((x) => x.id).sort()).toEqual(["KEWR", "KJFK", "KLGA", "KNYC", "KTEB"]);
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

describe("station config matches what the adapters read (W1-15)", () => {
  const ANCHORS = ["new-york-city", "berlin", "singapore", "mumbai"];
  const ids = (slug: string, source: string) => loadStations(slug).filter((x) => x.source === source).map((x) => x.id).sort();

  it("every NWS, METAR and DWD station an anchor city reads is listed, and nothing else is", () => {
    expect(ids("new-york-city", "nws")).toEqual([...NWS_STATIONS["new-york-city"]].sort());
    expect(ids("mumbai", "metar")).toEqual([...METAR_STATIONS.mumbai].sort());
    expect(ids("berlin", "metar")).toEqual([...METAR_STATIONS.berlin].sort());
    // DWD numbers its hourly and 10-minute feeds differently, so match by place: every station read (not Tegel, which delivers no data)
    // has one config entry within 1 km, and the counts agree.
    const read = DWD_STATIONS.berlin.filter((d) => d.poiId !== "10382");
    const listed = loadStations("berlin").filter((x) => x.source === "dwd");
    expect(listed).toHaveLength(read.length);
    for (const d of read) expect(listed.some((x) => distanceKm(d.lat, d.lon, x.lat, x.lon) < 1), d.name).toBe(true);
  });

  it("every station has a distance to the centre, and it is the real one", () => {
    for (const slug of ANCHORS) {
      const c = loadCity(slug)!;
      const list = stationsByDistance(loadStations(slug), c.geo.lat, c.geo.lon);
      for (const s of list) {
        expect(s.centreKm, `${slug}/${s.id}`).toBeDefined();
        expect(Math.abs(s.centreKm! - s.distanceKm), `${slug}/${s.id}`).toBeLessThanOrEqual(0.06);
      }
    }
  });

  it("every station says where it was read and when, and has a height unless the feed gives none", () => {
    for (const slug of ANCHORS)
      for (const s of loadStations(slug)) {
        expect(s.from, `${slug}/${s.id}`).toMatch(/^https:\/\//);
        expect(s.checked, `${slug}/${s.id}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (s.source !== "nea") expect(s.elevM, `${slug}/${s.id}`).toBeDefined();
      }
  });

  it("Mumbai lists the three airports, all typed airport, the only temperature sites found", () => {
    const m = loadStations("mumbai");
    expect(m.map((x) => x.id)).toEqual(["VABB", "VAJJ", "VANM"]);
    expect(m.every((x) => x.type === "airport")).toBe(true);
    expect(m.find((x) => x.id === "VANM")?.elevM).toBe(56);
  });
});
