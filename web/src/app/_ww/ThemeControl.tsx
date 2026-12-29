"use client";
// The theme control: system, day or dark. Three real radio buttons in one pill, so the arrow keys, the tab stop and the screen reader
// announcement all come from the browser (same pattern as the city page units control).
// "icons" is the footer version (monitor, sun, moon). "words" is the settings row (system, day, dark), built like the other rows there.
import type { ReactElement } from "react";
import { THEME_CHOICES, setChoice, useThemeChoice, type ThemeChoice } from "@/lib/ww/theme";

const LABELS: Record<ThemeChoice, { word: string; label: string }> = {
  system: { word: "system", label: "system theme (follows your device)" },
  day: { word: "day", label: "day theme" },
  night: { word: "dark", label: "dark theme" },
};

/** A round sun: a filled disc with eight short rays that end in round caps. */
export function SunIcon() {
  return (
    <svg className="ww-theme__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4.6" fill="currentColor" />
      <path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.35 5.35l1.7 1.7M16.95 16.95l1.7 1.7M5.35 18.65l1.7-1.7M16.95 7.05l1.7-1.7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** A proper crescent: a full circle with a smaller circle bitten out of its upper right, both edges true arcs. */
export function MoonIcon() {
  return (
    <svg className="ww-theme__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M10.64 4.04A8.5 8.5 0 1 0 19.81 14.3A7 7 0 0 1 10.64 4.04Z" fill="currentColor" />
    </svg>
  );
}

/** A small screen on a stand, for "follow the device". */
export function SystemIcon() {
  return (
    <svg className="ww-theme__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M8.5 20h7M12 16.5V20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const ICONS: Record<ThemeChoice, () => ReactElement> = { system: SystemIcon, day: SunIcon, night: MoonIcon };

export default function ThemeControl({ variant = "icons", onPick }: { variant?: "icons" | "words"; onPick?: () => void }) {
  const choice = useThemeChoice();
  const pick = (c: ThemeChoice) => {
    setChoice(c);
    onPick?.();
  };

  // Settings row: the same segmented control as the other rows on that page (its own fieldset and legend, plain words).
  if (variant === "words") {
    return (
      <fieldset className="ww-seg" data-testid="setting-theme">
        <legend className="ww-seg__legend">theme</legend>
        <div className="ww-seg__row">
          {THEME_CHOICES.map((c) => (
            <label key={c} className="ww-seg__opt">
              <input type="radio" name="ww-theme-words" value={c} checked={choice === c} onChange={() => pick(c)} data-testid={`setting-theme-${c}`} />
              <span>{LABELS[c].word}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  // Footer: three icon segments in one pill.
  return (
    <div className="ww-theme" role="radiogroup" aria-label="Theme" data-testid="theme-toggle">
      {THEME_CHOICES.map((c) => (
        <label key={c} className="ww-theme__opt" title={LABELS[c].label}>
          <input type="radio" name="ww-theme-icons" className="ww-theme__input" value={c} checked={choice === c} onChange={() => pick(c)} aria-label={LABELS[c].label} data-testid={`theme-${c}`} />
          <span className="ww-theme__face" aria-hidden="true">
            {ICONS[c]()}
          </span>
        </label>
      ))}
    </div>
  );
}
