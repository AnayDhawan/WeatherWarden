"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useSettings } from "@/lib/settings/browser";
import { resolveUnits, showTemp } from "@/lib/settings/units";
import { skyAt } from "@/lib/sky/sky";
import CityArt from "../CityArt";
import Button from "../kit/Button";
import StateBadge from "../kit/StateBadge";
import { formatDataDate, type HonestState } from "../kit/states";
import "./picker.css";

export type CityItem = {
  slug: string;
  name: string;
  country: string;
  /** "24 wards", "59 community districts": the city's own area count and unit, or null when it has no area registry yet. */
  areas: string | null;
  tz: string;
  lat: number;
  lon: number;
  units: "metric" | "us";
  /** From the snapshot when there is one. */
  temp: { c: number; date: string; state: HonestState } | null;
};

type Sort = "default" | "name" | "time";

/** Minutes past local midnight in `tz` at `now`. */
function localMinutes(now: Date, tz: string): number {
  const p = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).formatToParts(now);
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}

function clock(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

const matches = (c: CityItem, q: string) => !q || `${c.name} ${c.country}`.toLowerCase().includes(q.toLowerCase().trim());

function Card({ c, now }: { c: CityItem; now: Date | null }) {
  const system = resolveUnits(useSettings().units, c.units);
  const sky = now ? skyAt(now, c.lat, c.lon) : null;
  const t = c.temp ? showTemp(c.temp.c, system) : null;
  return (
    <li>
      <Link className="ww-card ww-citycard" href={`/${c.slug}`}>
        <CityArt slug={c.slug} />
        <span className="ww-citycard__body">
          <strong>{c.name}</strong>
          <span className="ww-muted">{c.country}</span>
          <span className="ww-citycard__time" data-testid="city-time">
            {now && sky ? `${clock(localMinutes(now, c.tz))}, ${sky.polar === "up" ? "sun up all day" : sky.polar === "down" ? "sun down all day" : sky.phase}` : ""}
          </span>
          {c.areas ? <span className="ww-citycard__areas">{c.areas}</span> : null}
          <span className="ww-citycard__data">
            {c.temp && t ? (
              <>
                <StateBadge state={c.temp.state} />
                <span>
                  {t.value}
                  {t.unit}, {formatDataDate(c.temp.date)}
                </span>
              </>
            ) : (
              <StateBadge state="no live data" />
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** The full city directory: a picture card per city, search by name or country, sort by the default order, name or local time. */
export default function CityDirectory({ cities }: { cities: CityItem[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("default");
  const [now, setNow] = useState<Date | null>(null);
  const searchId = useId();
  const sortId = useId();

  // local times depend on the visitor's clock, so they are filled in after load and kept current
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const shown = cities.filter((c) => matches(c, q));
  const sorted =
    sort === "name"
      ? [...shown].sort((a, b) => a.name.localeCompare(b.name))
      : sort === "time" && now
        ? [...shown].sort((a, b) => localMinutes(now, a.tz) - localMinutes(now, b.tz))
        : shown;

  return (
    <>
      <div className="ww-toolbar">
        <div className="ww-field">
          <label className="ww-field__label" htmlFor={searchId}>
            search cities
          </label>
          <input id={searchId} className="ww-field__input" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" data-testid="city-search" />
        </div>
        <div className="ww-field">
          <label className="ww-field__label" htmlFor={sortId}>
            sort
          </label>
          <select id={sortId} className="ww-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} data-testid="city-sort">
            <option value="default">default order</option>
            <option value="name">by name</option>
            <option value="time">by local time</option>
          </select>
        </div>
      </div>
      <p className="ww-cardnote" role="status" aria-live="polite">
        {shown.length} of {cities.length} cities
      </p>
      {shown.length === 0 ? (
        <div className="ww-empty" data-testid="city-empty">
          <p>no city matches: {q}</p>
          <Button variant="ghost" onClick={() => setQ("")}>
            clear search
          </Button>
        </div>
      ) : (
        <ul className="ww-grid ww-grid--cities" data-testid="city-list">
          {sorted.map((c) => (
            <Card key={c.slug} c={c} now={now} />
          ))}
        </ul>
      )}
    </>
  );
}
