"""edge_guard (landmark vs sky contrast in all 4 ToD states) + float audit."""
import math
from PIL import Image
from illus import hx, SKY, W, H
from illus2 import SKY_TOD, TINT, WIN, SEE, FACE, GLOW

SKYSET = set(hx(c) for c in SKY) | {hx(SEE)}
SPECIAL = {hx(WIN), hx(FACE), hx(GLOW), hx(SEE)}
TODS = ("night", "dawn", "day", "dusk")


def _sky_tod(p, tod):
    if p == hx(SEE): return hx(SKY_TOD[tod][-3])
    return hx(SKY_TOD[tod][SKY.index("#%02X%02X%02X" % p)]) if "#%02X%02X%02X" % p in SKY else hx(SKY_TOD[tod][-3])


def _tint(p, tod):
    t = TINT[tod]
    return tuple(max(0, min(255, int(v * k))) for v, k in zip(p, t))


def edge_guard(im, thr=58, dark=0.40, report=False):
    """darken landmark pixels that touch sky and have low contrast against it in any ToD state"""
    im = im.copy(); px = im.load(); n = 0
    src = im.copy().load()
    skyidx = {hx(c): i for i, c in enumerate(SKY)}
    for y in range(H):
        for x in range(W):
            p = src[x, y]
            if p in SKYSET or p in SPECIAL: continue
            low = False
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if not (0 <= xx < W and 0 <= yy < H): continue
                q = src[xx, yy]
                if q not in SKYSET: continue
                for tod in TODS:
                    qs = hx(SKY_TOD[tod][skyidx[q]]) if q in skyidx else hx(SKY_TOD[tod][-3])
                    if math.dist(_tint(p, tod), qs) < thr: low = True; break
                if low: break
            if low:
                px[x, y] = tuple(int(v * dark) for v in p); n += 1
    if report: print("edge_guard darkened", n)
    return im


def floaters(im, min_area=1, max_area=900):
    """non-sky components not connected to the bottom edge region; returns list of (area, bbox)"""
    px = im.load(); seen = set(); out = []
    def is_sky(p): return p in SKYSET
    # flood from bottom row non-sky pixels
    stack = [(x, H - 1) for x in range(W) if not is_sky(px[x, H - 1])]
    for s in stack: seen.add(s)
    while stack:
        x, y = stack.pop()
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and 0 <= yy < H and (xx, yy) not in seen and not is_sky(px[xx, yy]):
                    seen.add((xx, yy)); stack.append((xx, yy))
    for y in range(H):
        for x in range(W):
            if (x, y) in seen or is_sky(px[x, y]): continue
            comp = [(x, y)]; seen.add((x, y)); k = 0
            while k < len(comp):
                cx, cy = comp[k]; k += 1
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        xx, yy = cx + dx, cy + dy
                        if 0 <= xx < W and 0 <= yy < H and (xx, yy) not in seen and not is_sky(px[xx, yy]):
                            seen.add((xx, yy)); comp.append((xx, yy))
            xs = [a for a, b in comp]; ys = [b for a, b in comp]
            if min_area <= len(comp) <= max_area: out.append((len(comp), (min(xs), min(ys), max(xs), max(ys))))
    return out
