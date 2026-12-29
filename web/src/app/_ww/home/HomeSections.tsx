// The home page sections under the hero: numbers, cities, features. (The FAQ is its own client component, HomeFaq.)
// Every paragraph is an unwritten copy slot; headings, names and labels are real.
import Image from "next/image";
import Button from "../kit/Button";
import CopySlot from "../kit/CopySlot";
import PixelIcon from "../kit/PixelIcon";
import RiskBadge from "../kit/RiskBadge";
import { WARD_ICON_NAMES, type WeatherIconName } from "../kit/iconNames";
import CityStack from "./CityStack";
import { featuredCities, homeFacts } from "./homeData";
import "./home.css";

/** Four counts from config and the registry, big number over a small label. */
export function HomeFacts() {
  return (
    <ul className="ww-facts" aria-label="WeatherWarden in numbers" data-testid="home-facts">
      {homeFacts().map((f) => (
        <li key={f.label} className="ww-facts__item">
          <span className="ww-facts__num">{f.value}</span>
          <span className="ww-facts__label">{f.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** Five cities as a stack of pictures, and a link to all of them. */
export function HomeCities() {
  const cities = featuredCities().map((c) => ({ slug: c.slug, name: c.name, country: c.country }));
  return (
    <section id="cities" className="ww-home-section ww-citysec" aria-labelledby="home-cities">
      <div className="ww-citysec__text">
        <h2 id="home-cities">Cities</h2>
        <CopySlot id="home.cities-lede" />
        <Button variant="ghost" href="/cities" className="ww-citysec__more" data-testid="view-more-cities">
          view more cities
        </Button>
      </div>
      <CityStack cities={cities} />
    </section>
  );
}

const CONDITIONS: WeatherIconName[] = ["clear-day", "partly-cloudy-day", "rain", "thunderstorm", "snow", "fog", "wind", "haze"];

/** Four tiles, two wide and two narrow, each with a small picture from the brand kit above a title and one line. */
export function HomeFeatures() {
  return (
    <section className="ww-home-section" aria-labelledby="home-features">
      <div className="ww-sechead">
        <h2 id="home-features">Features</h2>
        <CopySlot id="home.features-lede" />
      </div>
      <div className="ww-feat">
        <article className="ww-feat__tile ww-feat__tile--wide" data-testid="feature-scenes">
          <div className="ww-feat__pic ww-feat__pic--split" aria-hidden="true">
            <Image src="/city-art/singapore-day.png" alt="" width={320} height={180} unoptimized loading="lazy" />
            <Image src="/city-art/singapore-night.png" alt="" width={320} height={180} unoptimized loading="lazy" />
          </div>
          <h3>Drawn scenes</h3>
          <CopySlot id="home.feature-scenes" />
        </article>
        <article className="ww-feat__tile" data-testid="feature-aqi">
          <div className="ww-feat__pic ww-feat__pic--badges">
            {([1, 2, 3, 4, 5, 6] as const).map((level) => (
              <RiskBadge key={level} kind="aqi" level={level} />
            ))}
          </div>
          <h3>Air quality</h3>
          <CopySlot id="home.feature-aqi" />
        </article>
        <article className="ww-feat__tile" data-testid="feature-wards">
          <div className="ww-feat__pic ww-feat__pic--icons" aria-hidden="true">
            {WARD_ICON_NAMES.map((name) => (
              <PixelIcon key={name} set="ward" name={name} scale={3} />
            ))}
          </div>
          <h3>Every ward</h3>
          <CopySlot id="home.feature-wards" />
        </article>
        <article className="ww-feat__tile ww-feat__tile--wide" data-testid="feature-conditions">
          <div className="ww-feat__pic ww-feat__pic--icons" aria-hidden="true">
            {CONDITIONS.map((name) => (
              <PixelIcon key={name} set="weather" name={name} scale={3} />
            ))}
          </div>
          <h3>Live conditions</h3>
          <CopySlot id="home.feature-conditions" />
        </article>
      </div>
    </section>
  );
}
