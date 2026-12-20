import Placeholder from "../_ww/Placeholder";
import { SOURCES } from "@/lib/data/registry/sources";

export const metadata = {
  title: "Sources | WeatherWarden",
};

/** Attribution and licence for every data source, straight from the registry. Blocked sources are listed so their absence is explained. */
export default function SourcesPage() {
  return (
    <>
      <h1>Sources</h1>
      <Placeholder />
      <p>
        <a href="https://open-meteo.com/">Weather data by Open-Meteo.com</a>
      </p>
      <ul>
        {SOURCES.map((s) => (
          <li key={s.id} id={s.id}>
            <h2>{s.name}</h2>
            <p>{s.attribution}</p>
            <p>
              Licence: {s.license}. <a href={s.termsUrl}>Terms</a> (checked {s.checkedOn}).
              {s.status && s.status !== "active" ? ` Status: ${s.status}.` : ""}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
