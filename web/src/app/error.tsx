"use client";

import { useBoundaryErrorReporting } from "@/lib/reportBoundaryError";
import { REPO_URL } from "@/lib/ww/site";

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
      <p data-testid="error-text">
        The page could not load. Try again. If it keeps failing, report it in a <a href={`${REPO_URL}/issues/new/choose`}>GitHub issue</a>.
      </p>
      <button type="button" className="ww-toggle" onClick={retry}>
        Try again
      </button>
    </>
  );
}
