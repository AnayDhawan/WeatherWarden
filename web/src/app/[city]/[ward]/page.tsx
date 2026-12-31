import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { freshness, tempKind, usAqiLevel } from "@/lib/ww/cityView";
import { loadCities, loadCity, loadWard, loadWards } from "@/lib/ww/config";
import { plainCode } from "@/lib/ww/labels";
import { loadCityData } from "@/lib/ww/snapshots";
import { skyAt } from "@/lib/sky/sky";
import Breadcrumb from "@/app/_ww/kit/Breadcrumb";
import Button from "@/app/_ww/kit/Button";
import Chip from "@/app/_ww/kit/Chip";
import PageHeader from "@/app/_ww/kit/PageHeader";
import PixelIcon from "@/app/_ww/kit/PixelIcon";
import PixelPanel from "@/app/_ww/kit/PixelPanel";
import PrepaintScript from "@/app/_ww/kit/PrepaintScript";
import RiskBadge from "@/app/_ww/kit/RiskBadge";
import Stat from "@/app/_ww/kit/Stat";
import type { HonestState } from "@/app/_ww/kit/states";
import { WARD_ICON_NAMES, type WardIconName } from "@/app/_ww/kit/iconNames";
import CityDataBlock from "@/app/_ww/city/CityDataBlock";
import UnitStat from "@/app/_ww/city/UnitStat";
import WardStrip from "@/app/_ww/ward/WardStrip";
import { wardCrumb, wardKind, wardTitle } from "@/app/_ww/ward/wardLabels";
import { wardView } from "@/app/_ww/ward/wardFixture";
import "@/app/_ww/ward/ward.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return loadCities().flatMap((c) => loadWards(c.slug).map((w) => ({ city: c.slug, ward: w.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string; ward: string }> }): Promise<Metadata> {
  const { city, ward } = await params;
  const found = loadWard(city, ward);
  const c = loadCity(city);
  return { title: found && c ? `${wardTitle(c, found)}, ${c.name} | WeatherWarden` : "WeatherWarden" };
}

// Picks up the hourly snapshot.
export const revalidate = 3600;

/** "observed", "observed and modelled": each state once, in the order the numbers appear. */
const joinStates = (states: HonestState[]) => [...new Set(states)].join(" and ");

export default async function WardPage({ params }: { params: Promise<{ city: string; ward: string }> }) {
  const { city: citySlug, ward: wardId } = await params;
  const city = loadCity(citySlug);
  const ward = loadWard(citySlug, wardId);
  if (!city || !ward) notFound();
  const view = wardView(ward.id, city.slug, await loadCityData(city.slug));
  // The panel beside the ward's own facts is the city's reading. It follows the same freshness rule as the city page: stale past 10 minutes, none past 60.
  const snap = view.data.status === "ok" ? view.data.snapshot : null;
  const fresh = snap ? freshness(snap, view.data.clock) : null;
  const s = snap && fresh && fresh.state !== "no-live-data" ? snap : null;
  const stale = fresh?.state === "stale" ? { ageMin: fresh.ageMin } : null;
  const tempState: HonestState = stale ? "stale" : s ? tempKind(s) : "no live data";
  const aqState: HonestState = stale ? "stale" : s && s.aq.kind !== "none" ? s.aq.kind : "no live data";
  const scope = s ? joinStates([tempState, ...(s.aq.usAqi ? [aqState] : [])]) : "no live data";
  const icon = WARD_ICON_NAMES.includes(ward.archetype as WardIconName) ? (ward.archetype as WardIconName) : null;
  const title = wardTitle(city, ward);
  const kind = wardKind(city);

  return (
    <>
      <WardStrip slug={city.slug} lat={city.geo.lat} lon={city.geo.lon} initialPhase={skyAt(new Date(), city.geo.lat, city.geo.lon).phase} />
      <PrepaintScript />
      <PageHeader
        title={title}
        breadcrumb={
          <Breadcrumb
            items={[
              { label: "home", href: "/" },
              { label: "cities", href: "/cities" },
              { label: city.name, href: `/${city.slug}` },
              { label: wardCrumb(city, ward) },
            ]}
          />
        }
        lede={
          <p data-testid="ward-lede">
            {kind} in <Link href={`/${city.slug}`}>{city.name}</Link>
          </p>
        }
      />

      <PixelPanel as="section" title="city level data, not ward measurements" className="ww-honesty">
        <p data-testid="honesty-line">
          This page does not have ward level measurements or estimates. The panel marked city level shows {city.name}&apos;s data, observed or
          modelled as its badges say, with its date.
        </p>
      </PixelPanel>

      <div className="ww-wardcols">
        <PixelPanel as="section" title={kind.toLowerCase()}>
          <div className="ww-wardid" data-testid="ward-archetype">
            {icon ? <PixelIcon set="ward" name={icon} scale={6} /> : null}
            {icon ? <p className="ww-cardnote">archetype: {plainCode(icon)}</p> : <p className="ww-cardnote">archetype: none assigned</p>}
            {ward.areas.length > 0 ? (
              <ul className="ww-wardid__chips" aria-label="Areas">
                {ward.areas.map((a) => (
                  <li key={a}>
                    <Chip>{a}</Chip>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ww-cardnote">areas: none listed</p>
            )}
          </div>
        </PixelPanel>

        <PixelPanel as="section" title={`city level, ${scope}`} className="ww-wardnow">
          {s ? (
            <>
              <p className="ww-cardnote ww-wardnow__scope" data-testid="scope-line">
                {city.name}&apos;s own reading, not a value for this {kind.toLowerCase()}.
              </p>
              <div className="ww-wardnums">
                <UnitStat kind="temp" label="temperature" value={s.now.tempC} cityUnits={city.default_units} state={tempState} date={s.asOf} badge={stale ?? undefined} />
                {s.aq.usAqi ? (
                  <div>
                    <Stat
                      label="US AQI"
                      value={s.aq.usAqi.value}
                      state={aqState}
                      date={new Date(Date.parse(s.generatedAt) - s.aq.ageMin * 60_000).toISOString()}
                      badge={stale ?? undefined}
                    />
                    {usAqiLevel(s.aq.usAqi.band) ? <RiskBadge kind="aqi" level={usAqiLevel(s.aq.usAqi.band)!} /> : null}
                  </div>
                ) : (
                  <Stat label="US AQI" value={null} state="no live data" date={null} />
                )}
              </div>
              {/* the snapshot carries the temperature station distance (BUILD_STATUS QW4) and omits it when the temperature is modelled */}
              <p className="ww-cardnote" data-testid="temp-station-line">
                {view.tempStationKm !== null
                  ? `temperature: nearest station ${view.tempStationKm.toFixed(1)} km from city reference point`
                  : tempKind(s) === "modelled"
                    ? "temperature: a model value, no station used"
                    : "temperature: station distance not recorded"}
              </p>
              {s.aq.usAqi ? (
                <p className="ww-cardnote" data-testid="station-line">
                  {view.aqStationKm !== null
                    ? `air quality: nearest station ${view.aqStationKm.toFixed(1)} km from city reference point`
                    : s.aq.kind === "modelled"
                      ? "air quality: a model value, no station used"
                      : "air quality: station distance not recorded"}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <Stat label="temperature" value={null} state="no live data" date={null} />
              <p className="ww-cardnote" data-testid="scope-line">
                {city.name} has no reading right now, so this {kind.toLowerCase()} has none either.
              </p>
            </>
          )}
        </PixelPanel>
      </div>

      <CityDataBlock city={city} data={view.data} ward />

      <Button variant="ghost" href={`/${city.slug}`}>
        back to {city.name}
      </Button>
    </>
  );
}
