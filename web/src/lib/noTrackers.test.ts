// @vitest-environment node
// Analytics is Vercel only: no tracking package, and the content security policy lets the page reach only the site and Vercel's script host.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
const TRACKERS = /posthog|segment|mixpanel|amplitude|google-analytics|gtag|gtm|hotjar|fullstory|heap|plausible|matomo|clarity|sentry|datadog|logrocket/i;

describe("no trackers beyond Vercel Analytics", () => {
  it("has no tracking package, and the one analytics package is Vercel's", () => {
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(deps.filter((d) => TRACKERS.test(d))).toEqual([]);
    expect(deps.filter((d) => /analytics/.test(d))).toEqual(["@vercel/analytics"]);
  });

  it("the policy allows scripts and connections only to the site and va.vercel-scripts.com", async () => {
    const rules = await nextConfig.headers!();
    const csp = rules.flatMap((r) => r.headers).find((h) => h.key === "Content-Security-Policy")!.value;
    const hosts = [...csp.matchAll(/https?:\/\/[^\s;]+/g)].map((m) => m[0]);
    expect(hosts.length).toBeGreaterThan(0);
    expect([...new Set(hosts)]).toEqual(["https://va.vercel-scripts.com"]);
    expect(csp).toContain("connect-src 'self' https://va.vercel-scripts.com");
  });
});
