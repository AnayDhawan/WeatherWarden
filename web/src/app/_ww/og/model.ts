/**
 * What a share card says, worked out from the same data the city page reads. Pure: no numbers are typed here, every one comes from the
 * snapshot, and every card carries its data date. A city with no usable data gets a card that says so instead of a number.
 */
import { getSource } from "@/lib/data/registry/sources";
import { resolveUnits, showTemp } from "@/lib/settings/units";
import { freshness, TEMP_WORDS, tempKind, tempStep, usAqiLevel, type TempStep } from "@/lib/ww/cityView";
import type { City } from "@/lib/ww/config";
import type { CityData } from "@/lib/ww/snapshots";
import { formatDataDate } from "../kit/states";

export type CardStat = {
  /** What is measured, with how we know it: "Temperature, observed". */
  label: string;
  /** The number as shown, with its unit: "29 °C". */
  value: string;
  /** The word beside it: "warm", "Moderate". */
  word: string;
  /** Which scale colours it: temperature step or risk level (1 to 6). null means no colour. */
  scale: { kind: "temp" | "risk"; step: number } | null;
};

export type ShareCardModel = {
  name: string;
  country: string;
  /** Two stats when the city has data, none when it has not. */
  stats: CardStat[];
  /** One line for the data date: "Data date 2026-11-26 14:15 UTC" or "Recorded ... and replayed". Null when the card shows no number. */
  dateLine: string | null;
  /** The ISO time the data describes, for the scene's sun. Null without data. */
  asOf: string | null;
  /** "Sources: A, B and 2 more", or the honest no-data sentence. */
  provenanceLine: string;
  /** Alt text for the image. */
  alt: string;
};

/** "Open-Meteo forecast (multi-model)" to "Open-Meteo forecast", "NWS api.weather.gov station observations" to "NWS api.weather.gov". */
export function shortSourceName(name: string): string {
  return name.split(" (")[0].split(" via ")[0].replace(/ station observations$/, "").trim();
}

/** A source list that fits one line: up to three names, then a count. */
export function sourceSummary(names: string[], max = 3): string {
  const unique = [...new Set(names)];
  if (unique.length === 0) return "";
  if (unique.length <= max) return unique.join(", ");
  return `${unique.slice(0, max).join(", ")} and ${unique.length - max} more`;
}

/** A ward card: the ward's name on top, and the city's numbers labelled as city level, because a ward has none of its own. */
export type WardSubject = { title: string; kind: string };

export function shareModel(city: City, data: CityData, ward?: WardSubject): ShareCardModel {
  const base = ward ? { name: ward.title, country: `${ward.kind} in ${city.name}` } : { name: city.name, country: city.country };
  const scope = ward ? "City level " : "";
  const subject = ward ? `${ward.title}, ${city.name}` : city.name;
  const none = (): ShareCardModel => ({
    ...base,
    stats: [],
    dateLine: null,
    asOf: null,
    provenanceLine: "A number shows only with its source and date.",
    alt: `WeatherWarden, ${subject}: no live data right now`,
  });
  if (data.status !== "ok") return none();
  const s = data.snapshot;
  if (freshness(s, data.clock).state === "no-live-data") return none();

  const system = resolveUnits("city", city.default_units);
  const temp = showTemp(s.now.tempC, system);
  const step: TempStep = tempStep(s.now.tempC);
  const stats: CardStat[] = [
    {
      label: `${scope}${ward ? "temperature" : "Temperature"}, ${tempKind(s)}`,
      value: `${temp.value} ${temp.unit}`,
      word: TEMP_WORDS[step],
      scale: { kind: "temp", step },
    },
  ];
  const aqi = s.aq.usAqi;
  if (aqi && s.aq.kind !== "none") {
    const level = usAqiLevel(aqi.band);
    stats.push({
      label: `${scope}${ward ? "air quality" : "Air quality"}, ${s.aq.kind}`,
      value: `AQI ${aqi.value}`,
      word: aqi.band,
      scale: level ? { kind: "risk", step: level } : null,
    });
  }

  const used = s.provenance.filter((p) => p.ok).map((p) => shortSourceName(getSource(p.id).name));
  const dateLine = data.replay
    ? `Recorded ${formatDataDate(s.generatedAt)} and replayed`
    : `Data date ${formatDataDate(s.asOf)}`;
  const summary = sourceSummary(used);
  return {
    ...base,
    stats,
    dateLine,
    asOf: s.asOf,
    provenanceLine: summary ? `Sources: ${summary}` : "No source answered.",
    alt: `WeatherWarden, ${subject}: ${stats.map((x) => `${x.label} ${x.value}, ${x.word}`).join("; ")}. ${dateLine}.`,
  };
}
