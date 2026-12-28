import AttributionLine from "../_ww/AttributionLine";
import Placeholder from "../_ww/Placeholder";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import { SOURCES } from "@/lib/data/registry/sources";

export const metadata = {
  title: "Sources | WeatherWarden",
};

const yesNo = (v: boolean | "unclear") => (v === "unclear" ? "unclear" : v ? "yes" : "no");

/** Attribution and licence for every data source, straight from the registry. Planned and blocked sources are listed so their absence is explained. */
export default function SourcesPage() {
  return (
    <>
      <PageHeader title="Sources" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "sources" }]} />} />
      <Placeholder />
      <ul className="ww-sources">
        {SOURCES.map((s) => (
          <li key={s.id} id={s.id} className="ww-sources__item">
            <h2>{s.name}</h2>
            <p>
              <AttributionLine text={s.attribution} />
            </p>
            <p>
              Licence: {s.license}. <a href={s.termsUrl}>Terms</a> (checked {s.checkedOn}).
              {s.status && s.status !== "active" ? ` Status: ${s.status}.` : ""}
            </p>
            <p>
              Commercial use: {yesNo(s.commercialUse)}. Redistribution: {yesNo(s.redistribution)}.
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
