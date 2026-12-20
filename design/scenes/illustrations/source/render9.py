import sys
from PIL import Image
from illus import W, H
from illus2 import strip
from guard import edge_guard, floaters
from illus9 import london2, nairobi3
CITIES = {
 "london": ("London", london2, [(28,76),(120,24),(300,50)], (190,28)),
 "nairobi": ("Nairobi", nairobi3, [(40,96),(60,30),(290,100)], (230,30)),
}
import os
os.makedirs("_out9", exist_ok=True)
for slug in (sys.argv[1:] or CITIES):
    label, fn, suns, moon = CITIES[slug]
    raw = "_out9/_raw_%s.png" % slug
    im = fn(raw); os.remove(raw)
    g = edge_guard(im); fl = floaters(g)
    print(slug, "floaters", [(a,b) for a,b in fl][:8])
    g.resize((W*4,H*4), Image.NEAREST).save("_out9/%s.png" % slug)
    strip(g, "_out9/%s_tod.png" % slug, suns, moon, label)
