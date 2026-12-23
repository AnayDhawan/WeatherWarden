// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ACTIVE_SOURCES, getSource, SOURCES } from "./sources";

describe("source registry licence check (BUILD_PLAN hard rule 8)", () => {
  it("has unique ids", () => {
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
  });

  it.each(SOURCES.map((s) => [s.id, s] as const))("%s declares licence, attribution, commercialUse and redistribution", (_id, s) => {
    expect(s.license.trim()).not.toBe("");
    expect(s.attribution.trim()).not.toBe("");
    expect([true, false, "unclear"]).toContain(s.commercialUse);
    expect([true, false, "unclear"]).toContain(s.redistribution);
    expect(s.termsUrl).toMatch(/^https:\/\//);
    expect(s.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(s.rateLimit.trim()).not.toBe("");
    expect(s.staleAfterMin).toBeGreaterThan(0);
    expect(s.cadenceMin).toBeGreaterThan(0);
  });

  it("every source that provides data has a real credit line, never a placeholder", () => {
    for (const s of SOURCES.filter((x) => (x.status ?? "active") === "active")) expect(s.attribution, s.id).not.toMatch(/^n\/a|TODO/i);
  });

  it("never lists a secret value, only env var names", () => {
    for (const s of SOURCES) for (const v of s.envVars) expect(v).toMatch(/^[A-Z][A-Z0-9_]+$/);
  });

  it("keyed sources name their env var", () => {
    for (const s of SOURCES) if (s.auth === "key") expect(s.envVars.length).toBeGreaterThan(0);
  });

  it("blocked sources are not active and provide nothing", () => {
    expect(getSource("bom-au").status).toBe("blocked");
    expect(ACTIVE_SOURCES.some((s) => s.id === "bom-au")).toBe(false);
    expect(getSource("bom-au").provides).toEqual([]);
  });

  it("carries the verified Open-Meteo facts", () => {
    const f = getSource("open-meteo-forecast");
    expect(f.attribution).toContain("Weather data by Open-Meteo.com");
    expect(f.commercialUse).toBe(false);
    expect(f.variableSemantics?.precip_mm_h).toBe("backward-avg-1h");
    expect(getSource("open-meteo-aq").attribution).toContain("CAMS ENSEMBLE");
  });

  it("keeps METAR unclear until AWC states a licence for non-US airports (DATA_SOURCES.md, Decisions)", () => {
    const m = getSource("aviationweather-metar");
    expect(m.commercialUse).toBe("unclear");
    expect(m.redistribution).toBe("unclear");
    expect(m.checkedOn).toBe("2026-12-23");
  });

  it("carries the DWD attribution line from the terms of use", () => {
    expect(getSource("dwd-poi").attribution).toContain("Quelle: Deutscher Wetterdienst");
  });
});
