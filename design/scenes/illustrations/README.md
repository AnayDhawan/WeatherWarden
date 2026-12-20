# City illustrations (reference art)

Approved 2026-11-28. 16 pixel illustrations drawn by Claude, one per city, 16:9.
These are the visual target for the scene rebuild and the page designs. They are **reference only**.

## Hard rules
- Never ship these PNGs. Do not copy them into `web/public`, do not import them in code, do not put them in the build.
- Never trace, auto-convert, sample or copy pixels. Rebuild each scene as TypeScript by porting the drawing program in `source/` (see `source/README.md`).
- The sheets (`*-overview.png`, `*-time-of-day.png`) are for looking only.

## Format
- Drawn on a **320 x 180 cell grid** (16:9). The PNG is 4x nearest neighbour: 1280 x 720, 1 cell = 4 px.
- No humans, no flags, no text, no logos, no signage. Landmarks simplified but faithful.
- The PNG shows the **day** look. Each `set*-time-of-day.png` shows the same scene at night, dawn, day and dusk (order in the sheet: night, dawn, day, dusk).
- Time of day is a palette swap, not new drawing: night = dark blue sky, stars, crescent moon, lit windows; dawn = peach to pink sky, low sun; dusk = orange to purple sky, low sun. Landmarks stay readable at all four.
- Site day/night theme never changes the scene. The scene follows the city's own local clock.

## Index (slug = file name)
| Slug | Folder | Hero landmark and scene |
|---|---|---|
| mumbai | set1-mumbai-delhi-berlin-san-francisco | Gateway of India and the Taj hotel, harbour, ferries |
| delhi-ncr | set1-... | red sandstone fort facade, domes, minarets, lawn and railing |
| berlin | set1-... | Berlin Cathedral, TV tower, lawns, planters |
| san-francisco | set1-... | Golden Gate Bridge, island, headlands |
| new-york-city | set2-nyc-london-nairobi-stockholm | Statue of Liberty on its island, Manhattan skyline |
| london | set2-... | Parliament Square: Victorian block with a dome, Portcullis House, Elizabeth Tower and the Palace, road, lawn (`london2`, illus9.py; supersedes `london`, illus4.py) |
| nairobi | set2-... | savanna with three zebras (no other animals), glass towers and a mast (`nairobi3`, illus9.py; supersedes `nairobi2`, illus7.py) |
| stockholm | set2-... | old town waterfront, church tower, ferries |
| sydney | set3-sydney-paris-dubai-melbourne | Opera House and Harbour Bridge, harbour |
| paris | set3-... | Eiffel Tower, Champ de Mars, rooftops |
| dubai | set3-... | Burj Khalifa, skyline, lake, palms |
| melbourne | set3-... | Flinders Street Station, skyline, river |
| singapore | set4-singapore-bengaluru-rio-mcmurdo | Marina Bay Sands, skyline, Esplanade domes, bay |
| bengaluru | set4-... | Vidhana Soudha, topiary, gate path |
| rio-de-janeiro | set4-... | Christ the Redeemer, mountains, Guanabara bay |
| mcmurdo-antarctica | set4-... | McMurdo Station, Observation Hill, Mount Erebus, ship, sea ice |

Each folder holds `<slug>.png` for its four cities plus `setN-overview.png` and `setN-time-of-day.png`. Superseded art: `london` (illus4.py) and `nairobi2` (illus7.py) were replaced on 2026-12-18 by `london2` and `nairobi3` (illus9.py); `london.png`, `london_tod.png`, `nairobi.png` and `nairobi_tod.png` are the new pictures, and `set2-overview.png` and `set2-time-of-day.png` still show the old ones.

## Roster
Resolved 2026-11-28 (owner): the cities are exactly these 16 slugs. `brisbane` was removed; `rio-de-janeiro` and `mcmurdo-antarctica` were added to `config/cities/`. Pages loop over `config/cities/*.yaml`, look up art by slug, and a city whose scene is not built yet shows the CSS sky gradient poster only. Nobody adds or removes a city in a design task.

## Polar note (McMurdo)
The sun can stay up all day (Oct to Feb) or stay down all day (Apr to Aug). Time of day must come from sun altitude, never from "sunrise exists".
