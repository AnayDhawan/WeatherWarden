// Keeps the local settings store in step with the account. Loaded only when signed in; signed out the local store is the truth.
import { serialize } from "./schema";
import type { SettingsStore } from "./store";

const PATH = "/api/account/settings";

export async function syncSettings(store: SettingsStore, send: typeof fetch = fetch): Promise<void> {
  const push = () => void send(PATH, { method: "PUT", headers: { "Content-Type": "application/json" }, body: serialize(store.get()) }).catch(() => {});
  try {
    const res = await send(PATH);
    if (!res.ok) return;
    const { settings } = (await res.json()) as { settings: ReturnType<SettingsStore["get"]> | null };
    // The account wins on arrival; a new account takes what this browser has.
    if (settings) store.set(settings);
    else push();
    store.subscribe(push);
  } catch {
    // Offline or blocked: the local settings carry on.
  }
}
