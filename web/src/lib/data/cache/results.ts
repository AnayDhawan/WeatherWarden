// Keeps the last good result of a slow source per city, so a snapshot refresh does not call it again within `ttlMs`. Failed results are never kept.
import type { AdapterResult, CityQuery, FetchContext, SourceAdapter } from "../types";

export function createResultCache(opts: { now?: () => number; ttlMs: number }) {
  const now = opts.now ?? Date.now;
  const store = new Map<string, { at: number; result: AdapterResult }>();

  function wrap(adapter: SourceAdapter): SourceAdapter {
    return {
      meta: adapter.meta,
      async fetch(city: CityQuery, ctx: FetchContext): Promise<AdapterResult> {
        const key = `${adapter.meta.id}|${city.slug}`;
        const hit = store.get(key);
        if (hit && now() - hit.at <= opts.ttlMs) return hit.result;
        const result = await adapter.fetch(city, ctx);
        if (result.ok) store.set(key, { at: now(), result });
        return result;
      },
    };
  }

  return { wrap };
}
