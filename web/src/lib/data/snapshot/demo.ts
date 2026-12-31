/** Explicit server-only stage mode. Normal deployments are unchanged. */
export function demoMode(): boolean {
  return process.env.WW_DEMO_MODE === "1";
}
