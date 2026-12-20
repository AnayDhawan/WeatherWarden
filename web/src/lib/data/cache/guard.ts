/** Wraps adapters with the circuit breaker and the budget. A blocked call returns ok:false, never throws. */
import type { AdapterResult, CityQuery, FetchContext, SourceAdapter } from "../types";
import { isSkipped } from "../sources/util";
import { createBreaker } from "./breaker";
import { createBudget, type BudgetConfig } from "./budget";

type BreakerOpts = Parameters<typeof createBreaker>[0];

export function createGuard(opts: { now?: () => number; breaker?: BreakerOpts; budgets?: Record<string, BudgetConfig> } = {}) {
  const now = opts.now ?? Date.now;
  const breaker = createBreaker({ now, ...(opts.breaker ?? {}) });
  const budget = createBudget({ now, ...(opts.budgets ? { budgets: opts.budgets } : {}) });

  function wrap(adapter: SourceAdapter, estimatedCost: number): SourceAdapter {
    const id = adapter.meta.id;
    return {
      meta: adapter.meta,
      async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
        const blocked = (error: string): AdapterResult => ({ source: id, fetchedAt: ctx.now().toISOString(), ok: false, observations: [], error });
        if (!breaker.canRequest(id)) {
          const at = breaker.retryAt(id);
          return blocked(`circuit open${at ? ` until ${new Date(at).toISOString()}` : " (probe in flight)"}`);
        }
        if (!budget.tryConsume(id, estimatedCost)) {
          // We never called the source, so this is not a source failure. Free a half-open probe slot.
          breaker.release(id);
          return blocked("request budget exhausted");
        }
        let result: AdapterResult;
        try {
          result = await adapter.fetch(city, ctx);
        } catch (e) {
          result = blocked(e instanceof Error ? e.message : "adapter threw");
        }
        if (result.ok) {
          breaker.success(id);
          budget.settle(id, estimatedCost, result.extras?.cost ?? estimatedCost);
        } else if (isSkipped(result)) {
          budget.settle(id, estimatedCost, 0);
          breaker.release(id);
        } else {
          breaker.failure(id);
        }
        return result;
      },
    };
  }

  return { breaker, budget, wrap };
}
