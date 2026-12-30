// @vitest-environment node
// web/.env.example lists names only: every registry variable and the Upstash pair are there, with an empty value, and nothing else secret.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SOURCES } from "./registry/sources";

const text = fs.readFileSync(path.join(process.cwd(), ".env.example"), "utf8");
const lines = text.split("\n").filter((l) => l.trim() !== "" && !l.startsWith("#"));
const names = lines.map((l) => l.split("=")[0]);

describe("web/.env.example", () => {
  it("lists every environment variable the source registry names, plus the rate limit pair", () => {
    for (const n of new Set(SOURCES.flatMap((s) => s.envVars))) expect(names, n).toContain(n);
    expect(names).toContain("UPSTASH_REDIS_REST_URL");
    expect(names).toContain("UPSTASH_REDIS_REST_TOKEN");
  });

  it("has names only: every value is empty", () => {
    for (const l of lines) expect(l, l).toMatch(/^[A-Z][A-Z0-9_]*=$/);
  });

  it("leaves the tuning and test switches commented out, because an empty value is not unset for every reader (WW_NEA_MIN_GAP_MS= used to turn the NEA spacing off)", () => {
    for (const n of ["WW_NEA_MIN_GAP_MS", "WEATHERWARDEN_CONFIG_DIR", "WW_LIVE"]) {
      expect(names, n).not.toContain(n);
      expect(text, n).toContain(`# ${n}=`);
    }
  });

  it("names nothing that would reach the browser or add a tracker", () => {
    // These two are public by design (row level security protects the data); everything else stays server side.
    const publicByDesign = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
    for (const n of names.filter((x) => !publicByDesign.includes(x))) expect(n).not.toMatch(/^NEXT_PUBLIC_|POSTHOG/);
  });
});
