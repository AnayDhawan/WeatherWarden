// Section two, right after the figures: the head on the left, the city stack (the owner's pick, unchanged) on the right. Nothing else.
import Button from "../kit/Button";
import CityStack from "./CityStack";
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import { cityCount, featuredCities } from "./homeData";
import "./home.css";

export default function HomeCities() {
  const cities = featuredCities().map((c) => ({ slug: c.slug, name: c.name, country: c.country }));
  return (
    <section id="cities" className="ww-home-section ww-citysec" aria-labelledby="home-cities" data-ground="b" data-testid="home-cities">
      <Reveal className="ww-citysec__text">
        <SectionHead id="home-cities" first={`${cityCount()} cities.`} second="Each one drawn." lede="Each opens to weather, air quality and heat stress.">
          <Button variant="ghost" href="/cities" className="ww-citysec__more" data-testid="view-more-cities">
            view more cities
          </Button>
        </SectionHead>
      </Reveal>
      <CityStack cities={cities} />
    </section>
  );
}
