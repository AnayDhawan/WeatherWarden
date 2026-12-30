// Section four: Zephium's FAQ. Head on the left (0.8fr), six closed rows on the right (1.2fr). Native details and summary: keyboard and screen reader
// support come from the browser, there is no script, and the rows are in one group so opening one closes the other (where the browser supports `name`).
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import { FAQ_TOPICS } from "./faqTopics";
import "./home.css";

export default function HomeFaq() {
  return (
    <section className="ww-home-section ww-hfaq" aria-labelledby="home-faq" data-testid="home-faq">
      <Reveal>
        <SectionHead id="home-faq" first="Frequently Asked" second="Questions." />
      </Reveal>
      <Reveal delay={0.1}>
        <ul className="ww-hfaq__list">
          {FAQ_TOPICS.map((t) => (
            <li key={t.id} className="ww-hfaq__item">
              <details name="home-faq">
                <summary>
                  <span>{t.q}</span>
                  <span className="ww-hfaq__icon" aria-hidden="true" />
                </summary>
                <p>{t.a}</p>
              </details>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
