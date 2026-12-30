// Section one, directly under the hero: four figures from the city config and the source registry, no head. Zephium's "native" figures: a big number, a small label
// and a hairline above each. The date under them is the day the counts were made (see COUNTED_ON).
import Reveal from "./Reveal";
import { COUNTED_ON, homeFacts } from "./homeData";
import "./home.css";

export default function HomeFigures() {
  return (
    <section className="ww-home-section ww-hfigs" aria-label="WeatherWarden in numbers" data-testid="home-figures">
      <Reveal>
        <ul className="ww-hfigs__list" data-testid="home-facts">
          {homeFacts().map((f) => (
            <li key={f.label} className="ww-hfigs__item">
              <span className="ww-hfigs__num">{f.value}</span>
              <span className="ww-hfigs__label">{f.label}</span>
            </li>
          ))}
        </ul>
        <p className="ww-hfigs__date">
          as of <time dateTime={COUNTED_ON}>{COUNTED_ON}</time>
        </p>
      </Reveal>
    </section>
  );
}
