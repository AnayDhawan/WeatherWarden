import { act, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setChoice, getChoice } from "@/lib/ww/theme";
import ThemeControl from "./ThemeControl";

beforeEach(() => {
  window.localStorage.clear();
  act(() => setChoice("system"));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ThemeControl (icons)", () => {
  it("is a group of three radios: system, day and dark, with system picked first", () => {
    render(<ThemeControl />);
    const group = screen.getByRole("radiogroup", { name: "Theme" });
    expect(group).toHaveAttribute("data-testid", "theme-toggle");
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.getAttribute("aria-label"))).toEqual(["system theme (follows your device)", "day theme", "dark theme"]);
    expect(screen.getByTestId("theme-system")).toBeChecked();
    expect(screen.getByTestId("theme-day")).not.toBeChecked();
  });

  it("each segment draws one icon and no words", () => {
    render(<ThemeControl />);
    const faces = document.querySelectorAll(".ww-theme__face");
    expect(faces).toHaveLength(3);
    faces.forEach((f) => {
      expect(f.querySelectorAll("svg")).toHaveLength(1);
      expect(f.textContent).toBe("");
    });
  });

  it("picking day or dark saves it; picking system forgets it", () => {
    render(<ThemeControl />);
    fireEvent.click(screen.getByTestId("theme-day"));
    expect(getChoice()).toBe("day");
    expect(window.localStorage.getItem("ww-theme")).toBe("day");
    expect(screen.getByTestId("theme-day")).toBeChecked();
    fireEvent.click(screen.getByTestId("theme-night"));
    expect(getChoice()).toBe("night");
    expect(window.localStorage.getItem("ww-theme")).toBe("night");
    fireEvent.click(screen.getByTestId("theme-system"));
    expect(getChoice()).toBe("system");
    expect(window.localStorage.getItem("ww-theme")).toBeNull();
  });

  it("has no axe structure violations", async () => {
    const { container } = render(<ThemeControl />);
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("ThemeControl (words)", () => {
  it("shows the words system, day and dark, and tells the caller when a pick is made", () => {
    const onPick = vi.fn();
    render(<ThemeControl variant="words" onPick={onPick} />);
    expect(screen.getByRole("group", { name: "theme" })).toBeInTheDocument();
    expect([...document.querySelectorAll(".ww-seg__opt span")].map((f) => f.textContent)).toEqual(["system", "day", "dark"]);
    fireEvent.click(screen.getByTestId("setting-theme-night"));
    expect(getChoice()).toBe("night");
    expect(onPick).toHaveBeenCalledTimes(1);
  });
});
