// @vitest-environment node
// Contract tests for the whole /api/v1 set, run on the recorded fixtures: shape, open CORS, cache, attribution on every answer.
import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cityQuery } from "@/lib/data/cityQuery";
import { createCitySnapshotService } from "@/lib/data/snapshot/service";
import { FIXTURE_DIR, replayFetch } from "@/lib/data/sources/testing";
import { apiSpec } from "@/lib/api/endpoints";

const T: string = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, "RECORDED_AT.json"), "utf8")).iso;
let fetchImpl: typeof fetch;
const limit = vi.fn();

vi.mock("@/lib/rateLimit", () => ({ checkRateLimit: (...a: unknown[]) => limit(...a), REQUESTS_PER_MINUTE: 120 }));
vi.mock("@/lib/data/snapshot/server", () => ({
  getSnapshotService: () =>
    createCitySnapshotService({
      fetch: (...a) => fetchImpl(...a),
      now: () => new Date(T),
      env: { WW_NEA_MIN_GAP_MS: "0" },
      city: (s) => (["berlin", "singapore", "mumbai"].includes(s) ? cityQuery(s) : null),
    }),
}));

import * as city from "./city/[slug]/route";
import * as hourly from "./city/[slug]/hourly/route";
import * as daily from "./city/[slug]/daily/route";
import * as aq from "./city/[slug]/aq/route";
import * as accuracy from "./city/[slug]/accuracy/route";
import * as ward from "./city/[slug]/ward/[ward]/route";
import * as cities from "./cities/route";

const get = (h: (r: Request, c: never) => Response | Promise<Response>, url: string, params: Record<string, string> = {}) =>
  h(new Request(`http://localhost${url}`), { params: Promise.resolve(params) } as never);

const OK_ROUTES: Array<[string, () => Response | Promise<Response>]> = [
  ["city", () => get(city.GET, "/api/v1/city/berlin", { slug: "berlin" })],
  ["hourly", () => get(hourly.GET, "/api/v1/city/berlin/hourly", { slug: "berlin" })],
  ["daily", () => get(daily.GET, "/api/v1/city/berlin/daily", { slug: "berlin" })],
  ["aq", () => get(aq.GET, "/api/v1/city/berlin/aq", { slug: "berlin" })],
  ["accuracy", () => get(accuracy.GET, "/api/v1/city/berlin/accuracy", { slug: "berlin" })],
  ["ward", () => get(ward.GET, "/api/v1/city/mumbai/ward/A", { slug: "mumbai", ward: "A" })],
  ["cities", () => get(cities.GET, "/api/v1/cities")],
];

describe("every v1 endpoint", () => {
  beforeEach(() => {
    fetchImpl = replayFetch().fetch;
    limit.mockReset();
    limit.mockResolvedValue(null);
  });

  it.each(OK_ROUTES)("%s: 200, open CORS, an attribution list, a cache header", async (_name, call) => {
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("access-control-expose-headers")).toContain("Retry-After");
    expect(res.headers.get("x-ww-attribution")).toMatch(/\/sources$/);
    expect(res.headers.get("cache-control")).toMatch(/s-maxage=\d+/);
    const body = await res.json();
    expect(body.schema).toBe(1);
    expect(Array.isArray(body.attribution)).toBe(true);
    expect(body.attribution.length).toBeGreaterThan(0);
    for (const a of body.attribution) expect(typeof a).toBe("string");
  });

  it("hourly and daily carry the forecast arrays", async () => {
    const h = await (await get(hourly.GET, "/x", { slug: "berlin" })).json();
    const d = await (await get(daily.GET, "/x", { slug: "berlin" })).json();
    expect(h.hourly.length).toBeGreaterThan(24);
    expect(h.hourly[0]).toEqual(expect.objectContaining({ t: expect.any(String), tempC: expect.any(Number) }));
    expect(d.daily.length).toBeGreaterThanOrEqual(3);
    expect(d.hourly).toBeUndefined();
  });

  it("every answer credits the sources it used, taken from the snapshot's own provenance", async () => {
    const full = await (await get(city.GET, "/x", { slug: "berlin" })).json();
    const used = full.provenance.filter((p: { ok: boolean }) => p.ok).map((p: { attribution: string }) => p.attribution);
    expect(new Set(full.attribution)).toEqual(new Set(used));
    const h = await (await get(hourly.GET, "/x", { slug: "berlin" })).json();
    expect(new Set(h.attribution)).toEqual(new Set(used));
  });

  it("aq: raw concentrations and both indexes, the local one only where the country has one", async () => {
    const m = await (await get(aq.GET, "/x", { slug: "mumbai" })).json();
    expect(m.localIndex).toBe("cpcb");
    expect(m.source).toBe("blend");
    expect(m.aq).toEqual(expect.objectContaining({ kind: expect.any(String), stationsUsed: expect.any(Number) }));
    const s = await (await get(aq.GET, "/x", { slug: "singapore" })).json();
    expect(s.localIndex).toBeNull();
    expect(s.aq.pm25).toEqual(expect.any(Number));
    expect(s.aq.usAqi.value).toEqual(expect.any(Number));
  });

  it("aq: ?source picks one source, an unknown source is a 400 that still has CORS", async () => {
    const one = await get(aq.GET, "/api/v1/city/singapore/aq?source=nea-data-gov-sg", { slug: "singapore" });
    expect(one.status).toBe(200);
    expect((await one.json()).source).toBe("nea-data-gov-sg");
    const bad = await get(aq.GET, "/api/v1/city/singapore/aq?source=nope", { slug: "singapore" });
    expect(bad.status).toBe(400);
    expect(bad.headers.get("access-control-allow-origin")).toBe("*");
    expect((await bad.json()).allowed).toContain("blend");
  });

  it("aq: every ?source value in the OpenAPI enum answers with that source's own data, never the blend under its name", async () => {
    const enumValues = ((((spec.paths as Json)["/city/{slug}/aq"] as { get: { parameters: Array<{ name: string; schema: { enum: string[] } }> } }).get.parameters.find((p) => p.name === "source"))!.schema.enum);
    expect(enumValues.length).toBeGreaterThan(3);
    const blend = await (await get(aq.GET, "/api/v1/city/singapore/aq", { slug: "singapore" })).json();
    expect(blend.aq.stationsUsed).toBeGreaterThan(0);
    for (const source of enumValues.filter((v) => v !== "blend")) {
      const res = await get(aq.GET, `/api/v1/city/singapore/aq?source=${source}`, { slug: "singapore" });
      expect(res.status, source).toBe(200);
      const body = await res.json();
      expect(body.source, source).toBe(source);
      if (source === "nea-data-gov-sg") {
        // the one station source that serves Singapore
        expect(body.aq.kind).toBe("observed");
        expect(body.aq.stationsUsed).toBeGreaterThan(0);
      } else {
        // no station of this source near Singapore: no station behind the numbers, the model fallback says so
        expect(body.aq.stationsUsed, source).toBe(0);
        expect(body.aq.kind, source).not.toBe("observed");
      }
    }
  });

  it("aq: a model source is refused with the allowed list, not answered with the blend", async () => {
    const res = await get(aq.GET, "/api/v1/city/singapore/aq?source=open-meteo-aq", { slug: "singapore" });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.allowed).not.toContain("open-meteo-aq");
    expect(body.allowed).toContain("blend");
  });

  it("accuracy is a stub that says not-validated, for a known city only", async () => {
    const a = await (await get(accuracy.GET, "/x", { slug: "berlin" })).json();
    expect(a).toEqual(expect.objectContaining({ status: "not-validated", accuracy: null, city: "berlin" }));
    expect((await get(accuracy.GET, "/x", { slug: "atlantis" })).status).toBe(404);
  });

  it("ward: says the values are city level, with station distance and observed or modelled, and never invents ward numbers", async () => {
    const w = await (await get(ward.GET, "/x", { slug: "mumbai", ward: "A" })).json();
    expect(w.basis).toBe("city");
    expect(w.modelled).toBe(true);
    expect(w.temperature).toMatchObject({ kind: "observed", nearestStationKm: expect.any(Number) });
    expect(w.ward).toEqual({ id: "A", name: "A", areas: expect.arrayContaining(["Colaba"]) });
    expect(JSON.stringify(w)).not.toMatch(/TODO|hvi/i);
    for (const [slug, id] of [["mumbai", "Z9"], ["berlin", "A"], ["mumbai", "../x"]]) expect((await get(ward.GET, "/x", { slug, ward: id })).status).toBe(404);
  });

  it("cities lists all 16 with their slug", async () => {
    const c = await (await get(cities.GET, "/x")).json();
    expect(c.cities).toHaveLength(16);
    expect(c.cities.find((x: { slug: string }) => x.slug === "mumbai")).toEqual(expect.objectContaining({ wards: 24, countryCode: "IN" }));
  });

  it.each(["city", "hourly", "daily", "aq"] as const)("%s: unknown or malformed city is a 404 with CORS", async (name) => {
    const h = { city: city.GET, hourly: hourly.GET, daily: daily.GET, aq: aq.GET }[name];
    for (const slug of ["atlantis", "../etc", "Berlin"]) {
      const res = await get(h, "/x", { slug });
      expect(res.status).toBe(404);
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
      expect((await res.json()).attribution.length).toBeGreaterThan(0);
    }
  });

  it("503 when every source fails: the source list, no numbers, CORS, attribution", async () => {
    fetchImpl = (async () => new Response("down", { status: 503 })) as typeof fetch;
    for (const [h, slug] of [[hourly.GET, "singapore"], [daily.GET, "singapore"], [aq.GET, "singapore"]] as const) {
      const res = await get(h, "/x", { slug });
      expect(res.status).toBe(503);
      expect(res.headers.get("retry-after")).toBe("60");
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
      const body = await res.json();
      expect(body.error).toBe("no-live-data");
      expect(body.attribution.length).toBeGreaterThan(0);
      expect(JSON.stringify(body)).not.toMatch(/tempC|pm25"/);
    }
  });

  it.each(OK_ROUTES)("%s: 429 over the limit, with CORS and Retry-After", async (_name, call) => {
    limit.mockResolvedValue({ ok: false, limit: 120, remaining: 0, retryAfterSeconds: 12 });
    const res = await call();
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("12");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("every route answers the CORS preflight", () => {
    for (const m of [city, hourly, daily, aq, accuracy, ward, cities]) {
      const res = m.OPTIONS();
      expect(res.status).toBe(204);
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
      expect(res.headers.get("access-control-allow-methods")).toContain("GET");
    }
  });

  it("states the rate limit policy on data answers when a limiter is on", async () => {
    limit.mockResolvedValue({ ok: true, limit: 120, remaining: 100, retryAfterSeconds: 30 });
    for (const [, call] of OK_ROUTES) expect((await call()).headers.get("ratelimit-policy")).toBe("120;w=60");
  });
});

type Json = Record<string, unknown>;
const spec = apiSpec("https://example.test") as Json;

/** A small JSON Schema walk: types, enums, consts, required keys, unknown keys, items. Returns the problems found. */
function problems(schema: Json, value: unknown, at: string): string[] {
  if (typeof schema.$ref === "string") {
    const name = schema.$ref.split("/").pop()!;
    return problems(((spec.components as Json).schemas as Record<string, Json>)[name], value, at);
  }
  if (Array.isArray(schema.oneOf)) return (schema.oneOf as Json[]).some((o) => problems(o, value, at).length === 0) ? [] : [`${at}: matches none of oneOf`];
  if ("const" in schema) return value === schema.const ? [] : [`${at}: expected ${String(schema.const)}`];
  if (Array.isArray(schema.enum)) return schema.enum.includes(value) ? [] : [`${at}: ${String(value)} not in enum`];
  const types = ([] as unknown[]).concat(schema.type);
  if (value === null) return types.includes("null") ? [] : [`${at}: null`];
  if (Array.isArray(value)) {
    if (!types.includes("array")) return [`${at}: unexpected array`];
    return value.flatMap((v, i) => (schema.items ? problems(schema.items as Json, v, `${at}[${i}]`) : []));
  }
  if (typeof value === "object") {
    if (!types.includes("object")) return [`${at}: unexpected object`];
    const props = (schema.properties ?? {}) as Record<string, Json>;
    const out: string[] = [];
    for (const k of (schema.required ?? []) as string[]) if (!(k in (value as Json))) out.push(`${at}.${k}: missing`);
    for (const [k, v] of Object.entries(value as Json)) out.push(...(props[k] ? problems(props[k], v, `${at}.${k}`) : [`${at}.${k}: not in the spec`]));
    return out;
  }
  const ok = (typeof value === "number" && (types.includes("number") || (types.includes("integer") && Number.isInteger(value)))) || types.includes(typeof value);
  if (!ok) return [`${at}: ${typeof value} is not ${types.join("|")}`];
  if (schema.format === "date-time" && Number.isNaN(Date.parse(value as string))) return [`${at}: not a date`];
  return [];
}

describe("answers match the OpenAPI description", () => {
  beforeEach(() => {
    fetchImpl = replayFetch().fetch;
    limit.mockReset();
    limit.mockResolvedValue(null);
  });

  const schemaOf = (path: string, status: string): Json => {
    const op = ((spec.paths as Record<string, Json>)[path] as { get: { responses: Record<string, Json> } }).get;
    const r = op.responses[status];
    if (typeof r.$ref === "string") return ((spec.components as Json).responses as Record<string, { content: Record<string, { schema: Json }> }>)[r.$ref.split("/").pop()!].content["application/json"].schema;
    return (r.content as Record<string, { schema: Json }>)["application/json"].schema;
  };

  it.each([
    ["/cities", () => get(cities.GET, "/x")],
    ["/city/{slug}", () => get(city.GET, "/x", { slug: "singapore" })],
    ["/city/{slug}", () => get(city.GET, "/x", { slug: "berlin" })],
    ["/city/{slug}", () => get(city.GET, "/x", { slug: "mumbai" })],
    ["/city/{slug}/hourly", () => get(hourly.GET, "/x", { slug: "berlin" })],
    ["/city/{slug}/daily", () => get(daily.GET, "/x", { slug: "berlin" })],
    ["/city/{slug}/aq", () => get(aq.GET, "/x", { slug: "mumbai" })],
    ["/city/{slug}/aq", () => get(aq.GET, "/x", { slug: "singapore" })],
    ["/city/{slug}/accuracy", () => get(accuracy.GET, "/x", { slug: "berlin" })],
    ["/city/{slug}/ward/{ward}", () => get(ward.GET, "/x", { slug: "mumbai", ward: "A" })],
  ] as Array<[string, () => Response | Promise<Response>]>)("200 %s", async (path, call) => {
    expect(problems(schemaOf(path, "200"), await (await call()).json(), "body")).toEqual([]);
  });

  it("the 400, 404, 429 and 503 answers match their schemas", async () => {
    const bad = await get(aq.GET, "/x?source=nope", { slug: "singapore" });
    expect(problems(schemaOf("/city/{slug}/aq", "400"), await bad.json(), "400")).toEqual([]);
    const missing = await get(hourly.GET, "/x", { slug: "atlantis" });
    expect(problems(schemaOf("/city/{slug}/hourly", "404"), await missing.json(), "404")).toEqual([]);
    limit.mockResolvedValue({ ok: false, limit: 120, remaining: 0, retryAfterSeconds: 9 });
    const slow = await get(daily.GET, "/x", { slug: "berlin" });
    expect(problems(schemaOf("/city/{slug}/daily", "429"), await slow.json(), "429")).toEqual([]);
    limit.mockResolvedValue(null);
    fetchImpl = (async () => new Response("down", { status: 503 })) as typeof fetch;
    const down = await get(daily.GET, "/x", { slug: "singapore" });
    expect(problems(schemaOf("/city/{slug}/daily", "503"), await down.json(), "503")).toEqual([]);
  });

  it("the checker itself notices a field the spec does not know and a wrong type", () => {
    expect(problems(schemaOf("/city/{slug}/accuracy", "200"), { schema: 1, city: "x", status: "not-validated", accuracy: null, attribution: [], extra: 1 }, "b")).toEqual(["b.extra: not in the spec"]);
    expect(problems(schemaOf("/city/{slug}/daily", "200"), { schema: 1, city: 3 }, "b").length).toBeGreaterThan(0);
  });
});
