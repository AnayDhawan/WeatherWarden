import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { loadCities, loadCity, loadWards } from "@/lib/ww/config";
import { loadCityData } from "@/lib/ww/snapshots";
import Breadcrumb from "@/app/_ww/kit/Breadcrumb";
import CopySlot from "@/app/_ww/kit/CopySlot";
import SceneHero from "@/app/_ww/kit/SceneHero";
import CityDataBlock from "@/app/_ww/city/CityDataBlock";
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

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params;
  const city = loadCity(slug);
  if (!city) notFound();
  const wards = loadWards(city.slug);
  const data = await loadCityData(city.slug);

  // The city's drawn scene is the hero background, edge to edge; the name, country, local time and units sit on a scrim at its bottom left.
  // Then one calm column: four key numbers, forecast, sources and status (folded), wards.
  return (
    <>
      <SceneHero slug={city.slug} capVh={72}>
        <Breadcrumb items={[{ label: "home", href: "/" }, { label: "cities", href: "/cities" }, { label: city.name }]} />
        <header className="ww-cityhead" data-testid="city-head">
          <div>
            <h1>{city.name}</h1>
            <p className="ww-cityhead__meta">
              {city.country}, <LocalClock tz={city.timezone} />
            </p>
          </div>
          <div className="ww-cityhead__ctl">
            <UnitsControl cityUnits={city.default_units} />
          </div>
        </header>
      </SceneHero>
      <CityDataBlock city={city} data={data} />

      <h2>Wards</h2>
      {wards.length > 0 ? (
        <WardPicker city={city.slug} wards={wards.map((w) => ({ id: w.id, name: w.name, areas: w.areas }))} />
      ) : (
        <div data-testid="no-wards">
          <CopySlot id="city.no-wards" />
        </div>
      )}
    </>
  );
}
