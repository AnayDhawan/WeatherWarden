"use client";

import { useEffect } from "react";

type BoundaryName = "app" | "global" | "dashboard";

// Logs only. The old version also sent the error to PostHog; that init is parked with the
// other old code, and Vercel Analytics is the only analytics left.
export function useBoundaryErrorReporting(
  error: Error & { digest?: string },
  boundary: BoundaryName
) {
  useEffect(() => {
    console.error(`${boundary} render error:`, error);
  }, [error, boundary]);
}
