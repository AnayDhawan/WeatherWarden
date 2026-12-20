// Climate normals for season calendars: node scripts/scenes/climate.ts [slug ...]. Pulls 1991-2020 daily mean temperature and precipitation from the
// Open-Meteo archive API (ERA5, keyless) and writes docs/climate/<slug>.json. Season boundaries stay [PROPOSED] until checked against the national met service.
// Attribution: "Weather data by Open-Meteo.com" (CC BY 4.0); ERA5 is Copernicus Climate Change Service data.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib.ts";

const ENDPOINT = "https://archive-api.open-meteo.com/v1/archive";
const START = "1991-01-01";
const END = "2020-12-31";

type Geo = { slug: string; lat: number; lon: number; tz: string };

function readCity(slug: string): Geo {
  const txt = fs.readFileSync(path.join(ROOT, "config", "cities", `${slug}.yaml`), "utf8");
  const num = (k: string) => {
    const m = new RegExp(`^\\s+${k}:\\s*(-?[0-9.]+)`, "m").exec(txt);
    if (!m) throw new Error(`${slug}: ${k} missing in config/cities/${slug}.yaml`);
    return Number(m[1]);
  };
  const tz = /^timezone:\s*(\S+)/m.exec(txt)?.[1];
  if (!tz) throw new Error(`${slug}: timezone missing`);
  return { slug, lat: num("lat"), lon: num("lon"), tz };
}

async function getJson(url: string): Promise<any> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await fetch(url, { headers: { "User-Agent": "weatherwarden-dev (climate normals for scene calendars)" } });
    if (r.ok) return r.json();
    if (r.status === 429 || r.status >= 500) {
      await new Promise((res) => setTimeout(res, 15_000 * (attempt + 1)));
      continue;
    }
    throw new Error(`${r.status} ${await r.text()}`);
  }
  throw new Error("archive API kept refusing");
}

export async function normals(g: Geo) {
  const url = `${ENDPOINT}?latitude=${g.lat}&longitude=${g.lon}&start_date=${START}&end_date=${END}&daily=temperature_2m_mean,precipitation_sum&timezone=${encodeURIComponent(g.tz)}`;
  const j = await getJson(url);
  const days: string[] = j.daily.time;
  const t: Array<number | null> = j.daily.temperature_2m_mean;
  const p: Array<number | null> = j.daily.precipitation_sum;
  const sumT = new Array(12).fill(0);
  const nT = new Array(12).fill(0);
  const sumP = new Array(12).fill(0);
  const nP = new Array(12).fill(0);
  const years = new Set<string>();
  days.forEach((d, i) => {
    const m = Number(d.slice(5, 7)) - 1;
    years.add(d.slice(0, 4));
    if (t[i] !== null) (sumT[m] += t[i]!, nT[m]++);
    if (p[i] !== null) (sumP[m] += p[i]!, nP[m]++);
  });
  const monthly = sumT.map((_, m) => ({
    month: m + 1,
    tMeanC: Math.round((sumT[m] / nT[m]) * 10) / 10,
    // mean monthly total = mean daily * 30.4375 days
    precipMm: Math.round((sumP[m] / nP[m]) * 30.4375),
  }));
  return {
    slug: g.slug,
    source: "Open-Meteo archive API (ERA5 reanalysis), weather data by Open-Meteo.com, CC BY 4.0",
    endpoint: ENDPOINT,
    period: `${START}..${END}`,
    years: years.size,
    retrieved: new Date().toISOString().slice(0, 10),
    lat: g.lat,
    lon: g.lon,
    tz: g.tz,
    monthly,
  };
}

const all = fs
  .readdirSync(path.join(ROOT, "config", "cities"))
  .filter((f) => f.endsWith(".yaml"))
  .map((f) => f.replace(/\.yaml$/, ""));
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : all;
const dir = path.join(ROOT, "docs", "climate");
fs.mkdirSync(dir, { recursive: true });
for (const slug of slugs) {
  const out = path.join(dir, `${slug}.json`);
  const n = await normals(readCity(slug));
  fs.writeFileSync(out, JSON.stringify(n, null, 1) + "\n");
  const bar = (v: number, max: number) => "#".repeat(Math.round((v / max) * 24));
  const maxP = Math.max(...n.monthly.map((m) => m.precipMm), 1);
  console.log(`${slug} (${n.lat}, ${n.lon})`);
  for (const m of n.monthly) console.log(`  ${String(m.month).padStart(2)}  ${String(m.tMeanC).padStart(5)} C  ${String(m.precipMm).padStart(4)} mm ${bar(m.precipMm, maxP)}`);
  await new Promise((res) => setTimeout(res, 3000));
}
