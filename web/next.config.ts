import fs from "node:fs";
import type { NextConfig } from "next";

// Headers every route gets. Camera and microphone are off. Geolocation is on for this site only (the "Find my ward" button asks on a tap);
// no embedded frame or other origin gets it.
const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=()" },
];

// The policy lists only what the live routes load: the site itself and Vercel Analytics
// (va.vercel-scripts.com). The old PostHog, Supabase, Open-Meteo and Esri tile entries were
// removed with the pages that used them. Next.js needs 'unsafe-inline' for its bootstrap scripts
// without a nonce setup, and dev mode needs 'unsafe-eval'.
// TODO: review CSP when features land
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://va.vercel-scripts.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://va.vercel-scripts.com",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

// The Delhi city page and API were published as delhi-ncr; the slug is now delhi. Old links, bookmarks and API calls keep working.
export const legacyRedirects = [
  { source: "/delhi-ncr", destination: "/delhi", permanent: true },
  { source: "/delhi-ncr/:path*", destination: "/delhi/:path*", permanent: true },
  { source: "/api/v1/city/delhi-ncr", destination: "/api/v1/city/delhi", permanent: true },
  { source: "/api/v1/city/delhi-ncr/:path*", destination: "/api/v1/city/delhi/:path*", permanent: true },
];

// The embed page loads only its own font and styles, and any site may frame it.
const embedCsp = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors *";

const cityDir = "generated/config/cities";
const cityFiles = fs.existsSync(cityDir) ? fs.readdirSync(cityDir).filter((f) => f.endsWith(".yaml")) : [];
const citySlugs = cityFiles.map((f) => f.replace(".yaml", ""));

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  async redirects() {
    return legacyRedirects;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [...baseHeaders, { key: "Content-Security-Policy", value: csp }],
      },
      // A later rule wins for the same header.
      { source: "/embed/:path*", headers: [{ key: "Content-Security-Policy", value: embedCsp }] },
    ];
  },
  // curl weather-warden.vercel.app/mumbai gets the text card instead of the page.
  async rewrites() {
    const source = `/:city(${citySlugs.join("|")})`;
    if (citySlugs.length === 0) return { beforeFiles: [], afterFiles: [], fallback: [] };
    return { beforeFiles: [{ source, has: [{ type: "header", key: "user-agent", value: "curl/.*" }], destination: "/card/:city" }], afterFiles: [], fallback: [] };
  },
};

export default nextConfig;
