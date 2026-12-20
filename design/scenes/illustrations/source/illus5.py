"""Set 3: Sydney, Paris, Dubai, Melbourne from the owner's pictures (by eye, no people, no flags)."""
import math, random
from PIL import Image, ImageDraw
from illus import W, H, hx, sky, arch, dome
from illus2 import CO, WIN, SEE, FACE, GLOW, shade_rect, parch, strip
from illus3 import GREEN, GOLD, cable, y_on
from illus4 import canopy, sea2, block

GR2 = ("#C0AE96", "#9A8A74", "#6E5F4C", "#3E352A")


def shade_poly(c, pts, ramp, lit=0.30, dark=0.25):
    """fill a polygon with left-lit / right-shaded bands (row by row) so curved shells get 3 tones"""
    l, m, d, o = ramp
    mk = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mk).polygon([(int(a), int(b) + c.dy) for a, b in pts], fill=255)
    px = mk.load()
    for y in range(H):
        xs = [x for x in range(W) if px[x, y]]
        if not xs: continue
        x0, x1 = xs[0], xs[-1]; w = x1 - x0 + 1
        for x in xs:
            u = (x - x0) / float(max(1, w - 1))
            c.im.putpixel((x, y), hx(l if u < lit else d if u > 1 - dark else m))


def bez(p0, p1, p2, n=10):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
            for t in [i / float(n) for i in range(n + 1)]]


def tower_box(c, x0, x1, top, base, kind, rnd, spire=0):
    ramps = {"white": ("#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8"), "glass": ("#8EC0E8", "#5E9AD0", "#3F78B0", "#2A5688"),
             "dark": ("#5A6678", "#3A4558", "#262E3E", "#171C28"), "beige": ("#E8D8BC", "#CDB890", "#A38E68", "#6E5E44"),
             "blue": ("#5C8AD0", "#3F68B0", "#2A4C8A", "#1B3466"), "grey": ("#C9CFD6", "#A5AEB9", "#7E8896", "#555E6C")}
    l, m, d, o = ramps[kind]
    c.R(x0, top, x1, base, m); c.R(x0, top, x0, base, l); c.R(x1 - 1, top, x1, base, d); c.R(x0, top, x1, top, l)
    if kind in ("dark", "blue", "glass"):
        for y in range(top + 2, base, 3): c.R(x0 + 1, y, x1 - 2, y, d)
    else:
        for y in range(top + 2, base - 1, 3):
            for x in range(x0 + 1, x1 - 1, 2):
                if rnd.random() < 0.28: c.P(x, y, WIN)
    if spire:
        mx = (x0 + x1) // 2; c.R(mx, top - spire, mx, top, "#C9D1D8")


# ================================================================== SYDNEY
def sydney(path):
    c = CO(12)
    sky(c, 128 + 12 + 4); c.go()
    rnd = random.Random(41)
    sea2(c, 128, 172, ["#2A86C8", "#2379BC", "#1B6AAE", "#175D9E", "#124F8A"], 9, "#5BB0E6", "#2F8AD0")
    for _ in range(40): c.P(rnd.randint(0, W - 1), rnd.randint(130, 168), "#EAF6FF")
    STEEL, STEEL_L, STEEL_D = "#3F4A60", "#8E9AB2", "#262E40"
    def deck_y(x): return 107 + min(max(x - 38, 0), 238) * 3.0 / 238
    def a_top(x): t = (x - 38) / 238.0; return deck_y(x) - 38 * (1 - (2 * t - 1) ** 2)
    def a_bot(x): t = (x - 38) / 238.0; return a_top(x) + 3 + 6 * (1 - (2 * t - 1) ** 2)
    # --- Harbour Bridge (behind the Opera House): pylons, deck, arch truss
    for x in range(0, W):
        y = int(deck_y(x)); c.R(x, y, x, y + 3, STEEL_D); c.P(x, y, STEEL_L); c.P(x, y + 1, STEEL)
    for x in range(38, 277):
        y0 = int(a_top(x)); y1 = int(a_bot(x))
        c.P(x, y0, STEEL_L); c.P(x, y0 + 1, STEEL); c.P(x, y1, STEEL); c.P(x, y1 + 1, STEEL_D)
    for x in range(38, 276, 5):
        yt = int(a_top(x)) + 2; yb = int(a_bot(x + 5))
        c.line(x, yt, x + 5, yb, STEEL); c.line(x + 5, int(a_top(x + 5)) + 2, x, int(a_bot(x)), STEEL)
    for x in range(46, 270, 6):
        yb = int(a_bot(x)) + 2; yd = int(deck_y(x))
        if yd - yb > 3: c.R(x, yb, x, yd - 1, STEEL)
    for x in range(298, 320):                                        # right approach lattice
        c.P(x, 108, STEEL); c.P(x, 115, STEEL)
    for x in range(298, 320, 6): c.line(x, 108, x + 6, 115, STEEL); c.line(x + 6, 108, x, 115, STEEL)
    shade_rect(c, 21, 94, 39, 127, GR2, 3, 3); c.R(19, 91, 41, 94, GR2[1]); c.R(19, 91, 41, 91, GR2[0]); c.R(19, 94, 41, 94, GR2[2])
    arch(c, 27, 106, 3, 7, WIN, rim=GR2[3]); c.R(28, 112, 29, 118, GR2[2])
    shade_rect(c, 270, 100, 281, 124, GR2, 2, 3)
    shade_rect(c, 281, 96, 297, 124, GR2, 3, 3); c.R(279, 93, 299, 96, GR2[1]); c.R(279, 93, 299, 93, GR2[0])
    arch(c, 287, 108, 3, 7, WIN, rim=GR2[3])
    # --- right: apartment blocks on the shore + hill
    c.poly([(204, 124), (214, 116), (240, 114), (262, 118), (296, 122), (296, 128), (204, 128)], "#4F8A4A")
    for x in range(208, 262, 6): c.disc(x, 118 + (x % 4), 3, "#3E7A40")
    for bx, bw, bt, col in ((224, 8, 116, "#E8E2D4"), (236, 7, 114, "#D9C9B0"), (248, 9, 116, "#E8E2D4"), (262, 6, 118, "#C9B59A")):
        c.R(bx, bt, bx + bw, 124, col); c.R(bx, bt, bx + bw, bt, "#B5502F")
        for wy in range(bt + 3, 123, 3): c.P(bx + 2, wy, WIN); c.P(bx + bw - 2, wy, WIN)
    tower_box(c, 296, 307, 100, 126, "glass", rnd); tower_box(c, 308, 320, 96, 126, "white", rnd)
    c.R(296, 99, 307, 99, "#EAF6FF")
    # --- ferry
    c.R(246, 122, 290, 127, "#2A3B4A"); c.R(246, 122, 290, 123, "#E8C97A"); c.R(246, 125, 290, 125, "#E8C97A")
    c.R(254, 116, 284, 121, "#EBD9A8"); c.R(254, 116, 284, 116, "#C9B57A")
    for wx in range(256, 282, 3): c.P(wx, 118, "#2A3B4A")
    c.R(264, 111, 270, 116, "#2A3B4A"); c.R(264, 111, 270, 111, "#C8372D")
    c.R(244, 128, 292, 128, "#7AB8E8")
    # --- Opera House: granite podium, glazed end walls, three nested groups of sails (back to front), glazed foyer band
    SAIL = ("#FFFFFF", "#F0E9DA", "#D3C9B6", "#9C917E")
    GLS = ("#A9CBDA", "#4F8199", "#2C5068", "#1B3447")
    YB = 121
    def glass_wall(pts):
        c.poly(pts, GLS[1])
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        for x in range(int(min(xs)) + 1, int(max(xs)), 3): c.line(x, YB, x, min(ys) + 2, GLS[0])
        c.line(pts[0][0], pts[0][1], pts[1][0], pts[1][1], GLS[2])
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]): c.line(x0, y0, x1, y1, GLS[3])
    def sail(bl, br, apex, ribs=6):
        ax, ay = apex
        left = bez((bl, YB), (bl + (ax - bl) * 0.10, ay + (YB - ay) * 0.52), (ax, ay), 12)
        right = bez((ax, ay), (ax + (br - ax) * 0.52, ay + (YB - ay) * 0.10), (br, YB), 14)
        pts = left + right[1:]
        shade_poly(c, pts, SAIL, lit=0.34, dark=0.24)
        for k in range(1, ribs):
            tx = bl + (br - bl) * k / float(ribs)
            c.line(ax, ay + 3, tx, YB - 1, "#E3DAC6" if k % 2 else "#C9BFA9")
        for i in range(1, len(pts)): c.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], "#A89D8A")
        c.P(ax, ay, "#8E8370")
    sail(42, 66, (51, 107), 4); sail(58, 84, (68, 110), 4)                    # Bennelong restaurant (2 small sails)
    sail(66, 114, (82, 94), 7); sail(84, 122, (98, 103), 6); sail(102, 130, (114, 111), 4)        # Joan Sutherland Theatre (3 sails)
    sail(110, 154, (124, 86), 8); sail(138, 178, (154, 92), 7); sail(164, 196, (178, 102), 5); sail(184, 208, (196, 110), 4)   # Concert Hall (4 sails)
    # glazed foyer band under the sails
    c.R(56, YB - 7, 208, YB - 1, GLS[1]); c.R(56, YB - 7, 208, YB - 7, GLS[0]); c.R(56, YB - 1, 208, YB - 1, GLS[2])
    for x in range(58, 208, 3): c.R(x, YB - 6, x, YB - 2, GLS[0] if x % 6 == 0 else GLS[2])
    # granite podium with courses, joints and a stepped end
    c.R(38, YB, 214, 128, "#B89472"); c.R(38, YB, 214, YB, "#E2C4A2"); c.R(38, YB + 1, 214, YB + 1, "#D0AC88")
    for yy in (124, 126): c.R(38, yy, 214, yy, "#8A6A4E")
    for x in range(44, 214, 9): c.R(x, YB + 2, x, 123, "#9C7C5E"); c.R(x + 4, 125, x + 4, 125, "#9C7C5E")
    c.R(38, 127, 214, 128, "#6E5440")
    for i in range(3): c.R(34 + i * 2, 125 + i, 40, 125 + i, "#D0AC88"); c.R(34 + i * 2, 126 + i, 40, 126 + i, "#8A6A4E")
    for i in range(3): c.R(212, 125 + i, 218 - i * 2, 125 + i, "#D0AC88"); c.R(212, 126 + i, 218 - i * 2, 126 + i, "#8A6A4E")
    # reflections of the sails in the harbour
    for x in range(52, 204, 4):
        c.R(x, 130, x, 130 + (x * 7) % 4, "#B8DCF2" if x % 8 == 0 else "#7EBBE8")
    # --- left: Norfolk pine + bushes
    c.R(11, 100, 12, 127, "#5A3A22")
    for i in range(7):
        y = 84 + i * 6; hw = 4 + i
        c.poly([(12 - hw, y + 8), (12, y), (12 + hw, y + 8)], "#1F4A2C"); c.poly([(12 - hw + 1, y + 8), (12, y + 1), (12 + 1, y + 8)], "#4F9A55")
        c.poly([(12 + 1, y + 8), (12, y + 1), (12 + hw - 1, y + 8)], "#2F6B3A")
    canopy(c, 14, 124, 14, 7, 8)
    c.save(path)
    return c.im.copy()


# ================================================================== PARIS
def eiffel(c, cx, base, Ht):
    def hw(t): return 16.5 * (1 - t) ** 2.6 + 1.2 * (1 - t) + 0.6
    for yy in range(Ht + 1):
        y = base - yy; t = yy / float(Ht); w = hw(t); xl = int(round(cx - w)); xr = int(round(cx + w))
        if t < 0.19:
            lw = max(2, int(round(w * 0.30)))
            for x in range(xl, xl + lw + 1): c.P(x, y, "#9A7A62" if x == xl else WIN)
            for x in range(xr - lw, xr + 1): c.P(x, y, "#6A4E3A" if x == xr else WIN)
        else:
            for x in range(xl, xr + 1):
                edge = x <= xl + 1 or x >= xr - 1 or x == cx
                lat = ((x + y) % 4 == 0) or ((x - y) % 4 == 0)
                c.P(x, y, WIN if (edge or lat) else SEE)
    for t0, ext, th in ((0.19, 3, 3), (0.52, 2, 2), (0.86, 1, 2)):
        y0 = base - int(t0 * Ht); w = hw(t0)
        c.R(int(cx - w - ext), y0, int(cx + w + ext), y0 + th - 1, WIN); c.R(int(cx - w - ext), y0, int(cx + w + ext), y0, "#B09078")
    c.R(cx, base - Ht - 6, cx, base - Ht, WIN)


def paris(path):
    c = CO(8)
    sky(c, 88 + 8 + 4); c.go()
    rnd = random.Random(51)
    walls = (("#F7F2E6", "#E4DCCB", "#BDB4A0"), ("#EFE5D1", "#DACEB6", "#B0A38A"), ("#FFFFFF", "#ECE8DE", "#C4BEB0"), ("#E9D5B8", "#D0B994", "#A38C6C"))
    roofs = (("#A9B2BF", "#8C95A3"), ("#A9B2BF", "#8C95A3"), ("#8E97A4", "#6E7480"), ("#D2735A", "#B8553C"))
    # far haze + far towers
    c.R(0, 88, W - 1, 100, "#BAC2D2")
    for x in range(0, W, 9): c.R(x, 93 + rnd.randint(0, 3), x + 7, 100, "#AEB6C8")
    for x0, w_, h_ in ((2, 3, 8), (6, 3, 12), (10, 4, 9), (15, 3, 14), (19, 3, 7)): c.R(x0, 90 - h_, x0 + w_, 90, "#8FA8C8")
    c.R(124, 78, 128, 92, "#8A7A6A"); c.R(124, 78, 128, 78, "#A89684")
    c.R(96, 92, 150, 98, "#3F7A44")
    for x in range(96, 150, 4): c.disc(x + 2, 93, 3, "#4F8F52")
    c.R(176, 92, 208, 98, "#3F7A44")
    for x in range(176, 208, 4): c.disc(x + 2, 93, 3, "#4F8F52")
    c.R(0, 98, W - 1, 172, "#7C7870")
    def row(base, wr, hr, rh, dens, x0=-4, x1=W + 4, skip=None):
        x = x0
        while x < x1:
            w_ = rnd.randint(*wr); h_ = rnd.randint(*hr); top = base - h_
            if skip and skip(x, x + w_): x += w_ + 1; continue
            lit, mid, drk = rnd.choice(walls); rl, rd = rnd.choice(roofs)
            c.R(x, top, x + w_, base, mid); c.R(x, top, x, base, lit); c.R(x + w_ - max(1, w_ // 4), top, x + w_, base, drk)
            c.poly([(x - 1, top), (x + w_ + 1, top), (x + w_ - 1, top - rh), (x + 2, top - rh)], rd); c.R(x + 2, top - rh, x + w_ - 1, top - rh, rl)
            if rnd.random() < 0.4: c.R(x + w_ // 2, top - rh - 2, x + w_ // 2 + 1, top - rh, "#B8553C")
            for wy in range(top + 2, base - 1, max(3, wr[0] // 3)):
                for wx in range(x + 2, x + w_ - 1, 3):
                    if rnd.random() < dens: c.P(wx, wy, WIN)
            x += w_ + rnd.randint(0, 2)
    # Champ de Mars: mown lawn with irregular edges, flanking tree clumps, a gravel walk, the tower's feet on grass
    from nat import organic, pmask, blob, mirror
    lawn = organic([(86, 95), (244, 95), (258, 114), (72, 114)], 1.3, 71, 5, 3)
    lm = pmask(lawn)
    for yy in range(94, 118):
        for xx in range(66, 262):
            if not lm[xx, yy]: continue
            xm = xx if xx <= 165 else 330 - xx
            h = (xm * 7919 + yy * 104729) % 41
            col = "#5CA845" if (xm // 5) % 2 == 0 else "#6DB851"
            if h == 0: col = "#4A9438"
            elif h == 1: col = "#8AD068"
            c.P(xx, yy, col)
    walk = organic([(158, 96), (170, 96), (190, 114), (138, 114)], 0.8, 72, 5, 3)
    c.poly(walk, "#DCCFAE"); c.poly([(160, 96), (168, 96), (176, 114), (152, 114)], "#EADFC4")
    cl = ("#1F5A2E", "#2E7A3A", "#5FAE52", "#9CD070")
    canopy(c, 102, 100, 19, 5, 73, *cl); canopy(c, 228, 100, 19, 5, 74, *cl)             # flanking tree rows as clumps
    for x in range(80, 252, 16):                                                           # shrubs along the front edge, irregular size
        r_ = 2 + (x * 7) % 3; c.disc(x, 112, r_, "#2E7A3A"); c.disc(x - 1, 111, max(1, r_ - 1), "#5FAE52")
    c.R(143, 98, 158, 99, "#3F6A38"); c.R(172, 98, 187, 99, "#3F6A38")
    eiffel(c, 164, 98, 70)
    row(110, (4, 8), (4, 8), 1, 0.3, skip=lambda a, b: a < 258 and b > 74)
    row(126, (8, 16), (9, 16), 3, 0.45)
    row(150, (12, 22), (14, 24), 4, 0.5)
    row(176, (18, 32), (20, 36), 6, 0.55)
    c.R(0, 150, 38, 156, "#B8553C"); c.R(0, 150, 38, 150, "#D2735A")
    canopy(c, 36, 168, 10, 5, 12, "#1F5A2E", "#2E8B3A", "#5FAE52", "#9CD070")
    c.save(path)
    return c.im.copy()


# ================================================================== DUBAI
def burj(c, cx, base, top):
    def hw(y):
        for thr, h_ in ((36, 1), (44, 2), (54, 3), (66, 4), (80, 5), (96, 6), (114, 7)):
            if y < thr: return h_
        return 8
    for y in range(top + 24, base + 1):
        h_ = hw(y)
        if y >= base - 10: h_ += 2
        for x in range(cx - h_, cx + h_ + 1):
            u = (x - cx + h_) / float(max(1, 2 * h_))
            col = "#FFFFFF" if u < 0.22 else "#DFE5EA" if u < 0.72 else "#B5BEC8"
            if x == cx - h_ or x == cx + h_: col = "#8E9AA8"
            c.P(x, y, col)
        if (y - top) % 18 == 0 and y > top + 30:
            c.R(cx - h_ - 1, y, cx + h_ + 1, y, "#8E9AA8")
    for y in (58, 59, 78, 79): c.R(cx - hw(y), y, cx + hw(y), y, "#4A5668")
    for y in range(46, base - 4, 4): c.P(cx - 1, y, WIN); c.P(cx + 1, y, WIN)
    for y in range(top, top + 24):
        c.P(cx, y, "#C9D1D8")
        if y > top + 8: c.P(cx + 1, y, "#8E9AA8")


def dubai(path):
    c = CO(8)
    sky(c, 148 + 8 + 4); c.go()
    rnd = random.Random(61)
    c.R(0, 146, W - 1, 172, "#EDE7DA")
    # far haze row
    for x in range(0, W, 6): c.R(x, 128 + rnd.randint(0, 5), x + 5, 150, "#C4CCD8")
    # left cluster
    for x0, x1, top, kind in ((2, 13, 96, "white"), (14, 22, 98, "white"), (23, 30, 100, "white"), (31, 38, 112, "beige"), (40, 52, 118, "beige"),
                              (55, 62, 94, "dark"), (63, 70, 112, "beige"), (71, 77, 104, "dark"), (78, 85, 112, "white")):
        tower_box(c, x0, x1, top, 150, kind, rnd)
    c.poly([(90, 150), (90, 106), (93, 96), (96, 106), (96, 150)], "#2A4C8A"); c.R(90, 106, 90, 150, "#5C8AD0")
    for x0, x1, top, kind in ((98, 108, 108, "beige"), (110, 122, 114, "grey"), (123, 130, 116, "glass")): tower_box(c, x0, x1, top, 150, kind, rnd)
    for x0, x1, top, kind in ((150, 158, 112, "white"), (159, 168, 108, "grey"), (169, 177, 104, "dark")): tower_box(c, x0, x1, top, 150, kind, rnd)
    c.poly([(184, 150), (184, 96), (188, 86), (194, 96), (194, 150)], "#EDF0F2"); c.R(184, 96, 184, 150, "#FFFFFF"); c.R(190, 96, 194, 150, "#C9D0D6")
    c.R(188, 78, 188, 86, "#C9D1D8")
    tower_box(c, 196, 204, 110, 150, "dark", rnd)
    # the tall white tower with a curved crown (right of Burj)
    for y in range(80, 150):
        for x in range(206, 222):
            u = (x - 206) / 15.0
            c.P(x, y, "#FFFFFF" if u < 0.2 else "#E9ECEF" if u < 0.75 else "#C9D0D6")
    c.poly([(206, 80), (222, 80), (222, 86), (206, 94)], "#EDF0F2"); c.R(213, 70, 213, 80, "#C9D1D8")
    for y in range(86, 148, 3):
        for x in (209, 213, 217): c.P(x, y, WIN)
    c.R(206, 120, 221, 121, "#8E9AA8")
    for x0, x1, top, kind in ((224, 236, 118, "grey"), (237, 246, 112, "glass"), (247, 258, 120, "white"), (259, 272, 112, "beige")): tower_box(c, x0, x1, top, 150, kind, rnd)
    tower_box(c, 276, 288, 79, 150, "dark", rnd); tower_box(c, 289, 297, 100, 150, "white", rnd)
    tower_box(c, 299, 312, 74, 150, "dark", rnd); tower_box(c, 313, 320, 90, 150, "blue", rnd)
    burj(c, 139, 134, 12)
    # base podium + low city
    c.R(0, 150, W - 1, 172, "#EDE7DA")
    c.poly([(86, 148), (178, 146), (192, 156), (160, 170), (88, 166)], "#3FB7D6")
    for _ in range(40):
        x = rnd.randint(94, 182); y = rnd.randint(150, 166); c.R(x, y, x + rnd.randint(2, 6), y, "#8FE0F0")
    c.poly([(86, 148), (112, 148), (108, 158), (88, 160)], "#5FA83C"); c.poly([(110, 147), (130, 146), (140, 150), (112, 152)], "#3F7A44")
    c.R(236, 146, 276, 158, "#E9ECEF"); c.R(236, 146, 276, 146, "#FFFFFF"); c.R(236, 157, 276, 158, "#A5AEB9")
    DM = ("#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8")
    dome(c, 248, 146, 10, 7, DM, fin=False); dome(c, 266, 146, 8, 6, DM, fin=False)
    def lowrow(base, x0, x1, wr, hr, skip=None):
        x = x0
        while x < x1:
            w_ = rnd.randint(*wr); h_ = rnd.randint(*hr)
            if skip and skip(x, x + w_): x += w_ + 1; continue
            c.R(x, base - h_, x + w_, base, "#F6F2E8"); c.R(x + w_ - 2, base - h_, x + w_, base, "#D9D2C2"); c.R(x, base - h_, x + w_, base - h_, "#FFFFFF")
            for wy in range(base - h_ + 2, base - 1, 3):
                for wx in range(x + 2, x + w_ - 2, 3):
                    if rnd.random() < 0.5: c.P(wx, wy, WIN)
            x += w_ + rnd.randint(1, 2)
    lake = lambda a, b: a < 194 and b > 84
    lowrow(158, 0, W, (7, 12), (6, 10), lake)
    lowrow(166, 0, W, (9, 15), (8, 12), lambda a, b: a < 150 and b > 90)
    lowrow(176, 0, W, (12, 20), (10, 15))
    c.save(path)
    return c.im.copy()


# ================================================================== MELBOURNE
def melbourne(path):
    c = CO(8)
    sky(c, 158 + 8 + 4); c.go()
    rnd = random.Random(71)
    BLU = ("#6A95D6", "#3F6EB8", "#294E8E", "#1B3466"); BRN = ("#8C7A72", "#5E4E48", "#3E322E", "#241C1A")
    BEI = ("#E8DCC8", "#CDBFA6", "#A39478", "#6A5E48"); BRZ = ("#9C846A", "#7A664F", "#54463A", "#32291F")
    YEL = ("#F4CB74", "#E3A84A", "#B87F2E", "#6B4818"); RED = ("#D2674A", "#B5523A", "#8A3A28", "#4F2016")
    GRNC = ("#9ED3BE", "#6FA690", "#3F7A66", "#25483E")
    def glass(x0, x1, top, base, ramp, spire=0, mull=3):
        l, m, d, o = ramp
        c.R(x0 - 1, top - 1, x1 + 1, base, o); c.R(x0, top, x1, base, m); c.R(x0, top, x0 + 1, base, l); c.R(x1 - 1, top, x1, base, d)
        for y in range(top + 2, base, 2): c.R(x0 + 2, y, x1 - 2, y, d if (y // 2) % 2 else m)
        for x in range(x0 + 3, x1 - 1, mull): c.R(x, top, x, base, l if x % 2 else d)
        if spire:
            mx = (x0 + x1) // 2; c.R(mx, top - spire, mx, top, "#9AA4B8")
            for y in range(top - spire, top, 3): c.R(mx - 1, y, mx + 1, y, "#9AA4B8")
    glass(19, 43, 69, 158, BRN); glass(50, 78, 84, 158, BRZ); glass(98, 123, 79, 158, BEI, 0, 4)
    glass(128, 152, 67, 158, BLU, 15); glass(153, 168, 86, 158, BLU, 0, 2)
    glass(171, 190, 80, 158, BRN, 10); glass(196, 218, 97, 158, ("#B5BDC8", "#8E99A8", "#6A7686", "#444E5C"))
    glass(220, 243, 46, 158, BLU, 26, 4); glass(244, 262, 72, 158, BEI, 0, 3); glass(263, 282, 100, 158, ("#B5BDC8", "#8E99A8", "#6A7686", "#444E5C"))
    for x0, x1, top, ramp in ((43, 50, 92, BLU), (79, 97, 100, BRZ), (191, 196, 108, BLU), (283, 292, 110, BRN)): glass(x0, x1, top, 158, ramp)
    # river + quay
    sea2(c, 158, 172, ["#2A6FC0", "#2564B2", "#1F5AA0", "#1A5090"], 13, "#6AA2E8", "#2F78CC")
    for _ in range(26):
        x = rnd.randint(190, 300); y = rnd.randint(160, 170); c.R(x, y, x + rnd.randint(2, 6), y, "#F0B060")
    c.R(0, 156, W - 1, 158, "#7A7A7A"); c.R(0, 156, W - 1, 156, "#A5A5A5")
    # Flinders Street Station
    def hall_wall(x0, x1, top, base):
        c.R(x0, top, x1, base, RED[1]); c.R(x0, top, x0 + 1, base, RED[0]); c.R(x1 - 1, top, x1, base, RED[2])
        c.R(x0, top, x1, top + 7, YEL[1]); c.R(x0, top, x1, top, YEL[0]); c.R(x0, top + 7, x1, top + 7, YEL[2])
        for wx in range(x0 + 3, x1 - 2, 6):
            arch(c, wx, base - 4, 3, 8, WIN, rim=YEL[0])
    c.poly([(54, 134), (62, 126), (100, 126), (106, 134)], GRNC[2]); cable(c, [(54, 134), (62, 126), (100, 126)], GRNC[0])
    hall_wall(58, 104, 134, 156)
    c.poly([(190, 134), (196, 126), (226, 126), (234, 134)], GRNC[2]); cable(c, [(190, 134), (196, 126), (226, 126)], GRNC[0])
    hall_wall(190, 232, 134, 156)
    hall_wall(232, 282, 142, 156)
    c.poly([(236, 142), (242, 136), (278, 136), (284, 142)], GRNC[2]); cable(c, [(236, 142), (242, 136), (278, 136)], GRNC[0])
    for tx, ty, tw, tdh in ((115, 118, 22, 7), (227, 134, 12, 5), (257, 140, 10, 4)):
        shade_rect(c, tx - tw // 2, ty, tx + tw // 2, 156, YEL, 2, 3)
        dome(c, tx, ty, tw // 2 + 1, tdh + 3, GRNC, fin=True)
        for wy in range(ty + 5, 150, 7): c.R(tx - 2, wy, tx + 2, wy + 3, RED[1]); c.R(tx - 1, wy + 1, tx + 1, wy + 2, WIN)
    # centre pavilion + big dome
    dome(c, 170, 120, 13, 16, GRNC, fin=True)
    c.R(164, 120, 176, 124, YEL[2])
    shade_rect(c, 155, 124, 190, 156, YEL, 3, 3)
    c.poly([(152, 124), (172, 114), (192, 124)], YEL[1]); cable(c, [(152, 124), (172, 114), (192, 124)], YEL[0])
    c.disc(172, 121, 3, YEL[2]); c.disc(172, 121, 2, FACE)
    arch(c, 128, 156, 24, 22, YEL[1], rim=YEL[0]); arch(c, 131, 156, 18, 18, WIN, rim=None)
    arch(c, 161, 156, 24, 26, YEL[1], rim=YEL[0]); arch(c, 164, 156, 18, 22, WIN, rim=None)
    for x in range(133, 147, 3): c.R(x, 140, x, 155, YEL[1])
    for x in range(166, 180, 3): c.R(x, 136, x, 155, YEL[1])
    shade_rect(c, 127, 130, 154, 156, YEL, 2, 3)
    arch(c, 130, 156, 20, 18, WIN, rim=YEL[0])
    for x in range(133, 148, 3): c.R(x, 140, x, 155, YEL[2])
    # trees (left, right) + street lamp + old shops (right)
    canopy(c, 20, 146, 26, 13, 14, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070"); canopy(c, 272, 150, 8, 5, 15, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070")
    c.R(296, 118, 320, 158, "#C9A66B"); c.R(296, 118, 320, 119, "#E8D2A0"); c.R(296, 138, 320, 139, "#8A6A3C")
    for wx in range(299, 318, 6): c.R(wx, 124, wx + 2, 130, WIN); c.R(wx, 144, wx + 2, 150, WIN)
    c.R(307, 96, 308, 158, "#3A3A3A"); c.R(292, 98, 308, 98, "#3A3A3A"); c.R(290, 98, 292, 100, WIN)
    c.save(path)
    return c.im.copy()


if __name__ == "__main__":
    sy = sydney("/tmp/sydney.png"); pa = paris("/tmp/paris.png"); du = dubai("/tmp/dubai.png"); me = melbourne("/tmp/melbourne.png")
    strip(sy, "/tmp/sydney_tod.png", [(26, 70), (236, 22), (298, 62)], (60, 30), "Sydney")
    strip(pa, "/tmp/paris_tod.png", [(26, 62), (250, 30), (296, 62)], (60, 34), "Paris")
    strip(du, "/tmp/dubai_tod.png", [(30, 66), (240, 22), (296, 62)], (66, 34), "Dubai")
    strip(me, "/tmp/melbourne_tod.png", [(24, 40), (150, 18), (300, 48)], (80, 30), "Melbourne")
    print("ok")
