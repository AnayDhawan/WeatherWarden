// @vitest-environment node
import { describe, expect, it } from "vitest";
import { healthNote } from "./health";

describe("healthNote", () => {
  it("quotes CPCB wording and always links the source", () => {
    const n = healthNote("cpcb", "Satisfactory");
    expect(n.text).toBe("May cause minor breathing discomfort to sensitive people.");
    expect(n.url).toMatch(/^https:\/\//);
  });
  it("gives a link and no invented text where the agency wording was not read", () => {
    for (const s of ["us", "eaqi", "daqi", "psi"] as const) {
      const n = healthNote(s, "Moderate");
      expect(n.text).toBeNull();
      expect(n.url).toMatch(/^https:\/\//);
    }
  });
  it("returns null text for an unknown CPCB band", () => {
    expect(healthNote("cpcb", "Nope").text).toBeNull();
  });
});
