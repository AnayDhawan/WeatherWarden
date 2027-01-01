// @vitest-environment node
// "Find my ward" needs the browser's location prompt, which the Permissions-Policy header can switch off for the whole site. This pins what it says:
// this site may ask, nobody else may, and the camera and microphone stay off.
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

describe("Permissions-Policy", () => {
  it("lets this site ask for a position, and nothing else", async () => {
    const rules = await nextConfig.headers!();
    const value = rules.flatMap((r) => r.headers).find((h) => h.key === "Permissions-Policy")!.value;
    expect(value).toContain("geolocation=(self)");
    expect(value).not.toMatch(/geolocation=\(\*\)|geolocation=\*/);
    expect(value).toContain("camera=()");
    expect(value).toContain("microphone=()");
  });
});
