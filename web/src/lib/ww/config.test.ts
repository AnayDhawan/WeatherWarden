import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { citiesByWave, configDir, loadCities, loadCity, loadWard, loadWards } from "./config";

describe("yaml parsing (the shapes the config files use)", () => {
  it("reads nested maps, lists, comments and scalars", () => {
    const doc = parse(
      [
        "# comment",
        "slug: demo  # trailing comment",
        "wave: 2",
        "ratio: 0.5",
        "flag: true",
        "nothing: null",
        "languages: []",
        "pair: [a, 2]",
        "theme:",
        "  seed: 4",
        "  tint: null",
        "items:",
        "  - one",
        '  - "two # not a comment"',
        "rows:",
        '  - id: "A"',
        "    tags:",
        "      - x",
        "      - y",
        '  - id: "B"',
        "    tags: []",
        "",
      ].join("\n")
    );
    expect(doc).toEqual({
      slug: "demo",
      wave: 2,
      ratio: 0.5,
      flag: true,
      nothing: null,
      languages: [],
      pair: ["a", 2],
      theme: { seed: 4, tint: null },
      items: ["one", "two # not a comment"],
      rows: [
        { id: "A", tags: ["x", "y"] },
        { id: "B", tags: [] },
      ],
    });
  });

  it("keeps single-letter strings quoted as strings", () => {
    expect(parse('id: "N"\nname: "S"\n')).toEqual({ id: "N", name: "S" });
  });

  it("throws on malformed input instead of misreading it", () => {
    expect(() => parse("a: [1, 2")).toThrow();
    expect(() => parse("a: 1\na: 2")).toThrow(/duplicate|unique/i);
    expect(() => parse("\ta: 1")).toThrow(/tab/i);
  });
});

describe("city config", () => {
  const cities = loadCities();

  it("has the 16 cities with unique slugs and scene seeds 1 to 16", () => {
    expect(cities).toHaveLength(16);
    expect(new Set(cities.map((c) => c.slug)).size).toBe(16);
    expect(cities.map((c) => c.theme.scene_seed)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
  });

  it("reads from the synced copy under web/generated/config", () => {
    expect(configDir().replace(/\\/g, "/")).toMatch(/generated\/config$/);
  });

  it("has a country and an ISO 3166-1 alpha-2 code on every city", () => {
    for (const c of cities) {
      expect(c.country).not.toBe("");
      expect(c.country).not.toBe("TODO");
      expect(c.country_code).toMatch(/^[A-Z]{2}$/);
    }
    const pairs = Object.fromEntries(cities.map((c) => [c.slug, `${c.country}/${c.country_code}`]));
    expect(pairs).toMatchObject({
      singapore: "Singapore/SG",
      mumbai: "India/IN",
      london: "United Kingdom/GB",
      "new-york-city": "United States/US",
      dubai: "United Arab Emirates/AE",
      "rio-de-janeiro": "Brazil/BR",
      "mcmurdo-antarctica": "Antarctica/AQ",
      stockholm: "Sweden/SE",
    });
  });

  it("has a verified reference point, units and station radius on every city (P1-01)", () => {
    for (const c of cities) {
      expect(c.geo.lat).toBeGreaterThanOrEqual(-90);
      expect(c.geo.lat).toBeLessThanOrEqual(90);
      expect(Math.abs(c.geo.lon)).toBeLessThanOrEqual(180);
      expect(Number.isFinite(c.geo.elevation_m)).toBe(true);
      expect(c.station_radius_km).toBeGreaterThan(0);
      expect(["metric", "us"]).toContain(c.default_units);
      expect(c.languages.length).toBeGreaterThan(0);
    }
    expect(loadCity("new-york-city")?.default_units).toBe("us");
    expect(loadCity("san-francisco")?.default_units).toBe("us");
    expect(loadCity("mumbai")?.default_units).toBe("metric");
    // Cities where elevation matters for the lapse-rate adjustment (P2-03).
    expect(loadCity("bengaluru")?.geo.elevation_m).toBeGreaterThan(800);
    expect(loadCity("nairobi")?.geo.elevation_m).toBeGreaterThan(1500);
  });

  it("names the ward unit only where a registry exists, and keeps the temperature sources empty", () => {
    for (const c of cities) {
      if (loadWards(c.slug).length > 0) expect(c.ward_unit, c.slug).not.toBe("TODO");
      else expect(c.ward_unit, c.slug).toBe("TODO");
      expect(c.temperature_sources).toEqual({ local: [], global: [], blend: "mean" });
    }
  });

  it("puts the Australian entry in two cities, all wave 4", () => {
    for (const slug of ["sydney", "melbourne"]) expect(loadCity(slug)?.wave).toBe(4);
  });

  it("keeps every scene proposed, with at least two landmarks (Delhi is the Red Fort alone, the owner's call on 2026-12-29)", () => {
    for (const c of cities) {
      expect(c.scene.status).toBe("proposed");
      expect(c.scene.landmarks.length).toBeGreaterThanOrEqual(c.slug === "delhi-ncr" ? 1 : 2);
    }
  });

  it("carries the hazard emphasis from the plan", () => {
    expect(loadCity("san-francisco")?.theme.hazard_emphasis).toBe("smoke");
    expect(loadCity("dubai")?.theme.hazard_emphasis).toBe("WBGT");
    expect(loadCity("stockholm")?.theme.hazard_emphasis).toBe("cold season");
    expect(loadCity("berlin")?.theme.hazard_emphasis).toBeNull();
  });

  it("groups into waves 1 to 4, four cities each", () => {
    expect(citiesByWave().map((w) => [w.wave, w.cities.length])).toEqual([
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 4],
    ]);
  });
});

describe("ward registry", () => {
  it("has the 24 Mumbai wards with unique URL-safe ids", () => {
    const wards = loadWards("mumbai");
    expect(wards).toHaveLength(24);
    expect(new Set(wards.map((w) => w.id)).size).toBe(24);
    for (const w of wards) expect(w.id).toMatch(/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/);
    expect(loadWard("mumbai", "F-S")?.areas).toContain("Parel");
  });

  // Official units, read 2026-12-23 (docs/wards/): counts are the datasets' own, ids are unique URL-safe slugs, no ward invents an area or an archetype.
  it.each([
    ["singapore", 55, "planning area"],
    ["new-york-city", 59, "community district"],
    ["san-francisco", 11, "supervisor district"],
    ["mumbai", 24, "ward"],
  ])("%s has its %i official %s", (slug, count, unit) => {
    const wards = loadWards(slug);
    expect(wards).toHaveLength(count);
    expect(new Set(wards.map((w) => w.id)).size).toBe(count);
    for (const w of wards) expect(w.id).toMatch(/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/);
    expect(loadCity(slug)?.ward_unit).toBe(unit);
    if (slug !== "mumbai") for (const w of wards) expect(w.areas, w.id).toEqual([]);
  });

  it("the New York registry is the 59 community districts: borough counts 12, 12, 18, 14, 3, official BoroCD codes, no joint interest area", () => {
    const w = loadWards("new-york-city");
    const per = (prefix: string) => w.filter((x) => x.id.startsWith(prefix)).length;
    expect([per("manhattan-"), per("bronx-"), per("brooklyn-"), per("queens-"), per("staten-island-")]).toEqual([12, 12, 18, 14, 3]);
    expect(loadWard("new-york-city", "manhattan-1")?.gid).toBe(101);
    expect(loadWard("new-york-city", "staten-island-3")?.gid).toBe(503);
    const joint = [164, 226, 227, 228, 355, 356, 480, 481, 482, 483, 484, 595];
    expect(w.filter((x) => joint.includes(x.gid!))).toEqual([]);
  });

  it("Singapore's names are the official planning areas, and San Francisco copies no person's name", () => {
    expect(loadWard("singapore", "ang-mo-kio")?.name).toBe("Ang Mo Kio");
    expect(loadWard("singapore", "north-eastern-islands")?.name).toBe("North-Eastern Islands");
    expect(loadWards("san-francisco").map((x) => x.name)).toEqual(Array.from({ length: 11 }, (_, i) => `District ${i + 1}`));
  });

  it("the four cities with a registry carry an extent that holds their outlines (computed from the official datasets, 2026-12-23)", () => {
    expect(["singapore", "new-york-city", "san-francisco", "mumbai"].map((s) => loadCity(s)?.extent_km)).toEqual([30, 32, 11, 24]);
    expect(loadCity("berlin")?.extent_km).toBeUndefined();
  });

  it("returns no wards for a city without a registry or an unsafe slug", () => {
    expect(loadWards("berlin")).toEqual([]);
    expect(loadWards("../etc")).toEqual([]);
    expect(loadWard("mumbai", "nope")).toBeNull();
  });
});
