# WeatherWarden brand kit (v3.3, monogram logo + single-W icon)

Tagline: E2E Worldwide Weather Data.  (capital E2E, Worldwide, Weather and Data capitalised, a full stop at the end. Jersey 10 in graphics, JetBrains Mono in web content.)

Palette: Teal #0EA5B3, Emerald #22C55E, Charcoal #111827, Off-white #FAFAFA. Type: Jersey 10 (wordmark, display, headings, graphics) + JetBrains Mono (web page content, UI). Both SIL OFL.

Logo: the monogram, the two Ws of WeatherWarden. The W of "Weather" is white (charcoal on light surfaces); the W of "Warden" is green (emerald on dark, teal on light). The letterforms are the Jersey 10 capital W, rebuilt on a pixel grid (each W is 10 x 10 cells) so they snap to whole pixels.
- Primary: the two w's side by side.
- Stacked: white W over green W, for square layouts that are not icons (posters, covers).
- Icon: ONE white W on a charcoal tile, for every icon surface (favicon, app icons, avatars, extension, desktop). Straight sides, about 61% of the tile width, never full bleed. The pair is the logo; the single W is the icon.
- Small master: 5 x 5 cells per W, for tiny sizes.
The leaf, shield, eye and orb marks from earlier rounds are retired and are not in this kit.

Wordmark: `weather` + `warden`, one word, all lowercase (artwork only; written text keeps `WeatherWarden`), Jersey 10, first word white (charcoal on light surfaces), second word emerald (dark surfaces) or teal (light). Use it for headers; do not put it next to the monogram.

Folders
- logo/         monogram (side, stacked, small master; colour, dark, mono, reverse), the single W (white, emerald, teal, adaptive) and wordmark
- icons/        favicon (svg, ico, png), apple-touch, Android (any, maskable, adaptive), iOS 1024, PWA manifest, Tauri desktop, Chrome extension
- social/       OG, GitHub preview, X header, LinkedIn, Product Hunt, README banner (night and day), avatars
- backgrounds/  pixel scenery plates, night and day twins (hero, footer, OG plate) + generator source
- product/      ward card (template, 4 samples, 6 city cards), 12 ward icons, 23 weather icons, AQI and heat badges
- patterns/     pixel grid, hex ward grid (dark and light)
- guidelines/   style guide (SVG, PNG, PDF), tokens.css, tokens.json, tailwind snippet, html head snippet
- fonts/        Jersey 10 + JetBrains Mono, TTF and WOFF2, with their licences (self-host the WOFF2; guidelines/fonts.css has the @font-face rules)
- press-kit/    boilerplate copy and usage rules

Notes
- Icons: one white W on a charcoal tile, in every theme, including the browser-tab favicon (`icons/favicon.svg`, rounded tile). Small sizes snap to whole pixels (small master 5 x 5, full W 10 x 10).
- `logo/icon-w-white`, `icon-w-emerald`, `icon-w-teal` and `icon-w-adaptive.svg` are the standalone W for other uses.
- The AQI and heat badges use the risk scale (green to maroon). Risk scale only, never brand colours.
- Weather and ward icons sit on a 16 x 16 grid in brand colours; use the `tile/` versions on light backgrounds.
- Sample ward cards use placeholder values and say so on the card. The template and the four archetype samples use the old generated scenery. The six city cards (`product/ward-card/card-<city>`: Mumbai, Singapore, New York City, San Francisco, London, Delhi) use the site's drawn city scenes at night, enlarged 4x without smoothing; their ward names, indexes and meter fills are placeholders.
- Night and day scenery share one layout; only colours change, so a theme switch never jumps.
- Desktop (Tauri): `npx tauri icon icons/ios-1024.png` regenerates .icns and any missing sizes from the master.
- Neither Jersey 10 nor JetBrains Mono covers Devanagari, Kannada or Arabic. Ward names in those scripts need a fallback font; the wordmark stays Jersey 10.
- Jersey 10 sets small for its em. `guidelines/fonts.css` applies `size-adjust: 130.6%` so the nominal sizes in the style guide look right; browsers older than Safari 17 ignore it.
