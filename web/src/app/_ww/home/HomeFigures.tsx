// Section one, directly under the hero: four figures from the city config and the source registry, no head and no date (they are counts, not readings).
// Each is a big number, its label and one plain line saying what it counts. A hairline stands between the columns.
import Reveal from "./Reveal";
import { homeFacts } from "./homeData";
import "./home.css";

export default function HomeFigures() {
  return (
    <section className="ww-home-section ww-hfigs" aria-label="WeatherWarden in numbers" data-testid="home-figures">
      <Reveal>
        <ul className="ww-hfigs__list" data-testid="home-facts">
          {homeFacts().map((f) => (
            <li key={f.label} className="ww-hfigs__item">
              <span className="ww-hfigs__label">{f.label}</span>
              <span className="ww-hfigs__num">{f.value}</span>
              <span className="ww-hfigs__note">{f.note}</span>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
