"use client";

import Link from "next/link";
import { useId, useState } from "react";
import Button from "../kit/Button";
import "./picker.css";

export type WardItem = { id: string; name: string; areas: string[] };

/** The ward list for one city, with a search over ward names and areas. No map. */
export default function WardPicker({ city, wards }: { city: string; wards: WardItem[] }) {
  const [q, setQ] = useState("");
  const id = useId();
  const needle = q.toLowerCase().trim();
  const shown = wards.filter((w) => !needle || `${w.name} ${w.areas.join(" ")}`.toLowerCase().includes(needle));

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
        <ul className="ww-grid ww-grid--wards" data-testid="ward-list">
          {shown.map((w) => (
            <li key={w.id}>
              <Link className="ww-card" href={`/${city}/${w.id}`}>
                <strong>{w.name}</strong>
                <span className="ww-muted">{w.areas.slice(0, 3).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
