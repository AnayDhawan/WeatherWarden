import { describe, expect, it } from "vitest";
import { GET } from "./route";

const req = (h: Record<string, string>) => new Request("http://localhost/api/where", { headers: h });

describe("GET /api/where", () => {
  it("answers 204 with no IP headers (local dev)", async () => {
    const r = GET(req({}));
    expect(r.status).toBe(204);
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
  it("returns the edge's latitude and longitude, never cached", async () => {
    const r = GET(req({ "x-vercel-ip-latitude": "19.0760", "x-vercel-ip-longitude": "72.8777" }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ lat: 19.076, lon: 72.8777 });
    expect(r.headers.get("cache-control")).toContain("no-store");
  });
  it("rejects nonsense and out-of-range values", () => {
    expect(GET(req({ "x-vercel-ip-latitude": "abc", "x-vercel-ip-longitude": "1" })).status).toBe(204);
    expect(GET(req({ "x-vercel-ip-latitude": "91", "x-vercel-ip-longitude": "1" })).status).toBe(204);
    expect(GET(req({ "x-vercel-ip-latitude": "1", "x-vercel-ip-longitude": "181" })).status).toBe(204);
    expect(GET(req({ "x-vercel-ip-latitude": "1" })).status).toBe(204);
  });
});
