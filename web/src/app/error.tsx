"use client";

import Placeholder from "./_ww/Placeholder";
import { useBoundaryErrorReporting } from "@/lib/reportBoundaryError";

export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useBoundaryErrorReporting(error, "app");

  return (
    <>
      <h1>Something went wrong</h1>
      <Placeholder />
      <button type="button" className="ww-toggle" onClick={retry}>
        Try again
      </button>
    </>
  );
}
