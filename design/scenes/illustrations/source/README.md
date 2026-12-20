# Illustration source (Python, reference only)

These are the programs that drew the 16 approved illustrations in the folder above (Pillow, drawn by Claude for this project).
They exist so the scene rebuild can port a drawing program to TypeScript instead of guessing from a PNG.

## Hard rules
- Reference only. Not part of the site build, not run in CI, not imported by `web/`, `scripts/` or any test. No Python enters the build.
- Never ship the PNGs and never copy or sample their pixels. Porting a drawing program is the sanctioned route.
- Python's `random` cannot be reproduced in TypeScript, so a port will not match byte for byte. The target is the same picture, not the same bytes.

## Re-render (optional, needs Python 3 and Pillow)
```
cd design/scenes/illustrations/source
python render_reference.py            # all 16 into ./_out/ (git-ignore it, do not commit)
python render_reference.py mumbai     # one city
```
Writes `<slug>.png` (1280 x 720, day look) and `<slug>_tod.png` (2 x 2: night, dawn, day, dusk). The day PNGs match the ones in the folder above pixel for pixel.

## Which function draws which city (`render_reference.py` has the same table plus the sun and moon cells)
| Slug | Function | File |
|---|---|---|
| mumbai | `mumbai` | illus2.py |
| delhi-ncr | `delhi` | illus2.py |
| berlin | `berlin` | illus3.py |
| san-francisco | `sf2` | illus7.py |
| new-york-city | `nyc` | illus4.py |
| london | `london2` | illus9.py |
| nairobi | `nairobi3` | illus9.py |
| stockholm | `stockholm` | illus4.py |
| sydney | `sydney` | illus5.py |
| paris | `paris` | illus5.py |
| dubai | `dubai2` | illus6.py |
| melbourne | `melbourne` | illus5.py |
| singapore | `singapore` | illus6.py |
| bengaluru | `bengaluru2` | illus8.py |
| rio-de-janeiro | `rio` | illus7.py |
| mcmurdo-antarctica | `mcmurdo` | illus7.py |

Superseded, do not port: `mumbai_v1`, `mumbai_v2` (illus.py), `sf` (illus3.py), `nairobi` (illus4.py), `london` (illus4.py) and `nairobi2` (illus7.py), both replaced by illus9.py on 2026-12-18, `dubai` (illus5.py), `bengaluru` (illus6.py). `brisbane` (illus6.py) was never approved and Brisbane is no longer a city. `person` and `people` draw humans and belong only to the superseded Mumbai versions: the approved art has no humans.

## Files
| File | What it holds |
|---|---|
| `illus.py` | Canvas class `C` (`P` point, `R` rect, `poly` filled polygon, `line`, `disc`, 320 x 180 cells, `SCALE` 4), `hx`, the 10-band day sky `SKY`, and shared helpers (`sky`, `sun`, `sea`, `dome`, `arch`, `palm`, `lamp`, ...) |
| `illus2.py` | `CO` (canvas with a global y offset, used to make the sky taller), shared helpers (`tree`, `water`, `ferry`, `shade_rect`, `parch`, ...), Mumbai, Delhi NCR, and the **time-of-day code**: `SKY_TOD`, `TINT`, the slot colours `WIN`, `SEE`, `FACE`, `GLOW`, `tod_image`, `strip` |
| `illus3.py` | Berlin, window helpers, `cable` and `y_on` for bridge cables |
| `illus4.py` | New York City, London, Stockholm, `canopy`, `sea2`, `block` |
| `illus5.py` | Sydney, Paris, Melbourne, `shade_poly`, `bez`, `tower_box` |
| `illus6.py` | Singapore, Dubai, `gtower`, `sky_tower` |
| `illus7.py` | San Francisco, Nairobi, Rio de Janeiro, McMurdo, and the shading helpers `_cyl`, `_vshade`, `_ridge`, `_dith` |
| `illus8.py` | Bengaluru |
| `illus9.py` | London (Parliament Square, `london2`) and Nairobi (zebras only, `nairobi3`, with the `zebra` helper), owner redraws of 2026-12-18. `LONDON_ROAD` holds the road rows the bus lanes use. Runner: `render9.py` |
| `nat.py` | Organic shapes: `jag`, `cr`, `organic`, `blob`, `edge_pts`, `pmask`, `mirror` |
| `guard.py` | `edge_guard` (darkens landmark pixels that sit too close to the sky colour in any of the four looks) and `floaters` (flood fill from the bottom row: nothing may float). Both are checks the port keeps as tests |
| `render_reference.py` | Portable runner and the per-city sun and moon cells |

## How time of day works in these programs
A city is drawn once, in its day look, with a fixed set of sky colours and four special colours. The other three looks are a palette swap in `tod_image`: sky colours map to `SKY_TOD[tod]` band by band; `WIN` (windows) is dark by day and warm-lit at dawn, dusk and night; `FACE` (clock faces) goes lit; `GLOW` never changes; `SEE` (sky seen through openings) takes a sky colour; every other colour is multiplied per channel by `TINT[tod]`. Night adds 70 stars on sky cells and a crescent moon; the other looks add a sun disc. Sun and moon draw only on sky cells, so landmarks cover them.
