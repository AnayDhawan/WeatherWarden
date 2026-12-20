"""Bengaluru v2 - Vidhana Soudha drawn as a strictly symmetric front elevation, topiary on a regular grid."""
import math, random
from illus import W, H, hx, sky, arch, dome
from illus2 import CO, WIN
from illus3 import GOLD


K = 0.80        # landmark scale about (X, G): smaller building, more sky


class SC:
    """scaled drawing about (X, G): edges mapped symmetrically about X so mirrored pieces stay exact mirrors"""
    def __init__(self, c, X, G, K): self.c, self.X, self.G, self.K = c, X, G, K
    def ex(self, v):
        d = v - self.X; r = int(math.floor(abs(d) * self.K + 0.5)); return self.X + (r if d >= 0 else -r)
    def ey(self, v): return self.G - int(math.floor((self.G - v) * self.K + 0.5))
    def R(self, x0, y0, x1, y1, col):
        a, b = sorted((x0, x1)); u, v = sorted((y0, y1))
        xa, xb = self.ex(a), self.ex(b + 1) - 1; ya, yb = self.ey(u), self.ey(v + 1) - 1
        if yb < ya: yb = ya
        if xb < xa: return
        self.c.R(xa, ya, xb, yb, col)
    def P(self, x, y, col): self.R(x, y, x, y, col)
    def line(self, x0, y0, x1, y1, col):
        self.c.line(self.ex(x0), self.ey(y0), self.ex(x1), self.ey(y1), col)
    def poly(self, pts, col): self.c.poly([(self.ex(a), self.ey(b)) for a, b in pts], col)
    def disc(self, cx, cy, r, col): self.c.disc(self.ex(cx), self.ey(cy), max(1, int(round(r * self.K))), col)
    def arch(self, x, bottom, w, h, fill, rim=None):
        xa, xb = self.ex(x), self.ex(x + w); wd = max(2, xb - xa)
        yb = self.ey(bottom + 1) - 1; yt = self.ey(bottom - h + 1); hh = max(3, yb + 1 - yt)
        arch(self.c, xa, yb, wd, hh, fill, rim=rim)
    def dome(self, cx, by, r, hh, ramp, fin=False):
        l, m, d, o = ramp; c = self.c; K = self.K; X = self.X
        r2 = max(1, int(round(r * K))); h2 = max(1, int(round(hh * K))); by2 = self.ey(by + 1) - 1; top = by2 - h2
        even = (cx == X)                                       # the central stack is symmetric about the pixel boundary
        if even: cc = None
        else:
            q = cx + 0.5 - X; cc = X + int(math.floor(q * K)) if q >= 0 else X - 1 - int(math.floor(-q * K))
        for y in range(top, by2 + 1):
            t = (by2 - y) / float(max(1, h2)); hw = r2 * math.sqrt(max(0.0, 1 - t * t)); w = int(math.floor(hw + 0.5))
            if even:
                w = max(1, w); xl, xr = X - w, X + w - 1
            else: xl, xr = cc - w, cc + w
            c.R(xl, y, xr, y, m); wd = xr - xl
            if wd >= 3: c.R(xl, y, xl + wd // 4, y, l); c.R(xr - wd // 3, y, xr, y, d)
            c.P(xl - 1, y, o); c.P(xr + 1, y, o)
        for x in (range(X - 2, X + 2) if even else range(cc - 2, cc + 3)): c.P(x, top - 1, o)


def bengaluru2(path):
    c = CO(0); G = 128; X = 160
    sky(c, G); c.go()
    Z = SC(c, X, G, K)
    rnd = random.Random(101)
    LT, MD, DK, OL, DEEP = "#EBDDC2", "#D2BF9E", "#A8946F", "#6A5C48", "#7E6E56"
    RAMP = (LT, MD, DK, OL)

    def sides(d0, d1): return (X + d0, X + d1 - 1), (X - d1, X - d0 - 1)
    def both(fn, d0, d1, *a):
        for xa, xb in sides(d0, d1): fn(xa, xb, *a)
    def cxo(xa, xb):                                          # centre pixel; left pieces get the exact mirror of the right piece's centre
        return (xa + xb) // 2 if xa >= X else 319 - (638 - xa - xb) // 2
    def blk(xa, xb, y0, y1, edge=2):
        Z.R(xa, y0, xb, y1, MD); Z.R(xa, y0, xa + edge - 1, y1, LT); Z.R(xb - edge + 1, y0, xb, y1, DK); Z.R(xa, y0, xb, y0, LT); Z.R(xa, y1, xb, y1, DK)
    def ledge(xa, xb, y, h=1): Z.R(xa - 1, y, xb + 1, y + h - 1, LT); Z.R(xa - 1, y + h, xb + 1, y + h, DK)
    def col(xa, xb, y0, y1):                                  # fluted column with capital and base
        Z.R(xa, y0, xb, y1, MD); Z.R(xa, y0, xa, y1, LT); Z.R(xa + 1, y0, xa + 1, y1, LT); Z.R(xb, y0, xb, y1, DK)
        Z.R(xa - 1, y0 - 2, xb + 1, y0, LT); Z.R(xa - 1, y0, xb + 1, y0, DK); Z.R(xa - 1, y1 - 1, xb + 1, y1, MD)
    def finials(xa, xb, y, step=4):
        xs = range(xa, xb + 1, step) if xa >= X else [318 - x for x in range(319 - xb, 320 - xa, step)]
        for x in xs: Z.R(x, y, x + 1, y + 2, LT); Z.P(x + 1, y + 2, DK); Z.P(x, y - 1, MD)
    def arcade(xa, xb, y0, y1, storeys):
        blk(xa, xb, y0, y1)
        h_ = (y1 - y0) // storeys
        for s in range(storeys):
            ya, yb = y0 + 2 + s * h_, y0 + (s + 1) * h_
            Z.R(xa, yb, xb, yb, DK)
            for x in range(xa + 1, xb - 3, 6):
                Z.arch(x, yb - 1, 4, h_ - 2, WIN, rim=DK)
                Z.R(x - 1, yb - 1, x + 4, yb - 1, MD); Z.P(x + 1, yb - h_ + 1, LT); Z.P(x + 2, yb - h_ + 1, LT)
    def dtower(xa, xb, ytop, ybase, dr, dh, tiers=1):
        blk(xa, xb, ytop, ybase)
        cx = cxo(xa, xb)
        for k in range(3):
            Z.arch(xa + 2 + k * 3, ytop + 9, 2, 5, WIN) if xb - xa > 9 and xa + 2 + k * 3 + 2 < xb - 1 else None
        ledge(xa - 1, xb + 1, ytop - 1)
        Z.dome(cx, ytop - 2, dr, dh, RAMP, fin=False)
        Z.R(cx, ytop - 2 - dh - 6, cx, ytop - 2 - dh - 1, OL); Z.P(cx, ytop - 2 - dh - 7, GOLD)

    # distant big trees at both edges (mirrored) so the ends of the building sit against greenery
    for cx_ in (4, 315):
        for k, (dy, rr) in enumerate(((0, 13), (-8, 10), (6, 11))):
            c.disc(cx_, 114 + dy, rr, "#1F5A2A"); c.disc(cx_ + (-1 if cx_ < 100 else 1), 112 + dy, rr - 2, "#2E8B3A"); c.disc(cx_ - 2, 109 + dy, max(2, rr - 6), "#4F9A48")
    # ground: lawn base
    c.R(0, G, W - 1, H - 1, "#4E8F32")

    # ---- plinth
    Z.R(10, G - 3, 309, G - 1, MD); Z.R(10, G - 3, 309, G - 3, LT); Z.R(10, G, 309, G, DK)
    # ---- long arcaded wings (3 storeys), cornice + finials
    both(lambda xa, xb: (arcade(xa, xb, 96, G - 4, 3), ledge(xa, xb, 93, 2), finials(xa, xb, 90)), 50, 122)
    # ---- end pavilions with tall corner towers
    def pavilion(xa, xb):
        blk(xa, xb, 76, G - 4); ledge(xa, xb, 73, 2)
        for k in range(2):
            Z.arch(xa + 3 + k * 10, G - 5, 6, 14, WIN, rim=DK); Z.arch(xa + 3 + k * 10, 100, 6, 10, WIN, rim=DK)
            Z.R(xa + 2 + k * 10, 86, xa + 10 + k * 10, 86, DK)
        for k in range(2): Z.R(xa + 3 + k * 10, 80, xa + 8 + k * 10, 81, DEEP)
        finials(xa, xb, 70)
    both(pavilion, 122, 148)
    def corner_tower(xa, xb):
        blk(xa, xb, 56, 72); ledge(xa - 1, xb + 1, 55, 2)
        Z.R(xa + 2, 60, xa + 3, 68, WIN); Z.R(xb - 3, 60, xb - 2, 68, WIN); Z.R(xa + 5, 59, xb - 5, 69, DEEP)
        cx = cxo(xa, xb)
        blk(cx - 4, cx + 4, 47, 54, 1)
        for k in range(3): Z.arch(cx - 3 + k * 3, 53, 2, 5, WIN)
        ledge(cx - 5, cx + 5, 46, 1)
        Z.dome(cx, 45, 6, 7, RAMP, fin=False)
        Z.R(cx - 1, 33, cx + 1, 36, MD); Z.R(cx, 28, cx, 33, OL); Z.P(cx, 27, GOLD)
    both(corner_tower, 127, 143)
    both(lambda xa, xb: (Z.dome(cxo(xa, xb), 72, 2, 2, RAMP, fin=False), Z.R(cxo(xa, xb), 66, cxo(xa, xb), 69, OL)), 123, 127)
    both(lambda xa, xb: (Z.dome(cxo(xa, xb), 72, 2, 2, RAMP, fin=False), Z.R(cxo(xa, xb), 66, cxo(xa, xb), 69, OL)), 143, 147)
    # ---- inner pavilions between portico and wings, tiered cupolas
    both(lambda xa, xb: dtower(xa, xb, 76, G - 4, 6, 7), 38, 50)
    # ---- central portico: attic with arched windows, entablature, eight columns, deep recess, steps
    blk(X - 36, X + 35, 86, G - 4, 2)
    blk(X - 31, X + 30, 74, 87, 2)
    for k in range(12): Z.arch(X - 30 + k * 5 + (k >= 6), 85, 3, 7, WIN, rim=DK)
    ledge(X - 37, X + 36, 85, 2)
    for x in range(X - 36, X + 36, 2): Z.P(x, 88, DK)                                   # dentils
    Z.R(X - 36, 89, X + 35, 90, MD); Z.R(X - 36, 91, X + 35, 91, DK)
    Z.R(X - 34, 92, X + 33, G - 5, DEEP)                                                # shadowed portico depth
    for xa_ in range(X - 33, X + 33, 8):
        if abs(xa_ + 2 - X) > 4: Z.R(xa_, 100, xa_ + 1, 112, WIN); Z.R(xa_, 114, xa_ + 1, 124, WIN)
    Z.arch(X - 4, G - 5, 8, 18, "#2A1C14", rim=DK)                                     # central doorway
    both(col, 2, 6, 92, G - 5); both(col, 10, 14, 92, G - 5); both(col, 18, 22, 92, G - 5); both(col, 26, 30, 92, G - 5)
    both(col, 32, 35, 92, G - 5)
    for k in range(6): Z.R(X - 24 + k * 9 + (k >= 3) * 0, 73, X - 23 + k * 9, 73, MD)
    Z.R(X - 31, 72, X + 30, 73, LT); Z.R(X - 31, 74, X + 30, 74, DK)
    for x in range(X - 30, X + 30, 3): Z.R(x, 70, x, 72, LT)                            # balustrade
    Z.R(X - 31, 70, X + 30, 70, MD)
    # ---- flanking domes over the portico corners
    both(lambda xa, xb: dtower(xa, xb, 62, 74, 5, 6), 27, 35)
    # ---- main dome tower: drum with arched openings, bell dome, lantern, emblem
    blk(X - 14, X + 13, 58, 72, 2); ledge(X - 15, X + 14, 56, 2)
    for k in range(6): Z.arch(X - 12 + k * 4 + (k >= 3), 69, 3, 8, WIN, rim=DK)
    for k in (-14, 13): Z.R(X + k, 58, X + k, 72, DK if k > 0 else LT)
    Z.dome(X, 55, 14, 16, RAMP, fin=False)
    Z.R(X - 3, 34, X + 2, 39, MD); Z.R(X - 3, 34, X - 3, 39, LT); Z.R(X + 2, 34, X + 2, 39, DK)
    ledge(X - 4, X + 3, 33, 1)
    Z.dome(X, 32, 3, 4, RAMP, fin=False)
    Z.R(X - 2, 25, X + 1, 27, MD); Z.R(X - 2, 25, X - 2, 27, LT); Z.R(X + 1, 25, X + 1, 27, DK)                  # lion-capital block
    Z.R(X - 1, 21, X, 24, LT); Z.R(X, 21, X, 24, MD); Z.P(X - 1, 20, GOLD); Z.P(X, 20, GOLD)
    # steps
    for i in range(4): Z.R(X - 36 - i, G - 3 + i, X + 35 + i, G - 3 + i, LT if i % 2 == 0 else MD)
    Z.R(X - 40, G + 1, X + 39, G + 1, DK)

    # ---- hedge + iron fence with gold spears and gate piers
    GY = G + 2
    for x in range(10, 310, 4):
        if abs(x - X) > 11: c.disc(x + 2, GY + 5, 4, "#1F5A2A"); c.disc(x + 1, GY + 4, 3, "#2E8B3A"); c.P(x, GY + 2, "#79BF52")
    c.R(10, GY + 6, 309, GY + 7, "#1F5A2A")
    for x in range(10, 310, 3):
        if abs(x - X) > 11: c.R(x, GY + 1, x, GY + 9, "#1A1A22"); c.P(x, GY, GOLD)
    c.R(10, GY + 3, 309, GY + 3, "#1A1A22"); c.R(10, GY + 8, 309, GY + 8, "#1A1A22")
    c.R(X - 12, GY - 4, X + 11, GY + 10, "#4E8F32")                                       # gate opening
    c.poly([(X - 8, G + 2), (X + 7, G + 2), (X + 9, GY + 10), (X - 10, GY + 10)], "#C9C3B4"); c.line(X - 8, G + 2, X - 10, GY + 10, "#9A9488"); c.line(X + 7, G + 2, X + 9, GY + 10, "#9A9488")
    both(lambda xa, xb: (c.R(xa, GY - 4, xb, GY + 10, MD), c.R(xa, GY - 4, xa, GY + 10, LT), c.R(xb, GY - 4, xb, GY + 10, DK), c.R(xa - 1, GY - 5, xb + 1, GY - 5, LT), c.P((xa + xb) // 2, GY - 7, GOLD), c.P((xa + xb) // 2, GY - 6, GOLD)), 10, 13)

    # ---- lawn: natural mottling (patches, tufts, worn spots), never ruled lines
    for _ in range(150):
        x = rnd.randint(0, W - 1); y = rnd.randint(GY + 11, H - 1); r_ = rnd.randint(2, 5)
        c.disc(x, y, r_, rnd.choice(("#549A34", "#478A2E", "#5A9E38")))
    for _ in range(260):
        x = rnd.randint(0, W - 1); y = rnd.randint(GY + 11, H - 1)
        c.P(x, y, "#3A7826" if rnd.random() < .6 else "#7FB84A"); c.P(x + 1, y, "#3A7826") if rnd.random() < .5 else None
    # central path from the gate to the cross path, widening toward the viewer
    c.poly([(X - 10, GY + 10), (X + 9, GY + 10), (X + 19, H - 1), (X - 20, H - 1)], "#C9C3B4")
    c.line(X - 10, GY + 10, X - 20, H - 1, "#9A9488"); c.line(X + 9, GY + 10, X + 19, H - 1, "#9A9488")
    for y in range(GY + 12, H, 3): c.R(X - 8 - (y - GY) // 8, y, X - 7 - (y - GY) // 8, y, "#E0DBCD")
    # cross path with curbs
    PY = 152
    c.R(0, PY, W - 1, PY + 6, "#C9C3B4"); c.R(0, PY, W - 1, PY, "#EDE8DA"); c.R(0, PY + 7, W - 1, PY + 7, "#8E887C")
    for x in range(0, W, 9): c.R(x, PY + 3, x + 3, PY + 3, "#E0DBCD")

    # ---- topiary: identical clipped trees on a regular grid, mirrored about the central path
    def topiary(cx, by, k, seed):
        r = random.Random(seed)
        c.d.ellipse([cx - 9 * k + 3, by - 4 * k, cx + 9 * k + 3, by + 1], fill=hx("#2F6A1E"))        # cast shadow (light from top-left)
        c.R(cx - 1, by - 4 * k, cx, by, "#4A3320"); c.P(cx - 1, by - 4 * k, "#6E4E34")
        for cy, rx, ry in ((by - 9 * k, 10 * k, 7 * k), (by - 18 * k, 7.5 * k, 6 * k), (by - 26 * k, 4.5 * k, 5 * k)):
            c.d.ellipse([cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1], fill=hx("#1B4F2A"))
            c.d.ellipse([cx - rx, cy - ry, cx + rx - 1, cy + ry - 1], fill=hx("#2E8B3A"))
            c.d.ellipse([cx - rx + 1, cy - ry + 1, cx + rx * .35, cy + ry * .4], fill=hx("#4F9A3C"))
            c.d.ellipse([cx - rx + 2, cy - ry + 2, cx - rx * .1, cy - ry * .1], fill=hx("#79BF52"))
            for _ in range(int(rx * ry / 3)):
                a = r.random() * math.tau; q = math.sqrt(r.random())
                px, py = cx + math.cos(a) * rx * q, cy + math.sin(a) * ry * q
                c.P(int(px), int(py), "#B4DE74" if (px < cx and py < cy and r.random() < .6) else "#1B4F2A" if r.random() < .5 else "#4F9A3C")
            c.R(cx - int(rx * .6), cy + ry - 1, cx + int(rx * .6), cy + ry - 1, "#1B4F2A")
        c.P(cx, by - 26 * k - 6 * k, "#2E8B3A"); c.P(cx, by - 26 * k - 5 * k, "#4F9A3C")
    for d in (26, 52, 78, 104, 130):                                                           # back row, on a regular grid under the landmark
        for sgn in (1, -1):
            cx = X + d if sgn > 0 else X - 1 - d
            topiary(cx, 150, 0.66, 31)
    # green bollards along the near edge of the cross path
    for d in (13, 39, 65, 91, 117, 143):
        for sgn in (1, -1):
            bx = X + d if sgn > 0 else X - 1 - d
            c.R(bx, PY + 5, bx + 1, PY + 10, "#1F7A3A"); c.R(bx, PY + 5, bx, PY + 10, "#3FB05A"); c.R(bx, PY + 10, bx + 2, PY + 10, "#14501F")
    c.save(path)
    return c.im.copy()


if __name__ == "__main__":
    bengaluru2("/tmp/bg2.png"); print("ok")
