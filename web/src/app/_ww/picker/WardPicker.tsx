"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import Button from "../kit/Button";
import "./picker.css";

export type WardItem = { id: string; name: string; areas: string[] };

type Tile = WardItem & { label: string; compact: boolean };
type Group = { key: string; heading: string | null; tiles: Tile[] };

/** "Manhattan Community District 3": the borough is the group and the tile says "CD 3". Any other name is its own tile label, in one group with no heading. */
const DISTRICT = /^(.+) Community District (\d+)$/;

/** Group the wards by the borough or region the registry names carry. A city whose names carry none gets one group with no heading. */
export function groupWards(wards: WardItem[]): Group[] {
  const groups: Group[] = [];
  for (const w of wards) {
    const m = DISTRICT.exec(w.name);
    const heading = m ? m[1] : null;
    const key = heading ?? "";
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, heading, tiles: [] };
      groups.push(g);
    }
    g.tiles.push({ ...w, label: m ? `CD ${m[2]}` : w.name, compact: m !== null });
  }
  // the unnamed group (names that fit no pattern) leads, so no tile sits under a heading it does not belong to
  return groups.sort((a, b) => Number(a.heading !== null) - Number(b.heading !== null));
}

const matches = (w: WardItem, needle: string) => !needle || `${w.name} ${w.areas.join(" ")}`.toLowerCase().includes(needle);

/**
 * The ward list for one city, with a search over ward names and areas. No map. Wards sit under borough headings where the registry names carry a borough.
 * The tiles are one roving Tab stop: Tab lands on one tile, the arrow keys, Home and End move between all of them, and the next Tab leaves the list, so a
 * keyboard visitor passes 55 wards in two presses and still reaches every one. Every tile is still a plain link.
 */
export default function WardPicker({ city, wards }: { city: string; wards: WardItem[] }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const needle = q.toLowerCase().trim();
  const shown = wards.filter((w) => matches(w, needle));
  const groups = groupWards(shown);
  const order = groups.flatMap((g) => g.tiles.map((t) => t.id));
  const headIdOf = (key: string) => `${id}-${key.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  // the tile that holds the Tab stop: the last one focused, or the first on show
  const stop = active !== null && order.includes(active) ? active : (order[0] ?? null);

  const move = (e: KeyboardEvent<HTMLElement>) => {
    const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    const links = [...(root.current?.querySelectorAll<HTMLAnchorElement>("a[data-ward]") ?? [])];
    const at = links.indexOf(e.target as HTMLAnchorElement);
    if (at < 0) return;
    let to = at;
    if (e.key === "ArrowRight") to = at + 1;
    else if (e.key === "ArrowLeft") to = at - 1;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = links.length - 1;
    else {
      // up and down: the nearest tile in the next row above or below, found by position, so it follows however many columns the width gives
      const box = links[at].getBoundingClientRect();
      const down = e.key === "ArrowDown";
      let best = -1;
      let bestScore = Infinity;
      links.forEach((l, i) => {
        const b = l.getBoundingClientRect();
        const dy = down ? b.top - box.top : box.top - b.top;
        if (dy < 4) return;
        const score = dy * 1000 + Math.abs(b.left - box.left);
        if (score < bestScore) {
          bestScore = score;
          best = i;
        }
      });
      if (best >= 0) to = best;
    }
    to = Math.max(0, Math.min(links.length - 1, to));
    e.preventDefault();
    links[to].focus();
  };

  return (
    <>
      <div className="ww-toolbar">
        <div className="ww-field">
          <label className="ww-field__label" htmlFor={id}>
            search wards or areas
          </label>
          <input id={id} className="ww-field__input" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" data-testid="ward-search" />
        </div>
      </div>
      <p className="ww-cardnote" role="status" aria-live="polite">
        {shown.length} of {wards.length} wards
      </p>
      {shown.length === 0 ? (
        <div className="ww-empty" data-testid="ward-empty">
          <p>no ward matches: {q}</p>
          <Button variant="ghost" onClick={() => setQ("")}>
            clear search
          </Button>
        </div>
      ) : (
        <>
          <p className="ww-cardnote ww-wardhint">Tab stops on the list once; the arrow keys move between wards.</p>
          <div ref={root} className="ww-wardlist" data-testid="ward-list" onKeyDown={move}>
            {groups.map((g) => (
              <section key={g.key} className="ww-wardgroup" aria-labelledby={g.heading ? headIdOf(g.key) : undefined}>
                {g.heading ? (
                  <h3 id={headIdOf(g.key)} className="ww-wardgroup__head">
                    {g.heading}
                  </h3>
                ) : null}
                <ul className={`ww-grid ww-grid--wards${g.tiles[0]?.compact ? " ww-grid--wards-compact" : ""}`}>
                  {g.tiles.map((w) => (
                    <li key={w.id}>
                      <Link
                        className="ww-card ww-wardtile"
                        href={`/${city}/${w.id}`}
                        data-ward={w.id}
                        tabIndex={w.id === stop ? 0 : -1}
                        onFocus={() => setActive(w.id)}
                        title={w.compact ? w.name : undefined}
                      >
                        <strong>{w.label}</strong>
                        {w.compact ? <span className="ww-sr">, {w.name}</span> : null}
                        {w.areas.length > 0 ? <span className="ww-muted">{w.areas.slice(0, 3).join(", ")}</span> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
