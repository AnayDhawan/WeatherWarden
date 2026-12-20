import Link from "next/link";
import { citiesByWave, loadCities, type City } from "@/lib/ww/config";

function CityList({ cities }: { cities: City[] }) {
  return (
    <ul className="ww-grid ww-grid--cities" data-testid="city-list">
      {cities.map((c) => (
        <li key={c.slug}>
          <Link className="ww-card" href={`/${c.slug}`}>
            <strong>{c.name}</strong>
            <span className="ww-muted">{c.country}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The 16 cities from config, name and country, each linking to /[city].
 * Flat in plan order by default; grouped by wave on the full page.
 */
export default function CityPicker({ grouped = false }: { grouped?: boolean }) {
  if (!grouped) return <CityList cities={loadCities()} />;
  return (
    <>
      {citiesByWave().map(({ wave, cities }) => (
        <section key={wave} aria-labelledby={`wave-${wave}`}>
          <h2 id={`wave-${wave}`}>Wave {wave}</h2>
          <CityList cities={cities} />
        </section>
      ))}
    </>
  );
}
