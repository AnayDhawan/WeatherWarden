// @vitest-environment node
import { describe, expect, it } from "vitest";
import { EAQI_METHOD, eaqi } from "./eaqi";
import { DAQI_METHOD, daqi } from "./daqi";
import { qldCategory } from "./qld";
import { psiBand } from "./psi";

describe("EAQI (ETC HE Report 2024/17 Table 5.2, hourly ug/m3)", () => {
  it("band edges per pollutant", () => {
    expect(eaqi({ pm25: 5 })?.band).toBe("Good");
    expect(eaqi({ pm25: 6 })?.band).toBe("Fair");
    expect(eaqi({ pm25: 15 })?.band).toBe("Fair");
    expect(eaqi({ pm25: 16 })?.band).toBe("Moderate");
    expect(eaqi({ pm25: 50 })?.band).toBe("Moderate");
    expect(eaqi({ pm25: 51 })?.band).toBe("Poor");
    expect(eaqi({ pm25: 90 })?.band).toBe("Poor");
    expect(eaqi({ pm25: 91 })?.band).toBe("Very poor");
    expect(eaqi({ pm25: 140 })?.band).toBe("Very poor");
    expect(eaqi({ pm25: 141 })?.band).toBe("Extremely poor");
    expect(eaqi({ pm10: 270 })?.band).toBe("Very poor");
    expect(eaqi({ pm10: 271 })?.band).toBe("Extremely poor");
    expect(eaqi({ o3: 180 })?.band).toBe("Very poor");
    expect(eaqi({ o3: 181 })?.band).toBe("Extremely poor");
    expect(eaqi({ no2: 150 })?.band).toBe("Very poor");
    expect(eaqi({ no2: 151 })?.band).toBe("Extremely poor");
    expect(eaqi({ so2: 275 })?.band).toBe("Very poor");
    expect(eaqi({ so2: 276 })?.band).toBe("Extremely poor");
  });

  it("is the worst pollutant, with a 1..6 index and the method id", () => {
    const r = eaqi({ pm25: 4, pm10: 30, o3: 130, no2: 5 })!;
    expect(r.method).toBe(EAQI_METHOD);
    expect(r.method).toBe("eaqi/2024-17");
    expect(r.pollutant).toBe("o3");
    expect(r.index).toBe(4);
    expect(r.band).toBe("Poor");
  });

  it("rounds to a whole ug/m3 first, because the published bands are integers (assumption, see BUILD_STATUS)", () => {
    expect(eaqi({ pm25: 5.4 })?.band).toBe("Good");
    expect(eaqi({ pm25: 5.5 })?.band).toBe("Fair");
  });

  it("returns null with no valid pollutant and ignores invalid ones", () => {
    expect(eaqi({})).toBeNull();
    expect(eaqi({ pm25: -1, pm10: Number.NaN })).toBeNull();
  });
});

describe("UK DAQI (Defra UK-AIR, ug/m3)", () => {
  it("PM2.5 24h index edges", () => {
    expect(daqi({ pm25: 11 })?.index).toBe(1);
    expect(daqi({ pm25: 12 })?.index).toBe(2);
    expect(daqi({ pm25: 35 })?.index).toBe(3);
    expect(daqi({ pm25: 36 })?.index).toBe(4);
    expect(daqi({ pm25: 70 })?.index).toBe(9);
    expect(daqi({ pm25: 71 })?.index).toBe(10);
  });

  it("bands: 1-3 Low, 4-6 Moderate, 7-9 High, 10 Very High", () => {
    expect(daqi({ pm25: 24 })?.band).toBe("Low");
    expect(daqi({ pm25: 36 })?.band).toBe("Moderate");
    expect(daqi({ pm25: 54 })?.band).toBe("High");
    expect(daqi({ pm25: 71 })?.band).toBe("Very High");
  });

  it("other pollutants", () => {
    expect(daqi({ o3: 100 })?.index).toBe(3);
    expect(daqi({ o3: 101 })?.index).toBe(4);
    expect(daqi({ no2: 200 })?.index).toBe(3);
    expect(daqi({ no2: 601 })?.index).toBe(10);
    expect(daqi({ pm10: 50 })?.index).toBe(3);
    expect(daqi({ pm10: 101 })?.index).toBe(10);
  });

  it("is the worst pollutant and carries the method id", () => {
    const r = daqi({ pm25: 10, no2: 300, o3: 20 })!;
    expect(r.method).toBe(DAQI_METHOD);
    expect(r.pollutant).toBe("no2");
    expect(r.index).toBe(5);
  });

  it("does not use SO2 from hourly data (the index is defined on 15 minute means)", () => {
    const r = daqi({ so2: 2000 });
    expect(r).toBeNull();
  });

  it("returns null with no usable pollutant", () => {
    expect(daqi({})).toBeNull();
  });
});

describe("Queensland categories", () => {
  it("PM2.5 24h and 1h", () => {
    expect(qldCategory("pm25", "24h", 10)).toBe("Good");
    expect(qldCategory("pm25", "24h", 10.1)).toBe("Fair");
    expect(qldCategory("pm25", "24h", 20)).toBe("Fair");
    expect(qldCategory("pm25", "24h", 40)).toBe("Poor");
    expect(qldCategory("pm25", "24h", 120)).toBe("Very Poor");
    expect(qldCategory("pm25", "24h", 120.1)).toBe("Extremely Poor");
    expect(qldCategory("pm25", "1h", 12.5)).toBe("Good");
    expect(qldCategory("pm25", "1h", 150.1)).toBe("Extremely Poor");
  });
  it("PM10 24h", () => {
    expect(qldCategory("pm10", "24h", 25)).toBe("Good");
    expect(qldCategory("pm10", "24h", 50)).toBe("Fair");
    expect(qldCategory("pm10", "24h", 300.1)).toBe("Extremely Poor");
  });
  it("returns null for a pollutant and window the table does not define", () => {
    expect(qldCategory("pm25", "8h", 10)).toBeNull();
  });
});

describe("Singapore PSI bands (bands only, sub-index table still unverified)", () => {
  it("maps to the NEA forecast bands", () => {
    expect(psiBand(0)).toBe("Good - Moderate");
    expect(psiBand(100)).toBe("Good - Moderate");
    expect(psiBand(101)).toBe("Unhealthy");
    expect(psiBand(200)).toBe("Unhealthy");
    expect(psiBand(201)).toBe("Very Unhealthy");
    expect(psiBand(300)).toBe("Very Unhealthy");
    expect(psiBand(301)).toBe("Hazardous");
  });
});
