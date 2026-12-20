"""Shared organic-edge helpers (natural shorelines, lawn edges, blobs)."""
import math, random


def jag(pts, amp, seed, step=6):
    r = random.Random(seed); out = []
    for i in range(len(pts)):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for k in range(n):
            t = k / float(n)
            out.append((x0 + (x1 - x0) * t + r.uniform(-amp, amp), y0 + (y1 - y0) * t + r.uniform(-amp * .6, amp * .6)))
    return out


def cr(pts, n=6):
    out = []; m = len(pts)
    for i in range(m):
        p0, p1, p2, p3 = pts[(i - 1) % m], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        for k in range(n):
            t = k / float(n); t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    return out


def organic(pts, amp=1.2, seed=1, step=5, n=4):
    """closed control polygon -> irregular smooth outline"""
    return cr(jag(pts, amp, seed, step), n)


def blob(c, pts, col, amp=1.2, seed=1, step=5, n=4):
    c.poly(organic(pts, amp, seed, step, n), col)


def edge_pts(poly):
    return poly + [poly[0]]


def pmask(pts, W=320, H=180):
    from PIL import Image, ImageDraw
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon([(int(round(a)), int(round(b))) for a, b in pts], fill=255)
    return m.load()


def mirror(pts, cx):
    return [(2 * cx - x, y) for x, y in pts]
