// The written feature copy on the home page: what WeatherWarden is at the end of phase 3 (website, phase 2 depth, Mac app).
// Written by request of the owner (2026-12-29), an exception to the rule that every paragraph stays a placeholder (docs/BUILD_STATUS.md).
// Every feature carries an honest status: live (on the site today), build (phase 2, in build) or planned (phase 3, the Mac app).

export type FeatureStatus = "live" | "build" | "planned";

export const STATUS_WORDS: Record<FeatureStatus, string> = {
  live: "live",
  build: "in build",
  planned: "planned",
};

export type Feature = { name: string; text: string };

export type Plate = {
  status: FeatureStatus;
  title: string;
  /** One line under the title. */
  lede: string;
  items: Feature[];
};

export const PLATES: readonly Plate[] = [
  {
    status: "live",
    title: "Live now",
    lede: "The website you are on.",
    items: [
      { name: "Drawn scenes", text: "A pixel picture of each city, with a day and a night version." },
      { name: "One air quality scale", text: "The same six steps in every city." },
      { name: "Heat stress", text: "A heat badge next to the temperature, on its own five step scale." },
      { name: "Source and date", text: "The provider and the time of measurement on every number." },
      { name: "City and ward pages", text: "Forecast and air quality for each city, with ward pages where ward data exists." },
      { name: "Open JSON API", text: "Endpoints for cities, current conditions, hourly and daily forecasts, air quality and wards." },
      { name: "Settings on your device", text: "Theme (system, day or dark) and units are saved in your browser. No account." },
    ],
  },
  {
    status: "build",
    title: "In build",
    lede: "Phase 2: more depth.",
    items: [
      { name: "Weather in the scenes", text: "Rain, snow, fog, wind and thunder drawn into the picture from the live conditions." },
      { name: "Ward maps", text: "A map of ward values for the cities with the best data." },
      { name: "Accuracy", text: "Published forecast checks per city with uncertainty bands, and \"unvalidated\" where there is nothing to check against." },
      { name: "Languages", text: "A language setting, with fonts for Devanagari, Kannada and Arabic." },
      { name: "Accounts", text: "Optional login with Google or email for research mode and developer tools. Normal use needs no account." },
      { name: "API keys and MCP", text: "Developer keys that each carry their own limits, and a rewritten MCP server for AI tools." },
      { name: "Your ward", text: "Find your ward from your device's location, rounded on the device and never stored." },
      { name: "Offline page", text: "Install it like an app on a phone, with a banner that shows how old the data is." },
      { name: "Share and embed", text: "A picture card of any city to share, a small embeddable widget and a terminal view." },
    ],
  },
  {
    status: "planned",
    title: "Planned",
    lede: "Phase 3: the Mac app.",
    items: [
      { name: "Menu bar item", text: "Temperature and air quality in the menu bar, with a small popover for the rest." },
      { name: "Quick switch", text: "Cmd+K jumps to any city, and favourites keep your own list." },
      { name: "Graphics presets", text: "Low, balanced and pixel max, with a frame cap and battery awareness." },
      { name: "Alerts", text: "Heat and air quality alerts at thresholds you set, with quiet hours." },
      { name: "Offline mode", text: "The last data stays readable without a connection, labelled with its age." },
      { name: "Launch at login", text: "Starts with the Mac, runs one copy, and opens weatherwarden:// links." },
      { name: "Updates", text: "Signed and notarized, with automatic updates from GitHub Releases." },
      { name: "Under 50 MB", text: "Built on Tauri with a size budget checked in CI. A Homebrew cask follows the launch." },
    ],
  },
];

/** The three cards of "beyond the website". */
export const BEYOND = {
  api: {
    lead: "An open API.",
    text: "Conditions, forecasts, air quality and ward values as JSON, with the source and date inside every response. An MCP server for AI tools is being rewritten on the same data.",
  },
  embed: {
    lead: "Embed it, or curl it.",
    text: "A small widget for any page and a terminal view for curl. Both show the same verdict, source and date as the site.",
  },
  mac: {
    lead: "A Mac app.",
    text: "A menu bar app under 50 MB: temperature and air quality at a glance, a Cmd+K city switcher and alerts with quiet hours.",
  },
} as const;
