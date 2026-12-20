// Hourly temperature fusion, methods M0-M4: M0 best_match baseline, M1 equal-weight mean (shipping default), M2 median or trimmed mean,
// M3 inverse-MAE weights, M4 M3 after bias removal. Unreliable sources are left out and listed in `excluded`. [PROPOSED] thresholds are in DEFAULTS.
// Pure. Missing statistics never invent numbers: unknown MAE gets the average MAE, unknown bias is not corrected.
import { storeTempC } from "../units";
import { DISAGREE_SPREAD_C, leadBucket, sourceSpread, sourcesDisagree } from "./temp-uncertainty";

export type FusionMethod = "M0" | "M1" | "M2" | "M3" | "M4";

export type SourceForecast = {
  source: string;
  /** Hourly points, t = UTC ISO start of hour. */
  points: Array<{ t: string; tempC: number }>;
  /** Share of this source's records that passed QC, 0-1 (qcPassRateBySource). */
  qcPassRate: number;
  /** Newer than the source's stale limit. */
  fresh: boolean;
};

export type SourceStats = {
  /** Trailing 30-day MAE in C, keyed by lead bucket hours as string ("0", "3", ...). */
  mae?: Partial<Record<string, number>>;
  /** Trailing mean error (forecast minus observation) by city-local hour of day 0-23, with the sample count. */
  biasByHour?: Array<{ bias: number; n: number } | undefined>;
};

export const DEFAULTS = {
  /** Minimum QC pass rate. */
  qcMin: 0.95,
  /** A source is unreliable when its MAE is worse than this multiple of the best. */
  maeFactor: 1.5,
  /** Errors below this are treated as this when inverting, so a lucky source cannot take everything. [PROPOSED] */
  maeFloorC: 0.3,
  /** Bias shrinkage prior: shrunk = bias * n / (n + k). [PROPOSED] */
  biasShrinkK: 10,
};
export type FusionOptions = typeof DEFAULTS;

export type FusionContext = {
  /** Model run / issue time. Lead of a point = t minus issuedAt. */
  issuedAt: Date;
  /** City IANA time zone, for hour-of-day bias. */
  tz: string;
  /** Source id of the best_match baseline (M0, and the fallback). */
  baselineSource: string;
  sources: readonly SourceForecast[];
  stats?: Readonly<Record<string, SourceStats>>;
  options?: Partial<FusionOptions>;
};

export type FusedPoint = {
  t: string;
  /** Stored at 0.1 C. */
  tempC: number;
  n: number;
  /** Highest minus lowest contributing value, C. */
  spreadC: number;
  method: FusionMethod;
  used: string[];
  /** Weights per used source (M3 and M4 only). */
  weights?: Record<string, number>;
  flags: string[];
};

export type FusionOutput = {
  method: FusionMethod;
  points: FusedPoint[];
  excluded: Array<{ source: string; reason: string }>;
};


export function trimmedOrMedian(values: readonly number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const use = s.length >= 5 ? s.slice(1, -1) : s;
  const m = use.length >> 1;
  return use.length % 2 ? use[m] : (use[m - 1] + use[m]) / 2;
}

// Scales raw weights to sum 1 with each in [min(0.5/n, 1/n), min(1, 2/n)] (clamp, lambda by bisection).
// Order is kept; bad raw weights get the lower bound; if none is usable all weights are equal.
export function boundedWeights(raw: readonly number[]): number[] {
  const n = raw.length;
  if (n === 0) return [];
  const lo = Math.min(0.5 / n, 1 / n);
  const hi = Math.min(1, 2 / n);
  const r = raw.map((x) => (Number.isFinite(x) && x > 0 ? x : 0));
  const positive = r.filter((x) => x > 0);
  if (positive.length === 0) return raw.map(() => 1 / n);
  const sumAt = (lambda: number) => r.reduce((a, x) => a + Math.min(hi, Math.max(lo, lambda * x)), 0);
  let a = 0;
  let b = (hi / Math.min(...positive)) * 2;
  for (let i = 0; i < 200; i++) {
    const mid = (a + b) / 2;
    if (sumAt(mid) < 1) a = mid;
    else b = mid;
  }
  const w = r.map((x) => Math.min(hi, Math.max(lo, ((a + b) / 2) * x)));
  const total = w.reduce((x, y) => x + y, 0);
  return w.map((x) => x / total);
}

export function isReliable(i: { qcPassRate: number; fresh: boolean; mae?: number; bestMae?: number }, opts: Partial<FusionOptions> = {}): { ok: true } | { ok: false; reason: "qc-pass-rate" | "stale" | "mae" } {
  const o = { ...DEFAULTS, ...opts };
  if (i.qcPassRate < o.qcMin) return { ok: false, reason: "qc-pass-rate" };
  if (!i.fresh) return { ok: false, reason: "stale" };
  if (i.mae !== undefined && i.bestMae !== undefined && i.mae > o.maeFactor * i.bestMae) return { ok: false, reason: "mae" };
  return { ok: true };
}

const hourFormatters = new Map<string, Intl.DateTimeFormat>();
function localHour(iso: string, tz: string): number {
  let f = hourFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "numeric", hourCycle: "h23" });
    hourFormatters.set(tz, f);
  }
  return Number(f.format(new Date(iso)));
}


export function fuseForecast(method: FusionMethod, ctx: FusionContext): FusionOutput {
  const opts = { ...DEFAULTS, ...ctx.options };
  const baseline = ctx.sources.find((s) => s.source === ctx.baselineSource);
  const excluded = new Map<string, string>();

  // static exclusions (QC, freshness) are known before looking at any hour
  const staticOk = ctx.sources.filter((s) => {
    const r = isReliable({ qcPassRate: s.qcPassRate, fresh: s.fresh }, opts);
    if (!r.ok) excluded.set(s.source, r.reason);
    return r.ok;
  });

  const byT = new Map<string, Map<string, number>>();
  for (const s of ctx.sources) {
    for (const p of s.points) {
      let m = byT.get(p.t);
      if (!m) byT.set(p.t, (m = new Map()));
      m.set(s.source, p.tempC);
    }
  }
  const times = [...byT.keys()].sort();
  const points: FusedPoint[] = [];

  for (const t of times) {
    const at = byT.get(t)!;
    const leadH = (Date.parse(t) - ctx.issuedAt.getTime()) / 3600000;
    const bucket = String(leadBucket(leadH));

    if (method === "M0") {
      const v = at.get(ctx.baselineSource);
      if (baseline && v !== undefined) points.push({ t, tempC: storeTempC(v), n: 1, spreadC: 0, method, used: [ctx.baselineSource], flags: [] });
      continue;
    }

    // reliable at this hour: covers the hour, passes static checks, MAE within factor of the best for this bucket
    const present = staticOk.filter((s) => at.has(s.source));
    const maes = present.map((s) => ctx.stats?.[s.source]?.mae?.[bucket]).filter((x): x is number => x !== undefined && Number.isFinite(x));
    const bestMae = maes.length ? Math.min(...maes) : undefined;
    const reliable = present.filter((s) => {
      const r = isReliable({ qcPassRate: 1, fresh: true, mae: ctx.stats?.[s.source]?.mae?.[bucket], bestMae }, opts);
      if (!r.ok) excluded.set(s.source, `mae (lead ${bucket} h)`);
      return r.ok;
    });

    const flags: string[] = [];
    const chosen = reliable;
    if (chosen.length === 0) {
      const v = at.get(ctx.baselineSource);
      if (v === undefined) continue;
      points.push({ t, tempC: storeTempC(v), n: 1, spreadC: 0, method, used: [ctx.baselineSource], flags: ["no-reliable-sources"] });
      continue;
    }

    const raw = chosen.map((s) => at.get(s.source)!);
    let values = raw;
    let weights: number[] | undefined;
    let tempC: number;

    if (method === "M1") {
      tempC = raw.reduce((a, b) => a + b, 0) / raw.length;
    } else if (method === "M2") {
      tempC = trimmedOrMedian(raw);
    } else {
      if (method === "M4") {
        const hour = localHour(t, ctx.tz);
        values = chosen.map((s, i) => {
          const b = ctx.stats?.[s.source]?.biasByHour?.[hour];
          if (!b || !Number.isFinite(b.bias) || b.n <= 0) return raw[i];
          return raw[i] - (b.bias * b.n) / (b.n + opts.biasShrinkK);
        });
      }
      const known = chosen.map((s) => ctx.stats?.[s.source]?.mae?.[bucket]).filter((x): x is number => x !== undefined && Number.isFinite(x));
      const neutral = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
      const inv = chosen.map((s) => 1 / Math.max(ctx.stats?.[s.source]?.mae?.[bucket] ?? neutral, opts.maeFloorC));
      weights = boundedWeights(inv);
      tempC = values.reduce((a, v, i) => a + v * weights![i], 0);
    }

    const spread = sourceSpread(raw)!;
    if (sourcesDisagree(spread.spreadC, DISAGREE_SPREAD_C)) flags.push("sources-disagree");
    const used = chosen.map((s) => s.source);
    points.push({
      t,
      tempC: storeTempC(tempC),
      n: chosen.length,
      spreadC: storeTempC(spread.spreadC),
      method,
      used,
      ...(weights ? { weights: Object.fromEntries(used.map((u, i) => [u, weights![i]])) } : {}),
      flags,
    });
  }

  return { method, points, excluded: [...excluded.entries()].map(([source, reason]) => ({ source, reason })) };
}
