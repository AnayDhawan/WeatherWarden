/** Site-wide constants. The absolute URL lives here and nowhere else. */

export const SITE_URL = "https://weather-warden.vercel.app";

export const SITE_NAME = "WeatherWarden";

/** The public repository. Footer and docs link here. */
export const REPO_URL = "https://github.com/AnayDhawan/WeatherWarden";

/** Exact: capital E2E, Worldwide, Weather and Data capitalised, a full stop at the end. */
export const TAGLINE = "E2E Worldwide Weather Data.";

/** The one-paragraph description under the logo in the footer. Written by request of the owner (2026-12-29); the rest of the copy is still placeholder. */
export const ABOUT =
  "Weather, air quality and heat stress for cities around the world, each with a pixel scene drawn in code. Every number shows where it came from and when it was measured.";

/** The notes about the data, shown on /sources under "About the data". Final copy (2026-12-29). Plain words: no hyphenated compounds, which the visible text check flags. */
export const FOOTER_DISCLAIMER =
  "Neighbourhood values are modelled, not measured on your street. Forecasts come from open weather models run by other organisations and can be wrong. Do not use WeatherWarden for emergencies: follow alerts from your local authorities.";

/** The one safety line that stays in the footer on every page (the full notes above live on /sources). */
export const FOOTER_SAFETY = "Not for emergencies: follow alerts from your local authorities.";

/** The one line under the footer's two buttons. */
export const FOOTER_NOTE = "Free and open source, forever. No login for the website.";

/** Who made the site. Shown in the footer's base bar. The handle is the owner of the public repository. */
export const AUTHOR = { name: "Anay Dhawan", href: "https://github.com/AnayDhawan" } as const;

/** Every visible text block that is not a name, label, wordmark, the tagline or the footer description. */
export const PLACEHOLDER = "Placeholder: final copy not written yet.";
