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

/** The page where the Mac app is downloaded. */
// TODO(phase-3): the Mac app is not built yet. Releases is where the build will be published; point this at its own page when there is one.
export const DOWNLOAD_URL = `${REPO_URL}/releases`;

/** The short data disclaimer in the footer. Final copy (2026-12-29). Plain words: no hyphenated compounds, which the visible text check flags. */
export const FOOTER_DISCLAIMER =
  "Neighbourhood values are modelled, not measured on your street. Forecasts come from open weather models run by other organisations and can be wrong. Do not use WeatherWarden for emergencies: follow alerts from your local authorities.";

/** The one line under the footer's download buttons. */
export const FOOTER_NOTE = "Free and open source, forever. No login for the app.";

/** Who made the site. Shown in the footer's base bar. The handle is the owner of the public repository. */
export const AUTHOR = { name: "Anay Dhawan", href: "https://github.com/AnayDhawan" } as const;

export type Social = { label: string; href: string; /** A 16 x 16 icon outline, filled with the link colour. */ path: string };

/** The mark of GitHub (Octicons "mark-github", MIT), drawn on a 16 x 16 grid. */
const GITHUB_MARK =
  "M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z";

/**
 * The footer's round social icons. Only accounts that exist and that the owner has named are listed: the public repository so far.
 * Add another here once it is real (label, address, 16 x 16 outline); never a guessed handle.
 */
export const SOCIALS: readonly Social[] = [{ label: "GitHub", href: REPO_URL, path: GITHUB_MARK }];

/** Every visible text block that is not a name, label, wordmark, the tagline or the footer description. */
export const PLACEHOLDER = "Placeholder: final copy not written yet.";
