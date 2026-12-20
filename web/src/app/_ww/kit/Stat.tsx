import StateBadge, { type StateBadgeProps } from "./StateBadge";
import { formatDataDate, type HonestState } from "./states";

export type StatProps = {
  label: string;
  /** The number or text. null means there is none. */
  value: number | string | null;
  unit?: string;
  state: HonestState;
  /** Data date, ISO UTC. Required: with no date there is no number, only `no live data`. */
  date: string | null;
  badge?: Omit<StateBadgeProps, "state">;
};

/** A number with its label, unit, honest state and data date. Never shows a number it cannot date. */
export default function Stat({ label, value, unit, state, date, badge }: StatProps) {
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
          <span className="ww-stat__none">no live data</span>
        )}
      </p>
      <StateBadge state={live ? state : "no live data"} {...(live ? badge : undefined)} />
      <p className="ww-stat__date">
        {live ? (
          <>
            data date <time dateTime={date}>{formatDataDate(date)}</time>
          </>
        ) : (
          "data date unknown"
        )}
      </p>
    </div>
  );
}
