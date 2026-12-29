// The Delhi slug changed from delhi-ncr to delhi. Old page and API links must answer with a permanent redirect.
import { describe, expect, it } from "vitest";
import nextConfig, { legacyRedirects } from "../../next.config";

describe("legacy delhi-ncr redirects", () => {
  it("is wired into next.config redirects()", async () => {
    expect(await nextConfig.redirects?.()).toEqual(legacyRedirects);
  });

  it("sends the old page and API paths to the new slug, permanently", () => {
    const bySource = new Map(legacyRedirects.map((r) => [r.source, r]));
    expect(bySource.get("/delhi-ncr")).toMatchObject({ destination: "/delhi", permanent: true });
    expect(bySource.get("/delhi-ncr/:path*")).toMatchObject({ destination: "/delhi/:path*", permanent: true });
    expect(bySource.get("/api/v1/city/delhi-ncr")).toMatchObject({ destination: "/api/v1/city/delhi", permanent: true });
  });

  it("never redirects a path onto itself", () => {
    for (const r of legacyRedirects) expect(r.destination).not.toBe(r.source);
  });
});
