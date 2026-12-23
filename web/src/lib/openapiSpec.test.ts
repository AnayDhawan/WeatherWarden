// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AQ_SOURCES } from "@/lib/api/aqSources";
import { SOURCES } from "@/lib/data/registry/sources";
import { apiSpec } from "@/lib/api/endpoints";

type Json = Record<string, unknown>;
const spec = apiSpec("https://example.test") as Json;
const paths = spec.paths as Record<string, { get: { operationId: string; responses: Record<string, unknown>; parameters?: Array<Json> } }>;

/** Every route.ts under app/api/v1 as an OpenAPI path: city/[slug]/aq -> /city/{slug}/aq. */
function routePaths(dir: string, rel = ""): string[] {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return routePaths(dir, path.join(rel, e.name));
    return e.name === "route.ts" ? ["/" + rel.replace(/\[(\w+)\]/g, "{$1}").split(path.sep).join("/")] : [];
  });
}

describe("OpenAPI description of v1", () => {
  it("is OpenAPI 3.1, titled WeatherWarden, and has nothing of the earlier project", () => {
    expect(spec.openapi).toBe("3.1.0");
    expect((spec.info as Json).title).toBe("WeatherWarden API");
    expect(JSON.stringify(spec)).not.toMatch(/Mumbai|BMC|HVI/);
  });

  it("describes exactly the routes under app/api/v1", () => {
    expect(Object.keys(paths).sort()).toEqual(routePaths(path.join(process.cwd(), "src", "app", "api", "v1")).sort());
  });

  it("every operation has a unique id and the 200 and 429 answers; city ones also 404 and 503", () => {
    const ids = Object.values(paths).map((p) => p.get.operationId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [p, { get }] of Object.entries(paths)) {
      expect(get.responses["200"], p).toBeDefined();
      expect(get.responses["429"], p).toBeDefined();
      if (p.includes("{slug}")) {
        expect(get.responses["404"], p).toBeDefined();
        expect(get.responses["503"], p).toBeDefined();
      }
    }
  });

  it("every $ref points at something that exists", () => {
    const refs = [...JSON.stringify(spec).matchAll(/"\$ref":"#\/components\/(\w+)\/(\w+)"/g)];
    expect(refs.length).toBeGreaterThan(10);
    for (const [, kind, name] of refs) expect(((spec.components as Json)[kind] as Json)[name], `${kind}/${name}`).toBeDefined();
  });

  it("the aq ?source enum is blend plus the registry's air quality sources", () => {
    const param = paths["/city/{slug}/aq"].get.parameters!.find((p) => p.name === "source") as { schema: { enum: string[] } };
    expect(param.schema.enum).toEqual(["blend", ...AQ_SOURCES]);
    expect(AQ_SOURCES).toContain("openaq");
    expect(AQ_SOURCES).not.toContain("met-office-datahub");
    // no model source: the fusion cannot narrow to one, so it would answer with the station blend under the model's name
    expect(AQ_SOURCES).not.toContain("open-meteo-aq");
    for (const id of AQ_SOURCES) expect(SOURCES.find((x) => x.id === id)?.kind, id).toBe("observation");
  });

  it("the server URL is the base URL plus /api/v1", () => {
    expect((spec.servers as Array<Json>)[0].url).toBe("https://example.test/api/v1");
  });
});
