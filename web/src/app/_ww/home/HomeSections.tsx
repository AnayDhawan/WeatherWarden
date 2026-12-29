// The home page sections under the hero, laid out like Zephium's lander: a big left-aligned head over a grid of mock-on-desk cards,
// a two column "facts" block with a moving picture, three equal cards, a head with three plates and four figures, link rows, and the FAQ (HomeFaq).
// The cities stack (CityStack) is the owner's own pick and stays as it was. The feature copy is real (homeFeatures.ts, owner request 2026-12-29);
// the other paragraphs (cities lede, FAQ answers) are still unwritten copy slots.
import Image from "next/image";
import Link from "next/link";
import Button from "../kit/Button";
import CopySlot from "../kit/CopySlot";
import PixelPanel from "../kit/PixelPanel";
import RiskBadge from "../kit/RiskBadge";
import StateBadge from "../kit/StateBadge";
import type { HonestState } from "../kit/states";
import { REPO_URL } from "@/lib/ww/site";
import CityStack from "./CityStack";
import Reveal from "./Reveal";
import StateWheel from "./StateWheel";
import { BEYOND, PLATES, STATUS_WORDS, type FeatureStatus } from "./homeFeatures";
import { cityCount, featuredCities, homeFacts } from "./homeData";
import "./home.css";

/** The small marker and word that say how far along a feature is. The word is always there; the marker is a filled, half filled or empty square. */
function Status({ status }: { status: FeatureStatus }) {
  return (
    <span className="ww-status" data-status={status} data-testid="feature-status">
      {STATUS_WORDS[status]}
    </span>
  );
}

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
      <Reveal className="ww-citysec__text">
        <h2 id="home-cities" className="ww-home-head">
          Cities
        </h2>
        <CopySlot id="home.cities-lede" className="ww-home-lede" />
        <Button variant="ghost" href="/cities" className="ww-citysec__more" data-testid="view-more-cities">
          view more cities
        </Button>
      </Reveal>
      <CityStack cities={cities} />
    </section>
  );
}

/** Three rows of the "provenance" mock: a value, its state, who measured it and when. Sample values, labelled as such. */
const PROVENANCE: { label: string; value: string; state: HonestState; note: string }[] = [
  { label: "temperature", value: "28 °C", state: "observed", note: "NEA stations via data.gov.sg, 2026-11-26 14:00 UTC" },
  { label: "air quality", value: "AQI 52", state: "modelled", note: "CAMS via Open-Meteo, 2026-11-26 14:00 UTC" },
  { label: "UV index", value: "no value", state: "no live data", note: "no source answered" },
];

/** Section two: a scene for every city. Head, then two cards (7 and 5 wide) and one wide card split in two. */
export function HomeFeatures() {
  return (
    <section className="ww-home-section" aria-labelledby="home-features" data-testid="home-features">
      <Reveal>
        <div className="ww-home-headrow">
          <h2 id="home-features" className="ww-home-head">
            A scene for every city. <span>A source for every number.</span>
          </h2>
          <p className="ww-home-lede">
            Weather, air quality and heat stress for {cityCount()} cities, shown the same way everywhere: a drawn scene, a clear verdict and the source behind every number.
          </p>
        </div>
      </Reveal>
      <div className="ww-fgrid">
        <Reveal className="ww-fgrid__7">
          <article className="ww-fcard" data-testid="feature-scenes">
            <div className="ww-fcard__desk" aria-hidden="true">
              <div className="ww-scenepair">
                <Image src="/city-art/singapore-day.png" alt="" width={320} height={180} unoptimized loading="lazy" />
                <Image src="/city-art/singapore-night.png" alt="" width={320} height={180} unoptimized loading="lazy" />
              </div>
            </div>
            <p className="ww-fcard__cap">
              <strong>Drawn in code.</strong> Each city has its own pixel picture, a day and a night version. Rain, snow and fog are being added, so the picture matches the sky outside.
              <Status status="live" />
            </p>
          </article>
        </Reveal>
        <Reveal className="ww-fgrid__5" delay={0.1}>
          <article className="ww-fcard" data-testid="feature-aqi">
            <div className="ww-fcard__desk" aria-hidden="true">
              <span className="ww-desk__tag">sample values</span>
              <div className="ww-scale">
                {([1, 2, 3, 4, 5, 6] as const).map((level) => (
                  <RiskBadge key={level} kind="aqi" level={level} />
                ))}
              </div>
            </div>
            <p className="ww-fcard__cap">
              <strong>One scale for the air.</strong> Air quality uses the same six steps in every city, and heat stress has its own badge. You read a city the same way wherever you are.
              <Status status="live" />
            </p>
          </article>
        </Reveal>
        <Reveal className="ww-fgrid__12" delay={0.05}>
          <article className="ww-fcard ww-fcard--split" data-testid="feature-source">
            <p className="ww-fcard__cap">
              <strong>A source and a date on every number.</strong> Each value shows who measured it and when. Modelled, stale, partial and unvalidated data say so on the number itself, and a recorded sample is always called a sample.
              <Status status="live" />
            </p>
            <div className="ww-fcard__desk" aria-hidden="true">
              <span className="ww-desk__tag">sample values</span>
              <PixelPanel flat title="singapore" className="ww-prov">
                <ul className="ww-prov__list">
                  {PROVENANCE.map((r) => (
                    <li key={r.label} className="ww-prov__row">
                      <span className="ww-prov__label">{r.label}</span>
                      <span className="ww-prov__value">{r.value}</span>
                      <StateBadge state={r.state} />
                      <span className="ww-prov__note">{r.note}</span>
                    </li>
                  ))}
                </ul>
              </PixelPanel>
            </div>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

/** Section three: two columns. The head and three hairline rows on the left, the seven honest states on a moving wheel on the right. */
export function HomeHonest() {
  const rows = [
    { name: "Seven honest states", line: "Observed, modelled, partial, stale, unvalidated, no live data and outside coverage. Each has its own badge and a word, so colour is never the only signal." },
    { name: "Credits stay visible", line: "Every data provider is credited in the footer and described on the sources page." },
    { name: "Open source", line: "The code is on GitHub under Apache 2.0, and the methodology page shows how each value is worked out." },
  ];
  return (
    <section className="ww-home-section ww-honest" aria-labelledby="home-honest" data-testid="home-honest">
      <Reveal className="ww-honest__text">
        <h2 id="home-honest" className="ww-home-head">
          Honest by default. <span>A value never looks surer than it is.</span>
        </h2>
        <p className="ww-home-lede">Weather data comes from many places and is often incomplete. WeatherWarden shows what it knows and how well it knows it.</p>
        <ol className="ww-hairrows">
          {rows.map((r, i) => (
            <li key={r.name} className="ww-hairrow">
              <span className="ww-hairrow__n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3>{r.name}</h3>
                <p>{r.line}</p>
              </div>
            </li>
          ))}
        </ol>
      </Reveal>
      <Reveal className="ww-honest__visual" delay={0.1}>
        <div aria-hidden="true">
          <StateWheel />
        </div>
        <p className="ww-honest__cap">
          <strong>Never colour alone.</strong> Each state is a pixel icon, a word and a border style.
        </p>
      </Reveal>
    </section>
  );
}

/** Section four: three equal cards, each a mock on a desk with one line below. */
export function HomeBeyond() {
  return (
    <section className="ww-home-section" aria-labelledby="home-beyond" data-testid="home-beyond">
      <Reveal>
        <div className="ww-home-headrow">
          <h2 id="home-beyond" className="ww-home-head">
            Beyond the website. <span>The same data, three more ways.</span>
          </h2>
          <p className="ww-home-lede">The numbers behind every page are open as an API, as a small widget and, in phase three, as a Mac app.</p>
        </div>
      </Reveal>
      <div className="ww-trio">
        <Reveal>
          <article className="ww-fcard" data-testid="beyond-api">
            <div className="ww-fcard__desk" aria-hidden="true">
              <span className="ww-desk__tag">sample values</span>
              <pre className="ww-code">
                <span className="ww-code__dim">GET /api/v1/city/singapore</span>
                {`
{
  "city": "singapore",
  "asOf": "2026-11-26T14:00:00Z",
  "now": {
    "tempC": 28,
    "temp": { "n": 9 }
  }
}`}
              </pre>
            </div>
            <p className="ww-fcard__cap">
              <strong>{BEYOND.api.lead}</strong> {BEYOND.api.text}
              <Status status="live" />
            </p>
          </article>
        </Reveal>
        <Reveal delay={0.1}>
          <article className="ww-fcard" data-testid="beyond-embed">
            <div className="ww-fcard__desk" aria-hidden="true">
              <span className="ww-desk__tag">sample values</span>
              <div className="ww-embed">
                <PixelPanel flat title="singapore" className="ww-embed__widget">
                  <p className="ww-embed__temp">28 °C</p>
                  <RiskBadge kind="aqi" level={1} value={52} />
                  <p className="ww-cardnote">2026-11-26 14:00 UTC</p>
                </PixelPanel>
                <pre className="ww-code ww-code--term">
                  <span className="ww-code__dim">$ curl weather-warden.vercel.app/singapore</span>
                  {`
28 C  observed
AQI 52  modelled
2026-11-26 14:00 UTC`}
                </pre>
              </div>
            </div>
            <p className="ww-fcard__cap">
              <strong>{BEYOND.embed.lead}</strong> {BEYOND.embed.text}
              <Status status="build" />
            </p>
          </article>
        </Reveal>
        <Reveal delay={0.2}>
          <article className="ww-fcard" data-testid="beyond-mac">
            <div className="ww-fcard__desk" aria-hidden="true">
              <span className="ww-desk__tag">sample values</span>
              <div className="ww-mac">
                <div className="ww-mac__bar" data-theme="night">
                  <span>WeatherWarden</span>
                  <span className="ww-mac__item">28 °C</span>
                </div>
                <PixelPanel flat title="favourites" className="ww-mac__pop">
                  <ul className="ww-mac__list">
                    <li>
                      <span>Singapore</span>
                      <span>28 °C</span>
                      <RiskBadge kind="aqi" level={1} />
                    </li>
                    <li>
                      <span>Mumbai</span>
                      <span>31 °C</span>
                      <RiskBadge kind="aqi" level={2} />
                    </li>
                    <li>
                      <span>Berlin</span>
                      <span>3 °C</span>
                      <RiskBadge kind="aqi" level={1} />
                    </li>
                  </ul>
                  <p className="ww-cardnote">2026-11-26 14:00 UTC</p>
                </PixelPanel>
              </div>
            </div>
            <p className="ww-fcard__cap">
              <strong>{BEYOND.mac.lead}</strong> {BEYOND.mac.text}
              <Status status="planned" />
            </p>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

/** Section five: a head with a paragraph beside it, three plates (live, in build, planned) listing every feature, then four figures. */
export function HomeRoadmap() {
  return (
    <section className="ww-home-section" aria-labelledby="home-roadmap" data-testid="home-roadmap">
      <Reveal>
        <div className="ww-home-headrow ww-home-headrow--split">
          <h2 id="home-roadmap" className="ww-home-head">
            From a website <span>to a Mac app.</span>
          </h2>
          <p className="ww-home-lede">
            The site you are using is phase one. Phase two adds depth: weather in the scenes, ward maps, published accuracy checks, optional accounts and more languages. Phase three is the Mac app. Every feature below is marked live, in build or planned.
          </p>
        </div>
      </Reveal>
      <div className="ww-plates">
        {PLATES.map((p, i) => (
          <Reveal key={p.status} delay={i * 0.1}>
            <article className="ww-plate" data-status={p.status} data-testid={`plate-${p.status}`}>
              <div className="ww-plate__top">
                <h3>{p.title}</h3>
                <Status status={p.status} />
              </div>
              <p className="ww-plate__lede">{p.lede}</p>
              <ul className="ww-plate__list">
                {p.items.map((f) => (
                  <li key={f.name}>
                    <strong>{f.name}.</strong> {f.text}
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal>
        <HomeFacts />
      </Reveal>
    </section>
  );
}

const OPEN_ROWS: { name: string; line: string; href: string; external?: boolean }[] = [
  { name: "Source code", line: "Apache 2.0, on GitHub.", href: REPO_URL, external: true },
  { name: "Report an issue", line: "A wrong number, a broken picture or an idea.", href: `${REPO_URL}/issues/new/choose`, external: true },
  { name: "API reference", line: "Every endpoint of the open API.", href: "/docs/api" },
  { name: "Data sources", line: "Every provider and how its data is used.", href: "/sources" },
];

function OpenRowBody({ name, line }: { name: string; line: string }) {
  return (
    <>
      <span className="ww-open__name">{name}</span>
      <span className="ww-open__line">{line}</span>
      <span className="ww-open__arrow" aria-hidden="true">
        &rarr;
      </span>
    </>
  );
}

/** Section six: a head on the left and four link rows on the right. */
export function HomeOpen() {
  return (
    <section className="ww-home-section ww-open" aria-labelledby="home-open" data-testid="home-open">
      <Reveal>
        <h2 id="home-open" className="ww-home-head">
          Built in the open. <span>Read it, run it, fix it.</span>
        </h2>
      </Reveal>
      <Reveal delay={0.1}>
        <ul className="ww-open__list">
          {OPEN_ROWS.map((r) => (
            <li key={r.name}>
              {r.external ? (
                <a className="ww-open__row" href={r.href} target="_blank" rel="noopener noreferrer">
                  <OpenRowBody name={r.name} line={r.line} />
                </a>
              ) : (
                <Link className="ww-open__row" href={r.href}>
                  <OpenRowBody name={r.name} line={r.line} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
