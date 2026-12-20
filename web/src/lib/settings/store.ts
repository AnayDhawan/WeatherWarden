// SettingsStore: the interface every client uses, and the local implementation over any key-value storage.
// The web passes window.localStorage, a desktop app can pass a file-backed object with the same three methods.
import { DEFAULT_SETTINGS, cleanSettings, migrate, serialize, type Settings } from "./schema";

export type { Settings } from "./schema";

/** The two storage methods the store needs. Web Storage fits it; so can a file. */
export type KeyValueStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export interface SettingsStore {
  get(): Settings;
  /** Change some fields. Invalid values are ignored. Returns the new settings. */
  set(patch: Partial<Settings>): Settings;
  reset(): Settings;
  /** The settings as JSON text, versioned, ready to save as a file. */
  export(): string;
  subscribe(listener: () => void): () => void;
}

export const STORAGE_KEY = "ww-settings";

/** A store over `storage`. With no storage, or storage that throws, settings last for this session only. */
export function createSettingsStore(storage: KeyValueStorage | null): SettingsStore {
  let current: Settings | null = null;
  const listeners = new Set<() => void>();

  function load(): Settings {
    try {
      const text = storage?.getItem(STORAGE_KEY);
      return text ? migrate(JSON.parse(text)) : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function save(next: Settings) {
    current = next;
    try {
      storage?.setItem(STORAGE_KEY, serialize(next));
    } catch {
      // Storage blocked or full: keep the value in memory.
    }
    listeners.forEach((l) => l());
    return next;
  }

  return {
    get() {
      if (current === null) current = load();
      return current;
    },
    set(patch) {
      const next: Record<string, unknown> = { ...this.get() };
      // a field takes the new value only if it is valid, otherwise it keeps the old one
      for (const k of Object.keys(patch) as Array<keyof Settings>) {
        if (cleanSettings({ ...next, [k]: patch[k] })[k] === patch[k]) next[k] = patch[k];
      }
      return save(next as Settings);
    },
    reset() {
      return save({ ...DEFAULT_SETTINGS });
    },
    export() {
      return serialize(this.get());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
