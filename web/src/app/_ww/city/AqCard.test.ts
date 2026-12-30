import { describe, expect, it } from "vitest";
import { roundRaw } from "./AqCard";

describe("roundRaw", () => {
  it("drops a float tail", () => {
    expect(roundRaw(30.439999999999998)).toBe(30.44);
  });

  it("keeps values that already have two decimals or fewer", () => {
    expect(roundRaw(126.7)).toBe(126.7);
    expect(roundRaw(14.65)).toBe(14.65);
    expect(roundRaw(2)).toBe(2);
  });

  it("keeps small concentrations such as carbon monoxide in mg/m³", () => {
    expect(roundRaw(0.4500000000000001)).toBe(0.45);
  });
});
