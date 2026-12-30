import { getSource } from "@/lib/data/registry/sources";
import type { CitySnapshot, Provenance } from "@/lib/data/types";
import { failedSources } from "@/lib/ww/cityView";
import { plainCode, plainMethod, plainNote } from "@/lib/ww/labels";
import { formatAge, formatDataDate } from "../kit/states";

function status(p: Provenance): "used" | "skipped" | "failed" {
  if (p.ok) return "used";
  return failedSources([p]).length ? "failed" : "skipped";
}

/** A method in plain words, with its id kept as the hover title. */
function Method({ id }: { id: string }) {
  return <span title={id}>{plainMethod(id)}</span>;
}

/** Every source that was tried, with its role, fetch time, licence and note; then the method behind each number. */
export default function ProvenanceList({ provenance, snapshot }: { provenance: Provenance[]; snapshot?: CitySnapshot; clock?: string }) {
  return (
    <>
      <h3 className="ww-prov__head">sources</h3>
      <ul className="ww-prov" data-testid="provenance-list">
        {provenance.map((p) => {
          const st = status(p);
          return (
            <li key={p.id} data-status={st}>
              <p className="ww-prov__name">
                {getSource(p.id).name} <span className="ww-chip">{st}</span>
              </p>
              <p className="ww-prov__meta">
                {plainCode(p.role)}, fetched <time dateTime={p.fetchedAt}>{formatDataDate(p.fetchedAt)}</time>
              </p>
              <p className="ww-prov__meta">
                licence {p.license}. {p.attribution}
              </p>
              {p.note ? <p className="ww-prov__meta">note: {plainNote(p.note)}</p> : null}
            </li>
          );
        })}
      </ul>
      {snapshot ? (
        <>
          <h3 className="ww-prov__head">method</h3>
          <dl className="ww-dl ww-prov__methods" data-testid="provenance-methods">
            <dt>temperature now</dt>
            <dd>
              <Method id={snapshot.now.temp.method} />, {snapshot.now.temp.method.startsWith("obs-") ? "observed" : "modelled"}, {snapshot.now.temp.n} source
              {snapshot.now.temp.n === 1 ? "" : "s"}, spread {snapshot.now.temp.spreadC} °C, newest {formatAge(snapshot.now.temp.ageMin)} old
              {snapshot.now.temp.flags.length ? ` (${snapshot.now.temp.flags.map(plainCode).join(", ")})` : ""}
            </dd>
            <dt>temperature station distance</dt>
            <dd data-testid="temp-station-distance">
              {snapshot.now.temp.nearestStationKm !== undefined ? `${snapshot.now.temp.nearestStationKm.toFixed(1)} km from the city centre` : "none, the temperature is a model value"}
            </dd>
            <dt>air quality</dt>
            <dd>
              {snapshot.aq.kind}
              {snapshot.aq.usAqi ? (
                <>
                  , <Method id={snapshot.aq.usAqi.method} />
                </>
              ) : null}
              {snapshot.aq.local ? (
                <>
                  , <Method id={snapshot.aq.local.method} />
                </>
              ) : null}
              , {snapshot.aq.stationsUsed} station{snapshot.aq.stationsUsed === 1 ? "" : "s"}
              {snapshot.aq.nearestStationKm !== undefined ? `, nearest ${snapshot.aq.nearestStationKm.toFixed(1)} km` : ""}
            </dd>
            <dt>heat</dt>
            <dd>
              {snapshot.wbgt ? (
                <>
                  <Method id={snapshot.wbgt.method} />, {snapshot.wbgt.kind}, band {snapshot.wbgt.band}
                </>
              ) : (
                "no estimate"
              )}
            </dd>
            <dt>forecast</dt>
            <dd>modelled, issued {formatDataDate(snapshot.generatedAt)}</dd>
            <dt>data date</dt>
            <dd>{formatDataDate(snapshot.asOf)}</dd>
          </dl>
        </>
      ) : null}
    </>
  );
}
