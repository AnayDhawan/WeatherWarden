"use client";

import { useBoundaryErrorReporting } from "@/lib/reportBoundaryError";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useBoundaryErrorReporting(error, "global");

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
          background: "#fafafa",
          color: "#111827",
          fontFamily: "Arial, Helvetica, sans-serif",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: "32rem" }}>
          {/* This page replaces the root layout, so tokens.css is not loaded: the brand values are written out here (day theme). */}
          <p style={{ color: "#111827", fontSize: "0.875rem", fontWeight: 600, textDecoration: "underline", textDecorationColor: "#0EA5B3" }}>
            WeatherWarden
          </p>
          <h1 style={{ fontSize: "1.75rem" }}>Something went wrong</h1>
          <p style={{ lineHeight: 1.6 }}>The page could not load. Try again, or open the dashboard.</p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.75rem", marginTop: "1.5rem" }}>
            <button
              onClick={retry}
              style={{
                cursor: "pointer",
                border: 0,
                borderRadius: "0.375rem",
                padding: "0.625rem 1rem",
                background: "#0EA5B3",
                color: "#111827",
                fontWeight: 600,
              }}
            >
              Try again
            </button>
            {/* A plain anchor on purpose: this component replaces the root layout, so Link has no router. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/dashboard"
              style={{
                border: "1px solid #6B7280",
                borderRadius: "0.375rem",
                padding: "0.625rem 1rem",
                color: "inherit",
                textDecoration: "none",
              }}
            >
              Go to dashboard
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
