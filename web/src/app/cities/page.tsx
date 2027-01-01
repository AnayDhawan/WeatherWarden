import { loadCities, loadWards } from "@/lib/ww/config";
import { tempKind } from "@/lib/ww/cityView";
import { cityDataForPage, hasDisplayData } from "@/lib/ww/cityAvailability";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import CityDirectory, { type CityItem } from "../_ww/picker/CityDirectory";
import FindMyWard from "../_ww/picker/FindMyWard";

export const metadata = {
  title: "Cities | WeatherWarden",
};

// Picks up the hourly snapshot.
export const revalidate = 3600;

export default async function CitiesPage() {
  const cities = loadCities();
  const items: CityItem[] = [];
  let replayed = false;
  for (const c of cities) {
    const d = await cityDataForPage(c.slug);
    if (d.replay) replayed = true;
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
      temp: d.status === "ok" && hasDisplayData(d) ? { c: d.snapshot.now.tempC, date: d.snapshot.asOf, state: tempKind(d.snapshot), recorded: d.replay } : null,
      reason: hasDisplayData(d) ? undefined : d.status === "no-live-data" && d.recordingMissing ? "not in the recorded set" : "no source has reported",
    });
  }
  return (
    <>
      <PageHeader
        title="Cities"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "cities" }]} />}
        chips={[`${cities.length} cities`, `${items.filter((i) => i.temp).length} with data`, ...(replayed ? ["recorded data, replayed"] : [])]}
        lede={
          <p data-testid="cities-lede">
            Every city has a pixel scene drawn in code and lit by its real time of day. Search by name or country, sort by local time, and open a city for its forecast, air
            quality and heat stress. Each temperature on a card shows its date and whether it was observed or modelled.
          </p>
        }
      />
      <FindMyWard cities={items.map(({ slug, name }) => ({ slug, name }))} />
      <CityDirectory cities={items} />
    </>
  );
}
