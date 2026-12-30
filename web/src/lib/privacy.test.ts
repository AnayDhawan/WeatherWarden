// @vitest-environment node
// A visitor's position is used once and never logged, stored or sent on. No request body is logged, and no secret is in the client bundle.
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as locate } from "@/app/api/locate/route";
import { GET as where } from "@/app/api/where/route";

const WEB = process.cwd();
const LAT = 19.0123456;
const LON = 72.8543219;
// The first digits of each, so a rounded copy is caught too.
const TRACES = ["19.012", "72.854"];

/** Everything the console and the network were given while `run` ran. */
async function record(run: () => Promise<Response>) {
  const said: unknown[] = [];
  for (const m of ["log", "info", "warn", "error", "debug", "trace"] as const) {
    vi.spyOn(console, m).mockImplementation((...args) => void said.push(args));
  }
  vi.stubGlobal("fetch", async (...args: unknown[]) => {
    said.push(args);
    return new Response("{}");
  });
  const res = await run();
  return { res, said: JSON.stringify(said), body: await res.text() };
}

function files(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

const source = (...dirs: string[]) => dirs.flatMap((d) => files(path.join(WEB, "src", d))).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));

describe("location", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("POST /api/locate neither logs, sends on nor repeats the position", async () => {
    const out = await record(() => locate(new Request("http://localhost/api/locate", { method: "POST", body: JSON.stringify({ lat: LAT, lon: LON }) })));
    expect(out.res.status).toBe(200);
    expect(out.res.headers.get("cache-control")).toBe("no-store");
    for (const t of TRACES) {
      expect(out.said).not.toContain(t);
      expect(out.body).not.toContain(t);
    }
  });

  it("a bad position is refused without being logged", async () => {
    const out = await record(() => locate(new Request("http://localhost/api/locate", { method: "POST", body: `{"lat":${LAT},"lon":"${LON}"}` })));
    expect(out.res.status).toBe(400);
    for (const t of TRACES) expect(out.said + out.body).not.toContain(t);
  });

  it("GET /api/where answers only the caller, and keeps nothing", async () => {
    const headers = { "x-vercel-ip-latitude": String(LAT), "x-vercel-ip-longitude": String(LON) };
    const out = await record(async () => where(new Request("http://localhost/api/where", { headers })));
    expect(out.res.headers.get("cache-control")).toBe("private, no-store");
    for (const t of TRACES) expect(out.said).not.toContain(t);
  });

  it("no location code writes to the console, storage or cookies", () => {
    const list = [...source("app/api/locate", "app/api/where", "lib/locate"), path.join(WEB, "src/lib/findWard.ts")];
    expect(list.length).toBeGreaterThan(3);
    for (const f of list) expect(fs.readFileSync(f, "utf8"), f).not.toMatch(/console\.|localStorage|sessionStorage|indexedDB|document\.cookie/);
  });
});

describe("request bodies", () => {
  it("no route handler logs what a visitor sent", () => {
    const routes = source("app/api", "app/auth", "lib/api", "lib/auth");
    expect(routes.length).toBeGreaterThan(10);
    const bad = routes.flatMap((f) =>
      fs
        .readFileSync(f, "utf8")
        .split("\n")
        .filter((line) => /console\./.test(line) && /\b(req|request|body|headers|email|lat|lon)\b/.test(line))
        .map((line) => `${path.relative(WEB, f)}: ${line.trim()}`),
    );
    expect(bad).toEqual([]);
  });
});

// The env var names and values are checked by data/no-secrets.test.ts; these are the key shapes themselves.
describe("client bundle", () => {
  const built = fs.existsSync(path.join(WEB, ".next", "static"));
  it.skipIf(!built)("holds no API key or Supabase secret key", () => {
    const shipped = [...files(path.join(WEB, ".next", "static")), ...files(path.join(WEB, "public"))].filter((f) => /\.(js|css|json|html|txt|svg|map)$/.test(f));
    expect(shipped.length).toBeGreaterThan(10);
    const bad = shipped.filter((f) => /ww_live_|sb_secret_/.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(WEB, f));
    expect(bad).toEqual([]);
  });
});
