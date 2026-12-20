"use client";

import { useEffect, useState, type ComponentType } from "react";

/** Vercel Analytics, loaded once the page is idle so it stays out of first-load JS. Falls back to a timer without requestIdleCallback. */
export default function AnalyticsLazy() {
  const [Analytics, setAnalytics] = useState<ComponentType | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      import("@vercel/analytics/next")
        .then((m) => {
          if (!cancelled) setAnalytics(() => m.Analytics);
        })
        .catch(() => {
          // Analytics is optional. A blocked or failed chunk must not affect the page.
        });
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 4000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const t = window.setTimeout(load, 2000);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  return Analytics ? <Analytics /> : null;
}
