import { describe, expect, it } from "vitest";
import type { City, Ward } from "@/lib/ww/config";
import { wardCrumb, wardTitle } from "./wardLabels";

const city = (unit: string) => ({ ward_unit: unit }) as unknown as City;
const ward = (name: string) => ({ name }) as unknown as Ward;

describe("ward labels", () => {
  it("a bare code reads with the unit in front, lowercase in the crumb and capitalised in the title", () => {
    expect(wardTitle(city("ward"), ward("A"))).toBe("Ward A");
    expect(wardCrumb(city("ward"), ward("A"))).toBe("ward A");
    expect(wardCrumb(city("ward"), ward("F/S"))).toBe("ward F/S");
  });

  it("a name that stands alone is written as it is in both", () => {
    expect(wardTitle(city("planning area"), ward("Bukit Timah"))).toBe("Bukit Timah");
    expect(wardCrumb(city("planning area"), ward("Bukit Timah"))).toBe("Bukit Timah");
  });
});
