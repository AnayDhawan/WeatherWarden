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

  it("names nothing that would reach the browser or add a tracker", () => {
    for (const n of names) expect(n).not.toMatch(/^NEXT_PUBLIC_|POSTHOG|SUPABASE/);
  });
});
