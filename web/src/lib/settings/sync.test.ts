import { describe, expect, it, vi } from "vitest";
import { createSettingsStore } from "./store";
import { SAVE_AFTER_MS, syncSettings } from "./sync";

function server(settings: object | null, status = 200) {
  const puts: string[] = [];
  const send = (async (_: string, init?: RequestInit) => {
    if (init?.method === "PUT") puts.push(String(init.body));
    return Response.json({ settings }, { status });
  }) as typeof fetch;
  return { puts, send };
}

describe("settings sync", () => {
  it("takes the account's settings, then sends later changes", async () => {
    const store = createSettingsStore(null);
    const s = server({ ...store.get(), units: "imperial" });
    await syncSettings(store, s.send);
    expect(store.get().units).toBe("imperial");
    expect(s.puts).toEqual([]);
    vi.useFakeTimers();
    store.set({ units: "imperial" });
    store.set({ units: "metric" });
    vi.advanceTimersByTime(SAVE_AFTER_MS);
    vi.useRealTimers();
    expect(s.puts).toHaveLength(1);
    expect(s.puts[0]).toContain('"metric"');
  });

  it("uploads this browser's settings to a new account", async () => {
    const store = createSettingsStore(null);
    const s = server(null);
    await syncSettings(store, s.send);
    expect(s.puts).toHaveLength(1);
  });

  it("does nothing when signed out", async () => {
    const store = createSettingsStore(null);
    const s = server(null, 401);
    await syncSettings(store, s.send);
    store.set({ units: "metric" });
    expect(s.puts).toEqual([]);
  });
});
