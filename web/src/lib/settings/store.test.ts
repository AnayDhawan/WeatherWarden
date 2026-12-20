// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, MIGRATIONS, SETTINGS_VERSION, migrate } from "./schema";
import { STORAGE_KEY, createSettingsStore, type KeyValueStorage } from "./store";
import { resolveUnits, showTemp, showWind } from "./units";

describe("units", () => {
  it("city follows the config default, a choice overrides it", () => {
    expect(resolveUnits("city", "us")).toBe("imperial");
    expect(resolveUnits("city", "metric")).toBe("metric");
    expect(resolveUnits("metric", "us")).toBe("metric");
    expect(resolveUnits("imperial", "metric")).toBe("imperial");
  });

  it("shows whole degrees from the stored value in one rounding step", () => {
    expect(showTemp(28.5, "metric")).toEqual({ value: 29, unit: "°C" });
    expect(showTemp(28.5, "imperial")).toEqual({ value: 83, unit: "°F" });
    expect(showWind(16.1, "metric")).toEqual({ value: 16, unit: "km/h" });
    expect(showWind(16.1, "imperial")).toEqual({ value: 10, unit: "mph" });
  });
});

function memory(initial: Record<string, string> = {}): KeyValueStorage & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

const throwing: KeyValueStorage = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("SettingsStore", () => {
  it("starts with the defaults", () => {
    expect(createSettingsStore(memory()).get()).toEqual(DEFAULT_SETTINGS);
    expect(createSettingsStore(null).get()).toEqual(DEFAULT_SETTINGS);
  });

  it("set then get, and the value is saved versioned", () => {
    const m = memory();
    const s = createSettingsStore(m);
    s.set({ units: "imperial", animations: "off" });
    expect(s.get().units).toBe("imperial");
    expect(s.get().animations).toBe("off");
    const saved = JSON.parse(m.data[STORAGE_KEY]);
    expect(saved.version).toBe(SETTINGS_VERSION);
    expect(saved.settings.units).toBe("imperial");
    // a second store over the same storage reads it back
    expect(createSettingsStore(m).get().units).toBe("imperial");
  });

  it("ignores an invalid value in set and keeps the old one", () => {
    const s = createSettingsStore(memory());
    s.set({ units: "metric" });
    s.set({ units: "kelvin" as never, aqiSource: "Not A Source!" });
    expect(s.get().units).toBe("metric");
    expect(s.get().aqiSource).toBe("blend");
    s.set({ aqiSource: "open-meteo-aq" });
    expect(s.get().aqiSource).toBe("open-meteo-aq");
  });

  it("an invalid stored value falls back to its default, valid ones are kept", () => {
    const m = memory({ [STORAGE_KEY]: JSON.stringify({ version: 1, settings: { units: "imperial", animations: "sometimes", language: "xx" } }) });
    const got = createSettingsStore(m).get();
    expect(got.units).toBe("imperial");
    expect(got.animations).toBe("auto");
    expect(got.language).toBe("en");
  });

  it("broken JSON or a future version gives the defaults", () => {
    expect(createSettingsStore(memory({ [STORAGE_KEY]: "{not json" })).get()).toEqual(DEFAULT_SETTINGS);
    expect(migrate({ version: SETTINGS_VERSION + 1, settings: { units: "imperial" } })).toEqual(DEFAULT_SETTINGS);
  });

  it("blocked storage (throws) falls back and still works in memory", () => {
    const s = createSettingsStore(throwing);
    expect(s.get()).toEqual(DEFAULT_SETTINGS);
    expect(s.set({ units: "imperial" }).units).toBe("imperial");
    expect(s.get().units).toBe("imperial");
  });

  it("migrates version 0 (flat, no version field) to the current version", () => {
    expect(MIGRATIONS[0]).toBeTypeOf("function");
    const m = memory({ [STORAGE_KEY]: JSON.stringify({ units: "imperial", aqiStandard: "local" }) });
    const got = createSettingsStore(m).get();
    expect(got.units).toBe("imperial");
    expect(got.aqiStandard).toBe("local");
  });

  it("reset restores the defaults and saves them", () => {
    const m = memory();
    const s = createSettingsStore(m);
    s.set({ units: "imperial" });
    expect(s.reset()).toEqual(DEFAULT_SETTINGS);
    expect(JSON.parse(m.data[STORAGE_KEY]).settings).toEqual(DEFAULT_SETTINGS);
  });

  it("export is valid, versioned JSON that migrate reads back", () => {
    const s = createSettingsStore(memory());
    s.set({ aqiStandard: "local" });
    const parsed = JSON.parse(s.export());
    expect(parsed.version).toBe(SETTINGS_VERSION);
    expect(migrate(parsed).aqiStandard).toBe("local");
  });

  it("tells subscribers about changes", () => {
    const s = createSettingsStore(memory());
    let calls = 0;
    const off = s.subscribe(() => calls++);
    s.set({ units: "metric" });
    s.reset();
    off();
    s.set({ units: "imperial" });
    expect(calls).toBe(2);
  });
});
