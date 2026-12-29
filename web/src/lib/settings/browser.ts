"use client";
// The one settings store for this browser tab, and a hook that re-renders when a setting changes.
// Server render and hydration use the defaults; stored values apply right after.
import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS } from "./schema";
import { createSettingsStore, type Settings, type SettingsStore } from "./store";

let store: SettingsStore | null = null;

export function browserSettings(): SettingsStore {
  if (!store) {
    let storage: Storage | null = null;
    try {
      storage = window.localStorage;
    } catch {
      storage = null;
    }
    store = createSettingsStore(storage);
    const local = store;
    if (/(^|; )ww-signed-in=1(;|$)/.test(document.cookie)) void import("./sync").then((m) => m.syncSettings(local));
  }
  return store;
}

const serverSnapshot = () => DEFAULT_SETTINGS;

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => browserSettings().subscribe(cb),
    () => browserSettings().get(),
    serverSnapshot
  );
}
