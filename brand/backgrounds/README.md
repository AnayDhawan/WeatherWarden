# weatherwarden pixel scenery v2: night + day

No text, no logo. Palette only: #0EA5B3 #22C55E #111827 #FAFAFA. 1 cell = 6px at full size.
Night and day are the SAME layout (same trees, clouds, stars, hills). Only colours change:
sky, moon -> sun, cloud colour, stars fade out, greens lift. Swap them with a class or a media query and nothing jumps.

| file (suffix -night / -day) | size | use |
|---|---|---|
| weatherwarden-scenery-hero | 1920x1080 | landing hero |
| weatherwarden-scenery-footer-2400x540 | 2400x540 | site footer, desktop. Top dither-fades to the page colour (night: #111827, day: #FAFAFA) |
| weatherwarden-scenery-footer-1200x540 | 1200x540 | site footer, mobile |
| weatherwarden-scenery-og-1200x630 | 1200x630 | OG plate, put your text and mark on top |

Folders: `svg/` vector, `png/` full size, `png-1x/` one pixel per cell (tiny, scale with CSS).

## CSS: footer with day/night
```css
footer {
  background: #111827 url("/img/weatherwarden-scenery-footer-2400x540-night.png") bottom center / auto 100% no-repeat;
  image-rendering: pixelated; min-height: 540px;
}
@media (max-width: 700px) { footer { background-image: url("/img/weatherwarden-scenery-footer-1200x540-night.png"); } }

/* day: set data-theme="day" on <html>, or use prefers-color-scheme */
[data-theme="day"] footer { background-color:#FAFAFA; background-image:url("/img/weatherwarden-scenery-footer-2400x540-day.png"); }
@media (max-width:700px){ [data-theme="day"] footer { background-image:url("/img/weatherwarden-scenery-footer-1200x540-day.png"); } }
```

## Tiny 1x file scaled up (smallest download)
```css
footer { background: #111827 url("/img/weatherwarden-scenery-footer-2400x540-night-1x.png") bottom center / 100% auto no-repeat; image-rendering: pixelated; }
```
Scale by whole numbers (x6 = native) to stay perfectly crisp.

## Regenerate / change
`source/scenery.py` is standalone, python3 only.
`python3 -I scenery.py` writes hero-night and hero-day SVGs. Edit `scene(W,H,P=6,seed=11,mode='night'|'day',moon=True,text_box=None)`:
- `seed` changes the layout (trees, clouds, stars) for both modes together
- `moon=False` removes moon/sun
- `text_box=(x0,y0,x1,y1)` as fractions keeps stars and clouds out of a text area

## Hero layers (the home page hero, so its parts can move)
`python3 -I source/scenery.py layers png` writes the hero as seven 1x PNGs per mode (320 x 180, one pixel per cell, transparent where empty),
`png/weatherwarden-hero-layer-<night|day>-<sky|stars-1|stars-2|stars-3|clouds|far|land>.png`. Stacked in that order they equal
`weatherwarden-scenery-hero-<mode>-1x.png` exactly. The site drifts the clouds and the far hills, sways the land a little and twinkles the
three star groups at night; all of it stops under `prefers-reduced-motion` or when the animations setting is off.
