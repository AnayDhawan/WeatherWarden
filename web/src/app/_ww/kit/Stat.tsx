import type { ReactNode } from "react";
import StateBadge, { type StateBadgeProps } from "./StateBadge";
import { formatDataDate, formatDataDateShort, type HonestState } from "./states";

export type StatProps = {
  label: string;
  /** The number or text. null means there is none. */
  value: number | string | null;
  unit?: string;
  state: HonestState;
  /** Data date, ISO UTC. Required: with no date there is no number, only `no live data`. */
  date: string | null;
  badge?: Omit<StateBadgeProps, "state">;
  /** A small visual between the number and the state, for example a scale bar. Only shown with a number. */
  extra?: ReactNode;
  /** Shorter date, "26 Nov 14:00 UTC", for a tight card. The datetime attribute is the full ISO time either way. */
  compact?: boolean;
};

/** A number with its label, unit, honest state and data date. Never shows a number it cannot date. */
export default function Stat({ label, value, unit, state, date, badge, extra, compact = false }: StatProps) {
  const live = value !== null && date !== null;
  return (
    <div className="ww-stat" data-testid="stat">
      <p className="ww-stat__label">{label}</p>
      <p className="ww-stat__value">
        {live ? (
          <>
            <span className="ww-stat__num">{value}</span>
            {unit ? <span className="ww-stat__unit">{unit}</span> : null}
          </>
        ) : (
          // The badge below says "no live data" once. The value line keeps its height, so cards with and without a number line up.
          <span className="ww-stat__none" aria-hidden="true">
            -
          </span>
        )}
      </p>
      {live ? extra : null}
      <StateBadge state={live ? state : "no live data"} {...(live ? badge : undefined)} />
      <p className="ww-stat__date">
        {live ? (
          <>
            <span className="ww-stat__datelabel">data date</span> <time dateTime={date}>{compact ? formatDataDateShort(date) : formatDataDate(date)}</time>
          </>
        ) : (
          "data date unknown"
        )}
      </p>
    </div>
  );
}
