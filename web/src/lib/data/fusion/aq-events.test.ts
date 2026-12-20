// @vitest-environment node
import { describe, expect, it } from "vitest";
import { detectAqEvents } from "./aq-events";

const NOW = new Date("2026-11-26T12:00:00Z");
const quiet = [10.1, 11, 9.2, 10.4, 12, 10.3, 11.2, 9.1, 10.2, 12.1, 10.7];

describe("detectAqEvents (flags only, values are never changed)", () => {
  it("flags a PM2.5 surge: latest at least 3x the median of hours 3 to 11 and at least 50 ug/m3", () => {
    expect(detectAqEvents({ pm25: [180, 150, 90, ...quiet] }, { now: NOW })).toContain("event:pm-surge");
  });

  it("does not flag a calm series or a small absolute rise", () => {
    expect(detectAqEvents({ pm25: [12, 11, 10, ...quiet] }, { now: NOW })).toEqual([]);
    expect(detectAqEvents({ pm25: [40, 30, 20, ...quiet] }, { now: NOW })).not.toContain("event:pm-surge");
  });

  it("surge with a fine-dominated mix (PM2.5 / PM10 at least 0.7) is possible smoke", () => {
    const f = detectAqEvents({ pm25: [180, 150, 90, ...quiet], pm10: [220, 190, 120, ...quiet] }, { now: NOW });
    expect(f).toContain("event:pm-surge");
    expect(f).toContain("event:possible-smoke");
    expect(f).not.toContain("event:possible-dust");
  });

  it("coarse-dominated high PM10 (PM2.5 / PM10 at most 0.3, PM10 at least 150) is possible dust", () => {
    const f = detectAqEvents({ pm25: [60, 55, 50, ...quiet], pm10: [400, 380, 350, ...quiet] }, { now: NOW });
    expect(f).toContain("event:possible-dust");
    expect(f).not.toContain("event:possible-smoke");
  });

  it("flags caller-supplied known windows (for example a festival) without inventing dates", () => {
    const f = detectAqEvents(
      { pm25: [20, 20.1, 20.2, ...quiet] },
      { now: NOW, knownWindows: [{ id: "diwali-2026", from: "2026-11-25T00:00:00Z", to: "2026-11-27T00:00:00Z" }, { id: "other", from: "2026-01-01T00:00:00Z", to: "2026-01-02T00:00:00Z" }] }
    );
    expect(f).toContain("event:window:diwali-2026");
    expect(f).not.toContain("event:window:other");
  });

  it("needs at least 4 valid reference hours to call a surge", () => {
    expect(detectAqEvents({ pm25: [300, null, null, 10, 10, null, null, null, null, null, null, null] }, { now: NOW })).not.toContain("event:pm-surge");
  });

  it("does not mutate its input", () => {
    const series = Object.freeze([180, 150, 90, ...quiet]);
    expect(() => detectAqEvents({ pm25: series }, { now: NOW })).not.toThrow();
  });
});
