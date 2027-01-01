"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { findMyWard, isLocateFailure, type LocateFailureKind } from "@/lib/findWard";
import Button from "../kit/Button";
import "./picker.css";

export type FindCity = { slug: string; name: string };

type State =
  | { phase: "idle" }
  | { phase: "asking" }
  | { phase: "opening"; label: string }
  | { phase: "failed"; kind: LocateFailureKind }
  | { phase: "none"; slug: string; km: number };

/** One plain sentence per way it can fail, each ending on what to do instead. */
const FAILED: Record<LocateFailureKind, string> = {
  unsupported: "This browser cannot share a position. Pick a city from the list.",
  denied: "Location is blocked for this site. Allow it in your browser settings, or pick a city from the list.",
  unavailable: "Your device could not work out its position. Pick a city from the list.",
  timeout: "Finding your position took too long. Try again, or pick a city from the list.",
  lookup: "The lookup failed. Try again in a moment, or pick a city from the list.",
};

/**
 * "Find my ward": asks the browser for a position only when the button is pressed (never on load), rounds it on the device, and opens the ward, or the city
 * when it has no ward registry. A position outside every covered city is an answer, not an error: it names the nearest city. The position is never stored
 * (lib/findWard.ts and the /api/locate route; privacy.test.ts guards both). The lookup is injected through the module so tests never touch a real geolocation.
 */
export default function FindMyWard({ cities }: { cities: readonly FindCity[] }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ phase: "idle" });
  const nameOf = (slug: string) => cities.find((c) => c.slug === slug)?.name ?? slug;
  const busy = state.phase === "asking" || state.phase === "opening";

  async function run() {
    setState({ phase: "asking" });
    try {
      const a = await findMyWard();
      if (a.level === "none") {
        setState({ phase: "none", slug: a.nearest.city, km: a.nearest.distanceKm });
        return;
      }
      const label = a.level === "ward" ? `${a.ward.name}, ${nameOf(a.city)}` : nameOf(a.city);
      setState({ phase: "opening", label });
      router.push(a.level === "ward" ? `/${a.city}/${encodeURIComponent(a.ward.id)}` : `/${a.city}`);
    } catch (e) {
      setState({ phase: "failed", kind: isLocateFailure(e) ? e.kind : "lookup" });
    }
  }

  return (
    <div className="ww-find" data-testid="find-ward">
      <Button variant="ghost" onClick={run} disabled={busy} aria-busy={state.phase === "asking"}>
        {state.phase === "asking" ? "Finding your position" : "Find my ward"}
      </Button>
      <p className="ww-cardnote" role="status" aria-live="polite" data-testid="find-ward-status">
        {state.phase === "idle" || state.phase === "asking" ? (
          <>
            Uses your position once, rounds it and keeps nothing. <Link href="/privacy">Privacy</Link>
          </>
        ) : null}
        {state.phase === "opening" ? <>Opening {state.label}.</> : null}
        {state.phase === "failed" ? FAILED[state.kind] : null}
        {state.phase === "none" ? (
          <>
            You are outside the cities WeatherWarden covers. The nearest is <Link href={`/${state.slug}`}>{nameOf(state.slug)}</Link>, {state.km} km away.
          </>
        ) : null}
      </p>
    </div>
  );
}
