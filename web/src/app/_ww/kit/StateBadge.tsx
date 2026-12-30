import Link from "next/link";
import type { ReactNode } from "react";
import { STATE_GLYPHS } from "./glyphs";
import PixelGlyph from "./PixelGlyph";
import { formatAge, type HonestState } from "./states";

export type StateBadgeProps = {
  state: HonestState;
  /** partial: what is missing, for example "no humidity". */
  detail?: string;
  /** stale: age of the data in minutes, and the limit after which the badge dims. */
  ageMin?: number;
  staleAfterMin?: number;
  /** unvalidated: where the reason is explained. */
  whyHref?: string;
  /** outside coverage: slot for the nearest-city link. */
  nearest?: ReactNode;
  /** Any state: a short word after the state, for example "34 days old". */
  extra?: string;
  /** Hover text with the long explanation of the badge. */
  title?: string;
  className?: string;
};

/** One badge for the seven honest states: pixel icon, lowercase word and a border style. Never colour alone. */
export default function StateBadge({ state, detail, ageMin, staleAfterMin, whyHref, nearest, extra, title, className }: StateBadgeProps) {
  const dimmed = state === "stale" && ageMin !== undefined && staleAfterMin !== undefined && ageMin > staleAfterMin;
  const word = whyHref && state === "unvalidated" ? <Link href={whyHref}>{state}</Link> : state;
  return (
    <span
      className={`ww-state${className ? ` ${className}` : ""}`}
      data-state={state.replaceAll(" ", "-")}
      data-dim={dimmed ? "1" : undefined}
      data-testid="state-badge"
      title={title}
    >
      <PixelGlyph rows={STATE_GLYPHS[state]} />
      <span className="ww-state__word">{word}</span>
      {state === "stale" && ageMin !== undefined ? <span className="ww-state__extra">{formatAge(ageMin)} old</span> : null}
      {state === "partial" && detail ? <span className="ww-state__extra">{detail}</span> : null}
      {state === "outside coverage" && nearest ? <span className="ww-state__extra">{nearest}</span> : null}
      {extra ? <span className="ww-state__extra">{extra}</span> : null}
    </span>
  );
}
