"""Re-render the 16 reference illustrations and their time-of-day strips.

Reference only. Never part of the site build, never run in CI, never shipped.
Needs Python 3 and Pillow (pip install pillow). Run from this folder:

    python render_reference.py            # all 16, writes ./_out/
    python render_reference.py mumbai     # one slug

Output per slug: <slug>.png (1280x720 day look) and <slug>_tod.png (2x2 sheet: night, dawn, day, dusk).
The SUNS and MOON numbers below are the cell positions (320 x 180 grid) used for the dawn, day and dusk sun
and the night moon. They are drawing data, not astronomy: the site derives real sun positions from the clock.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from illus import W, H  # noqa: E402
from illus2 import mumbai, delhi, strip  # noqa: E402
from illus3 import berlin  # noqa: E402
from illus4 import nyc, london, stockholm  # noqa: E402
from illus5 import sydney, paris, melbourne  # noqa: E402
from illus6 import singapore, dubai2  # noqa: E402
from illus8 import bengaluru2 as bengaluru  # noqa: E402
from illus7 import sf2, nairobi2, rio, mcmurdo  # noqa: E402
from guard import edge_guard, floaters  # noqa: E402
from PIL import Image  # noqa: E402

# slug: (label, draw function, suns [dawn, day, dusk] as (x, y) cells, moon (x, y) cell)
CITIES = {
    "mumbai": ("Mumbai", mumbai, [(30, 112), (150, 20), (292, 108)], (236, 26)),
    "delhi-ncr": ("Delhi NCR", delhi, [(22, 80), (160, 12), (298, 80)], (36, 26)),
    "berlin": ("Berlin", berlin, [(20, 100), (250, 24), (296, 96)], (60, 22)),
    "san-francisco": ("San Francisco", sf2, [(30, 92), (118, 34), (150, 76)], (170, 30)),
    "new-york-city": ("New York City", nyc, [(24, 66), (258, 20), (296, 62)], (60, 26)),
    "london": ("London", london, [(30, 70), (214, 22), (298, 66)], (234, 30)),
    "nairobi": ("Nairobi", nairobi2, [(40, 96), (60, 30), (290, 100)], (230, 30)),
    "stockholm": ("Stockholm", stockholm, [(26, 66), (172, 24), (296, 76)], (236, 34)),
    "sydney": ("Sydney", sydney, [(26, 70), (236, 22), (298, 62)], (60, 30)),
    "paris": ("Paris", paris, [(26, 62), (250, 30), (296, 62)], (60, 34)),
    "dubai": ("Dubai", dubai2, [(28, 80), (60, 30), (290, 70)], (230, 30)),
    "melbourne": ("Melbourne", melbourne, [(24, 40), (150, 18), (300, 48)], (80, 30)),
    "singapore": ("Singapore", singapore, [(150, 80), (130, 22), (292, 44)], (180, 36)),
    "bengaluru": ("Bengaluru", bengaluru, [(24, 50), (170, 20), (298, 52)], (60, 30)),
    "rio-de-janeiro": ("Rio de Janeiro", rio, [(40, 60), (100, 20), (300, 40)], (60, 24)),
    "mcmurdo-antarctica": ("McMurdo Station, Antarctica", mcmurdo, [(30, 80), (120, 20), (176, 46)], (110, 30)),
}


def main(slugs):
    out = os.path.join(HERE, "_out")
    os.makedirs(out, exist_ok=True)
    for slug in slugs:
        label, fn, suns, moon = CITIES[slug]
        raw = os.path.join(out, "_raw_%s.png" % slug)
        im = fn(raw)
        os.remove(raw)
        g = edge_guard(im)
        fl = floaters(g)
        print("%-20s floaters=%s" % (slug, [(a, b) for a, b in fl][:6]))
        g.resize((W * 4, H * 4), Image.NEAREST).save(os.path.join(out, "%s.png" % slug))
        strip(g, os.path.join(out, "%s_tod.png" % slug), suns, moon, label)


if __name__ == "__main__":
    want = sys.argv[1:] or list(CITIES)
    bad = [s for s in want if s not in CITIES]
    if bad:
        sys.exit("unknown slug: %s" % ", ".join(bad))
    main(want)
