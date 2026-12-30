import { ageWords, msSince } from "@/lib/ww/cityView";
import type { CityData } from "@/lib/ww/snapshots";
import { formatDataDate } from "../kit/states";

/**
 * One line of provenance for the page's numbers, in a bordered chip at normal text contrast. A recording says so, with its date and how old it is by
 * today's clock ("recorded 2026-11-26 14:15 UTC, replayed, 34 days old"); live data gives its data date. Nothing for a city with no live data
 * (its panel says that) unless the page is replaying a recording.
 */
export default function DataDateLine({ data }: { data: CityData }) {
  if (data.replay) {
    const at = data.status === "ok" ? data.snapshot.generatedAt : data.clock;
    return (
      <p className="ww-dateline" data-kind="recorded" data-testid="replay-label">
        recorded <time dateTime={at}>{formatDataDate(at)}</time>, replayed, {ageWords(msSince(at))} old
      </p>
    );
  }
  if (data.status !== "ok") return null;
  return (
    <p className="ww-dateline" data-kind="live" data-testid="data-date-label">
      data date <time dateTime={data.snapshot.asOf}>{formatDataDate(data.snapshot.asOf)}</time>
    </p>
  );
}
