/** The home page FAQ: six topics, each a question and a two line answer. Every claim is in docs/BUILD_PLAN.md, the methods notes or the press kit. */
export const FAQ_TOPICS = [
  { id: "sources", q: "Where is the data from?", a: "Agencies and open networks for readings, open third party models for forecasts. Every provider is credited on the sources page." },
  { id: "aqi", q: "How is air quality rated?", a: "One method everywhere: US AQI on six steps. Local indices such as India's NAQI are an option in settings." },
  { id: "fresh", q: "How fresh are the numbers?", a: "Fresh for 10 minutes, shown as stale up to 60. After that there is no number, only the badge." },
  { id: "units", q: "Which units and languages?", a: "Metric, imperial, or each city's own default. The interface is in English." },
  { id: "privacy", q: "What stays local?", a: "Settings and your watchlist. Location is rounded on your device and never stored or logged." },
  { id: "open", q: "Can I reuse the code and data?", a: "The code is Apache 2.0 and the API is free, at 120 requests a minute. Weather data keeps each source's own terms." },
] as const;
