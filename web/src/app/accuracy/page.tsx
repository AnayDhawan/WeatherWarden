import Link from "next/link";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import StateBadge from "../_ww/kit/StateBadge";
import { MIN_PAIRED_HOURS } from "@/lib/data/fusion/temp-uncertainty";
import { ACCURACY_REASONS, accuracyFor } from "@/lib/ww/accuracy";
import { loadCities } from "@/lib/ww/config";

export const metadata = {
  title: "Accuracy | WeatherWarden",
};

/**
 * How far each city's numbers can be trusted, one row per city, read from the accuracy files (web/generated/accuracy/<slug>.json).
 * A city with no file, or a file that publishes no score, reads unvalidated with the reason. Nothing here is a score.
 * TODO(phase-3): not built yet. The per city score tables wait for the archived forecasts and station data of the accuracy check (issue #60).
 */
export default function AccuracyPage() {
  const rows = loadCities()
    .map((c) => ({ city: c, accuracy: accuracyFor(c.slug) }))
    .sort((a, b) => a.city.name.localeCompare(b.city.name, "en"));
  return (
    <>
      <PageHeader title="Accuracy" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "accuracy" }]} />} />
      <div data-testid="accuracy-intro">
        <p>
          WeatherWarden checks its past forecasts against readings from weather stations, city by city, and publishes what it finds as data. A city shows scores only when at
          least {MIN_PAIRED_HOURS} paired hours of station readings stand behind them. A city without that is marked unvalidated, with the reason, and is never given a made up
          score.
        </p>
        <p>
          Every city below reads unvalidated. The <Link href="/methodology">methodology</Link> page describes the check.
        </p>
      </div>
      <ul className="ww-accuracy" data-testid="accuracy-list">
        {rows.map(({ city, accuracy }) => (
          <li key={city.slug} id={city.slug} className="ww-accuracy__item" data-testid="accuracy-row">
            <div className="ww-accuracy__head">
              <h2>
                <Link href={`/${city.slug}`}>{city.name}</Link>
              </h2>
              <StateBadge state={accuracy.state} />
            </div>
            <p>{ACCURACY_REASONS[accuracy.reason]}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
