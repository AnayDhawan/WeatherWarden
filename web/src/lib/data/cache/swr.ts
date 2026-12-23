// In-memory stale-while-revalidate cache with request de-duplication.
// age <= freshMs: serve. age <= staleMs: serve now and refresh in the background. Older: await the loader (a failure throws).
// `dataAtOf` gives the time of the oldest data inside a value; nothing is served once that data is older than staleMs.
// A failed background refresh keeps the previous value. Per server instance; the CDN headers are the second layer.
export type SwrState = "miss" | "fresh" | "stale";
export type SwrResult<T> = { value: T; state: SwrState; ageMs: number };

type Entry<T> = { value: T; at: number; dataAt: number };

export function createSwrCache<T>(opts: { now?: () => number; freshMs: number; staleMs: number; maxEntries?: number; dataAtOf?: (value: T) => number | undefined }) {
  const now = opts.now ?? Date.now;
  const store = new Map<string, Entry<T>>();
  const inflight = new Map<string, Promise<Entry<T>>>();
  const background = new Set<Promise<unknown>>();
  const max = opts.maxEntries ?? 64;

  function load(key: string, loader: () => Promise<T>): Promise<Entry<T>> {
    const existing = inflight.get(key);
    if (existing) return existing;
    const p = loader()
      .then((value) => {
        const at = now();
        const e = { value, at, dataAt: Math.min(at, opts.dataAtOf?.(value) ?? at) };
        store.set(key, e);
        if (store.size > max) store.delete(store.keys().next().value as string);
        return e;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  }

  return {
    async get(key: string, loader: () => Promise<T>): Promise<SwrResult<T>> {
      const e = store.get(key);
      // A clock that moved backwards makes the entry look new: treat it as unusable, never as fresh.
      const age = e && now() >= e.at ? now() - e.at : Infinity;
      const dataOk = e ? now() - e.dataAt <= opts.staleMs && now() >= e.dataAt : false;
      if (e && dataOk && age <= opts.freshMs) return { value: e.value, state: "fresh", ageMs: age };
      if (e && dataOk && age <= opts.staleMs) {
        if (!inflight.has(key)) {
          const bg = load(key, loader).catch(() => undefined);
          background.add(bg);
          void bg.finally(() => background.delete(bg));
        }
        return { value: e.value, state: "stale", ageMs: age };
      }
      const fresh = await load(key, loader);
      return { value: fresh.value, state: "miss", ageMs: now() - fresh.at };
    },
    /** Resolves when every background refresh has settled (tests, graceful shutdown). */
    async idle(): Promise<void> {
      await Promise.all([...background]);
    },
    delete(key: string): void {
      store.delete(key);
    },
    clear(): void {
      store.clear();
    },
  };
}
