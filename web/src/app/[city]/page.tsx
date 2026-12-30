import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadCities, loadCity, loadWards } from "@/lib/ww/config";
import { loadCityData } from "@/lib/ww/snapshots";
import Breadcrumb from "@/app/_ww/kit/Breadcrumb";
import SceneHero from "@/app/_ww/kit/SceneHero";
import CityDataBlock from "@/app/_ww/city/CityDataBlock";
import DataDateLine from "@/app/_ww/city/DataDateLine";
import LocalClock from "@/app/_ww/city/LocalClock";
import UnitsControl from "@/app/_ww/city/UnitsControl";
import WardPicker from "@/app/_ww/picker/WardPicker";

export const dynamicParams = false;

export function generateStaticParams() {
  return loadCities().map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city } = await params;
  const found = loadCity(city);
  return { title: found ? `${found.name} | WeatherWarden` : "WeatherWarden" };
}

// Picks up the hourly snapshot.
export const revalidate = 3600;

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params;
  const city = loadCity(slug);
  if (!city) notFound();
  const wards = loadWards(city.slug);
  const data = await loadCityData(city.slug);

  // The page header is two columns on a desktop: the title block on the left (breadcrumb, name, country and local time now, the units toggle, the one-line
  // provenance chip) and the whole drawn scene on the right, 60 percent of the section, uncropped, level with the title. On a phone they stack, title first.
  // Under it: one calm column of four key numbers, forecast, sources and status, wards. data-ww-hero marks the art for the page scrollbar.
  return (
    <>
      <div className="ww-cityhero" data-ww-hero data-testid="city-hero">
        <header className="ww-cityhead" data-testid="city-head">
          <Breadcrumb items={[{ label: "home", href: "/" }, { label: "cities", href: "/cities" }, { label: city.name }]} />
          <h1>{city.name}</h1>
          <div className="ww-cityhead__row">
            <p className="ww-cityhead__meta">
              {city.country}, <LocalClock tz={city.timezone} />
            </p>
            <UnitsControl cityUnits={city.default_units} />
          </div>
          <DataDateLine data={data} />
        </header>
        <div className="ww-cityhero__scene">
          <SceneHero slug={city.slug} whole />
        </div>
      </div>
      <CityDataBlock city={city} data={data} dateLine={false} />

      <h2>Wards</h2>
      {wards.length > 0 ? (
        <WardPicker city={city.slug} wards={wards.map((w) => ({ id: w.id, name: w.name, areas: w.areas }))} />
      ) : (
        <div data-testid="no-wards">
          <p>
            No official ward unit is set for {city.name}, so every number on this page is for the whole city.
          </p>
        </div>
      )}
    </>
  );
}
