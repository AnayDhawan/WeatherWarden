// The two small views of one city: plain text for curl and a self-contained page for an iframe.
import { AQ_SCOPE } from "@/lib/aqi/scope";
import type { CitySnapshot } from "@/lib/data/types";
import { attributionOf } from "@/lib/api/v1";
import { SITE_NAME, SITE_URL } from "@/lib/ww/site";

function rows(s: CitySnapshot): Array<[string, string]> {
  const out: Array<[string, string]> = [["Temperature", `${s.now.tempC} C (${s.now.basis?.temp ?? "modelled"})`]];
  if (s.now.feelsC !== undefined) out.push(["Feels like", `${s.now.feelsC} C`]);
  if (s.now.rhPct !== undefined) out.push(["Humidity", `${s.now.rhPct} %`]);
  out.push(["Wind", `${s.now.windKmh} km/h`]);
  const aqi = s.aq.usAqi;
  if (aqi) out.push(["US AQI", `${aqi.value} ${aqi.band} (${s.aq.kind})`]);
  if (s.wbgt) out.push(["WBGT shade", `${s.wbgt.shadeC} C (${s.wbgt.kind})`]);
  return out;
}

function localTime(s: CitySnapshot): string {
  const at = new Intl.DateTimeFormat("en-CA", { timeZone: s.tz, dateStyle: "short", timeStyle: "short", hour12: false });
  return `${at.format(new Date(s.asOf))} ${s.tz}`;
}

// Terminals: accents are dropped and anything else that is not ASCII becomes "?".
function ascii(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\x20-\x7e\n]/g, "?");
}

export function textCard(s: CitySnapshot, name: string): string {
  const lines = [
    `${SITE_NAME}: ${name}`,
    `as of ${localTime(s)}`,
    "",
    ...rows(s).map(([label, value]) => `${label.padEnd(12)} ${value}`),
    "",
    ...(s.aq.usAqi ? [AQ_SCOPE] : []),
    ...attributionOf(s.provenance),
    `${SITE_URL}/${s.city}`,
    "",
  ];
  return ascii(lines.join("\n"));
}

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

function escape(text: string): string {
  return text.replace(/[&<>"]/g, (c) => ENTITIES[c]);
}

export function htmlCard(s: CitySnapshot, name: string, day: boolean): string {
  const [bg, fg, accent] = day ? ["#FAFAFA", "#111827", "#0EA5B3"] : ["#111827", "#FAFAFA", "#22C55E"];
  const list = rows(s).map(([label, value]) => `<dt>${escape(label)}</dt><dd>${escape(value)}</dd>`);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escape(name)}: ${SITE_NAME}</title>
<style>
@font-face { font-family: "JetBrains Mono"; src: url("/fonts/jetbrains-mono/JetBrainsMono-Regular.woff2") format("woff2"); font-display: swap; }
body { margin: 0; padding: 12px; background: ${bg}; color: ${fg}; font: 13px/1.4 "JetBrains Mono", monospace; }
h1 { margin: 0; font: inherit; font-size: 16px; }
a { color: ${accent}; }
dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 8px 0; }
dd { margin: 0; }
p { margin: 4px 0 0; font-size: 10px; }
</style>
</head>
<body>
<h1>${escape(name)}</h1>
<div>as of ${escape(localTime(s))}</div>
<dl>${list.join("")}</dl>
${s.aq.usAqi ? `<p>${escape(AQ_SCOPE)}</p>` : ""}
<a href="${SITE_URL}/${s.city}" target="_blank" rel="noopener">${SITE_NAME}</a>
<p>${attributionOf(s.provenance).map(escape).join("<br>")}</p>
</body>
</html>
`;
}
