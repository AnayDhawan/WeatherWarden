/** A source's credit line. A trailing "(https://...)" turns the whole line into a link to that address, as Open-Meteo's terms ask. */
export default function AttributionLine({ text }: { text: string }) {
  const m = /^(.*\S)\s+\((https?:\/\/[^)\s]+)\)$/.exec(text);
  return m ? <a href={m[2]}>{m[1]}</a> : <>{text}</>;
}
