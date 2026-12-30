// Keeps the local settings store in step with the account. Loaded only when signed in; signed out the local store is the truth.
import { serialize } from "./schema";
import type { SettingsStore } from "./store";

const PATH = "/api/account/settings";
// Several quick changes become one save.
export const SAVE_AFTER_MS = 500;

export async function syncSettings(store: SettingsStore, send: typeof fetch = fetch): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const push = () => {
    clearTimeout(timer);
    timer = undefined;
    // keepalive lets the request finish when the page is closing.
    void send(PATH, { method: "PUT", keepalive: true, headers: { "Content-Type": "application/json" }, body: serialize(store.get()) }).catch(() => {});
  };
  try {
    const res = await send(PATH);
    if (!res.ok) return;
    const { settings } = (await res.json()) as { settings: ReturnType<SettingsStore["get"]> | null };
    // The account wins on arrival; a new account takes what this browser has.
    if (settings) store.set(settings);
    else push();
    store.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(push, SAVE_AFTER_MS);
    });
    // A change still waiting is saved before the page goes.
    globalThis.addEventListener?.("pagehide", () => timer && push());
  } catch {
    // Offline or blocked: the local settings carry on.
  }
}
