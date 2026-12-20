// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cToF, fToC, kToC, roundHalfAway, storeTempC, formatTemp, tempForDisplay } from "./units";

describe("roundHalfAway", () => {
  it("rounds .5 away from zero, both signs", () => {
    expect(roundHalfAway(0.5)).toBe(1);
    expect(roundHalfAway(1.5)).toBe(2);
    expect(roundHalfAway(2.5)).toBe(3);
    expect(roundHalfAway(-0.5)).toBe(-1);
    expect(roundHalfAway(-2.5)).toBe(-3);
  });
  it("never returns negative zero", () => {
    expect(Object.is(roundHalfAway(-0.2), 0)).toBe(true);
  });
});

describe("storeTempC (0.1 C)", () => {
  it("rounds to one decimal, half away from zero, tolerant of binary float noise", () => {
    expect(storeTempC(24.44)).toBe(24.4);
    expect(storeTempC(24.45)).toBe(24.5);
    expect(storeTempC(-3.05)).toBe(-3.1);
    expect(storeTempC(-0.04)).toBe(0);
    expect(storeTempC(1.005 * 10)).toBe(10.1); // 10.05 in floats is 10.049999999999999
  });
  it("is idempotent", () => {
    const x = storeTempC(21.37);
    expect(storeTempC(x)).toBe(x);
  });
  it("passes NaN through as NaN (callers decide)", () => {
    expect(Number.isNaN(storeTempC(Number.NaN))).toBe(true);
  });
});

describe("conversions", () => {
  it("K, F reference points", () => {
    expect(kToC(273.15)).toBeCloseTo(0, 10);
    expect(cToF(0)).toBe(32);
    expect(cToF(100)).toBe(212);
    expect(fToC(-40)).toBeCloseTo(-40, 10);
    expect(cToF(-40)).toBe(-40);
  });
});

describe("display, one rounding only", () => {
  it("whole degrees C from the stored value, half away from zero", () => {
    expect(tempForDisplay(24.5, "C")).toBe(25);
    expect(tempForDisplay(-0.5, "C")).toBe(-1);
    expect(tempForDisplay(-0.4, "C")).toBe(0);
  });
  it("F is converted from stored C then rounded once, not from rounded C", () => {
    // 21.4 C = 70.52 F -> 71. Rounding C first (21) would give 69.8 -> 70.
    expect(tempForDisplay(21.4, "F")).toBe(71);
    expect(tempForDisplay(21.4, "F")).not.toBe(Math.round(cToF(Math.round(21.4))));
    // 0.3 C = 32.54 F -> 33; double rounding via 0 C would give 32.
    expect(tempForDisplay(0.3, "F")).toBe(33);
  });
  it("formats with sign and unit, never '-0'", () => {
    expect(formatTemp(-0.4, "C")).toBe("0°C");
    expect(formatTemp(-3.6, "C")).toBe("-4°C");
    expect(formatTemp(30.1, "F")).toBe("86°F");
  });
});
