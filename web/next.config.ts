import type { NextConfig } from "next";

// Headers every route gets. Geolocation, camera and microphone are all off.
const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // TODO: re-enable geolocation when find-my-ward is built
  { key: "Permissions-Policy", value: "geolocation=(), camera=(), microphone=()" },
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

const nextConfig: NextConfig = {
  allowedDevOrigins: ["*.vercel.run", "*.p5.mlaiworld.com", "127.0.0.1", "localhost"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [...baseHeaders, { key: "Content-Security-Policy", value: csp }],
      },
    ];
  },
};

export default nextConfig;
