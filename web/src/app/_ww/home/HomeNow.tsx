import Link from "next/link";
import { freshness, tempKind } from "@/lib/ww/cityView";
import { loadCities } from "@/lib/ww/config";
import { loadCityData } from "@/lib/ww/snapshots";
import CopySlot from "../kit/CopySlot";
import PixelPanel from "../kit/PixelPanel";
import Stat from "../kit/Stat";
import PrepaintScript from "../kit/PrepaintScript";
import { formatDataDate, type HonestState } from "../kit/states";
import UnitStat from "../city/UnitStat";

/**
 * The home page's one verdict and one number: a "now in <city>" panel for every city, all hidden but one. Without JS the first city shows;
 * the inline pre-paint script then shows the visitor's city (time zone match) or a city picked once per local day, before the first paint.
 */
export default async function HomeNow() {
  const cities = loadCities();
  const panels = await Promise.all(
    cities.map(async (city, i) => {
      const data = await loadCityData(city.slug);
      const s = data.status === "ok" ? data.snapshot : null;
      const fresh = s ? freshness(s, data.clock) : null;
      const live = s && fresh && fresh.state !== "no-live-data" ? s : null;
      const state: HonestState = live && fresh?.state === "stale" ? "stale" : live ? tempKind(live) : "no live data";
      return (
        <div key={city.slug} data-home-city={city.slug} hidden={i !== 0} suppressHydrationWarning>
          <PixelPanel title={`now in ${city.name}`} className="ww-homenow">
            <CopySlot id="home.verdict" />
            {live ? (
              <UnitStat kind="temp" label="temperature" value={live.now.tempC} cityUnits={city.default_units} state={state} date={live.asOf} badge={fresh?.state === "stale" ? { ageMin: fresh.ageMin } : undefined} />
            ) : (
              <Stat label="temperature" value={null} state="no live data" date={null} />
            )}
            {data.replay ? <p className="ww-cardnote">sample data, recorded {formatDataDate(s ? s.generatedAt : data.clock)}, replayed</p> : null}
            <p className="ww-cardnote">
              <Link href={`/${city.slug}`}>{city.name}: full forecast</Link>
            </p>
          </PixelPanel>
        </div>
      );
    }),
  );
  return (
    <section className="ww-homenow-wrap" aria-label="now">
      {panels}
      <PrepaintScript cities={cities.map((c) => ({ slug: c.slug, tz: c.timezone }))} />
    </section>
  );
}
