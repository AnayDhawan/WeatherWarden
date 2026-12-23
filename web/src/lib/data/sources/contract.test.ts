// @vitest-environment node
// Adapter contract tests: no network, every request is served from __fixtures__/. RECORDED_AT.json is used as "now".
// Recorded fixtures come from the real services; keyed sources use hand-written synthetic-from-docs fixtures.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { cityQuery } from "../cityQuery";
import { SOURCES } from "../registry/sources";
import { ageMinutes } from "../time";
import type { AdapterResult, SourceAdapter } from "../types";
import { airnow } from "./airnow";
import { aviationWeatherMetar } from "./aviationweather-metar";
import { cpcb } from "./cpcb-data-gov-in";
import { defraUkAir, pickNearest } from "./defra-uk-air";
import { dwdPoi } from "./dwd-poi";
import { createNea, neaGapMs } from "./nea-data-gov-sg";
import { nwsObs } from "./nws-obs";
import { openaq } from "./openaq";
import { openMeteoAq } from "./open-meteo-aq";
import { OM_MODELS, openMeteoForecast } from "./open-meteo-forecast";
import { FIXTURE_DIR, replayFetch, testContext, type FixtureMeta, type Route } from "./testing";
import { isSkipped } from "./util";

const RECORDED_AT: string = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso;
const FAKE_KEYS = { AIRNOW_API_KEY: "TEST_KEY_NOT_REAL_airnow", OPENAQ_API_KEY: "TEST_KEY_NOT_REAL_openaq", DATA_GOV_IN_API_KEY: "TEST_KEY_NOT_REAL_gov" };

const SYNTH_ROUTES: Route[] = [
  { match: /airnowapi\.org\/aq\/data/, file: "synthetic/airnow-new-york-city.json" },
  { match: /api\.openaq\.org\/v3\/locations\?/, file: "synthetic/openaq-locations-mumbai.json" },
  { match: /api\.openaq\.org\/v3\/locations\/1001\/latest/, file: "synthetic/openaq-latest-1001.json" },
  { match: /api\.openaq\.org\/v3\/locations\/1002\/latest/, file: "synthetic/openaq-latest-1002.json" },
  { match: /api\.data\.gov\.in\/resource/, file: "synthetic/cpcb-mumbai.json" },
];

async function run(a: SourceAdapter, slug: string, env: Record<string, string | undefined> = {}) {
  const replay = replayFetch(SYNTH_ROUTES);
  const r = await a.fetch(cityQuery(slug), testContext(replay.fetch, RECORDED_AT, env));
  return { r, replay };
}

function assertContract(a: SourceAdapter, r: AdapterResult) {
  expect(r.source).toBe(a.meta.id);
  expect(r.ok).toBe(true);
  expect(r.observations.length).toBeGreaterThan(0);
  for (const o of r.observations) {
    expect(o.source).toBe(a.meta.id);
    expect(a.meta.provides).toContain(o.variable);
    expect(Number.isFinite(o.value)).toBe(true);
    expect(o.validAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(o.windowMin).toBeGreaterThanOrEqual(0);
    expect(o.stationId).not.toBe("");
    expect(Number.isFinite(o.lat)).toBe(true);
    expect(Number.isFinite(o.lon)).toBe(true);
    expect(Array.isArray(o.flags)).toBe(true);
  }
  for (const u of r.extras?.requestUrls ?? []) expect(u).not.toMatch(/TEST_KEY_NOT_REAL/);
}

describe("fixtures are honest", () => {
  it("every fixture has a sidecar that says recorded or synthetic-from-docs", () => {
    const walk = (d: string): string[] =>
      fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    const files = walk(FIXTURE_DIR).filter((f) => !f.endsWith(".meta.json") && !f.endsWith("RECORDED_AT.json"));
    expect(files.length).toBeGreaterThan(20);
    for (const f of files) {
      const meta = JSON.parse(fs.readFileSync(`${f}.meta.json`, "utf8")) as FixtureMeta;
      expect(["recorded", "synthetic-from-docs"]).toContain(meta.kind);
      if (meta.kind === "synthetic-from-docs") expect(meta.docUrl).toMatch(/^https:\/\//);
      expect(meta.url).not.toMatch(/(api[-_]?key|apikey)=(?!REDACTED)/i);
    }
  });
});

describe("Open-Meteo forecast", () => {
  it.each(["singapore", "berlin", "new-york-city", "mumbai"])("%s: multi-model temperature + baseline set", async (slug) => {
    const { r, replay } = await run(openMeteoForecast, slug);
    assertContract(openMeteoForecast, r);
    expect(replay.misses).toEqual([]);
    expect(replay.calls).toHaveLength(2);
    const models = new Set(r.observations.filter((o) => o.stationId !== "model:best_match").map((o) => o.stationId));
    expect(models.size).toBeGreaterThanOrEqual(5);
    for (const m of models) expect(OM_MODELS.map((x) => `model:${x}`)).toContain(m);
    const base = r.observations.filter((o) => o.stationId === "model:best_match");
    expect(base.every((o) => o.flags.includes("baseline"))).toBe(true);
    expect(new Set(base.map((o) => o.variable))).toEqual(new Set(["temp_c", "rh_pct", "dewpoint_c", "feels_like_c", "precip_mm_h", "weather_code", "wind_kmh", "gust_kmh", "wind_dir_deg", "pressure_hpa", "shortwave_wm2", "cloud_cover_pct", "is_day", "uv_index"]));
    // Past hours are not flagged forecast, future hours are.
    const temp = base.filter((o) => o.variable === "temp_c");
    expect(temp.some((o) => !o.flags.includes("forecast"))).toBe(true);
    expect(temp.some((o) => o.flags.includes("forecast"))).toBe(true);
    expect(temp.length).toBeGreaterThanOrEqual(70);
    // Preceding-hour variables carry a 60 min window, instantaneous ones 0.
    expect(base.find((o) => o.variable === "precip_mm_h")?.windowMin).toBe(60);
    expect(base.find((o) => o.variable === "temp_c")?.windowMin).toBe(0);
    // Sun times: local-date keyed, sunrise before sunset.
    expect(r.extras?.sun?.length).toBeGreaterThanOrEqual(3);
    for (const s of r.extras!.sun!) expect(Date.parse(s.sunrise)).toBeLessThan(Date.parse(s.sunset));
    expect(r.extras?.cost).toBeGreaterThan(8);
    expect(r.extras?.modelElevationM).toBeDefined();
  });

  it("serves temperatures in a plausible range", async () => {
    const { r } = await run(openMeteoForecast, "mumbai");
    for (const o of r.observations.filter((x) => x.variable === "temp_c")) {
      expect(o.value).toBeGreaterThan(-60);
      expect(o.value).toBeLessThan(60);
    }
  });

  it("returns ok:false (never throws) when the network is down", async () => {
    const r = await openMeteoForecast.fetch(cityQuery("berlin"), testContext((async () => { throw new TypeError("fetch failed"); }) as typeof fetch, RECORDED_AT));
    expect(r.ok).toBe(false);
    expect(r.error).toBeTruthy();
    expect(r.observations).toEqual([]);
  });

  it("returns ok:false on an API error body", async () => {
    const f = (async () => new Response(JSON.stringify({ error: true, reason: "boom" }), { status: 200 })) as typeof fetch;
    const r = await openMeteoForecast.fetch(cityQuery("berlin"), testContext(f, RECORDED_AT));
    expect(r.ok).toBe(false);
    expect(r.error).toContain("boom");
  });
});

describe("Open-Meteo air quality (CAMS)", () => {
  it.each(["singapore", "berlin", "new-york-city", "mumbai"])("%s: model values only, flagged", async (slug) => {
    const { r, replay } = await run(openMeteoAq, slug);
    assertContract(openMeteoAq, r);
    expect(replay.misses).toEqual([]);
    expect(r.observations.every((o) => o.stationId === "model:cams" && o.flags.includes("model"))).toBe(true);
    expect(r.observations.some((o) => o.variable === "pm25_ugm3")).toBe(true);
    for (const o of r.observations.filter((x) => x.variable === "co_mgm3")) expect(o.value).toBeLessThan(50); // ug/m3 /1000: mg/m3 magnitude
    expect(r.observations.some((o) => o.flags.includes("forecast"))).toBe(true);
    expect(r.observations.some((o) => !o.flags.includes("forecast"))).toBe(true);
  });
});

describe("NEA / data.gov.sg (Singapore)", () => {
  it("returns temperature, humidity, wind (km/h), rain, PM2.5 and WBGT within the city radius", async () => {
    const nea = createNea({ minGapMs: 0 });
    const { r, replay } = await run(nea, "singapore");
    assertContract(nea, r);
    expect(replay.misses).toEqual([]);
    const vars = new Set(r.observations.map((o) => o.variable));
    for (const v of ["temp_c", "rh_pct", "wind_kmh", "wind_dir_deg", "precip_mm_h", "pm25_ugm3", "wbgt_c"] as const) expect(vars.has(v)).toBe(true);
    const temps = r.observations.filter((o) => o.variable === "temp_c");
    expect(temps.length).toBeGreaterThanOrEqual(3);
    expect(new Set(temps.map((t) => t.stationId)).size).toBe(temps.length);
    expect(temps.every((t) => t.windowMin === 0)).toBe(true);
    // +08:00 stamps are converted to UTC: fixture was recorded about 20:xx SGT = 12:xx UTC.
    for (const t of temps) expect(ageMinutes(t.validAt, new Date(RECORDED_AT))).toBeLessThan(30);
    // Wind came in knots; values in km/h are 1.852 x the knot value, so a calm-to-moderate day sits well under 100.
    for (const w of r.observations.filter((o) => o.variable === "wind_kmh")) expect(w.value).toBeLessThan(100);
    expect(r.observations.filter((o) => o.variable === "pm25_ugm3").every((o) => o.stationId.startsWith("region:"))).toBe(true);
    expect(r.observations.filter((o) => o.variable === "wbgt_c").every((o) => o.value > 15 && o.value < 40)).toBe(true);
  });
});

describe("DWD (Berlin): 10-minute feed for temperature, POI feed for the rest", () => {
  it("counts each site once, skips the dead Tegel station, converts decimal commas and UTC stamps", async () => {
    const { r, replay } = await run(dwdPoi, "berlin");
    assertContract(dwdPoi, r);
    expect(replay.misses).toEqual([]);
    const tempStations = new Set(r.observations.filter((o) => o.variable === "temp_c").map((o) => o.stationId));
    // Tempelhof, Berlin Brandenburg, Buch, Marzahn from the 10-minute feed; Dahlem has only POI.
    expect([...tempStations].sort()).toEqual(["00400", "00420", "10381", "10384", "10385"].sort());
    expect(r.extras?.notes?.join(" ")).toMatch(/10382/);
    // POI gives wind/precip/pressure for Tempelhof but NOT a second temperature.
    const tempel = r.observations.filter((o) => o.stationId === "10384");
    expect(tempel.some((o) => o.variable === "wind_kmh")).toBe(true);
    expect(tempel.filter((o) => o.variable === "temp_c").every((o) => o.windowMin === 0)).toBe(true);
    const t = r.observations.filter((o) => o.variable === "temp_c");
    for (const o of t) {
      expect(o.value).toBeGreaterThan(-30);
      expect(o.value).toBeLessThan(45);
      expect(o.lat).toBeGreaterThan(52.2);
      expect(o.lat).toBeLessThan(52.7);
    }
    // The 10-minute feed lags about an hour (measured 55 to 67 min); every temperature record is a distinct (station, time).
    const newest = Math.max(...t.map((o) => Date.parse(o.validAt)));
    expect(ageMinutes(new Date(newest).toISOString(), new Date(RECORDED_AT))).toBeLessThan(100);
    expect(new Set(t.map((o) => `${o.stationId}|${o.validAt}`)).size).toBe(t.length);
    expect(r.observations.find((o) => o.variable === "precip_mm_h")?.windowMin).toBe(60);
    expect(r.observations.find((o) => o.variable === "pressure_hpa" && o.flags.includes("station-level"))).toBeDefined();
  });

  it("zip reader: stored and deflated single-entry archives", async () => {
    const { readFirstZipEntry } = await import("./zip");
    const { default: zlib } = await import("node:zlib");
    const data = Buffer.from("hello;world\n");
    const name = Buffer.from("a.txt");
    const def = zlib.deflateRawSync(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(name.length, 26);
    const lfh = Buffer.concat([local, name, def]);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(def.length, 20);
    cd.writeUInt16LE(name.length, 28);
    cd.writeUInt32LE(0, 42);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(1, 10);
    eocd.writeUInt32LE(lfh.length, 16);
    const zip = Buffer.concat([lfh, cd, name, eocd]);
    expect(readFirstZipEntry(zip).data.toString()).toBe("hello;world\n");
    expect(() => readFirstZipEntry(Buffer.from("not a zip at all, nothing here........"))).toThrow(/zip/);
  });
});

describe("NWS (New York)", () => {
  it("returns station observations, drops null fields, sends a User-Agent with the contact", async () => {
    let ua = "";
    const replay = replayFetch(SYNTH_ROUTES);
    const wrapped = (async (u: RequestInfo | URL, init?: RequestInit) => {
      ua = String((init?.headers as Record<string, string>)?.["User-Agent"] ?? "");
      return replay.fetch(u, init);
    }) as typeof fetch;
    const r = await nwsObs.fetch(cityQuery("new-york-city"), testContext(wrapped, RECORDED_AT, { WW_CONTACT: "test@example.invalid" }));
    assertContract(nwsObs, r);
    expect(replay.misses).toEqual([]);
    expect(ua).toContain("weatherwarden");
    expect(ua).toContain("test@example.invalid");
    const stations = new Set(r.observations.map((o) => o.stationId));
    expect(stations.size).toBeGreaterThanOrEqual(3);
    expect(r.observations.filter((o) => o.variable === "temp_c").length).toBeGreaterThanOrEqual(3);
    for (const o of r.observations) expect(Number.isFinite(o.value)).toBe(true);
  });

  it("notes a missing contact instead of inventing one", async () => {
    const { r } = await run(nwsObs, "new-york-city");
    expect(r.extras?.notes?.join(" ")).toMatch(/WW_CONTACT/);
  });
});

describe("AviationWeather METAR", () => {
  it.each(["singapore", "berlin", "new-york-city", "mumbai"])("%s: airport reports in km/h with 1 degC precision flagged", async (slug) => {
    const { r, replay } = await run(aviationWeatherMetar, slug);
    assertContract(aviationWeatherMetar, r);
    expect(replay.misses).toEqual([]);
    const temps = r.observations.filter((o) => o.variable === "temp_c");
    expect(temps.length).toBeGreaterThan(0);
    for (const o of temps) expect(o.value).toBeGreaterThan(-40);
  });

  it("Mumbai has three airports (VABB, Juhu VAJJ, Navi Mumbai VANM), real observations in whole degrees", async () => {
    const { r } = await run(aviationWeatherMetar, "mumbai");
    const t = r.observations.filter((o) => o.variable === "temp_c");
    expect(new Set(t.map((o) => o.stationId))).toEqual(new Set(["VABB", "VAJJ", "VANM"]));
    for (const o of t.filter((x) => x.flags.includes("precision-1c"))) expect(Number.isInteger(o.value)).toBe(true);
    expect(t.some((o) => o.flags.includes("precision-1c"))).toBe(true);
  });
});

describe("NEA request spacing", () => {
  it("an empty or blank WW_NEA_MIN_GAP_MS is unset, so the spacing stays on (a copied .env.example has it empty)", () => {
    expect(neaGapMs("", 1800)).toBe(1800);
    expect(neaGapMs("   ", 900)).toBe(900);
    expect(neaGapMs(undefined, 1800)).toBe(1800);
  });
  it("a number overrides, including 0 for the tests, and nonsense falls back", () => {
    expect(neaGapMs("0", 1800)).toBe(0);
    expect(neaGapMs("250", 1800)).toBe(250);
    expect(neaGapMs("abc", 1800)).toBe(1800);
    expect(neaGapMs("-5", 1800)).toBe(1800);
  });
});

describe("Defra UK-AIR (London)", () => {
  it("returns hourly PM2.5, PM10, NO2 and O3 for stations near London, hour-ending in ug/m3", async () => {
    const { r, replay } = await run(defraUkAir, "london");
    assertContract(defraUkAir, r);
    expect(replay.misses).toEqual([]);
    const vars = new Set(r.observations.map((o) => o.variable));
    for (const v of ["pm25_ugm3", "pm10_ugm3", "no2_ugm3", "o3_ugm3"] as const) expect(vars.has(v)).toBe(true);
    const pm = r.observations.filter((o) => o.variable === "pm25_ugm3");
    expect(new Set(pm.map((o) => o.stationId)).size).toBeGreaterThanOrEqual(3);
    // 24 h of history for NowCast, up to 25 hourly points per station.
    const one = pm.filter((o) => o.stationId === pm[0].stationId);
    expect(one.length).toBeGreaterThanOrEqual(12);
    expect(pm.every((o) => o.windowMin === 60 && o.flags.includes("hour-ending-inferred"))).toBe(true);
    for (const o of pm) {
      expect(o.lat).toBeGreaterThan(51);
      expect(o.lat).toBeLessThan(52);
    }
  });

  it("drops timeseries without a position or with other units, and sorts by distance", () => {
    const list = [
      { id: 1, uom: "ug.m-3", station: { properties: { label: "A-x (air)" }, geometry: { coordinates: [51.5, -0.12] } } },
      { id: 2, uom: "ug.m-3", station: { properties: { label: "no position" } } },
      { id: 3, uom: "ppb", station: { properties: { label: "wrong unit" }, geometry: { coordinates: [51.5, -0.12] } } },
      { id: 4, uom: "ug.m-3", station: { properties: { label: "far" }, geometry: { coordinates: [53.4, -2.2] } } },
      { id: 5, uom: "ug.m-3", station: { properties: { label: "B (air)" }, geometry: { coordinates: [51.52, -0.1] } } },
    ];
    expect(pickNearest(list, cityQuery("london")).map((x) => x.id)).toEqual(["1", "5"]);
  });

  it("skips the -99 no-value marker instead of reading it as a concentration", async () => {
    const replay = replayFetch();
    const f = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await replay.fetch(input, init);
      if (!String(input).includes("/timeseries/getData")) return res;
      const body = (await res.json()) as Record<string, { values: Array<{ timestamp: number; value: number }> }>;
      const first = Object.values(body)[0];
      first.values[0].value = -99;
      first.values[1].value = -99;
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const r = await defraUkAir.fetch(cityQuery("london"), testContext(f, RECORDED_AT, {}));
    assertContract(defraUkAir, r);
    expect(r.observations.some((o) => o.value < 0)).toBe(false);
    expect(r.extras?.notes?.some((n) => n.includes("-99"))).toBe(true);
  });

  it("only London is covered", async () => {
    const { r } = await run(defraUkAir, "berlin");
    expect(r.ok).toBe(false);
  });
});

describe("keyed sources (synthetic-from-docs fixtures)", () => {
  it("are skipped, not failed, when the key is missing", async () => {
    for (const [a, slug] of [[airnow, "new-york-city"], [openaq, "mumbai"], [cpcb, "mumbai"]] as const) {
      const { r, replay } = await run(a, slug, {});
      expect(r.ok).toBe(false);
      expect(isSkipped(r)).toBe(true);
      expect(replay.calls).toEqual([]);
    }
  });

  it("AirNow: PM rows only, hour-beginning stamps moved to window end, -999 and ppb rows dropped", async () => {
    const { r, replay } = await run(airnow, "new-york-city", FAKE_KEYS);
    assertContract(airnow, r);
    expect(replay.misses).toEqual([]);
    expect(replay.calls[0]).toContain("API_KEY=REDACTED");
    expect(r.observations.every((o) => o.variable === "pm25_ugm3" || o.variable === "pm10_ugm3")).toBe(true);
    expect(r.observations.some((o) => o.value < 0)).toBe(false);
    const first = r.observations.filter((o) => o.stationId === "360810124").sort((a, b) => a.validAt.localeCompare(b.validAt))[0];
    expect(first.validAt).toBe("2026-11-26T03:00:00.000Z"); // row stamped 02:00 covers 02:00-03:00
    expect(first.windowMin).toBe(60);
    expect(r.observations.find((o) => o.stationId === "360050110")?.variable).toBe("pm10_ugm3");
  });

  it("OpenAQ: drops the location that forbids redistribution, keeps only ug/m3 values", async () => {
    const { r, replay } = await run(openaq, "mumbai", FAKE_KEYS);
    assertContract(openaq, r);
    expect(replay.misses).toEqual([]);
    expect(r.extras?.notes?.join(" ")).toMatch(/1 location\(s\) dropped/);
    const ids = new Set(r.observations.map((o) => o.stationId));
    expect(ids).toEqual(new Set(["openaq:1001", "openaq:1002"]));
    expect(r.observations.some((o) => o.variable === "o3_ugm3")).toBe(false); // ppb sensor skipped
    expect(r.observations.find((o) => o.stationId === "openaq:1002" && o.variable === "pm10_ugm3")?.value).toBe(110);
    for (const u of replay.calls) expect(u).not.toContain("TEST_KEY");
  });

  it("CPCB: IST stamps to UTC, NA skipped, NH3 ignored, >999 flagged not capped", async () => {
    const { r } = await run(cpcb, "mumbai", FAKE_KEYS);
    assertContract(cpcb, r);
    expect(r.observations.some((o) => o.variable === "pm25_ugm3" && o.value === 1043)).toBe(true);
    const big = r.observations.find((o) => o.value === 1043)!;
    expect(big.flags).toContain("analyser-range-exceeded");
    expect(r.observations.find((o) => o.variable === "pm25_ugm3" && o.value === 58)?.validAt).toBe("2026-11-26T12:30:00.000Z"); // 18:00 IST
    expect(r.observations.every((o) => o.flags.includes("cpcb-window-unverified"))).toBe(true);
    expect(r.observations.find((o) => o.variable === "co_mgm3")?.value).toBe(0.9);
  });
});

describe("registry and adapters agree", () => {
  it("every adapter's meta is a registry entry", () => {
    for (const a of [openMeteoForecast, openMeteoAq, createNea(), dwdPoi, nwsObs, aviationWeatherMetar, airnow, openaq, cpcb, defraUkAir]) {
      expect(SOURCES.some((s) => s.id === a.meta.id)).toBe(true);
    }
  });
});
