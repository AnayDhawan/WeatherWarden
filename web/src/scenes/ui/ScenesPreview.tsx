"use client";
/**
 * /scenes preview playground, always labelled preview.
 * Drawn scenes (320 x 180): city x time. `time=night|dawn|day|dusk` forces a look; `at=<ISO UTC instant>` lights the scene as the sun is at that moment,
 * so any city, McMurdo included, can be checked at any moment. No weather, no data.
 * Legacy strip scenes: city x weather x time x season/date.
 */
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { SceneConfig } from "../engine/types.ts";
import { PREVIEW_STATES } from "../state/mock.ts";
import { WIND_BAND_NAMES } from "../state/mapping.ts";
import { parseDrawnPreview, parsePreview, previewDate, previewSnapshot, type DrawnPreviewParams, type PreviewParams } from "../state/preview.ts";
import { LOOKS, type LookName } from "../../lib/sky/looks.ts";
import DrawnScene from "./DrawnScene.tsx";
import SceneView from "./SceneView.tsx";

export type PreviewCity = { slug: string; name: string; config: SceneConfig };
export type DrawnPreviewCity = { slug: string; name: string; lat: number; lon: number };

export default function ScenesPreview({ cities, drawn = [] }: { cities: PreviewCity[]; drawn?: DrawnPreviewCity[] }) {
  const sp = useSearchParams();
  const init = useMemo(() => {
    const q: Record<string, string> = {};
    sp.forEach((v, k) => (q[k] = v));
    const all = [...drawn, ...cities];
    return { slug: q.city && all.some((c) => c.slug === q.city) ? q.city : all[0]?.slug, p: parsePreview(q), d: parseDrawnPreview(q) };
  }, [sp, cities, drawn]);
  const [slug, setSlug] = useState(init.slug);
  const [p, setP] = useState<PreviewParams>(init.p);
  const [d, setD] = useState<DrawnPreviewParams>(init.d);
  const city = cities.find((c) => c.slug === slug);
  const dcity = drawn.find((c) => c.slug === slug);
  const [nowMs, setNowMs] = useState(() => Date.now());
  if (!city && !dcity) return <p>No scenes built yet.</p>;

  const update = (next: Partial<PreviewParams> & { city?: string }) => {
    const np = { ...p, ...next };
    setNowMs(Date.now());
    const ns = next.city ?? slug;
    if (next.city) setSlug(ns);
    setP(np);
    const q = new URLSearchParams({ city: ns!, state: np.state, time: np.time });
    if (np.wind) q.set("wind", np.wind);
    if (np.season) q.set("season", np.season);
    if (np.date) q.set("date", np.date);
    window.history.replaceState(null, "", `?${q.toString()}`);
  };

  const updateDrawn = (next: Partial<DrawnPreviewParams> & { city?: string }) => {
    const nd = { look: "look" in next ? next.look : d.look, at: "at" in next ? next.at : d.at };
    const ns = next.city ?? slug;
    if (next.city) setSlug(ns);
    setD(nd);
    const q = new URLSearchParams({ city: ns! });
    if (nd.look) q.set("time", nd.look);
    if (nd.at) q.set("at", nd.at);
    window.history.replaceState(null, "", `?${q.toString()}`);
  };

  const citySelect = (
    <label>
      city{" "}
      <select
        value={slug}
        onChange={(e) => {
          const v = e.target.value;
          if (drawn.some((c) => c.slug === v)) updateDrawn({ city: v });
          else update({ city: v, season: undefined, date: undefined });
        }}
      >
        {drawn.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name} (drawn)
          </option>
        ))}
        {cities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );

  if (dcity) {
    return (
      <div data-testid="scenes-preview">
        <p className="ww-label">preview: lit by the sun, not live data</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", margin: "0.5rem 0 1rem" }}>
          {citySelect}
          <label>
            time{" "}
            <select value={d.look ?? ""} onChange={(e) => updateDrawn({ look: (e.target.value || undefined) as LookName | undefined })}>
              <option value="">(the sun at the moment below)</option>
              {LOOKS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            at (ISO UTC){" "}
            <input
              type="text"
              placeholder="2026-12-21T12:00:00Z"
              defaultValue={d.at ?? ""}
              onBlur={(e) => updateDrawn({ at: parseDrawnPreview({ at: e.target.value }).at })}
              onKeyDown={(e) => {
                if (e.key === "Enter") updateDrawn({ at: parseDrawnPreview({ at: e.currentTarget.value }).at });
              }}
            />
          </label>
        </div>
        <figure className="ww-drawnfig" data-testid="scene" data-look={d.look ?? "sun"}>
          <DrawnScene key={`${dcity.slug}-${d.look}-${d.at}`} slug={dcity.slug} lat={dcity.lat} lon={dcity.lon} look={d.look} at={d.at} />
        </figure>
        <p className="ww-muted">
          {dcity.name}: {d.look ? `${d.look} look` : d.at ? `the sun at ${d.at}` : "the sun right now"}.
        </p>
      </div>
    );
  }

  const snapshot = previewSnapshot(city!.config, p, nowMs);
  const date = previewDate(city!.config, p);
  return (
    <div data-testid="scenes-preview">
      <p className="ww-label">preview: scripted weather, not live data</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", margin: "0.5rem 0 1rem" }}>
        {citySelect}
        <label>
          weather{" "}
          <select value={p.state} onChange={(e) => update({ state: e.target.value as PreviewParams["state"] })}>
            {PREVIEW_STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          time{" "}
          <select value={p.time} onChange={(e) => update({ time: e.target.value as "day" | "night" })}>
            <option>day</option>
            <option>night</option>
          </select>
        </label>
        <label>
          wind{" "}
          <select value={p.wind ?? ""} onChange={(e) => update({ wind: (e.target.value || undefined) as PreviewParams["wind"] })}>
            <option value="">(from weather)</option>
            {WIND_BAND_NAMES.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
        <label>
          season{" "}
          <select value={p.season ?? ""} onChange={(e) => update({ season: e.target.value || undefined, date: undefined })}>
            <option value="">(today)</option>
            {city!.config.seasons.map((s) => (
              <option key={s.id}>{s.id}</option>
            ))}
          </select>
        </label>
        <label>
          date{" "}
          <input type="date" value={p.date ?? ""} onChange={(e) => update({ date: e.target.value || undefined, season: undefined })} />
        </label>
      </div>
      <SceneView key={`${slug}-${p.time}-${p.season}-${p.date}`} slug={city!.slug} cityName={city!.name} snapshot={snapshot} cfg={city!.config} preview previewDate={date} previewTod={p.time === "day" ? 1 : 0} />
    </div>
  );
}
