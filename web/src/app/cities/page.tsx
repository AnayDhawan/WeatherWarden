import { loadCities, loadWards } from "@/lib/ww/config";
import { tempKind } from "@/lib/ww/cityView";
import { loadCityData } from "@/lib/ww/snapshots";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import CopySlot from "../_ww/kit/CopySlot";
import PageHeader from "../_ww/kit/PageHeader";
import CityDirectory, { type CityItem } from "../_ww/picker/CityDirectory";

export const metadata = {
  title: "Cities | WeatherWarden",
};

// Picks up the hourly snapshot.
export const revalidate = 3600;

export default async function CitiesPage() {
  const cities = loadCities();
  const items: CityItem[] = [];
  for (const c of cities) {
    const d = await loadCityData(c.slug);
    const wards = loadWards(c.slug).length;
    const unit = c.ward_unit;
    items.push({
      slug: c.slug,
      name: c.name,
      country: c.country,
      areas: wards > 0 && unit !== "TODO" ? `${wards} ${unit}${wards === 1 ? "" : "s"}` : null,
      tz: c.timezone,
      lat: c.geo.lat,
      lon: c.geo.lon,
      units: c.default_units,
      temp: d.status === "ok" ? { c: d.snapshot.now.tempC, date: d.snapshot.asOf, state: tempKind(d.snapshot) } : null,
    });
  }
  return (
    <>
      <PageHeader
        title="Cities"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "cities" }]} />}
        chips={[`${cities.length} cities`, "sample data"]}
        lede={<CopySlot id="cities.lede" />}
      />
      <CityDirectory cities={items} />
    </>
  );
}
