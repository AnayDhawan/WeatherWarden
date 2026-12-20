/** File names (without .svg) in brand/product/weather-icons and brand/product/ward-icons. A test checks them against the files. */
export const WEATHER_ICON_NAMES = [
  "air-quality",
  "clear-day",
  "clear-night",
  "cloudy",
  "cold",
  "drizzle",
  "fog",
  "hail",
  "haze",
  "heatwave",
  "heavy-rain",
  "humid",
  "overcast",
  "partly-cloudy-day",
  "partly-cloudy-night",
  "rain",
  "sleet",
  "snow",
  "sunrise",
  "thunderstorm",
  "tornado",
  "uv-high",
  "wind",
] as const;

export const WARD_ICON_NAMES = [
  "airport",
  "arid",
  "coastal",
  "dense-core",
  "forest-edge",
  "green-park",
  "hills",
  "industrial",
  "lake",
  "old-town",
  "riverside",
  "suburb",
] as const;

export type WeatherIconName = (typeof WEATHER_ICON_NAMES)[number];
export type WardIconName = (typeof WARD_ICON_NAMES)[number];
