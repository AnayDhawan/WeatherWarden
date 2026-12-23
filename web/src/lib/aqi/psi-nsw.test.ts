// @vitest-environment node
import { describe, expect, it } from "vitest";
import table from "./tables/sg-psi-breakpoints.json";
import nswTable from "./tables/au-nsw-categories.json";
import { NSW_CATEGORIES, nswCategory, nswSiteCategory } from "./nsw";
import { computePsi, PSI_METHOD, psiSubIndex, type PsiPollutant } from "./psi";

describe("Singapore PSI (NEA, Computation of the PSI, March 2014)", () => {
  it("reproduces the document's worked example: 40 ug/m3 PM2.5 is 83 (82.56 rounded)", () => {
    expect(psiSubIndex("pm25", 40)?.value).toBe(table.worked.subIndex);
    // the document's other sub-indices (48, 46, 15, 45) are given as index values, not concentrations; here small concentrations stand in
    expect(computePsi({ pm25_24h: 40, pm10_24h: 48, so2_24h: 40, co_8h: 1, o3_8h: 40 })).toMatchObject({ value: 83, pollutant: "pm25" });
  });

  it.each(Object.entries(table.pollutants).filter(([p]) => p !== "no2") as Array<[PsiPollutant, { conc: number[] }]>)(
    "%s: every breakpoint gives exactly its index value, and the function never decreases",
    (p, spec) => {
      spec.conc.forEach((c, i) => expect(psiSubIndex(p, c)?.value, `${p} at ${c}`).toBe(table.index[i]));
      let prev = -1;
      for (let c = 0; c <= spec.conc[spec.conc.length - 1]; c += spec.conc[spec.conc.length - 1] / 400) {
        const v = psiSubIndex(p, c)!.value;
        expect(v).toBeGreaterThanOrEqual(prev);
        prev = v;
      }
    }
  );

  it("is continuous across each breakpoint (no jump of more than one point per 0.01 of the range)", () => {
    for (const [p, spec] of Object.entries(table.pollutants).filter(([k]) => k !== "no2") as Array<[PsiPollutant, { conc: number[] }]>) {
      for (const c of spec.conc.slice(1, -1)) {
        const step = c * 0.0005;
        expect(Math.abs(psiSubIndex(p, c + step)!.value - psiSubIndex(p, c - step)!.value), `${p} at ${c}`).toBeLessThanOrEqual(2);
      }
    }
  });

  it("pins values inside segments (checked by hand against Equation 1)", () => {
    expect(psiSubIndex("pm10", 100)?.value).toBe(75); // 50 + (100-50)*(50/100)
    expect(psiSubIndex("so2", 222.5)?.value).toBe(75); // halfway 80..365
    expect(psiSubIndex("co", 7.5)?.value).toBe(75);
    expect(psiSubIndex("o3", 137.5)?.value).toBe(75);
    expect(psiSubIndex("pm25", 500)?.value).toBe(500);
  });

  it("NO2 has a sub-index only from 1130 ug/m3, where it is 200; below that it is not reported", () => {
    expect(psiSubIndex("no2", 1129.9)).toBeNull();
    expect(psiSubIndex("no2", 1130)?.value).toBe(200);
    expect(psiSubIndex("no2", 2260)?.value).toBe(300);
    expect(psiSubIndex("no2", 3750)?.value).toBe(500);
    expect(computePsi({ no2_1h: 800, pm25_24h: 10 }).subIndices.no2).toBeUndefined();
  });

  it("ozone uses the 1 h value when the 8 h value is over 785 ug/m3, and says so when the 1 h value is missing", () => {
    expect(computePsi({ o3_8h: 785 }).subIndices.o3).toBe(300);
    expect(computePsi({ o3_8h: 800, o3_1h: 880 }).subIndices.o3).toBe(psiSubIndex("o3", 880)?.value);
    const r = computePsi({ o3_8h: 800, pm25_24h: 10 });
    expect(r.flags).toContain("o3-needs-1h-value");
    expect(r.subIndices.o3).toBeUndefined();
  });

  it("above the table is a flagged 500, never an extension of the last segment", () => {
    expect(psiSubIndex("pm25", 800)).toEqual({ value: 500, flags: ["above-table-range"] });
    expect(computePsi({ pm25_24h: 800 }).flags).toContain("above-table-range");
  });

  it("the overall PSI is the highest sub-index and names its pollutant; a partial set is flagged", () => {
    const full = computePsi({ pm25_24h: 40, pm10_24h: 20, so2_24h: 10, co_8h: 1, o3_8h: 30 });
    expect(full).toMatchObject({ value: 83, pollutant: "pm25", band: "Good - Moderate", method: PSI_METHOD });
    expect(full.flags).not.toContain("partial-pollutants");
    expect(computePsi({ pm25_24h: 40 }).flags).toContain("partial-pollutants");
    expect(computePsi({}).value).toBeUndefined();
  });

  it("rejects negative, NaN and missing concentrations", () => {
    expect(psiSubIndex("pm25", -1)).toBeNull();
    expect(psiSubIndex("pm25", Number.NaN)).toBeNull();
    expect(computePsi({ pm25_24h: Number.NaN }).value).toBeUndefined();
  });
});

describe("NSW air quality categories (airquality.nsw.gov.au, 2026-12-23)", () => {
  it("has the five categories in order", () => {
    expect(NSW_CATEGORIES).toEqual(["Good", "Fair", "Poor", "Very Poor", "Extremely Poor"]);
  });

  it("a value on an edge is in the higher category, as the printed '<6.7' then '6.7-10.0' says", () => {
    expect(nswCategory("o3", "1h", 6.6)).toBe("Good");
    expect(nswCategory("o3", "1h", 6.7)).toBe("Fair");
    expect(nswCategory("o3", "1h", 10)).toBe("Poor");
    expect(nswCategory("o3", "1h", 20)).toBe("Extremely Poor");
    expect(nswCategory("pm25", "1h", 24.9)).toBe("Good");
    expect(nswCategory("pm25", "1h", 25)).toBe("Fair");
    expect(nswCategory("pm25", "1h", 299)).toBe("Very Poor");
    expect(nswCategory("pm25", "1h", 300)).toBe("Extremely Poor");
    expect(nswCategory("pm25", "24h", 16.75)).toBe("Fair");
    expect(nswCategory("pm10", "24h", 33.4)).toBe("Good");
    expect(nswCategory("pm10", "1h", 600)).toBe("Extremely Poor");
  });

  it("a value in a printed gap (NO2 8.0 to 8.1) takes the higher category", () => {
    expect(nswCategory("no2", "1h", 8)).toBe("Poor");
    expect(nswCategory("no2", "1h", 8.05)).toBe("Poor");
    expect(nswCategory("no2", "1h", 7.9)).toBe("Fair");
  });

  it("every table row has four rising edges and a unit", () => {
    for (const e of nswTable.entries) {
      expect(e.edges).toHaveLength(4);
      expect([...e.edges].sort((a, b) => a - b)).toEqual(e.edges);
      expect(["pphm", "ppm", "ug/m3"]).toContain(e.unit);
    }
  });

  it("does not borrow Queensland's numbers: NSW hourly PM2.5 Good is under 25, Queensland's under 12.5", () => {
    expect(nswCategory("pm25", "1h", 20)).toBe("Good");
  });

  it("rejects unknown rows and bad values", () => {
    expect(nswCategory("pm25", "8h", 10)).toBeNull();
    expect(nswCategory("lead", "1h", 1)).toBeNull();
    expect(nswCategory("pm25", "1h", -1)).toBeNull();
    expect(nswCategory("pm25", "1h", Number.NaN)).toBeNull();
  });

  it("a site's category is its worst pollutant's, ignoring rows the table lacks", () => {
    const r = nswSiteCategory([
      { pollutant: "pm25", averaging: "1h", value: 10 },
      { pollutant: "o3", averaging: "1h", value: 12 },
      { pollutant: "lead", averaging: "1h", value: 99 },
    ]);
    expect(r).toEqual({ category: "Poor", pollutant: "o3", averaging: "1h" });
    expect(nswSiteCategory([])).toBeNull();
  });
});
