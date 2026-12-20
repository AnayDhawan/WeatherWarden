// Per-source circuit breaker: opens after repeated failures, then lets one probe through.
// A failed probe re-opens it with a doubled cool-down (capped at maxCooldownMs).
export type BreakerState = "closed" | "open" | "half-open";

type S = { state: BreakerState; failures: number; openUntil: number; cooldown: number; probing: boolean };

export function createBreaker(opts: { now?: () => number; failureThreshold?: number; cooldownMs?: number; maxCooldownMs?: number } = {}) {
  const now = opts.now ?? Date.now;
  const threshold = opts.failureThreshold ?? 3;
  const base = opts.cooldownMs ?? 5 * 60_000;
  const max = opts.maxCooldownMs ?? 30 * 60_000;
  const m = new Map<string, S>();
  const get = (id: string): S => {
    let s = m.get(id);
    if (!s) {
      s = { state: "closed", failures: 0, openUntil: 0, cooldown: base, probing: false };
      m.set(id, s);
    }
    return s;
  };
  return {
    state(id: string): BreakerState {
      return get(id).state;
    },
    canRequest(id: string): boolean {
      const s = get(id);
      if (s.state === "closed") return true;
      if (s.state === "open") {
        if (now() < s.openUntil) return false;
        s.state = "half-open";
        s.probing = true;
        return true;
      }
      // half-open: one probe at a time
      if (s.probing) return false;
      s.probing = true;
      return true;
    },
    success(id: string): void {
      const s = get(id);
      s.state = "closed";
      s.failures = 0;
      s.cooldown = base;
      s.probing = false;
    },
    failure(id: string): void {
      const s = get(id);
      if (s.state === "half-open") {
        s.cooldown = Math.min(s.cooldown * 2, max);
        s.state = "open";
        s.openUntil = now() + s.cooldown;
        s.probing = false;
        return;
      }
      s.failures++;
      if (s.failures >= threshold) {
        s.state = "open";
        s.openUntil = now() + s.cooldown;
      }
    },
    /** The probe was not actually sent (budget refused): allow another probe, change nothing else. */
    release(id: string): void {
      get(id).probing = false;
    },
    /** For provenance: when does an open circuit allow the next probe (epoch ms), or 0. */
    retryAt(id: string): number {
      const s = get(id);
      return s.state === "open" ? s.openUntil : 0;
    },
  };
}
