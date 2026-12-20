import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { browserSettings } from "@/lib/settings/browser";
import { DEFAULT_SETTINGS } from "@/lib/settings/schema";
import { STORAGE_KEY } from "@/lib/settings/store";
import SettingsForm from "./SettingsForm";

const SOURCES = [{ id: "open-meteo-aq", name: "Open-Meteo Air Quality" }];

beforeEach(() => {
  act(() => {
    browserSettings().reset();
  });
});

describe("SettingsForm", () => {
  it("changes apply at once, are saved on the device and say so", () => {
    render(<SettingsForm sources={SOURCES} />);
    fireEvent.click(screen.getByLabelText("imperial"));
    expect(browserSettings().get().units).toBe("imperial");
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).settings.units).toBe("imperial");
    expect(screen.getByRole("status")).toHaveTextContent("saved on this device");
    fireEvent.change(screen.getByTestId("setting-aqiSource"), { target: { value: "open-meteo-aq" } });
    expect(browserSettings().get().aqiSource).toBe("open-meteo-aq");
    fireEvent.click(screen.getByLabelText("off"));
    expect(browserSettings().get().animations).toBe("off");
  });

  it("reset asks first, then restores the defaults", () => {
    render(<SettingsForm sources={SOURCES} />);
    fireEvent.click(screen.getByLabelText("local index"));
    fireEvent.click(screen.getByTestId("settings-reset"));
    expect(browserSettings().get().aqiStandard).toBe("local");
    fireEvent.click(screen.getByTestId("settings-reset-confirm"));
    expect(browserSettings().get()).toEqual(DEFAULT_SETTINGS);
  });

  it("export downloads valid versioned JSON", async () => {
    let blob: Blob | null = null;
    URL.createObjectURL = vi.fn((b: Blob) => {
      blob = b;
      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<SettingsForm sources={SOURCES} />);
    fireEvent.click(screen.getByTestId("settings-export"));
    expect(click).toHaveBeenCalled();
    const parsed = JSON.parse(await blob!.text());
    expect(parsed.version).toBe(1);
    expect(parsed.settings).toEqual(DEFAULT_SETTINGS);
    click.mockRestore();
  });

  it("has no axe structure violations", async () => {
    const { container } = render(<SettingsForm sources={SOURCES} />);
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});
