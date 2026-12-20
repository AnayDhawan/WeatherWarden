// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ageMinutes,
  alignToWindowEnd,
  dayBoundsUtc,
  localDate,
  localParts,
  parseDdMmYy,
  parseOffsetIso,
  utcOffsetMinutes,
  windowMinutes,
  windowStart,
  zonedToUtc,
} from "./time";

describe("utcOffsetMinutes (tz per anchor city)", () => {
  it("has the standard offsets in winter and summer", () => {
    expect(utcOffsetMinutes("2026-01-15T12:00:00Z", "Asia/Singapore")).toBe(480);
    expect(utcOffsetMinutes("2026-07-15T12:00:00Z", "Asia/Singapore")).toBe(480);
    expect(utcOffsetMinutes("2026-01-15T12:00:00Z", "Asia/Kolkata")).toBe(330);
    expect(utcOffsetMinutes("2026-07-15T12:00:00Z", "Asia/Kolkata")).toBe(330);
    expect(utcOffsetMinutes("2026-01-15T12:00:00Z", "Europe/Berlin")).toBe(60);
    expect(utcOffsetMinutes("2026-07-15T12:00:00Z", "Europe/Berlin")).toBe(120);
    expect(utcOffsetMinutes("2026-01-15T12:00:00Z", "America/New_York")).toBe(-300);
    expect(utcOffsetMinutes("2026-07-15T12:00:00Z", "America/New_York")).toBe(-240);
  });
});

describe("zonedToUtc", () => {
  it("converts local wall time to UTC in a fixed-offset zone", () => {
    expect(zonedToUtc(2026, 11, 26, 14, 0, "Asia/Kolkata")).toBe("2026-11-26T08:30:00.000Z");
    expect(zonedToUtc(2026, 11, 26, 20, 0, "Asia/Singapore")).toBe("2026-11-26T12:00:00.000Z");
  });

  it("handles the NYC spring-forward day (2026-03-08, 02:00 EST -> 03:00 EDT)", () => {
    expect(zonedToUtc(2026, 3, 8, 1, 30, "America/New_York")).toBe("2026-03-08T06:30:00.000Z"); // EST
    expect(zonedToUtc(2026, 3, 8, 3, 30, "America/New_York")).toBe("2026-03-08T07:30:00.000Z"); // EDT
  });

  it("maps a nonexistent local time (inside the gap) forward by the gap, not backward", () => {
    // 02:30 local does not exist on 2026-03-08 in New York. Interpreting it with the pre-gap offset gives 07:30Z (03:30 EDT).
    expect(zonedToUtc(2026, 3, 8, 2, 30, "America/New_York")).toBe("2026-03-08T07:30:00.000Z");
  });

  it("takes the first (earlier-offset, DST) instant for an ambiguous local time in the fall-back hour", () => {
    // 2026-11-01 01:30 happens twice in New York: 05:30Z (EDT) and 06:30Z (EST). Documented choice: first.
    expect(zonedToUtc(2026, 11, 1, 1, 30, "America/New_York")).toBe("2026-11-01T05:30:00.000Z");
    // Berlin 2026-10-25 02:30 happens twice: 00:30Z (CEST) then 01:30Z (CET).
    expect(zonedToUtc(2026, 10, 25, 2, 30, "Europe/Berlin")).toBe("2026-10-25T00:30:00.000Z");
  });

  it("handles the Berlin spring-forward day (2026-03-29, 02:00 CET -> 03:00 CEST)", () => {
    expect(zonedToUtc(2026, 3, 29, 1, 30, "Europe/Berlin")).toBe("2026-03-29T00:30:00.000Z");
    expect(zonedToUtc(2026, 3, 29, 3, 30, "Europe/Berlin")).toBe("2026-03-29T01:30:00.000Z");
  });
});

describe("dayBoundsUtc (local day length)", () => {
  const hours = (tz: string, y: number, m: number, d: number) => {
    const b = dayBoundsUtc(y, m, d, tz);
    return (Date.parse(b.end) - Date.parse(b.start)) / 3_600_000;
  };
  it("is 24 h on a normal day, 23 h on spring-forward, 25 h on fall-back", () => {
    expect(hours("America/New_York", 2026, 6, 1)).toBe(24);
    expect(hours("America/New_York", 2026, 3, 8)).toBe(23);
    expect(hours("America/New_York", 2026, 11, 1)).toBe(25);
    expect(hours("Europe/Berlin", 2026, 3, 29)).toBe(23);
    expect(hours("Europe/Berlin", 2026, 10, 25)).toBe(25);
    expect(hours("Asia/Singapore", 2026, 3, 29)).toBe(24);
    expect(hours("Asia/Kolkata", 2026, 10, 25)).toBe(24);
  });
  it("starts at local midnight", () => {
    expect(dayBoundsUtc(2026, 11, 26, "Asia/Kolkata").start).toBe("2026-11-25T18:30:00.000Z");
  });
});

describe("localDate / localParts (midnight rollover per tz)", () => {
  it("puts the same instant on different local dates", () => {
    const t = "2026-11-26T20:00:00Z";
    expect(localDate(t, "Asia/Singapore")).toBe("2026-11-27"); // 04:00 next day
    expect(localDate(t, "Asia/Kolkata")).toBe("2026-11-27"); // 01:30 next day
    expect(localDate(t, "Europe/Berlin")).toBe("2026-11-26"); // 21:00
    expect(localDate(t, "America/New_York")).toBe("2026-11-26"); // 15:00
  });
  it("rolls over exactly at local midnight", () => {
    expect(localDate("2026-11-25T18:29:59Z", "Asia/Kolkata")).toBe("2026-11-25");
    expect(localDate("2026-11-25T18:30:00Z", "Asia/Kolkata")).toBe("2026-11-26");
  });
  it("reports 24:00 as hour 0 (never 24)", () => {
    expect(localParts("2026-11-25T16:00:00Z", "Asia/Singapore").hour).toBe(0);
  });
});

describe("parseOffsetIso (NEA, NWS style stamps)", () => {
  it("converts +08:00 and +00:00 stamps to UTC", () => {
    expect(parseOffsetIso("2026-11-26T20:33:00+08:00")).toBe("2026-11-26T12:33:00.000Z");
    expect(parseOffsetIso("2026-11-26T11:51:00+00:00")).toBe("2026-11-26T11:51:00.000Z");
    expect(parseOffsetIso("2026-11-26T11:51:00Z")).toBe("2026-11-26T11:51:00.000Z");
  });
  it("rejects a stamp with no offset (never assume UTC silently)", () => {
    expect(() => parseOffsetIso("2026-11-26T11:51:00")).toThrow(/offset/);
  });
});

describe("parseDdMmYy (DWD POI, UTC column)", () => {
  it("parses dd.mm.yy and HH:MM as UTC", () => {
    expect(parseDdMmYy("26.11.26", "11:00")).toBe("2026-11-26T11:00:00.000Z");
    expect(parseDdMmYy("01.01.27", "00:00")).toBe("2027-01-01T00:00:00.000Z");
  });
  it("rejects malformed input", () => {
    expect(() => parseDdMmYy("2026-11-26", "11:00")).toThrow();
    expect(() => parseDdMmYy("26.11.26", "25:00")).toThrow();
  });
});

describe("alignToWindowEnd (timestamp semantics)", () => {
  // Convention: Observation.validAt is the END of the averaging window (the moment the value was complete);
  // window start = validAt - windowMin. Instantaneous values have windowMin 0.
  const t = "2026-11-26T12:00:00.000Z";
  it("leaves instantaneous stamps alone", () => {
    expect(alignToWindowEnd(t, "instant")).toBe(t);
  });
  it("hour-ending and backward-averaged stamps already mark the window end", () => {
    expect(alignToWindowEnd(t, "hour-ending")).toBe(t);
    expect(alignToWindowEnd(t, "backward-avg-1h")).toBe(t);
    expect(alignToWindowEnd(t, "backward-avg-24h")).toBe(t);
  });
  it("hour-beginning stamps (stamp = start of the hour) move forward 60 min to the window end", () => {
    expect(alignToWindowEnd(t, "hour-beginning")).toBe("2026-11-26T13:00:00.000Z");
  });
  it("reports the window length for each semantics", () => {
    expect(windowMinutes("instant")).toBe(0);
    expect(windowMinutes("hour-ending")).toBe(60);
    expect(windowMinutes("hour-beginning")).toBe(60);
    expect(windowMinutes("backward-avg-1h")).toBe(60);
    expect(windowMinutes("backward-avg-24h")).toBe(1440);
  });
  it("midnight rollover: an hour-ending value stamped 00:00 local belongs to the previous local day", () => {
    const end = alignToWindowEnd("2026-11-25T18:30:00.000Z", "hour-ending"); // 00:00 IST on 26 Nov
    const start = windowStart(end, windowMinutes("hour-ending"));
    expect(start).toBe("2026-11-25T17:30:00.000Z");
    expect(localDate(start, "Asia/Kolkata")).toBe("2026-11-25");
  });
  it("an hour-beginning value stamped 23:00 local on the last day of the month ends at local midnight", () => {
    const end = alignToWindowEnd("2026-11-30T17:30:00.000Z", "hour-beginning"); // 23:00 IST 30 Nov
    expect(localDate(end, "Asia/Kolkata")).toBe("2026-12-01");
  });
});

describe("ageMinutes", () => {
  it("is whole minutes between now and the window end, never negative", () => {
    const now = new Date("2026-11-26T12:30:00Z");
    expect(ageMinutes("2026-11-26T12:00:00.000Z", now)).toBe(30);
    expect(ageMinutes("2026-11-26T12:45:00.000Z", now)).toBe(0);
  });
});

describe("time zone per city (config)", () => {
  it("every configured city has a valid IANA zone, and the anchors have the expected January offsets", async () => {
    const { loadCities } = await import("../ww/config");
    const jan = "2026-01-15T12:00:00Z";
    const offsets = Object.fromEntries(loadCities().map((c) => [c.slug, utcOffsetMinutes(jan, c.timezone)]));
    for (const c of loadCities()) expect(Number.isFinite(offsets[c.slug])).toBe(true);
    expect(offsets).toMatchObject({ singapore: 480, mumbai: 330, "delhi-ncr": 330, bengaluru: 330, berlin: 60, "new-york-city": -300, london: 0, dubai: 240, nairobi: 180, sydney: 660, melbourne: 660, "rio-de-janeiro": -180, "mcmurdo-antarctica": 780, stockholm: 60, paris: 60, "san-francisco": -480 });
  });
});
