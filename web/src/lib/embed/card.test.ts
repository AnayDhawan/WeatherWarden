// @vitest-environment node
import { describe, expect, it } from "vitest";
import nextConfig from "../../../next.config";
import { loadCities } from "@/lib/ww/config";
import { loadCityData, replayService } from "@/lib/ww/snapshots";
import { htmlCard, textCard } from "./card";

async function sample(slug: string) {
  const r = await loadCityData(slug, replayService());
  if (r.status !== "ok") throw new Error(r.reason);
  return r.snapshot;
}

describe("terminal card and embed", () => {
  it("prints ASCII only, with the numbers and every credit line", async () => {
    const s = await sample("mumbai");
    const text = textCard(s, "Mumbai");
    expect(/^[\x20-\x7e\n]*$/.test(text)).toBe(true);
    expect(text).toContain(`${s.now.tempC} C`);
    expect(text).toContain("does not resolve street hotspots or personal exposure");
    for (const p of s.provenance.filter((p) => p.ok)) expect(text).toContain(p.attribution.slice(0, 20));
  });

  it("escapes the name in the page", async () => {
    const html = htmlCard(await sample("mumbai"), "<script>", false);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("sends curl to the card for every city, and lets only the embed be framed by others", async () => {
    const rewrites = (await nextConfig.rewrites!()) as { beforeFiles: Array<{ source: string; destination: string }> };
    const [curl] = rewrites.beforeFiles;
    expect(curl.destination).toBe("/card/:city");
    const slugs = curl.source.slice(curl.source.indexOf("(") + 1, -1).split("|");
    expect(slugs.sort()).toEqual(loadCities().map((c) => c.slug).sort());
    const rules = await nextConfig.headers!();
    const open = rules.filter((r) => r.headers.some((h) => h.value.includes("frame-ancestors *")));
    expect(open.map((r) => r.source)).toEqual(["/embed/:path*"]);
  });
});
