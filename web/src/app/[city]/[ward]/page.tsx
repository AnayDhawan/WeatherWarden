import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { tempKind, usAqiLevel } from "@/lib/ww/cityView";
import { loadCities, loadCity, loadWard, loadWards } from "@/lib/ww/config";
import { plainCode } from "@/lib/ww/labels";
import { loadCityData } from "@/lib/ww/snapshots";
import Breadcrumb from "@/app/_ww/kit/Breadcrumb";
import Button from "@/app/_ww/kit/Button";
import Chip from "@/app/_ww/kit/Chip";
import PixelIcon from "@/app/_ww/kit/PixelIcon";
import PixelPanel from "@/app/_ww/kit/PixelPanel";
import RiskBadge from "@/app/_ww/kit/RiskBadge";
import Stat from "@/app/_ww/kit/Stat";
import { WARD_ICON_NAMES, type WardIconName } from "@/app/_ww/kit/iconNames";
import CityDataBlock from "@/app/_ww/city/CityDataBlock";
import UnitStat from "@/app/_ww/city/UnitStat";
import WardBanner from "@/app/_ww/ward/WardBanner";
import { wardView } from "@/app/_ww/ward/wardFixture";
import "@/app/_ww/ward/ward.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return loadCities().flatMap((c) => loadWards(c.slug).map((w) => ({ city: c.slug, ward: w.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string; ward: string }> }): Promise<Metadata> {
  const { city, ward } = await params;
  const found = loadWard(city, ward);
  return { title: found ? `Ward ${found.name}, ${loadCity(city)?.name} | WeatherWarden` : "WeatherWarden" };
}


// Picks up the hourly snapshot.
export const revalidate = 3600;

export default async function WardPage({ params }: { params: Promise<{ city: string; ward: string }> }) {
  const { city: citySlug, ward: wardId } = await params;
  const city = loadCity(citySlug);
  const ward = loadWard(citySlug, wardId);
  if (!city || !ward) notFound();
  const view = wardView(ward.id, city.slug, await loadCityData(city.slug));
  const s = view.data.status === "ok" ? view.data.snapshot : null;
  const icon = WARD_ICON_NAMES.includes(ward.archetype as WardIconName) ? (ward.archetype as WardIconName) : null;

  return (
    <>
      <WardBanner city={city}>
        <Breadcrumb items={[{ label: "home", href: "/" }, { label: city.name, href: `/${city.slug}` }, { label: `ward ${ward.name}` }]} />
        <h1>Ward {ward.name}</h1>
        <p className="ww-muted">{city.name}</p>
      </WardBanner>

      <PixelPanel as="section" title="modelled, not measured on your street" className="ww-honesty">
        <p data-testid="honesty-line">
          Nothing on this page is measured. Neighbourhood values are modelled from satellite and forecast data, not measured on your street.
        </p>
      </PixelPanel>

      <div className="ww-wardcols">
        <PixelPanel as="section" title="ward">
          <div className="ww-wardid" data-testid="ward-archetype">
            {icon ? <PixelIcon set="ward" name={icon} scale={6} /> : null}
            <h2 className="ww-wardid__name">{ward.name}</h2>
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

        <PixelPanel as="section" title="now, city level">
          {s ? (
            <>
              <div className="ww-wardnums">
                <UnitStat kind="temp" label="temperature" value={s.now.tempC} cityUnits={city.default_units} state={tempKind(s)} date={s.asOf} />
                {s.aq.usAqi ? (
                  <div>
                    <Stat label="US AQI" value={s.aq.usAqi.value} state={s.aq.kind === "none" ? "no live data" : s.aq.kind} date={new Date(Date.parse(s.generatedAt) - s.aq.ageMin * 60_000).toISOString()} />
                    {usAqiLevel(s.aq.usAqi.band) ? <RiskBadge kind="aqi" level={usAqiLevel(s.aq.usAqi.band)!} /> : null}
                  </div>
                ) : (
                  <Stat label="US AQI" value={null} state="no live data" date={null} />
                )}
              </div>
              <p className="ww-cardnote" data-testid="station-line">
                city level{view.aqStationKm !== null ? `, nearest air quality station ${view.aqStationKm.toFixed(1)} km` : ""}
              </p>
              {/* the snapshot carries the temperature station distance (BUILD_STATUS QW4) and omits it when the temperature is modelled */}
              {view.tempStationKm === null ? (
                <p className="ww-cardnote" data-testid="temp-station-line">
                  temperature: a model value, no station used
                </p>
              ) : (
                <p className="ww-cardnote" data-testid="temp-station-line">
                  nearest temperature station {view.tempStationKm.toFixed(1)} km
                </p>
              )}
            </>
          ) : (
            <Stat label="temperature" value={null} state="no live data" date={null} />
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
