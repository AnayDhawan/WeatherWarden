import AttributionLine from "../_ww/AttributionLine";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import Chip, { type ChipTone } from "../_ww/kit/Chip";
import PageHeader from "../_ww/kit/PageHeader";
import { SOURCES } from "@/lib/data/registry/sources";
import { FOOTER_DISCLAIMER } from "@/lib/ww/site";

export const metadata = {
  title: "Sources and credits | WeatherWarden",
};

const yesNo = (v: boolean | "unclear") => (v === "unclear" ? "unclear" : v ? "yes" : "no");
const tone = (v: boolean | "unclear"): ChipTone => (v === "unclear" ? "unclear" : v ? "yes" : "no");

/** The status chip says in words whether the source feeds the numbers; a source that is not used says why it is not. */
function statusChip(status: "active" | "planned" | "blocked" | undefined): { word: string; tone: ChipTone } {
  if (!status || status === "active") return { word: "in use", tone: "yes" };
  return { word: status === "blocked" ? "not in use, blocked by its terms" : "not in use", tone: "no" };
}

/**
 * Attribution and licence for every data source, straight from the registry. Sources that are not in use are listed so their absence is explained.
 * Each card opens with two chips, whether the source is in use and whether its licence allows commercial use, so the restrictions are not buried in a line of small text.
 * TODO(phase-3): not built yet. The Met Office adapter (registry status "planned") has no fixture; BoM (status "blocked") never gets one.
 */
export default function SourcesPage() {
  return (
    <>
      <PageHeader title="Sources and credits" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "sources" }]} />} />
      <div data-testid="sources-intro">
        <p>
          Every number on WeatherWarden comes from one of the sources below, with its credit, its licence and a link to its terms. Station readings come from national
          agencies and open networks. Forecasts and air quality model values come from open third party models.
        </p>
        <p>
          Licences differ, so each entry says whether the source allows commercial use and redistribution. WeatherWarden is non commercial. Where a licence is unclear, for
          example METAR reports outside the United States, only the combined number is shown, never the raw report. The credits are also in every API answer, and each city
          page names the sources behind its numbers.
        </p>
      </div>
      <aside className="ww-sources__notes" aria-labelledby="sources-notes-head" data-testid="sources-notes">
        <h2 id="sources-notes-head">About the data</h2>
        <p>{FOOTER_DISCLAIMER}</p>
      </aside>
      <ul className="ww-sources">
        {SOURCES.map((s) => {
          const status = statusChip(s.status);
          return (
            <li key={s.id} id={s.id} className="ww-sources__item">
              <div className="ww-sources__head">
                <h2>{s.name}</h2>
                <ul className="ww-sources__chips" aria-label="Status and licence">
                  <li>
                    <Chip tone={status.tone}>{status.word}</Chip>
                  </li>
                  <li>
                    <Chip tone={tone(s.commercialUse)}>commercial use: {yesNo(s.commercialUse)}</Chip>
                  </li>
                </ul>
              </div>
              <p className="ww-sources__credit">
                <AttributionLine text={s.attribution} />
              </p>
              <p>Licence: {s.license}.</p>
              <p>Redistribution: {yesNo(s.redistribution)}.</p>
              <p className="ww-sources__terms">
                <a href={s.termsUrl}>Terms</a> (checked {s.checkedOn}).
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
