// Per-source request budget over sliding minute, hour and day windows. `soft` (0..1) scales every limit.
// Sources that share one upstream allowance share a `pool`. Limits are the documented free-tier numbers, else a self-imposed cap.
export type BudgetConfig = { pool?: string; perMinute?: number; perHour?: number; perDay?: number; soft?: number };

export const DEFAULT_BUDGETS: Record<string, BudgetConfig> = {
  // Open-Meteo free tier: under 10,000/day, 5,000/h, 600/min per IP (open-meteo.com/en/terms, 2026-11-26).
  "open-meteo-forecast": { pool: "open-meteo", perMinute: 600, perHour: 5000, perDay: 10000, soft: 0.7 },
  "open-meteo-aq": { pool: "open-meteo", perMinute: 600, perHour: 5000, perDay: 10000, soft: 0.7 },
  // data.gov.sg: 6 calls per 10 s without a key (12 dev, 30 prod). One refresh costs 7 calls and spaces them itself.
  "nea-data-gov-sg": { perMinute: 30, perHour: 400, soft: 0.8 },
  // OpenAQ free: 60/min and 2,000/h per key.
  openaq: { perMinute: 60, perHour: 2000, soft: 0.7 },
  // AirNow: a per-key hourly limit that the public pages do not state. Self-imposed cap, [VERIFY] with a key.
  airnow: { perHour: 300, soft: 0.8 },
  // data.gov.in: limit not stated. Self-imposed cap.
  "cpcb-data-gov-in": { perHour: 100, soft: 0.8 },
  // aviationweather.gov: 100 requests/min.
  "aviationweather-metar": { perMinute: 100, soft: 0.5 },
  // NWS and DWD publish no number; polite self-imposed caps.
  "nws-obs": { perMinute: 60, soft: 0.5 },
  "dwd-poi": { perMinute: 60, soft: 0.5 },
  "smhi-metobs": { perMinute: 60, soft: 0.5 },
};

type Entry = { t: number; cost: number };

export function createBudget(opts: { now?: () => number; budgets?: Record<string, BudgetConfig> } = {}) {
  const now = opts.now ?? Date.now;
  const budgets = opts.budgets ?? DEFAULT_BUDGETS;
  const pools = new Map<string, Entry[]>();
  const MIN = 60_000;
  const HOUR = 3_600_000;
  const DAY = 86_400_000;

  const poolOf = (id: string) => budgets[id]?.pool ?? id;
  const entries = (id: string): Entry[] => {
    const k = poolOf(id);
    let e = pools.get(k);
    if (!e) {
      e = [];
      pools.set(k, e);
    }
    const cutoff = now() - DAY;
    while (e.length > 0 && e[0].t < cutoff) e.shift();
    return e;
  };
  const used = (e: Entry[], windowMs: number): number => {
    const cutoff = now() - windowMs;
    let s = 0;
    for (const x of e) if (x.t > cutoff) s += x.cost;
    return Math.max(0, s);
  };
  const limits = (id: string) => {
    const c = budgets[id];
    const soft = c?.soft ?? 1;
    return { perMinute: c?.perMinute === undefined ? Infinity : c.perMinute * soft, perHour: c?.perHour === undefined ? Infinity : c.perHour * soft, perDay: c?.perDay === undefined ? Infinity : c.perDay * soft };
  };

  return {
    /** Reserve `cost` calls. False means do not call the source. Unconfigured sources are unlimited. */
    tryConsume(id: string, cost: number): boolean {
      if (!budgets[id]) return true;
      const e = entries(id);
      const l = limits(id);
      if (used(e, MIN) + cost > l.perMinute + 1e-9) return false;
      if (used(e, HOUR) + cost > l.perHour + 1e-9) return false;
      if (used(e, DAY) + cost > l.perDay + 1e-9) return false;
      e.push({ t: now(), cost });
      return true;
    },
    /** After the call: replace the reserved estimate with what the source actually charged. */
    settle(id: string, estimated: number, actual: number): void {
      if (!budgets[id] || estimated === actual) return;
      entries(id).push({ t: now(), cost: actual - estimated });
    },
    remaining(id: string): { perMinute: number; perHour: number; perDay: number } {
      const e = entries(id);
      const l = limits(id);
      return {
        perMinute: Math.max(0, l.perMinute - used(e, MIN)),
        perHour: Math.max(0, l.perHour - used(e, HOUR)),
        perDay: Math.max(0, l.perDay - used(e, DAY)),
      };
    },
  };
}
