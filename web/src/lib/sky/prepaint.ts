// The pre-paint sky (P5-04, W1-09, W1-10). Pages are built once, so the sky the server drew is the sky at build time. This function runs as an
// inline script while the page is still being parsed, before the first paint, and fixes that:
//  - every sky poster ([data-prepaint="sky"]) gets the real sky for its city now: bands, phase, and the one-line scene text;
//  - on the home page, the brand scenery gets night or day from the visitor's own clock (never the site theme), and the "now in" panel
//    shows the visitor's city (time zone match) or a city picked once per local day.
// It is serialised into the page, so it has no imports and touches nothing outside itself. prepaint.test.ts checks it against skyAt and skyText.
import { FULL_DAY_DEG, FULL_TWILIGHT_DEG, NIGHT_BELOW_DEG as NIGHT_LOOK_DEG, SKY_TOD, type LookName } from "./looks";
import { DAY_ABOVE_DEG, NIGHT_BELOW_DEG } from "./sky";

export type PrepaintData = {
  /** Ten sky bands per look, top first. */
  sky: Record<LookName, readonly string[]>;
  /** Altitudes in degrees: night word below, day word from, night look below, full twilight from, full day from. */
  deg: readonly [number, number, number, number, number];
  /** Home only: pick night or day for the brand scenery. */
  scenery?: boolean;
  /** Home only: the cities the "now in" panel can show, in order. */
  cities?: ReadonlyArray<{ slug: string; tz: string }>;
  /** Old time zone names browsers still report, mapped to the names in config/cities. */
  zoneAlias: Readonly<Record<string, string>>;
};

/** Browsers (Chromium on Windows among them) can report the old name of a zone. */
const ZONE_ALIAS: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Antarctica/South_Pole": "Antarctica/McMurdo",
  "Australia/ACT": "Australia/Sydney",
  "Australia/NSW": "Australia/Sydney",
  "Australia/Victoria": "Australia/Melbourne",
  "US/Eastern": "America/New_York",
  "US/Pacific": "America/Los_Angeles",
  "GB": "Europe/London",
  "Brazil/East": "America/Sao_Paulo",
};

export function prepaintData(extra: Pick<PrepaintData, "scenery" | "cities"> = {}): PrepaintData {
  return { sky: SKY_TOD, deg: [NIGHT_BELOW_DEG, DAY_ABOVE_DEG, NIGHT_LOOK_DEG, FULL_TWILIGHT_DEG, FULL_DAY_DEG], zoneAlias: ZONE_ALIAS, ...extra };
}

/** The sky now for every poster, and the home scenery and panel. `now` and `doc` are for tests. */
export function prepaint(d: PrepaintData, now: number = Date.now(), doc: Document = document): void {
  const RAD = Math.PI / 180;
  // NOAA solar position (as lib/heat/solar.ts): altitude and declination in degrees
  const sun = (ms: number, lat: number, lon: number): [number, number] => {
    const t = (ms / 86400000 + 2440587.5 - 2451545.0) / 36525.0;
    const l0 = (((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360) + 360) % 360;
    const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
    const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    const c = Math.sin(m * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * t) + Math.sin(3 * m * RAD) * 0.000289;
    const omega = 125.04 - 1934.136 * t;
    const appLong = l0 + c - 0.00569 - 0.00478 * Math.sin(omega * RAD);
    const obliq = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega * RAD);
    const decl = Math.asin(Math.sin(obliq * RAD) * Math.sin(appLong * RAD));
    const y = Math.tan((obliq * RAD) / 2) ** 2;
    const eq =
      (4 / RAD) *
      (y * Math.sin(2 * l0 * RAD) - 2 * e * Math.sin(m * RAD) + 4 * e * y * Math.sin(m * RAD) * Math.cos(2 * l0 * RAD) - 0.5 * y * y * Math.sin(4 * l0 * RAD) - 1.25 * e * e * Math.sin(2 * m * RAD));
    const at = new Date(ms);
    const min = at.getUTCHours() * 60 + at.getUTCMinutes() + at.getUTCSeconds() / 60;
    const ha = ((((min + eq + 4 * lon) % 1440) + 1440) % 1440) / 4 - 180;
    const cos = Math.sin(lat * RAD) * Math.sin(decl) + Math.cos(lat * RAD) * Math.cos(decl) * Math.cos(ha * RAD);
    return [Math.asin(Math.min(1, Math.max(-1, cos))) / RAD, decl / RAD];
  };
  const sky = (lat: number, lon: number) => {
    const [alt, decl] = sun(now, lat, lon);
    const rising = sun(now + 600000, lat, lon)[0] > alt;
    const polar = Math.abs(lat + decl) - 90 > 0 ? "up" : 90 - Math.abs(lat - decl) < 0 ? "down" : null;
    const phase = alt < d.deg[0] ? "night" : alt >= d.deg[1] ? "day" : rising ? "dawn" : "dusk";
    // weights of the four looks (lib/sky/looks.ts phaseMix)
    const smooth = (x: number) => {
      const k = Math.min(1, Math.max(0, x));
      return k * k * (3 - 2 * k);
    };
    const w: Record<string, number> = { night: 0, dawn: 0, day: 0, dusk: 0 };
    const tw = rising ? "dawn" : "dusk";
    if (alt <= d.deg[2]) w.night = 1;
    else if (alt < d.deg[3]) {
      const k = smooth((alt - d.deg[2]) / (d.deg[3] - d.deg[2]));
      w.night = 1 - k;
      w[tw] = k;
    } else if (alt < d.deg[4]) {
      const k = smooth((alt - d.deg[3]) / (d.deg[4] - d.deg[3]));
      w[tw] = 1 - k;
      w.day = k;
    } else w.day = 1;
    const bands: string[] = [];
    for (let i = 0; i < d.sky.day.length; i++) {
      const rgb = [0, 0, 0];
      for (const l of ["night", "dawn", "day", "dusk"] as const) {
        if (!w[l]) continue;
        const n = parseInt(d.sky[l][i].slice(1), 16);
        rgb[0] += ((n >> 16) & 255) * w[l];
        rgb[1] += ((n >> 8) & 255) * w[l];
        rgb[2] += (n & 255) * w[l];
      }
      bands.push(`#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase());
    }
    return { alt, phase, polar, bands };
  };

  // sky posters: bands, phase and the scene text (lib/sky/sky.ts skyGradient and skyText)
  doc.querySelectorAll<HTMLElement>('[data-prepaint="sky"]').forEach((el) => {
    const s = sky(Number(el.dataset.lat), Number(el.dataset.lon));
    const step = 100 / s.bands.length;
    const bg = el.hasAttribute("data-prepaint-bg") ? el : el.querySelector<HTMLElement>("[data-prepaint-bg]");
    if (bg) bg.style.backgroundImage = `linear-gradient(to bottom, ${s.bands.map((c, i) => `${c} ${(i * step).toFixed(3)}% ${((i + 1) * step).toFixed(3)}%`).join(", ")})`;
    el.dataset.phase = s.phase;
    const text = el.querySelector<HTMLElement>("[data-prepaint-text]");
    if (text && el.dataset.city) {
      const head = `Scene shows local time in ${el.dataset.city}:`;
      text.textContent = s.polar === "up" ? `${head} polar day, the sun stays up` : s.polar === "down" ? `${head} polar night, the sun stays below the horizon` : `${head} ${s.phase}`;
    }
  });

  // home: night or day art from the visitor's clock, at a place guessed from the time zone offset (latitude 25, as the old live sky did)
  if (d.scenery) {
    const s = sky(25, (-new Date(now).getTimezoneOffset() / 60) * 15);
    doc.documentElement.dataset.scenery = s.alt > 0 ? "day" : "night";
  }

  // home: the visitor's city if its time zone is one of ours, else a city picked once per local day
  if (d.cities && d.cities.length) {
    let tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      tz = d.zoneAlias[tz] ?? tz;
    } catch {
      tz = "";
    }
    const local = new Date(now);
    const day = local.getFullYear() * 400 + local.getMonth() * 32 + local.getDate();
    const pick = d.cities.find((c) => c.tz === tz) ?? d.cities[day % d.cities.length];
    doc.querySelectorAll<HTMLElement>("[data-home-city]").forEach((p) => {
      p.hidden = p.dataset.homeCity !== pick.slug;
    });
  }
}

/** The inline script text: the function above, called with its data. */
export function prepaintScript(extra: Pick<PrepaintData, "scenery" | "cities"> = {}): string {
  return `(${prepaint.toString()})(${JSON.stringify(prepaintData(extra))})`;
}
