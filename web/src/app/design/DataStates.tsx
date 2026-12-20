import { loadCity } from "@/lib/ww/config";
import { loadCityData, replayService, type CityData } from "@/lib/ww/snapshots";
import CityDataBlock from "../_ww/city/CityDataBlock";

const down = () => (async () => new Response("down", { status: 503 })) as typeof fetch;
const aqDown = (f: typeof fetch) => (async (u: RequestInfo | URL, i?: RequestInit) => (String(u).includes("air-quality-api") ? new Response("down", { status: 503 }) : f(u, i))) as typeof fetch;

function later(d: CityData, min: number): CityData {
  return d.status === "ok" ? { ...d, clock: new Date(Date.parse(d.snapshot.generatedAt) + min * 60_000).toISOString() } : d;
}

/** The city data block in every honest state, built from the recorded Berlin replay. Each drill breaks something real; no number is typed in. */
export default async function DataStates() {
  const berlin = loadCity("berlin")!;
  const ok = await loadCityData("berlin", replayService());
  const drills: Array<{ id: string; title: string; data: CityData }> = [
    { id: "fresh", title: "fresh: the recording at its own clock", data: ok },
    { id: "stale", title: "stale: the same snapshot 30 min later", data: later(ok, 30) },
    { id: "partial", title: "partial: air quality source down", data: await loadCityData("berlin", replayService(aqDown)) },
    { id: "no-live-data", title: "no live data: 61 min later, past the stale limit", data: later(ok, 61) },
    { id: "all-down", title: "all sources down", data: await loadCityData("berlin", replayService(down)) },
  ];
  return (
    <>
      <h2>Data states</h2>
      {drills.map((d) => (
        <section key={d.id} aria-labelledby={`drill-${d.id}`} data-testid={`drill-${d.id}`}>
          <h3 id={`drill-${d.id}`}>{d.title}</h3>
          <CityDataBlock city={berlin} data={d.data} plain />
        </section>
      ))}
    </>
  );
}
