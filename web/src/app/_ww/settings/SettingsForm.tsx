"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { browserSettings, useSettings } from "@/lib/settings/browser";
import { AQI_STANDARDS, ANIMATIONS, LANGUAGES, UNITS, type Settings } from "@/lib/settings/schema";
import { setChoice } from "@/lib/ww/theme";
import Button from "../kit/Button";
import PixelPanel from "../kit/PixelPanel";
import ThemeControl from "../ThemeControl";
import "./settings.css";

export type SourceOption = { id: string; name: string };

const LABELS: Record<string, string> = {
  city: "city default",
  metric: "metric",
  imperial: "imperial",
  us: "US AQI",
  local: "local index",
  auto: "auto",
  on: "on",
  off: "off",
  en: "English",
};

/** A row of radio buttons that looks like one segmented control. */
function Segmented<K extends keyof Settings>({ name, legend, options, value, onPick }: { name: K; legend: string; options: readonly Settings[K][]; value: Settings[K]; onPick: (v: Settings[K]) => void }) {
  return (
    <fieldset className="ww-seg" data-testid={`setting-${name}`}>
      <legend className="ww-seg__legend">{legend}</legend>
      <div className="ww-seg__row">
        {options.map((o) => (
          <label key={o} className="ww-seg__opt">
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onPick(o)} />
            <span>{LABELS[o] ?? o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="ww-setrow">{children}</div>;
}

/** Device-only settings. Changes apply at once and are saved in this browser. */
export default function SettingsForm({ sources }: { sources: SourceOption[] }) {
  const s = useSettings();
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const change = (patch: Partial<Settings>) => {
    browserSettings().set(patch);
    setSaved(true);
  };

  const download = () => {
    const blob = new Blob([browserSettings().export()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "weatherwarden-settings.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PixelPanel as="section" title="this device" badge={<span className="ww-setsaved" role="status" aria-live="polite">{saved ? "saved on this device" : ""}</span>}>
      <Row>
        <Segmented name="units" legend="units" options={UNITS} value={s.units} onPick={(v) => change({ units: v })} />
      </Row>
      <Row>
        <ThemeControl variant="words" onPick={() => setSaved(true)} />
      </Row>
      <Row>
        <Segmented name="aqiStandard" legend="air quality index" options={AQI_STANDARDS} value={s.aqiStandard} onPick={(v) => change({ aqiStandard: v })} />
        <p className="ww-cardnote" data-testid="aqi-standard-note">
          US AQI is the headline scale for every city, so cities can be compared. The local index follows the city: India NAQI, European AQI or UK DAQI. Both are computed from the
          same readings.
        </p>
        <p className="ww-setlink">
          <Link href="/methodology">methodology</Link>
        </p>
      </Row>
      <Row>
        <label className="ww-seg__legend" htmlFor="set-aqi-source">
          air quality source
        </label>
        <select id="set-aqi-source" className="ww-select" value={s.aqiSource} onChange={(e) => change({ aqiSource: e.target.value })} data-testid="setting-aqiSource">
          <option value="blend">blend of all sources</option>
          {sources.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </Row>
      <Row>
        <Segmented name="animations" legend="scene animation" options={ANIMATIONS} value={s.animations} onPick={(v) => change({ animations: v })} />
      </Row>
      <Row>
        <label className="ww-seg__legend" htmlFor="set-language">
          language
        </label>
        <select id="set-language" className="ww-select" value={s.language} onChange={(e) => change({ language: e.target.value as Settings["language"] })} data-testid="setting-language">
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {LABELS[l]}
            </option>
          ))}
        </select>
      </Row>
      <div className="ww-setactions">
        <Button variant="ghost" onClick={download} data-testid="settings-export">
          export my settings
        </Button>
        {confirmReset ? (
          <>
            <Button
              onClick={() => {
                browserSettings().reset();
                setChoice("system");
                setConfirmReset(false);
                setSaved(true);
              }}
              data-testid="settings-reset-confirm"
            >
              yes, reset everything
            </Button>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>
              cancel
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmReset(true)} data-testid="settings-reset">
            reset everything
          </Button>
        )}
      </div>
      <p className="ww-muted" data-testid="device-only-note">
        These settings are kept in this browser, and saved to your account too when you are signed in. Export saves a copy as a file.
      </p>
    </PixelPanel>
  );
}
