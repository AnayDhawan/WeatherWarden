"""Rework round: SF (whole bridge), plus later Dubai/Paris/London/NYC/Nairobi/Rio/McMurdo and the edge-guard audit."""
import math, random
from PIL import Image
from illus import W, H, hx, sky, arch, dome
from illus2 import CO, WIN, SEE, FACE, GLOW, shade_rect, parch, strip
from illus3 import ORANGE, GOLD, cable, y_on
from illus4 import canopy, sea2, block
from illus5 import tower_box, shade_poly, bez


def pmask(pts):
    from PIL import ImageDraw
    m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon([(int(a), int(b)) for a, b in pts], fill=255); return m.load()


# ================================================================== SAN FRANCISCO (whole bridge, Baker Beach view)
def sf2(path):
    c = CO(0)
    sky(c, 153); c.go()
    rnd = random.Random(12)
    IO = ORANGE  # light, mid, dark, outline
    # --- far hazy hills (Tiburon / Marin) with town lights
    far = [(150, 152), (153, 140), (168, 133), (190, 129), (214, 127), (240, 128), (264, 130), (284, 134), (292, 152)]
    c.poly(far, "#8C86AE")
    for (x0, y0), (x1, y1) in zip(far, far[1:]): c.line(x0, y0, x1, y1, "#B4AED0")
    for _ in range(46):
        x = rnd.randint(176, 280); y = rnd.randint(134, 146)
        if y > y_on(far, x) + 2: c.P(x, y, WIN)
    # --- mid hill: dark green headland/island
    mid = [(107, 152), (110, 142), (124, 133), (146, 130), (166, 135), (184, 143), (192, 152)]
    c.poly(mid, "#2E5A3A")
    c.poly([(112, 142), (124, 134), (146, 131), (150, 138), (132, 142)], "#3F7A48")
    for _ in range(60):
        x = rnd.randint(112, 188); y = rnd.randint(134, 150)
        if y > y_on(mid, x) + 1: c.P(x, y, "#1F4A2E" if rnd.random() < .5 else "#4F8A52")
    # shore: low buildings + marina masts
    c.R(100, 150, 214, 153, "#9A8E88")
    for x in range(104, 210, 6): hh = 148 - (x % 3); c.R(x, hh, x + 3, 150, "#F2EEE4"); c.R(x, hh - 1, x + 3, hh - 1, "#C9482C")
    for x in (170, 178, 186, 194): c.R(x, 142, x, 150, "#E8E8EE")
    # --- water
    for yy in range(153, 180):
        t_ = (yy - 153) / 27.0
        c.R(0, yy, W - 1, yy, "#7C95D6" if t_ < .08 else "#5F7FCB" if t_ < .3 else "#4C69B8" if t_ < .65 else "#3E58A4")
    for _ in range(70):
        y = rnd.randint(154, 178); x = rnd.randint(0, 312); ln = rnd.randint(2, 7)
        c.R(x, y, x + ln, y, "#A5BAEC" if y < 164 else "#5E7CC8")
    # --- bridge geometry
    TR, TL = 220, 62                       # tower centres
    DTOP = [(30, 131), (62, 128), (118, 118), (160, 114), (207, 113), (233, 113), (300, 111)]
    def dtop(x): return int(round(y_on(DTOP, x)))
    # towers
    def gg_tower(cx, top, base, half, leg):
        xl, xr = cx - half, cx + half
        deck = dtop(cx); hgt = deck - top
        # lower legs + X-bracing under the deck
        for yy in range(deck, base):
            c.R(xl, yy, xl + leg - 1, yy, IO[1]); c.P(xl, yy, IO[0]); c.P(xl + leg - 1, yy, IO[2])
            c.R(xr - leg + 1, yy, xr, yy, IO[1]); c.P(xr - leg + 1, yy, IO[0]); c.P(xr, yy, IO[2])
        step = max(10, (base - deck) // 2)
        for y0 in range(deck + 2, base - 4, step):
            y1 = min(base - 3, y0 + step - 1)
            c.line(xl + leg, y0, xr - leg, y1, IO[2]); c.line(xr - leg, y0, xl + leg, y1, IO[2])
            c.R(xl + leg, y0, xr - leg, y0, IO[1])
        # upper legs
        for yy in range(top, deck):
            c.R(xl, yy, xl + leg - 1, yy, IO[1]); c.P(xl, yy, IO[0]); c.P(xl + leg - 1, yy, IO[2])
            c.R(xr - leg + 1, yy, xr, yy, IO[1]); c.P(xr - leg + 1, yy, IO[0]); c.P(xr, yy, IO[2])
        # struts between the legs (fractions of height above the deck)
        for f0, f1 in ((0.0, 0.11), (0.23, 0.31), (0.46, 0.52), (0.70, 0.78), (0.88, 1.0)):
            y0 = top + int(hgt * f0); y1 = top + int(hgt * f1)
            c.R(xl + leg, y0, xr - leg, y1, IO[1]); c.R(xl + leg, y0, xr - leg, y0, IO[0]); c.R(xl + leg, y1, xr - leg, y1, IO[2])
            for x in range(xl + leg + 1, xr - leg, 2): c.P(x, (y0 + y1) // 2, IO[2])
        # cap with ears
        c.R(xl - 1, top - 2, xr + 1, top, IO[1]); c.R(xl - 1, top - 2, xr + 1, top - 2, IO[0])
        c.P(xl - 1, top - 3, IO[1]); c.P(xr + 1, top - 3, IO[1]); c.P(xl, top - 4, IO[0]); c.P(xr, top - 4, IO[0])
        # pier
        c.R(xl - 3, base - 1, xr + 3, base + 3, "#C9A27A"); c.R(xl - 3, base - 1, xr + 3, base - 1, "#E3C49C"); c.R(xr + 2, base - 1, xr + 3, base + 3, "#8E6E4E")
        c.R(xl - 14, base + 3, xr + 14, base + 4, "#6E625C")
    # main span cable (two-sided parabola) + suspenders
    def mcable(x):
        a = 0.01098 if x >= 118 else 0.01307
        return 111 - a * (x - 118) ** 2
    topR, topL = 20, 66
    back_r = bez((TR + 12, topR + 4), (264, 68), (300, 107), 40)
    cable(c, back_r, IO[1])
    for x in range(TR + 14, 300, 3):
        yc = y_on(back_r, x); yd = dtop(x)
        if yc < yd - 1: c.R(x, int(yc) + 1, x, yd - 1, IO[0])
    back_l = bez((TL - 8, topL + 5), (46, 100), (35, 123), 30)
    cable(c, back_l, IO[1])
    pts = [(x, mcable(x)) for x in range(TL, TR - 12 + 1)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): c.line(x0, y0, x1, y1, IO[1])
    for x in range(TL + 4, TR - 11, 3):
        yc = int(round(mcable(x))); yd = dtop(x)
        if yc < yd - 1: c.R(x, yc + 1, x, yd - 1, "#E27A5C")
    # deck truss
    for x in range(30, 300):
        t = dtop(x)
        c.R(x, t, x, t + 4, IO[1]); c.P(x, t, IO[0]); c.P(x, t + 4, IO[2])
        if x % 3 == 0: c.P(x, t + 2, IO[2])
        if x % 9 == 0: c.P(x, t - 1, WIN)
    c.R(TR - 9, dtop(TR) - 2, TR + 9, dtop(TR) + 5, IO[1])
    gg_tower(TR, 17, 150, 13, 6)
    gg_tower(TL, 66, 150, 8, 4)
    # right concrete anchorage pylon
    c.R(284, 106, 290, 136, "#DAD3C6"); c.R(284, 106, 284, 136, "#F2EEE4"); c.R(290, 106, 290, 136, "#A8A094"); c.R(284, 106, 290, 107, "#F2EEE4")
    # left headland (hill) covers the deck's left end
    left = [(0, 98), (14, 101), (28, 107), (38, 116), (46, 128), (51, 140), (53, 152), (53, 156), (0, 156)]
    c.poly(left, "#6A5260")
    c.poly([(0, 98), (14, 101), (28, 107), (38, 116), (34, 124), (20, 118), (0, 112)], "#8C6F7A")
    m = pmask(left)
    for _ in range(120):
        x = rnd.randint(1, 52); y = rnd.randint(100, 155)
        if m[x, y]: c.P(x, y, "#4A3A46" if rnd.random() < .6 else "#8C6F7A")
    for (x0, y0), (x1, y1) in zip(left[:7], left[1:7]): c.line(x0, y0, x1, y1, "#B0929A")
    c.R(0, 152, 53, 157, "#5A4650")
    # right foreground cliff (orange-brown)
    cl = [(320, 93), (305, 109), (297, 121), (287, 131), (283, 139), (275, 145), (260, 149), (250, 157), (238, 172), (232, 180), (320, 180)]
    c.poly(cl, "#B86A38")
    c.poly([(320, 93), (305, 109), (297, 121), (290, 130), (300, 134), (314, 120), (320, 112)], "#E08F52")
    mc = pmask(cl)
    for k in range(8):
        y0 = 122 + k * 8
        for x in range(262 + k * 2, 320):
            if mc[x, min(y0 - (x - 262) // 5, 179)]: c.P(x, y0 - (x - 262) // 5, "#8E4E28")
    for _ in range(140):
        x = rnd.randint(235, 319); y = rnd.randint(95, 179)
        if mc[x, y]: c.P(x, y, "#8E4E28" if rnd.random() < .55 else "#E39A5C")
    for (x0, y0), (x1, y1) in zip(cl[:10], cl[1:10]): c.line(x0, y0, x1, y1, "#F2B070")
    # foreground rocks
    c.disc(52, 168, 12, "#6B5A55"); c.R(40, 168, 64, 178, "#6B5A55")
    c.poly([(36, 168), (44, 158), (58, 157), (68, 164), (66, 170), (38, 172)], "#8A7870"); c.poly([(40, 166), (46, 160), (56, 159), (60, 162), (48, 164)], "#B5A59C")
    c.poly([(77, 176), (84, 168), (104, 166), (118, 172), (120, 178), (77, 180)], "#6B5A55"); c.poly([(82, 174), (88, 169), (102, 168), (106, 171), (92, 173)], "#8A7870")
    c.R(34, 172, 68, 172, "#C9D6F2"); c.R(76, 178, 120, 178, "#C9D6F2")
    c.save(path)
    return c.im.copy()


# ================================================================== NAIROBI NATIONAL PARK
def _giraffe(c, x, g, s=1.0, rnd=None):
    def X(v): return int(round(x + v * s))
    def Y(v): return int(round(g + v * s))
    BODY, SHADE, SPOT, LEG = "#E3AE52", "#BE8836", "#7A4A22", "#C99340"
    for lx in (-5, -3, 4, 6):
        c.R(X(lx), Y(-9), X(lx), Y(0), LEG); c.R(X(lx), Y(-3), X(lx), Y(0), SPOT)
    c.poly([(X(-6), Y(-15)), (X(6), Y(-16)), (X(8), Y(-9)), (X(-6), Y(-8))], BODY)
    c.poly([(X(-6), Y(-10)), (X(8), Y(-11)), (X(8), Y(-9)), (X(-6), Y(-8))], SHADE)
    c.poly([(X(4), Y(-15)), (X(7), Y(-16)), (X(12), Y(-32)), (X(9), Y(-32))], BODY)
    c.line(X(9), Y(-32), X(5), Y(-15), SHADE)
    c.poly([(X(9), Y(-33)), (X(15), Y(-34)), (X(16), Y(-32)), (X(10), Y(-30))], BODY); c.P(X(14), Y(-33), "#2A1A10")
    c.R(X(10), Y(-36), X(10), Y(-32), SPOT); c.R(X(12), Y(-36), X(12), Y(-32), SPOT)
    c.line(X(-6), Y(-14), X(-8), Y(-7), SPOT)
    for dx, dy in ((-4, -13), (-1, -14), (2, -12), (5, -13), (-3, -10), (1, -10), (7, -22), (9, -27), (8, -18), (10, -30)): c.P(X(dx), Y(dy), SPOT); c.P(X(dx) + 1, Y(dy), SPOT)


def _zebra(c, x, g, s=1.0):
    def X(v): return int(round(x + v * s))
    def Y(v): return int(round(g + v * s))
    for lx in (-5, -3, 3, 5):
        c.R(X(lx), Y(-5), X(lx), Y(0), "#F4F4F4"); c.P(X(lx), Y(-2), "#1A1A1A"); c.P(X(lx), Y(0), "#1A1A1A")
    c.poly([(X(-7), Y(-11)), (X(6), Y(-11)), (X(7), Y(-5)), (X(-7), Y(-5))], "#F4F4F4")
    for sx in range(-6, 7, 2): c.R(X(sx), Y(-11), X(sx), Y(-5), "#1A1A1A")
    c.poly([(X(5), Y(-11)), (X(8), Y(-11)), (X(11), Y(-15)), (X(9), Y(-16))], "#F4F4F4"); c.R(X(8), Y(-15), X(9), Y(-12), "#1A1A1A")
    c.poly([(X(9), Y(-16)), (X(13), Y(-15)), (X(13), Y(-13)), (X(10), Y(-13))], "#F4F4F4"); c.P(X(13), Y(-14), "#1A1A1A")
    c.R(X(8), Y(-17), X(8), Y(-15), "#1A1A1A"); c.line(X(-7), Y(-10), X(-9), Y(-6), "#1A1A1A")


def _rhino(c, x, g, s=1.0):
    def X(v): return int(round(x + v * s))
    def Y(v): return int(round(g + v * s))
    B, D, L = "#8D939C", "#5E646E", "#B5BBC4"
    for lx in (-7, -4, 4, 7): c.R(X(lx), Y(-5), X(lx) + 1, Y(0), D)
    c.poly([(X(-9), Y(-12)), (X(0), Y(-14)), (X(8), Y(-12)), (X(9), Y(-5)), (X(-9), Y(-5))], B)
    c.poly([(X(-9), Y(-8)), (X(9), Y(-8)), (X(9), Y(-5)), (X(-9), Y(-5))], D)
    c.poly([(X(-9), Y(-12)), (X(-2), Y(-14)), (X(-4), Y(-9)), (X(-9), Y(-9))], L)
    c.poly([(X(8), Y(-12)), (X(15), Y(-8)), (X(15), Y(-4)), (X(9), Y(-5))], B); c.line(X(15), Y(-8), X(9), Y(-5), D)
    c.poly([(X(14), Y(-8)), (X(17), Y(-12)), (X(15), Y(-7))], "#D9D2C6"); c.P(X(11), Y(-9), "#1A1A1A")
    c.poly([(X(9), Y(-12)), (X(11), Y(-13)), (X(12), Y(-10)), (X(9), Y(-10))], D)


def _acacia(c, x, g, h, w, seed):
    r = random.Random(seed)
    TR = "#4A3220"
    c.R(x - 1, g - h, x, g, TR); c.line(x, g - h * 0.5, x - w // 3, g - h - 2, TR); c.line(x, g - h * 0.55, x + w // 3, g - h - 1, TR)
    cy = g - h - 2
    for k in range(int(w * 1.3)):
        a = r.random() * math.tau; rr = math.sqrt(r.random()); px = x + math.cos(a) * w * rr; py = cy + math.sin(a) * (w * 0.16) * rr
        c.disc(int(px), int(py), r.randint(2, 4), "#46702E")
    for k in range(int(w * 1.1)):
        a = r.random() * math.tau; rr = math.sqrt(r.random()); px = x + math.cos(a) * w * 0.95 * rr; py = cy - 1 + math.sin(a) * (w * 0.14) * rr
        c.disc(int(px) - 1, int(py) - 1, r.randint(1, 3), "#6E9A3E")
    for k in range(int(w * 0.5)):
        a = r.random() * math.tau; rr = math.sqrt(r.random()); c.P(int(x + math.cos(a) * w * 0.8 * rr) - 2, int(cy - 3 + math.sin(a) * (w * 0.1) * rr), "#A8C860")


def nairobi2(path):
    c = CO(8); HOR = 120
    sky(c, HOR + 8 + 4); c.go()
    rnd = random.Random(33)
    HZ = ("#C9D2E6", "#AEB9D4", "#8F9CBF", "#7380A8")
    # distant Nairobi skyline (hazy), KICC drum in the middle
    for x0, x1, top in ((60, 68, 100), (70, 80, 92), (82, 90, 104), (92, 100, 96), (102, 112, 90), (114, 122, 100), (126, 134, 94),
                        (178, 188, 98), (190, 198, 90), (200, 210, 102), (212, 220, 96), (222, 232, 104), (234, 242, 98), (244, 254, 106)):
        block(c, x0, x1, top, HOR + 2, HZ, rnd, 0.1)
    c.R(107, 82, 107, 90, "#B0BAD0"); c.R(196, 82, 196, 90, "#B0BAD0")
    cx = 152
    for y in range(80, HOR + 3):
        hw_ = 7
        for x in range(cx - hw_, cx + hw_ + 1):
            u = (x - cx + hw_) / float(2 * hw_)
            c.P(x, y, "#E4E0D8" if u < 0.28 else "#C8C2B6" if u < 0.72 else "#9A9488")
        if y % 2 == 0: c.R(cx - hw_ + 2, y, cx + hw_ - 2, y, "#B8B2A6")
    c.R(cx - 9, 76, cx + 9, 80, "#A8B0BE"); c.R(cx - 9, 76, cx + 9, 76, "#D8DEE8"); c.R(cx - 5, 72, cx + 5, 76, "#8E96A6"); c.R(cx, 66, cx, 72, "#B0B8C6")
    for x in range(cx - 7, cx + 8, 4): c.R(x, 84, x + 1, 90, WIN)
    c.R(96, HOR - 2, 260, HOR + 3, "#98A4C0")
    # savanna bands
    BANDS = ("#B9B27A", "#C7B062", "#C4A956", "#BC9E4C", "#B08F42", "#A58538")
    for y in range(HOR + 2, 172):
        t = (y - HOR - 2) / float(172 - HOR - 2); c.R(0, y, W - 1, y, BANDS[min(len(BANDS) - 1, int(t * len(BANDS)))])
    c.R(0, HOR + 2, W - 1, HOR + 3, "#8FA070")
    # rolling green belt of bush far away
    for x in range(0, W, 6): c.disc(x + 3, HOR + 3, 3 + (x % 5) // 2, "#5E8244")
    # dirt road
    c.poly([(0, 160), (120, 134), (150, 134), (40, 172), (0, 172)], "#C99D68"); c.poly([(0, 160), (120, 134), (122, 135), (0, 163)], "#E3C08C")
    # grass tufts
    for _ in range(260):
        x = rnd.randint(0, W - 1); y = rnd.randint(HOR + 6, 171); h_ = 1 + (y - HOR) // 20
        c.R(x, y - h_, x, y, "#8E7A32" if rnd.random() < .5 else "#E0C676")
    # acacias
    _acacia(c, 22, 140, 16, 20, 1); _acacia(c, 258, 138, 14, 17, 2); _acacia(c, 300, 134, 11, 13, 3); _acacia(c, 196, 128, 8, 10, 4)
    # animals
    _giraffe(c, 84, 150, 1.25, rnd); _giraffe(c, 124, 158, 1.55, rnd); _giraffe(c, 50, 144, 1.0, rnd)
    _rhino(c, 214, 150, 1.0); _zebra(c, 246, 160, 1.3); _zebra(c, 276, 164, 1.2); _zebra(c, 168, 156, 0.8)
    # foreground bush + tall grass
    for bx in (6, 36, 300, 316): c.disc(bx, 170, 5, "#5E8244"); c.disc(bx - 1, 168, 3, "#86AE54")
    c.save(path)
    return c.im.copy()


# ================================================================== RIO DE JANEIRO (Christ the Redeemer, from the aerial photo)
def _jag(pts, amp, seed, step=6):
    r = random.Random(seed); out = []
    for i in range(len(pts)):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
        n = max(1, int(math.hypot(x1 - x0, y1 - y0) / step))
        for k in range(n):
            t = k / float(n)
            out.append((x0 + (x1 - x0) * t + r.uniform(-amp, amp), y0 + (y1 - y0) * t + r.uniform(-amp * .6, amp * .6)))
    return out


def _cr(pts, n=8):
    out = []; m = len(pts)
    for i in range(m):
        p0, p1, p2, p3 = pts[(i - 1) % m], pts[i], pts[(i + 1) % m], pts[(i + 2) % m]
        for k in range(n):
            t = k / float(n); t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    return out


def _cyl(c, pts, cols, cuts):
    """shade a polygon across its width: lit left edge -> deep shade right edge (cylinder look)"""
    from PIL import ImageDraw
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon([(int(a), int(b) + c.dy) for a, b in pts], fill=255); px = mk.load()
    for y in range(H):
        xs = [x for x in range(W) if px[x, y]]
        if not xs: continue
        x0, x1 = xs[0], xs[-1]; w = max(1, x1 - x0)
        for x in xs:
            u = (x - x0) / float(w); i = 0
            while i < len(cuts) and u >= cuts[i]: i += 1
            c.im.putpixel((x, y), hx(cols[i]))


def _vshade(c, pts, cols, cuts):
    """shade a polygon top -> bottom (top lit, underside in shade)"""
    from PIL import ImageDraw
    mk = Image.new("L", (W, H), 0); ImageDraw.Draw(mk).polygon([(int(a), int(b) + c.dy) for a, b in pts], fill=255); px = mk.load()
    ys = [p[1] for p in pts]; y0, y1 = min(ys), max(ys)
    for y in range(H):
        u = ((y - c.dy) - y0) / float(max(1, y1 - y0)); i = 0
        while i < len(cuts) and u >= cuts[i]: i += 1
        for x in range(W):
            if px[x, y]: c.im.putpixel((x, y), hx(cols[i]))


def rio(path):
    c = CO(0)
    sky(c, 66); c.go()
    rnd = random.Random(71)
    # ocean + islands
    sea2(c, 66, 120, ["#4F86C8", "#4478BC", "#386AAE", "#2F5E9E", "#295390"], 4, "#7FB0E4", "#3A6CB0")
    c.R(0, 66, W - 1, 67, "#8FB8E0")
    for x0, x1, y0, h_ in ((20, 52, 86, 7), (46, 94, 78, 5), (66, 112, 82, 4), (150, 170, 80, 3)):
        c.poly([(x0, y0 + h_), (x0 + 6, y0), (x1 - 6, y0 - h_ // 2), (x1, y0 + h_)], "#4A5A44"); c.line(x0 + 6, y0, x1 - 6, y0 - h_ // 2, "#7E8E6A")
        c.line(x0 + 7, y0 + 1, x1 - 8, y0 - h_ // 2 + 1, "#5E6E52")
    # city strip along the coast
    for x0 in range(0, 215, 5):
        h_ = rnd.randint(5, 14) if 20 < x0 < 190 else rnd.randint(4, 8); tone = rnd.choice(("#E8DCCB", "#D6C8B2", "#F2EADB", "#C9B9A2"))
        c.R(x0, 108 - h_, x0 + 4, 112, tone); c.R(x0 + 3, 108 - h_, x0 + 4, 112, "#A89880")
        for wy in range(108 - h_ + 2, 111, 3):
            if rnd.random() < .6: c.P(x0 + 1, wy, WIN)
    c.R(0, 111, 215, 113, "#E3D8C2")

    # ---- Two Brothers: rounded twin peaks, sun-lit left faces, curved ridges and gullies, forest creeping up the base
    mtn = [(196, 112), (206, 102), (218, 92), (230, 84), (240, 77), (248, 71), (254, 67), (259, 65), (264, 65), (267, 68), (269, 73), (271, 78), (273, 80),
           (276, 77), (279, 72), (283, 69), (287, 68), (291, 70), (294, 74), (299, 81), (306, 89), (314, 96), (320, 100), (320, 112)]
    c.poly(mtn, "#7A4E34")
    Lr = [(260, 65), (259, 72), (257, 80), (254, 88), (251, 96), (247, 104), (243, 112)]          # L ridge (curved)
    Rr = [(287, 68), (286, 74), (284, 82), (282, 90), (279, 98), (275, 106), (271, 112)]          # R ridge
    c.poly(mtn[:9] + Lr[::-1][:-1] + [(196, 112)], "#D49A66")
    c.poly([(196, 112), (206, 102), (218, 92), (230, 84), (240, 77), (232, 92), (222, 104), (212, 112)], "#C48A5A")
    c.poly([(240, 77), (248, 71), (254, 67), (251, 76), (244, 86), (236, 94), (232, 92)], "#E2AC78")      # sun-struck upper left shoulder
    c.poly(Lr + [(271, 112), (273, 80), (271, 78), (269, 73), (267, 68), (264, 65), (260, 65)], "#93603F")    # L peak shaded flank
    c.poly([(273, 80), (276, 77), (279, 72), (283, 69), (287, 68)] + Rr[1:] + [(271, 112), (275, 100)], "#BE8456")  # R peak lit face
    c.poly(mtn[13:] + [(320, 112)] + Rr[::-1] + [(287, 68)], "#7A4E34")                                    # R peak deep shade
    c.poly([(291, 70), (294, 74), (299, 81), (306, 89), (314, 96), (320, 100), (320, 106), (308, 98), (296, 86)], "#8E5A3C")  # sky-lit rim
    # dithered ridge transitions (no hard geometric edges)
    for ridge, lit, shd in ((Lr, "#D49A66", "#93603F"), (Rr, "#BE8456", "#7A4E34")):
        for (x0, y0), (x1, y1) in zip(ridge, ridge[1:]):
            for y in range(y0, y1 + 1):
                x = x0 + (x1 - x0) * (y - y0) / float(max(1, y1 - y0))
                for dx in (-2, -1, 0, 1, 2):
                    if (int(x) + dx + y) % 2 == 0 and abs(dx) <= 2 - ((y + dx) % 2): c.P(int(x) + dx, y, lit if dx < 0 else shd)
    for (x0, y0), (x1, y1) in zip(mtn[:10], mtn[1:10]): c.line(x0, y0, x1, y1, "#F0C79A")
    for (x0, y0), (x1, y1) in zip(mtn[10:15], mtn[11:15]): c.line(x0, y0, x1, y1, "#E3A877")
    # gullies, curved, and a few bare-rock streaks
    for gx, gy0, gy1, col in ((232, 86, 110, "#A8703F"), (240, 80, 108, "#B07A4A"), (250, 84, 106, "#7A4E34"), (264, 80, 110, "#5E3A28"), (268, 84, 108, "#6A4430"),
                              (278, 86, 108, "#9A6840"), (291, 80, 108, "#5E3A28"), (302, 90, 108, "#5E3A28"), (220, 94, 110, "#B07A4A")):
        for k in range(gy1 - gy0):
            c.P(gx - int(k * 0.12) + int(2 * math.sin(k * 0.35 + gx)), gy0 + k, col)
    for _ in range(54):
        x = rnd.randint(204, 316); y = rnd.randint(72, 104)
        if y > 66 + abs(x - 272) * 0.5: c.P(x, y, "#4F8A48" if rnd.random() < .5 else "#E3A877" if x < 266 else "#5E3A28")
    # forest belt rising into the rock in tongues along the gullies
    for gx in (214, 226, 238, 248, 258, 266, 276, 288, 298, 308):
        h_ = rnd.randint(8, 18)
        for k in range(h_):
            w = int((h_ - k) * 0.45) + 1
            for dx in range(-w, w + 1):
                if rnd.random() < .78: c.P(gx + dx + int(1.5 * math.sin(k * .5 + gx)), 112 - k, "#3F7A44" if rnd.random() < .6 else "#2F6B34")
    c.poly([(176, 114), (206, 112), (240, 108), (284, 108), (320, 112), (320, 180), (176, 180)], "#2F6B34")
    for _ in range(260):
        x = rnd.randint(180, 319); y = rnd.randint(110, 178)
        c.disc(x, y, rnd.randint(2, 4), "#2A6030" if rnd.random() < .5 else "#3F8A44")
    for _ in range(90):
        x = rnd.randint(184, 318); y = rnd.randint(112, 150)
        c.disc(x - 1, y - 1, rnd.randint(1, 2), "#7CC24F")
    for _ in range(46):
        x = rnd.randint(250, 314); y = rnd.randint(108, 134); tone = rnd.choice(("#F2EADB", "#E8A33C", "#D9755A", "#8FD0E0"))
        c.R(x, y, x + 2, y + 1, tone)
    c.disc(246, 124, 10, "#6DB851"); c.R(236, 118, 256, 130, "#6DB851")
    for a in range(0, 360, 12): c.P(246 + int(round(math.cos(math.radians(a)) * 10)), 124 + int(round(math.sin(math.radians(a)) * 6)), "#E3D8C2")

    # ---- ground behind the lagoon: lawn, then the wooded hill under the platform (edge broken up into tree clumps)
    c.poly([(0, 112), (150, 112), (150, 180), (0, 180)], "#4F9A3F")
    c.R(0, 112, 150, 114, "#6E9A5A")
    for _ in range(200):
        x = rnd.randint(0, 148); y = rnd.randint(116, 178); c.R(x, y, x + rnd.randint(1, 3), y, "#5BA847" if rnd.random() < .5 else "#438A35")
    c.poly([(116, 118), (150, 114), (206, 112), (240, 112), (270, 146), (270, 180), (126, 180), (120, 150)], "#2F6B34")
    for _ in range(120):
        x = rnd.randint(124, 230); y = rnd.randint(114, 150); c.disc(x, y, rnd.randint(2, 3), "#2A6030" if rnd.random() < .5 else "#4F9A48")
    for _ in range(70):                                    # ragged left edge of the hill: tree clumps spilling onto the lawn
        y = rnd.randint(118, 178); x = int(116 + (y - 118) * 0.12 + rnd.randint(-9, 5))
        c.disc(x, y, rnd.randint(2, 4), rnd.choice(("#2A6030", "#2F6B34", "#3F8A44", "#4F9A48"))); c.P(x - 1, y - 1, "#79BF52")

    # ---- the lagoon: irregular water body, sandy city side, reedy / wooded banks, depth bands, reflections, headland, sailboats
    ctrl = [(0, 116), (20, 115), (44, 119), (68, 116), (94, 119), (114, 125), (130, 132), (142, 141), (140, 151), (130, 158), (112, 163), (100, 158), (90, 153), (80, 157), (66, 164), (46, 170), (22, 168), (0, 170)]
    lag = _cr(_jag(ctrl, 1.6, 5, 10), 5)
    c.poly(lag, "#7DB4E2")
    cx0, cy0 = 72, 146
    for sc, col in ((0.93, "#6AA2D6"), (0.82, "#5790CA"), (0.70, "#487DB8"), (0.57, "#3A68A3"), (0.42, "#2F5890")):
        c.poly([(cx0 + (x - cx0) * sc, cy0 + (y - cy0) * sc * 0.92 - (1 - sc) * 3) for x, y in lag], col)
    wm = pmask(lag)
    for _ in range(95):
        x = rnd.randint(2, 142); y = rnd.randint(118, 164); ln = rnd.randint(2, 6)
        if all(0 <= x + k < W and wm[x + k, y] for k in (0, ln)): c.R(x, y, x + ln, y, "#9CC8EE" if rnd.random() < .6 else "#2F5890")
    for x in range(126, 143, 3):
        for y in range(130, 158, 4):
            if wm[x, y] and wm[x, y + 2] and rnd.random() < .45: c.R(x, y, x, y + rnd.randint(1, 3), "#2F5A6A")
    for x in range(6, 120, 4):
        if wm[x, 119] and rnd.random() < .75:
            c.R(x, 118, x, 121 + rnd.randint(0, 3), "#CFC2AA" if rnd.random() < .6 else "#B8A98E")
            if rnd.random() < .5: c.P(x, 120, WIN)
    # banks: foam inside, then (sand on the city side | dark green + reeds elsewhere), then a second ragged ring of grass clumps
    for y in range(114, 174):
        for x in range(1, 150):
            if wm[x, y] and not (wm[x - 1, y] and wm[x + 1, y] and wm[x, y - 1] and wm[x, y + 1]):
                c.P(x, y, "#B5DBF2" if rnd.random() < .8 else "#7DB4E2")
            elif (not wm[x, y]) and (wm[x - 1, y] or wm[x + 1, y] or wm[x, y - 1] or wm[x, y + 1]):
                if y < 124: c.P(x, y, "#E3D8C2" if rnd.random() < .7 else "#CFC2AA")
                else: c.P(x, y, "#2F6B34" if rnd.random() < .6 else "#438A35" if rnd.random() < .6 else "#E3D8C2")
    for y in range(114, 174):
        for x in range(2, 148):
            if (not wm[x, y]) and (wm[x - 2, y] or wm[x + 2, y] or wm[x, y - 2] or wm[x, y + 2]) and y > 123 and rnd.random() < .35:
                c.P(x, y, "#2A6030" if rnd.random() < .5 else "#79BF52")
    for _ in range(36):                                     # reeds poking out of the shallows
        x = rnd.randint(4, 140); y = rnd.randint(120, 164)
        if wm[x, y] and not (wm[x - 3, y] and wm[x + 3, y] and wm[x, y - 3] and wm[x, y + 3]): c.R(x, y - rnd.randint(1, 3), x, y, "#2F6B34"); c.P(x, y - 3, "#79BF52")
    # wooded headland reaching into the lagoon
    pen = _cr(_jag([(0, 128), (14, 126), (30, 129), (46, 134), (57, 141), (58, 150), (48, 157), (32, 158), (14, 157), (0, 160)], 1.2, 9, 8), 5)
    c.poly(pen, "#2A6030"); c.poly([(x - 1, y - 2) for x, y in pen if y < 150], "#3B7D3F")
    pm = pmask(pen)
    for y in range(124, 162):
        for x in range(1, 66):
            if pm[x, y] and not (pm[x - 1, y] and pm[x + 1, y] and pm[x, y - 1] and pm[x, y + 1]) and rnd.random() < .7: c.P(x, y, "#CFE3B0" if rnd.random() < .4 else "#E3D8C2")
    for _ in range(34): c.disc(rnd.randint(4, 52), rnd.randint(131, 153), rnd.randint(2, 3), "#2F6B34" if rnd.random() < .5 else "#4F9A48")
    for _ in range(18): c.disc(rnd.randint(6, 48), rnd.randint(130, 150), 1, "#8ED058")
    for x, y in ((14, 140), (28, 136), (40, 144)): c.disc(x, y, 3, "#3F8A44"); c.disc(x - 1, y - 1, 2, "#79BF52"); c.P(x - 1, y - 2, "#C4EE80")
    for bx, by, k in ((92, 134, 1.0), (116, 148, 0.8), (74, 150, 0.8)):
        h = int(8 * k)
        c.R(bx - 4, by + 1, bx + 4, by + 2, "#243050"); c.R(bx - 3, by + 2, bx + 3, by + 2, "#3A4A70")
        c.R(bx, by - h, bx, by, "#9AA4B8")
        c.poly([(bx - 1, by - h + 1), (bx - 1, by - 1), (bx - int(5 * k) - 1, by - 1)], "#FFFFFF"); c.poly([(bx + 1, by - h + 3), (bx + 1, by - 1), (bx + int(4 * k) + 1, by - 1)], "#DCE6F2")
    cable(c, [(0, 167), (40, 164), (80, 161), (112, 155), (126, 145)], "#E3D8C2")

    # ---- rock-face platform
    c.poly([(132, 164), (144, 150), (172, 138), (240, 136), (264, 148), (272, 180), (132, 180)], "#8A8478")
    for k in range(9): c.line(150 + k * 13, 152, 146 + k * 14, 180, "#6A645A")
    c.poly([(144, 150), (170, 138), (240, 136), (262, 146), (236, 150), (172, 150)], "#C9C4B8")
    c.R(172, 138, 242, 138, "#F2EEE4")
    for x in range(172, 242, 4): c.R(x, 138, x, 141, "#F2EEE4")
    c.R(172, 142, 242, 142, "#9A9488")
    c.poly([(144, 150), (122, 154), (110, 158), (118, 162), (140, 160), (150, 158)], "#C9C4B8")
    cable(c, [(150, 148), (122, 152), (108, 156)], "#F2EEE4"); cable(c, [(150, 158), (122, 162)], "#6A645A")

    # ---- Christ the Redeemer: complete figure (head, neck, shoulders, both arms with hands, robe), soapstone, warm light / cool shade
    PED = ("#5A5A64", "#3A3A44", "#26262E", "#14141A")
    c.poly([(220, 136), (252, 144), (236, 150), (206, 142)], "#6E6A60")
    shade_rect(c, 188, 106, 218, 134, PED, 4, 5)
    c.R(186, 104, 220, 107, "#6E6E78"); c.R(186, 104, 220, 104, "#9A9AA6"); c.R(186, 107, 220, 107, "#26262E")
    c.R(196, 114, 210, 130, "#2E2E38"); c.poly([(199, 130), (199, 120), (203, 116), (207, 120), (207, 130)], "#14141A")
    c.R(190, 130, 216, 136, "#4A4A54"); c.R(186, 134, 220, 138, "#8A8478"); c.R(186, 134, 220, 134, "#B5B0A4")
    SL, LM, SM, SC, SD, SO = "#FFF7DC", "#F0E8CE", "#E3DBC0", "#B3B2B6", "#7C7E92", "#4A4A5E"
    CUT = (0.10, 0.34, 0.54, 0.76, 0.93)
    # robe (long column flaring to the hem) with creases
    body = [(197, 42), (212, 42), (213, 60), (215, 82), (218, 104), (190, 104), (193, 82), (195, 60)]
    _cyl(c, body, (SL, LM, SM, SC, SD, "#5C5E74"), CUT)
    for fx, col in ((199, SM), (202, LM), (205, SC), (208, SM), (211, SD)):
        c.line(fx, 54, fx + int((fx - 204) * 0.5), 103, col)
    c.line(196, 54, 190, 104, SO); c.line(213, 54, 218, 104, SO)
    c.R(190, 100, 218, 104, SC); c.R(190, 103, 218, 104, SD)
    # shoulders / yoke and neck
    _cyl(c, [(201, 36), (207, 36), (212, 40), (212, 46), (197, 46), (197, 40)], (SL, LM, SM, SC, SD, "#5C5E74"), CUT)
    _cyl(c, [(202, 33), (206, 33), (207, 37), (201, 37)], (SL, SM, SC, SD), (0.25, 0.6, 0.85))
    c.R(202, 36, 206, 36, SC)
    # hair: shoulder-length, wavy, centre-parted, falling past the ears onto the shoulders (same soapstone, deeper carved strands)
    HL_, HM_, HD_, HO_ = "#D9D0B4", "#B4AB94", "#8C8778", "#5E5C70"
    hair = [(201, 18), (207, 18), (209, 19), (210, 22), (210, 31), (211, 37), (197, 37), (198, 31), (198, 22), (199, 19)]
    from PIL import ImageDraw as _ID
    hm = Image.new("L", (W, H), 0); _ID.Draw(hm).polygon([(int(a_), int(b_) + c.dy) for a_, b_ in hair], fill=255); hp = hm.load()
    for yy in range(18, 39):
        for xx in range(196, 213):
            if not hp[xx, yy + c.dy]: continue
            wv = int(round(1.2 * math.sin(yy * 0.85 + (0 if xx < 204 else 2))))
            k = (xx + wv) % 3                                    # carved wavy strands
            u = (xx - 198) / 13.0
            col = (HL_ if k == 0 else HM_ if k == 1 else HD_) if u < .45 else (HM_ if k == 0 else HD_ if k == 1 else HO_)
            if yy <= 20: col = HL_ if xx < 205 else HM_            # lit crown
            c.P(xx, yy, col)
    for xx in range(199, 211): c.P(xx, 37 + (xx % 2), HD_ if xx < 205 else HO_)    # wavy hair ends on the shoulders
    for (x0, y0), (x1, y1) in zip([(201, 17), (207, 17), (209, 18), (210, 21), (210, 31), (211, 37)], [(207, 17), (209, 18), (210, 21), (210, 31), (211, 37), (211, 38)]): c.line(x0, y0, x1, y1, SO)
    for (x0, y0), (x1, y1) in zip([(201, 17), (199, 18), (198, 21), (198, 31), (197, 37)], [(199, 18), (198, 21), (198, 31), (197, 37), (197, 38)]): c.line(x0, y0, x1, y1, SO)
    c.line(204, 18, 204, 23, HO_)                                 # centre parting
    # neck
    for y in range(34, 39):
        for x in range(202, 207):
            u = (x - 202) / 4.0; c.P(x, y, SM if u < .3 else SC if u < .7 else SD)
    # face (oval, turned a little to the light): fringe, brows, deep-set eyes, nose, moustache, short beard
    for y, hw in zip(range(22, 36), (2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1)):
        for x in range(204 - hw, 204 + hw + 1):
            u = (x - (204 - hw)) / float(max(1, 2 * hw)); c.P(x, y, SL if u < .25 else LM if u < .5 else SM if u < .8 else SC)
    for x in range(201, 208): c.P(x, 22, HM_ if x % 2 else HD_); c.P(x, 23, HD_ if x < 204 else HO_)   # fringe either side of the parting
    c.P(204, 22, HO_); c.P(204, 23, HO_)
    c.R(201, 26, 203, 26, SC); c.R(205, 26, 207, 26, SD)             # brows
    c.P(202, 27, SO); c.P(206, 27, SO); c.P(203, 27, SD); c.P(205, 27, SD)   # deep-set eyes
    c.P(204, 27, SC); c.P(204, 28, SC); c.P(204, 29, SC); c.P(205, 29, SD); c.P(204, 30, SD)   # nose
    c.R(202, 31, 206, 31, SC); c.R(203, 32, 205, 32, SD)             # moustache + mouth
    c.poly([(202, 33), (206, 33), (205, 36), (204, 37), (203, 36)], SC)       # short beard
    c.P(203, 34, SM); c.P(203, 35, SM); c.P(205, 34, SD); c.P(205, 35, SD); c.P(204, 36, SD)
    # arms (mirrored about the body axis), sleeves flare toward the cuffs, top-lit with shadowed undersides
    LA = [(197, 38), (188, 39), (180, 41), (175, 42), (175, 47), (181, 48), (197, 50)]
    RA = [(409 - x, y) for x, y in LA]
    _vshade(c, LA, (SL, LM, SM, SC, SD), (0.16, 0.38, 0.62, 0.84)); _vshade(c, RA, (SL, LM, SM, SC, SD), (0.16, 0.38, 0.62, 0.84))
    for ax in (182, 187, 192): c.R(ax, 40, ax, 47, SC); c.R(ax + 1, 40, ax + 1, 44, SL)
    for ax in (227, 222, 217): c.R(ax, 40, ax, 47, SC); c.R(ax + 1, 40, ax + 1, 44, SL)
    for (x0, y0), (x1, y1) in zip(LA[:5], LA[1:5]): c.line(x0, y0 - 1, x1, y1 - 1, SO)
    for (x0, y0), (x1, y1) in zip(RA[:5], RA[1:5]): c.line(x0, y0 - 1, x1, y1 - 1, SO)
    c.line(175, 48, 197, 51, SO); c.line(234, 48, 212, 51, SO)
    # hands: straight continuation of the arms, open palm forward, fingers together and straight, thumb up along the top (real proportions: ~12 cells long, ~6 tall)
    def hand(sg):
        def X(u): return 175 - u if sg < 0 else 234 + u
        pix = {}
        for u in range(0, 6):                                                     # palm + heel
            for y, col in zip(range(42, 48), (SL, LM, SM, SM, SC, SD)): pix[(u, y)] = col
        for u in range(1, 8): pix[(u, 41)] = SL if u < 5 else LM                  # thumb, lying along the top
        for u in range(6, 10): pix[(u, 42)] = SD                                  # crevice between thumb and first finger
        for y, L, col in ((43, 5, LM), (44, 6, SC), (45, 5, LM), (46, 4, SC)):    # index, middle, ring, little finger (alternating tone = separate fingers)
            for u in range(6, 6 + L): pix[(u, y)] = col
            pix[(5 + L, y)] = SL if col != SC else SM                             # lit fingertip
        for u, y in list(pix): c.P(X(u), y, pix[(u, y)])
        for u, y in list(pix):                                                    # outline every exposed edge
            for du, dy in ((1, 0), (0, 1), (0, -1), (-1, 0)):
                n = (u + du, y + dy)
                if n not in pix and n[0] >= 0: c.P(X(n[0]), n[1], SO)
        for y in range(42, 48): c.P(X(0), y, SC)                                   # cuff edge
    hand(-1); hand(1)
    # shadow of the arms on the robe
    c.R(198, 50, 211, 51, SC); c.R(199, 52, 210, 52, SM)

    # foreground forest canopy over the cliff base
    for cx_, cy_, rx_, seed in ((40, 172, 40, 5), (110, 176, 46, 6), (180, 176, 40, 7), (250, 176, 44, 8), (310, 174, 30, 9)):
        canopy(c, cx_, cy_, rx_, 9, seed, "#1F5A2A", "#2E8B3A", "#79BF52", "#C4EE80")
    for dx_, dy_, dr_ in ((104, 168, 12), (116, 164, 13), (128, 168, 12), (110, 175, 12), (124, 175, 12)): c.disc(dx_, dy_, dr_, "#1F5A2A")
    c.R(96, 172, 136, 180, "#1F5A2A")
    for cx_, cy_, rx_, seed in ((108, 168, 16, 21), (126, 170, 16, 22)):
        canopy(c, cx_, cy_, rx_, 8, seed, "#1F5A2A", "#2E8B3A", "#79BF52", "#C4EE80")
    c.save(path)
    return c.im.copy()


# ================================================================== MCMURDO STATION (Antarctica)
def _ridge(pts, amp, seed, step=4):
    r = random.Random(seed); out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(abs(x1 - x0) / step))
        for k in range(n):
            t = k / float(n); out.append((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + r.uniform(-amp, amp)))
    out.append(pts[-1]); return out


def _dith(c, line, left_col, right_col, rnd, w=2):
    """checker-dithered terminator band along a steep polyline (lit on the left, shade on the right)"""
    for (x0, y0), (x1, y1) in zip(line, line[1:]):
        for y in range(int(y0), int(y1) + 1):
            x = x0 + (x1 - x0) * (y - y0) / float(max(1, y1 - y0))
            for dx in range(-w, w + 1):
                if (int(x) + dx + y) % 2 == 0 and abs(dx) <= w - ((y + dx) % 2): c.P(int(x) + dx, y, left_col if dx < 0 else right_col)


def mcmurdo(path):
    c = CO(0)
    sky(c, 100); c.go()
    rnd = random.Random(88)
    # ---- sea ice first (so the mountains can fade into it): wavy tone bands, cracks and wind-scoured streaks
    for y in range(100, 180):
        for x in range(W):
            t = (y - 100) / 80.0 + 0.035 * math.sin(x * 0.045 + y * 0.18) + 0.02 * math.sin(x * 0.13 - y * 0.3)
            c.im.putpixel((x, y), hx("#DDE9F6" if t < .12 else "#CFDEF1" if t < .3 else "#BED2EA" if t < .5 else "#AFC6E3" if t < .72 else "#9FB9DC"))
    for _ in range(90):
        x = rnd.randint(0, 316); y = rnd.randint(104, 178); ln = rnd.randint(3, 16)
        c.R(x, y, x + ln, y, "#FFFFFF" if rnd.random() < .55 else "#8FAAD2")
    for pts in (((120, 152), (146, 146), (170, 136), (196, 132), (232, 129)), ((20, 172), (60, 166), (100, 158), (130, 152)), ((250, 168), (276, 160), (300, 150), (319, 142))):
        rp = _ridge(list(pts), 1.4, len(pts) * 7, 4)
        for (x0, y0), (x1, y1) in zip(rp, rp[1:]): c.line(x0, y0, x1, y1, "#7E94B6"); c.line(x0, y0 - 1, x1, y1 - 1, "#F4F8FC")     # pressure ridge: dark crack + lit lip
    # ---- Royal Society Range (far): jagged ridge, couloirs, haze foot
    base = _ridge([(0, 98), (10, 90), (20, 92), (30, 84), (40, 80), (48, 86), (56, 82), (64, 88), (74, 82), (84, 90), (94, 86), (104, 92), (120, 95), (140, 98), (160, 100)], 2.0, 3, 4)
    c.poly(base + [(160, 101), (0, 101)], "#C5D4E8")
    for i in range(0, len(base), 2):
        x, y = base[i]; ln = rnd.randint(5, 12)
        for k in range(ln): c.P(int(x) + (k // 4), int(y) + 1 + k, "#9DB2D0" if (i // 2) % 2 == 0 else "#DDE8F4")
    for (x0, y0), (x1, y1) in zip(base, base[1:]): c.line(x0, y0, x1, y1, "#FFFFFF")
    # ---- Mount Erebus (right): broken flanks, curved terminator with dithering, ribs of glacier, foot dissolving into the ice
    L = _ridge([(130, 104), (160, 98), (190, 86), (214, 70), (232, 58), (246, 51), (253, 47)], 2.6, 5, 4)
    R = _ridge([(255, 47), (266, 54), (284, 66), (302, 80), (320, 91)], 2.6, 6, 4)
    c.poly(L + R + [(320, 104), (130, 104)], "#DDE8F4")
    T1 = _ridge([(254, 48), (252, 62), (248, 76), (243, 90), (238, 104)], 1.4, 7, 4)
    T2 = [(x + 16 * (y - 47) / 57.0, y) for x, y in T1]
    c.poly(L + T1[1:] + [(130, 104)], "#FFFFFF")
    c.poly(T1 + T2[::-1], "#C5D4E8"); c.poly(R + [(320, 104)] + T2[::-1] + [(255, 47)], "#9DB2D0")
    _dith(c, T1, "#FFFFFF", "#C5D4E8", rnd); _dith(c, T2, "#C5D4E8", "#9DB2D0", rnd)
    for k, (sg, drift, col, y1) in enumerate(((-1, .9, "#C5D4E8", 92), (-1, 1.7, "#C5D4E8", 98), (-1, 2.6, "#C5D4E8", 94), (1, .6, "#7E94B6", 90), (1, 1.3, "#7E94B6", 98), (1, 2.0, "#7E94B6", 94))):
        x = 254.0; y = 52.0 + k
        while y < y1:
            x += sg * drift * 0.5; y += 1.0; c.P(int(x + 1.5 * math.sin(y * .22 + k)), int(y), col)
    for (x0, y0), (x1, y1) in zip(L, L[1:]): c.line(x0, y0, x1, y1, "#FFFFFF")
    for (x0, y0), (x1, y1) in zip(R[:4], R[1:4]): c.line(x0, y0, x1, y1, "#E6EEF6")
    # foot fade: mountains dissolve into the sea ice over ~9 rows instead of ending on a straight line
    for x in range(128, W):
        src = c.im.getpixel((x, 99)); src = tuple(int(v * .6 + w_ * .4) for v, w_ in zip(src, hx("#DDE9F6")))
        for y in range(100, 108):
            if rnd.random() < 1 - (y - 99) / 8.0: c.im.putpixel((x, y), src)
    # ---- open-water channel around the pier and ship, with a lit ice lip and drifting floes
    ch = _cr(_jag([(196, 127), (214, 123), (240, 122), (268, 125), (296, 131), (319, 137), (319, 153), (300, 159), (268, 157), (240, 153), (214, 147), (200, 139)], 1.6, 11, 9), 5)
    c.poly([(x - 1, y - 1) for x, y in ch], "#F4F8FC"); c.poly(ch, "#3F6BA6")
    cm = pmask(ch)
    c.poly([(256 + (x - 256) * .82, 140 + (y - 140) * .72) for x, y in ch], "#2F5890")
    for _ in range(46):
        x = rnd.randint(198, 318); y = rnd.randint(124, 157)
        if cm[x, y] and cm[min(W - 1, x + 5), y]: c.R(x, y, x + rnd.randint(2, 5), y, "#6E9ACA" if rnd.random() < .6 else "#1F4A7E")
    for _ in range(11):
        x = rnd.randint(200, 316); y = rnd.randint(126, 156)
        if cm[x, y] and cm[x + 3, y + 1] and cm[x - 3, y - 1]: c.R(x - 2, y, x + 3, y + 1, "#F4F8FC"); c.R(x - 1, y - 1, x + 1, y - 1, "#E6EEF6"); c.R(x - 2, y + 1, x + 3, y + 1, "#B9CCE2")
    # ---- Hut Point peninsula: organic shoreline, dark volcanic ground with gravel, snow drifts, ice foot and blown dust on the ice
    gc = [(0, 126), (30, 121), (60, 117), (92, 112), (124, 109), (150, 107), (176, 108), (196, 109), (210, 113), (211, 120), (198, 126), (184, 131), (170, 135), (150, 139), (128, 144), (104, 150), (80, 158), (54, 166), (28, 172), (0, 178)]
    gnd = _cr(_jag(gc, 1.5, 21, 9), 5)
    c.poly(gnd, "#4A3A34"); gm = pmask(gnd)
    top = [(x, y) for x, y in gnd if y < 128 and x < 205] 
    for _ in range(260):
        x = rnd.randint(0, 211); y = rnd.randint(106, 178)
        if gm[x, y]:
            u = (y - 106) / 72.0
            c.P(x, y, "#6E5648" if (rnd.random() < .5 - u * .45) else "#8E7262" if rnd.random() < .5 else "#2E241F")
    for y in range(104, H):                                   # ice foot + tide crack + dust spilling onto the ice
        for x in range(1, 212):
            if not gm[x, y] and any(gm[min(W - 1, x + dx), min(H - 1, y + dy)] for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1))):
                c.P(x, y, "#E6EEF6" if rnd.random() < .7 else "#B9CCE2")
            elif not gm[x, y] and any(gm[min(W - 1, x + dx), min(H - 1, y + dy)] for dx, dy in ((-3, 0), (3, 0), (0, -3), (0, 3), (-2, 2), (2, 2))) and rnd.random() < .22:
                c.P(x, y, "#8A98B2" if rnd.random() < .5 else "#5E5468")
    rp = _ridge([(0, 180), (28, 174), (54, 168), (80, 160), (104, 152), (128, 146), (150, 141), (170, 137), (186, 133), (200, 128)], 1.0, 31, 5)
    for (x0, y0), (x1, y1) in zip(rp, rp[1:]):
        for t in range(0, 5):
            xx = x0 + (x1 - x0) * t / 5.0; yy = y0 + (y1 - y0) * t / 5.0
            if not gm[int(xx), int(yy) - 1]: c.P(int(xx), int(yy) + 2, "#7E94B6")
    # gravel road threading between the buildings
    rd = _ridge([(0, 168), (26, 160), (52, 150), (72, 144), (96, 138), (124, 132), (150, 127), (176, 122), (198, 119)], 1.0, 41, 4)
    for (x0, y0), (x1, y1) in zip(rd, rd[1:]): c.line(x0, y0 + 1, x1, y1 + 1, "#2E241F"); c.line(x0, y0, x1, y1, "#8E7262")
    # snow drifts, ragged with a shaded underside
    for cx_, cy_, rx_, ry_ in ((20, 152, 14, 2), (62, 134, 11, 2), (104, 124, 13, 2), (152, 113, 15, 2), (40, 164, 10, 1), (130, 138, 9, 1)):
        pts = _cr(_jag([(cx_ - rx_, cy_), (cx_ - rx_ // 2, cy_ - ry_), (cx_ + rx_ // 2, cy_ - ry_), (cx_ + rx_, cy_), (cx_ + rx_ // 2, cy_ + ry_), (cx_ - rx_ // 2, cy_ + ry_)], 1.0, cx_, 5), 4)
        c.poly([(x + 1, y + 1) for x, y in pts], "#B9CCE2"); c.poly(pts, "#F4F8FC")
    # ---- Observation Hill: irregular volcanic ridge, sun face / shaded face with dithered terminator, snow in the gullies, scree fan
    ob = _ridge([(0, 116), (8, 104), (15, 96), (22, 87), (29, 80), (36, 72), (42, 66), (48, 62), (53, 59), (57, 58), (61, 60), (66, 65), (72, 71), (80, 79), (90, 88), (100, 97), (110, 105), (122, 113)], 1.5, 51, 3)
    c.poly(ob + [(122, 134), (0, 134)], "#5A4640")
    it = min(range(len(ob)), key=lambda i: ob[i][1])
    To = _ridge([(57, 58), (55, 72), (53, 86), (50, 100), (47, 116)], 1.0, 52, 4)
    c.poly(ob[:it + 1] + To[1:] + [(0, 134)], "#8E6E5E")
    c.poly(ob[it:] + [(122, 134), (47, 134)] + To[::-1], "#34262A")
    _dith(c, To, "#8E6E5E", "#5A4640", rnd, 2)
    c.poly(ob[it:] + [(122, 134), (60, 134), (60, 100)] + To[:3][::-1], "#4A3A3E") if False else None
    for (x0, y0), (x1, y1) in zip(ob[:it], ob[1:it + 1]): c.line(x0, y0, x1, y1, "#B89A88")
    for gx, gy in ((18, 100), (30, 92), (40, 84), (66, 82), (78, 90), (92, 100)):                 # gullies + snow tongues
        for k in range(16): c.P(gx + k // 3 + int(1.5 * math.sin(k * .6 + gx)), gy + k, "#2A1C20" if gx > 55 else "#6E5446")
        for k in range(7):
            w = max(0, 2 - k // 3)
            for dx in range(-w, w + 1): c.P(gx + k // 3 + dx + int(1.5 * math.sin(k * .6 + gx)), gy + k, "#F4F8FC" if dx <= 0 else "#B9CCE2")
    for _ in range(170):                                                                          # scree fan at the foot
        x = rnd.randint(0, 130); y = rnd.randint(100, 134)
        if y > 96 + x * 0.12 and rnd.random() < ((y - 96) / 38.0): c.P(x, y, "#8E6E5E" if rnd.random() < .5 else "#34262A")
    c.R(56, 49, 57, 58, "#2A1C14"); c.R(53, 52, 60, 53, "#2A1C14")
    # ---- station buildings on the slope (each with a ground shadow so nothing floats)
    SN = ("#FFFFFF", "#E6EEF6", "#B9CCE2", "#7E94B6")
    def bld(x, y, w_, h_, wall, roof, wins=True):
        c.R(x, y + h_ + 1, x + w_ + 2, y + h_ + 1, "#2E241F")
        c.R(x, y, x + w_, y + h_, wall[1]); c.R(x, y, x, y + h_, wall[0]); c.R(x + w_, y, x + w_, y + h_, wall[2])
        c.R(x - 1, y - 2, x + w_ + 1, y, roof[1]); c.R(x - 1, y - 2, x + w_ + 1, y - 2, roof[0])
        if wins:
            for wy in range(y + 3, y + h_ - 1, 4):
                for wx in range(x + 2, x + w_ - 1, 4): c.R(wx, wy, wx + 1, wy + 1, WIN)
    GRNW = ("#7CC090", "#4E9A68", "#2F6E48"); BRNW = ("#C9966A", "#9E6A44", "#6E4428"); TANW = ("#EAD7B2", "#CDB88C", "#9E8A62")
    REDW = ("#E4745A", "#B84A34", "#7E2E20"); GRYW = ("#C9D0D6", "#98A2AC", "#66707C"); BLUW = ("#8EC0E8", "#5E94C8", "#3A6A9C")
    DR = ("#7E8896", "#555E6C")
    bld(78, 118, 18, 12, TANW, DR); bld(98, 114, 22, 16, GRNW, DR); bld(122, 112, 18, 14, BRNW, DR); bld(142, 110, 24, 10, GRYW, DR)
    bld(60, 128, 22, 14, REDW, DR); bld(84, 126, 20, 14, TANW, DR); bld(106, 122, 16, 12, BLUW, DR); bld(126, 120, 20, 10, BRNW, DR)
    bld(40, 140, 24, 14, GRNW, DR); bld(66, 140, 18, 14, GRYW, DR); bld(10, 148, 26, 12, TANW, DR)
    bld(170, 108, 14, 8, REDW, DR, False)
    for tx in (150, 158, 166): c.R(tx, 120, tx + 6, 128, "#E8E4DC"); c.R(tx, 120, tx, 128, "#FFFFFF"); c.R(tx + 6, 120, tx + 6, 128, "#B5B0A4"); c.R(tx, 120, tx + 6, 120, "#FFFFFF"); c.R(tx, 129, tx + 7, 129, "#2E241F")
    dome(c, 190, 112, 6, 6, SN, fin=False); c.R(184, 112, 196, 115, "#B9CCE2")
    c.R(198, 113, 208, 119, "#C9A56E"); c.R(198, 113, 198, 119, "#E3C08C"); c.poly([(197, 113), (203, 107), (209, 113)], "#6E4E34"); c.R(202, 115, 204, 119, WIN); c.R(198, 120, 209, 120, "#2E241F")
    # ice pier + supply ship floating in the channel (no flags)
    c.R(206, 121, 236, 124, "#6A7482"); c.R(206, 121, 236, 121, "#9AA4B2")
    c.poly([(210, 130), (262, 130), (256, 140), (216, 140)], "#2E3A4A"); c.R(210, 128, 262, 130, "#C9482C"); c.R(228, 114, 246, 128, "#EDF0F2"); c.R(228, 114, 246, 114, "#FFFFFF")
    c.R(234, 106, 236, 114, "#8E9AA8"); c.R(232, 120, 242, 123, WIN)
    for x in range(230, 244, 3): c.P(x, 118, WIN)
    c.R(216, 141, 256, 141, "#1F4A7E")
    c.save(path)
    return c.im.copy()


if __name__ == "__main__":
    sf = sf2("/tmp/sf2.png"); strip(sf, "/tmp/sf2_tod.png", [(30, 92), (118, 34), (150, 76)], (170, 30), "SF")
    nb = nairobi2("/tmp/nairobi2.png"); strip(nb, "/tmp/nairobi2_tod.png", [(40, 96), (60, 30), (290, 100)], (230, 30), "Nairobi")
    ri = rio("/tmp/rio.png"); strip(ri, "/tmp/rio_tod.png", [(40, 60), (100, 20), (300, 40)], (60, 24), "Rio")
    mc = mcmurdo("/tmp/mcmurdo.png"); strip(mc, "/tmp/mcmurdo_tod.png", [(30, 80), (120, 20), (176, 46)], (110, 30), "McMurdo")
    print("ok")
