import { describe, expect, it } from "vitest";
import { DOCS, docBySlug } from "./docs";

describe("docs list", () => {
  it("has the six pages in order", () => {
    expect(DOCS.map((d) => d.slug)).toEqual(["getting-started", "data-and-methods", "api", "mcp", "recipes", "faq"]);
  });

  it("finds a page by slug and returns null for an unknown one", () => {
    expect(docBySlug("api")?.title).toBe("API");
    expect(docBySlug("nope")).toBeNull();
    expect(docBySlug("../api")).toBeNull();
  });
});
