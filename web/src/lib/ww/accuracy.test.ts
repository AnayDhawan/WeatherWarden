// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ACCURACY_REASONS, accuracyFor } from "./accuracy";

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "ww-accuracy-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});
const put = (slug: string, body: string) => fs.writeFileSync(path.join(dir, `${slug}.json`), body);

describe("accuracyFor", () => {
  it("reads unvalidated when the city has no file", () => {
    expect(accuracyFor("mumbai", dir)).toEqual({ slug: "mumbai", state: "unvalidated", reason: "no-file" });
  });

  it("reads unvalidated when the folder does not exist at all", () => {
    expect(accuracyFor("mumbai", path.join(dir, "nope")).reason).toBe("no-file");
  });

  it.each(["unvalidated", "insufficient-data", "research-only"])("keeps the check's own status %s as the reason, and still publishes nothing", (status) => {
    put("singapore", JSON.stringify({ schema: 1, city: "singapore", status }));
    expect(accuracyFor("singapore", dir)).toEqual({ slug: "singapore", state: "unvalidated", reason: status });
  });

  it("never turns a fault or an unknown status into a claim", () => {
    put("a", "{not json");
    put("b", JSON.stringify({ city: "b", status: "validated" }));
    put("c", JSON.stringify({ city: "someone-else", status: "research-only" }));
    put("d", "null");
    for (const slug of ["a", "b", "c", "d"]) expect(accuracyFor(slug, dir), slug).toEqual({ slug, state: "unvalidated", reason: "unreadable" });
  });

  it("has words for every reason, none of them a score", () => {
    for (const text of Object.values(ACCURACY_REASONS)) expect(text).not.toMatch(/\d+(\.\d+)?\s?(%|°|percent)/);
    expect(ACCURACY_REASONS["insufficient-data"]).toContain("200");
  });
});
