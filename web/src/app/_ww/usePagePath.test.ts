import { describe, expect, it } from "vitest";
import { pagePath } from "./usePagePath";

describe("pagePath", () => {
  it("maps /index, the home page's name on Vercel, to /", () => {
    expect(pagePath("/index")).toBe("/");
  });

  it("leaves every other path alone, and an unknown path is the home page", () => {
    expect(pagePath("/")).toBe("/");
    expect(pagePath("/about")).toBe("/about");
    expect(pagePath("/singapore/bukit-timah")).toBe("/singapore/bukit-timah");
    expect(pagePath("/index/other")).toBe("/index/other");
    expect(pagePath(null)).toBe("/");
  });
});
