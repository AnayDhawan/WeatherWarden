"""Set 4: Brisbane, Singapore, Bengaluru from the owner's pictures (by eye, no people, no flags)."""
import math, random
from illus import W, H, hx, sky, arch, dome
from illus2 import CO, WIN, SEE, FACE, GLOW, shade_rect, parch, strip
from illus3 import GREEN, GOLD, cable, y_on
from nat import organic, blob, pmask
from illus4 import canopy, sea2, block
from illus5 import tower_box, shade_poly, bez

WHITE_R = ("#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8")


def gtower(c, x0, x1, top, base, ramp, spire=0, mull=3, rows=2):
    l, m, d, o = ramp
    c.R(x0 - 1, top - 1, x1 + 1, base, o); c.R(x0, top, x1, base, m); c.R(x0, top, x0 + 1, base, l); c.R(x1 - 1, top, x1, base, d)
    for y in range(top + 2, base, rows): c.R(x0 + 2, y, x1 - 2, y, d if (y // rows) % 2 else m)
    for x in range(x0 + 3, x1 - 1, mull): c.R(x, top, x, base, l if x % 2 else d)
    if spire:
        mx = (x0 + x1) // 2; c.R(mx, top - spire, mx, top, "#9AA4B8")
        for y in range(top - spire, top, 3): c.R(mx - 1, y, mx + 1, y, "#9AA4B8")



FAR1 = ("#DCE9F4", "#BDD3E8", "#9FBBD8", "#8099BA"); FAR2 = ("#D2ECEC", "#ADD6D8", "#8BBDC2", "#6F9FA8")


def sky_tower(c, x0, x1, top, base, ramp, crown="flat", seed=0):
    """slim glass skyscraper: lit left face, shaded right face, floor/window rows, tiered or pointed crown"""
    l, m, d, o = ramp
    rr = random.Random(seed * 7 + x0)
    mid = (x0 + x1) // 2
    def shaft(a0, a1, t, b):
        c.R(a0 - 1, t - 1, a1 + 1, b, o)
        xc = a0 + max(2, int(round((a1 - a0 + 1) * 0.55)))
        c.R(a0, t, xc - 1, b, m); c.R(xc, t, a1, b, d); c.R(xc, t, xc, b, l); c.R(a0, t, a0, b, l)
        for y in range(t + 3, b - 1, 3):
            for x in range(a0 + 1, a1, 2):
                if rr.random() < 0.9: c.P(x, y, WIN)
            if (y // 3) % 3 == 0: c.R(a0 + 1, y + 1, xc - 1, y + 1, l)
        return xc
    if crown == "flat":
        shaft(x0, x1, top, base)
        c.R(x0 - 1, top - 2, x1 + 1, top - 1, o); c.R(x0 + 1, top - 4, x1 - 1, top - 2, d); c.R(x0 + 1, top - 4, x1 - 1, top - 4, l)
        c.R(mid, top - 11, mid, top - 4, "#9AA4B8")
    elif crown == "spire":
        shaft(x0, x1, top, base)
        shade_poly(c, [(x0, top), (mid - 1, top - 11), (mid + 1, top - 11), (x1, top)], ramp, 0.40, 0.30)
        c.line(x0 - 1, top, mid - 1, top - 12, o); c.line(x1 + 1, top, mid + 1, top - 12, o)
        c.R(mid, top - 22, mid, top - 12, "#9AA4B8")
        for yy in range(top - 22, top - 12, 3): c.R(mid - 1, yy, mid + 1, yy, "#9AA4B8")
    elif crown == "pyramid":
        shaft(x0, x1, top, base)
        shade_poly(c, [(x0, top), (mid, top - 10), (x1, top)], ramp, 0.45, 0.30)
        c.line(x0 - 1, top, mid, top - 11, o); c.line(x1 + 1, top, mid, top - 11, o)
        c.R(mid, top - 17, mid, top - 11, "#9AA4B8")
    elif crown == "step":
        shaft(x0, x1, top + 14, base)
        shaft(x0 + 1, x1 - 1, top + 6, top + 14)
        shaft(x0 + 2, x1 - 2, top, top + 6)
        c.R(x0 + 1, top - 2, x1 - 1, top - 1, o); c.R(mid, top - 10, mid, top - 2, "#9AA4B8")
    elif crown == "slant":
        shaft(x0, x1, top + 7, base)
        shade_poly(c, [(x0, top + 7), (x1, top), (x1, top + 7)], ramp, 0.30, 0.30)
        c.line(x0 - 1, top + 6, x1 + 1, top - 1, o)
        c.R(x1 - 1, top - 7, x1 - 1, top - 1, "#9AA4B8")
    elif crown == "pointed":
        shaft(x0, x1, top + 5, base)
        shade_poly(c, [(x0, top + 5), (x0 + 2, top + 2), (mid, top - 4), (x1 - 2, top + 2), (x1, top + 5)], ramp, 0.40, 0.30)
        c.R(mid, top - 12, mid, top - 4, "#9AA4B8")

BLU = ("#6A95D6", "#3F6EB8", "#294E8E", "#1B3466"); BRN = ("#8C7A72", "#5E4E48", "#3E322E", "#241C1A")
BEI = ("#E8DCC8", "#CDBFA6", "#A39478", "#6A5E48"); TEAL = ("#8ED6D2", "#4FB0B0", "#2F8A8C", "#1E5E62")
GRY = ("#C9CFD6", "#A5AEB9", "#7E8896", "#555E6C"); WHT = ("#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8")
DRK = ("#5A6678", "#3A4558", "#262E3E", "#171C28")


# ================================================================== BRISBANE
def brisbane(path):
    c = CO(10)
    sky(c, 124 + 10 + 4); c.go()
    rnd = random.Random(81)
    # river (gold-olive water with sky reflections)
    sea2(c, 124, 172, ["#A39A58", "#968D50", "#898048", "#7C7340", "#6F6738"], 17, "#D6CB88", "#6FA0D0")
    for _ in range(40):
        x = rnd.randint(130, 319); y = rnd.randint(128, 168); c.R(x, y, x, y + rnd.randint(2, 6), "#E6DDA6")
    # city towers
    for x0, x1, top, ramp, sp in ((96, 113, 56, WHT, 16), (117, 139, 58, TEAL, 0), (132, 153, 80, WHT, 0), (163, 178, 68, WHT, 0),
                                  (216, 231, 34, BEI, 0), (260, 284, 64, TEAL, 0), (302, 320, 86, TEAL, 0)):
        gtower(c, x0, x1, top, 126, ramp, sp, 3, 3)
    c.R(117, 56, 139, 58, "#EAF6FF")
    # construction tower + crane
    c.R(236, 74, 259, 126, "#9A8F82"); c.R(236, 74, 259, 74, "#C9BFB0")
    for y in range(78, 126, 4): c.line(236, y, 259, y + 4, "#6A5F54"); c.line(259, y, 236, y + 4, "#6A5F54")
    c.R(250, 30, 251, 74, "#E8A33C"); c.line(250, 30, 276, 30, "#E8A33C"); c.line(250, 34, 276, 30, "#E8A33C"); c.line(236, 30, 250, 30, "#E8A33C")
    gtower(c, 293, 318, 70, 126, BEI, 0, 4, 3)
    dome(c, 306, 70, 7, 7, ("#F5DCD0", "#D9A890", "#A8745E", "#5E3A2C"), fin=True)
    for x0, x1, top, ramp in ((174, 196, 100, BEI), (198, 214, 106, WHT), (226, 240, 100, GRY), (170, 186, 110, TEAL)):
        gtower(c, x0, x1, top, 128, ramp, 0, 4, 3)
    # low riverside buildings + park trees (right)
    c.R(204, 120, 234, 130, "#C9A090"); c.R(204, 120, 234, 121, "#E5C2B4"); c.R(231, 120, 234, 130, "#9A7468")
    for wx in range(207, 230, 5): c.R(wx, 124, wx + 1, 127, WIN)
    c.R(150, 128, 319, 130, "#C9C2B2")
    canopy(c, 198, 128, 10, 6, 21, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070"); canopy(c, 260, 130, 14, 5, 22, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070")
    # Story Bridge: cantilever truss, peak over the left pier, deep X-bracing
    TCH, TCM, DIAG, VERT = "#DDE6F4", "#A9B8D2", "#5E6C88", "#7E8CA8"
    top_pts = [(0, 98), (39, 58), (125, 88), (319, 93)]
    DK = 106
    def topy(x): return int(y_on(top_pts, x))
    for x in range(0, 320):
        yt = topy(x)
        c.R(x, yt, x, yt + 1, TCH); c.P(x, yt + 2, TCM)
    for x in range(0, 320, 8):
        y0 = topy(x) + 3; y1 = topy(min(319, x + 8)) + 3
        c.line(x, y0, min(319, x + 8), DK - 2, DIAG)
        c.line(min(319, x + 8), y1, x, DK - 2, DIAG)
        c.R(x, y0, x, DK - 2, VERT)
    c.R(0, DK - 3, 319, DK - 2, "#8E9CB8")
    # the peak: solid truss tower over the pier
    c.poly([(30, DK), (36, 58), (42, 58), (48, DK)], "#C9D4E8")
    for yy in range(62, DK, 5): c.line(32, yy, 46, yy + 5, DIAG); c.line(46, yy, 32, yy + 5, DIAG)
    c.R(36, 58, 42, 58, "#FFFFFF")
    c.R(0, DK, 319, DK + 3, "#2F4A3A"); c.R(0, DK, 319, DK, "#5A7A64"); c.R(0, DK + 4, 319, DK + 4, "#1F3328")
    for x in range(2, 320, 6): c.R(x, DK + 5, x, DK + 7, TCM)
    # concrete pier with an arch
    shade_rect(c, 28, 110, 50, 134, ("#F2F4F6", "#D9DEE4", "#A9B2BC", "#7A8490"), 3, 4)
    c.R(26, 110, 52, 112, "#FFFFFF"); c.R(26, 112, 52, 112, "#A9B2BC")
    arch(c, 39, 133, 6, 14, "#3A4A3A", rim="#7A8490")
    # left bank: beach + big park canopies
    c.poly([(0, 134), (110, 130), (120, 132), (110, 136), (0, 140)], "#E8D9B0")
    canopy(c, 14, 128, 40, 9, 23, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070"); canopy(c, 76, 130, 40, 8, 24, "#2A7A2A", "#52AA44", "#8ED05A", "#C4EE80")
    # ferry + wake
    c.poly([(60, 170), (150, 163), (150, 166), (60, 172)], "#EAF4FF")
    c.R(150, 160, 176, 164, "#FFFFFF"); c.R(150, 162, 176, 162, "#2F7FD0"); c.R(154, 154, 172, 159, "#FFFFFF"); c.R(154, 154, 172, 154, "#2F7FD0")
    for wx in range(156, 170, 3): c.P(wx, 157, "#2B7F96")
    c.R(150, 165, 176, 165, "#C9D8F2")
    c.save(path)
    return c.im.copy()


# ================================================================== SINGAPORE
def singapore(path):
    c = CO(8)
    sky(c, 112 + 8 + 4); c.go()
    rnd = random.Random(91)
    sea2(c, 100, 172, ["#8EC4E8", "#80B8E2", "#72AADA", "#659CD0", "#5890C4"], 19, "#D2EBFA", "#4F86C0")
    c.R(0, 100, W - 1, 101, "#B5D4EA")
    for x, y, w_ in ((10, 103, 6), (30, 104, 8), (96, 102, 5), (120, 103, 7), (186, 102, 6)): c.R(x, y, x + w_, y, "#5A6A7A"); c.R(x + 1, y - 1, x + w_ - 1, y - 1, "#8A98A8")
    c.poly([(60, 100), (90, 98), (120, 100), (150, 101), (60, 101)], "#7FA0B8")
    # Gardens by the Bay park + flower dome
    c.poly([(60, 118), (100, 108), (160, 106), (215, 112), (215, 124), (60, 124)], "#6FAF5A")
    for x in range(64, 214, 6): c.disc(x, 110 + (x % 4), 3, "#4F9A48")
    c.poly([(86, 116), (96, 110), (124, 110), (134, 116)], "#9AB4C4"); c.line(86, 116, 96, 110, "#D5E6EE"); c.line(96, 110, 124, 110, "#D5E6EE")
    # CBD skyline: hazy far row, then tall hero towers, then low office blocks
    for x0, x1, top, ramp, cr in ((166, 176, 88, FAR1, "flat"), (178, 187, 80, FAR2, "step"), (192, 202, 84, FAR1, "flat"), (209, 217, 78, FAR2, "spire"),
                                  (230, 239, 72, FAR1, "flat"), (252, 261, 76, FAR2, "step"), (270, 279, 70, FAR1, "pyramid"), (294, 302, 72, FAR2, "flat"),
                                  (306, 314, 66, FAR1, "step")):
        sky_tower(c, x0, x1, top, 122, ramp, cr, 1)
    for x0, x1, top, ramp, cr in ((181, 192, 58, BLU, "step"), (194, 204, 46, TEAL, "flat"), (205, 214, 64, DRK, "pointed"), (216, 226, 34, WHT, "spire"),
                                  (228, 238, 52, BLU, "pyramid"), (240, 249, 42, TEAL, "step"), (251, 261, 60, DRK, "flat"), (263, 273, 30, BLU, "spire"),
                                  (275, 285, 50, WHT, "slant"), (287, 297, 38, TEAL, "step"), (299, 308, 56, BLU, "flat"), (309, 320, 24, WHT, "spire")):
        sky_tower(c, x0, x1, top, 124, ramp, cr, 2)
    for x0, x1, top, ramp in ((176, 188, 96, WHT), (196, 210, 102, BEI), (222, 236, 94, TEAL), (240, 252, 100, WHT), (256, 268, 92, DRK), (270, 284, 90, BLU),
                              (288, 302, 96, WHT), (302, 318, 92, TEAL)):
        sky_tower(c, x0, x1, top, 127, ramp, "flat", 3)
    # colonial buildings + clock tower + roads + trees (right foreground)
    c.R(268, 130, 320, 146, "#F5EBD8"); c.R(268, 130, 320, 131, "#FFFFFF"); c.R(268, 139, 320, 140, "#D9C9A8")
    c.poly([(264, 130), (272, 120), (316, 120), (322, 130)], "#E8794F")
    for wx in range(272, 318, 5): c.R(wx, 134, wx + 1, 137, WIN); c.R(wx, 142, wx + 1, 145, WIN)
    c.R(294, 108, 300, 130, "#FFFFFF"); c.R(294, 108, 294, 130, "#E5E8EC"); c.R(299, 108, 300, 130, "#C9D0D6"); c.poly([(293, 108), (297, 102), (301, 108)], "#C9D0D6"); c.disc(297, 115, 2, FACE)
    c.R(180, 124, 266, 130, "#F5EBD8"); c.R(180, 124, 266, 124, "#FFFFFF")
    for wx in range(183, 264, 5): c.R(wx, 126, wx + 1, 128, WIN)
    c.poly([(176, 132), (320, 132), (320, 138), (176, 138)], "#DCCDAE"); c.R(176, 132, 320, 132, "#F0E4C8")
    c.R(176, 138, 320, 139, "#8E9AA8")
    canopy(c, 205, 138, 22, 8, 25, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070"); canopy(c, 250, 140, 18, 8, 26, "#1F6A2A", "#3E9A3A", "#7CC24F", "#B4E070")
    # Marina Bay Sands: three leaning towers + SkyPark
    def tower3(xb0, xb1, xt0, xt1, top, base):
        shade_poly(c, [(xb0, base), (xt0, top), (xt1, top), (xb1, base)], ("#B5D5E4", "#5E8FAE", "#3F6A88", "#26445C"), 0.25, 0.3)
        for y in range(top + 2, base, 3):
            xl = xt0 + (xb0 - xt0) * (y - top) / float(base - top); xr = xt1 + (xb1 - xt1) * (y - top) / float(base - top)
            c.R(int(xl) + 2, y, int(xr) - 2, y, "#3F6A88")
    tower3(18, 38, 24, 40, 68, 112); tower3(46, 64, 48, 62, 68, 112); tower3(72, 92, 72, 86, 68, 112)
    c.poly([(6, 66), (100, 61), (106, 64), (94, 70), (10, 70)], "#EDF0F2"); c.poly([(6, 66), (100, 61), (100, 63), (10, 68)], "#FFFFFF")
    c.R(18, 59, 92, 61, "#3E8A4A")
    for x in range(20, 92, 4): c.P(x, 58, "#4F9A48")
    c.R(10, 70, 94, 70, "#8E9AA8")
    # shoreline + ArtScience lotus + Esplanade domes
    c.poly([(0, 112), (60, 110), (96, 114), (100, 120), (50, 126), (0, 122)], "#C9C2B2"); c.R(0, 118, 100, 119, "#8E9AA8")
    c.R(32, 118, 52, 122, "#EDF0F2")
    for k in range(5): c.poly([(34 + k * 4, 118), (36 + k * 4, 108 - (k % 2) * 2), (38 + k * 4, 118)], "#FFFFFF"); c.line(36 + k * 4, 110, 36 + k * 4, 118, "#C9D0D6")
    c.R(104, 116, 186, 124, "#6A8FA8"); c.R(104, 116, 186, 116, "#C5DCE6")
    for x in range(106, 184, 5): c.R(x, 118, x + 2, 120, WIN)
    def esp(cx, by, rx, ry):
        for y in range(by - ry, by + 1):
            t = (by - y) / float(ry); hw = rx * math.sqrt(max(0.0, 1 - t * t))
            for x in range(int(cx - hw), int(cx + hw) + 1):
                u = (x - cx) / float(max(1, hw)); col = "#B5D5DE" if u < -0.3 else "#7FA8B6" if u < 0.5 else "#5A8294"
                if (x + y) % 4 == 0 or (x - y) % 4 == 0: col = "#E3F0F4"
                c.P(x, y, col)
    esp(118, 176, 34, 28); esp(58, 176, 26, 20)
    c.save(path)
    return c.im.copy()


# ================================================================== BENGALURU
def bengaluru(path):
    c = CO(8)
    sky(c, 124 + 8 + 4); c.go()
    rnd = random.Random(101)
    ST = ("#E3D4B8", "#CBB89A", "#A8967A", "#6A5C48")
    # lawn first
    c.R(0, 124, W - 1, 172, "#4E8F32")
    for _ in range(420):
        x = rnd.randint(0, W - 1); y = rnd.randint(126, 170)
        c.P(x, y, "#7FB84A" if rnd.random() < .5 else "#2F6A1E")
    DOM = ("#EBDDC2", "#D2BF9E", "#A8946F", "#5E4E38")
    def finial(x, y):
        c.R(x, y - 8, x, y, ST[3]); c.disc(x, y - 9, 1, GOLD);
    # far-left small white building (domes with spikes)
    c.R(18, 112, 46, 124, "#EDE6D6"); c.R(18, 112, 46, 112, "#FFFFFF")
    for cx_, r_ in ((24, 4), (32, 5), (41, 4)):
        dome(c, cx_, 112, r_, r_, WHT, fin=False); c.R(cx_, 112 - r_ - 4, cx_, 112 - r_, "#9AA4B8")
    # left wing: arcaded, two storeys
    shade_rect(c, 62, 96, 96, 124, ST, 2, 3, 2)
    for fy in (96, 110): c.R(62, fy, 96, fy, ST[0]); c.R(62, fy + 1, 96, fy + 1, ST[2])
    for floor in (99, 113):
        for x in range(65, 94, 4): arch(c, x, floor + 7, 3, 7, WIN, rim=None)
    for x in range(63, 96, 3): c.R(x, 93, x, 95, ST[1])
    # corner chhatri (left)
    c.R(60, 86, 66, 96, ST[1]); dome(c, 63, 86, 4, 4, DOM, fin=False); c.R(63, 78, 63, 82, ST[3])
    # central portico: tall columns, flat entablature, low stepped dome above
    shade_rect(c, 96, 90, 140, 124, ST, 3, 3, 2)
    c.R(92, 86, 144, 90, ST[1]); c.R(92, 86, 144, 86, ST[0]); c.R(92, 90, 144, 90, ST[2])
    for x in range(99, 140, 6):
        c.R(x, 92, x + 2, 122, ST[0]); c.R(x + 2, 92, x + 3, 122, ST[2]); c.R(x - 1, 92, x + 3, 93, ST[1]); c.R(x - 1, 121, x + 3, 122, ST[1])
    for x in range(102, 140, 6): c.R(x, 96, x + 2, 120, WIN)
    c.R(94, 122, 142, 124, ST[1])
    c.R(100, 76, 136, 86, ST[1]); c.R(100, 76, 136, 76, ST[0]); c.R(100, 85, 136, 86, ST[2])
    for x in range(104, 134, 5): c.R(x, 78, x + 1, 84, WIN)
    c.R(106, 70, 130, 76, ST[1]); c.R(106, 70, 130, 70, ST[0])
    dome(c, 118, 70, 11, 9, DOM, fin=False); c.R(114, 58, 122, 60, ST[1]); finial(118, 58)
    # long arcaded colonnade (3 storeys), right of the portico
    shade_rect(c, 144, 88, 208, 124, ST, 2, 3, 2)
    for fy in (88, 99, 110): c.R(144, fy, 208, fy, ST[0]); c.R(144, fy + 1, 208, fy + 1, ST[2])
    for floor in (92, 103, 114):
        for x in range(147, 206, 4): arch(c, x, floor + 7, 3, 7, WIN, rim=None)
        for x in range(146, 207, 4): c.R(x, floor, x, floor + 8, ST[0])
    for x in range(145, 208, 3): c.R(x, 85, x, 87, ST[1])
    # right tower with stepped pyramid roof
    shade_rect(c, 208, 78, 244, 124, ST, 3, 4, 2)
    for x in range(212, 242, 7):
        c.R(x, 86, x + 3, 96, ST[2]); c.R(x + 1, 87, x + 2, 95, WIN); c.R(x, 104, x + 3, 114, ST[2]); c.R(x + 1, 105, x + 2, 113, WIN)
    c.R(206, 74, 246, 78, ST[1]); c.R(206, 74, 246, 74, ST[0]); c.R(206, 77, 246, 78, ST[2])
    for i, (x0, x1, y0, y1) in enumerate(((212, 240, 64, 74), (216, 236, 56, 64), (220, 232, 50, 56), (223, 229, 46, 50))):
        shade_rect(c, x0, y0, x1, y1, ST, 2, 3, 2)
        for xx in range(x0 + 3, x1 - 1, 4): c.R(xx, y0 + 2, xx, y1 - 2, ST[2])
    finial(226, 46)
    # right wing with end pavilion
    shade_rect(c, 244, 94, 292, 124, ST, 2, 3, 2)
    for floor in (98, 110):
        for x in range(247, 278, 4): arch(c, x, floor + 7, 3, 7, WIN, rim=None)
    shade_rect(c, 278, 82, 296, 124, ST, 2, 3, 2); c.poly([(276, 82), (287, 70), (298, 82)], ST[1]); cable(c, [(276, 82), (287, 70), (298, 82)], ST[0])
    c.R(283, 90, 291, 99, ST[2]); c.R(284, 91, 290, 98, WIN); arch(c, 287, 124, 8, 12, WIN, rim=ST[3])
    canopy(c, 308, 122, 16, 8, 32, "#1F5A2A", "#2E7A38", "#5FAE52", "#9CD070")
    # statue on a plinth (left lawn)
    c.R(4, 118, 18, 128, "#F2EEE4"); c.R(4, 118, 4, 128, "#FFFFFF"); c.R(18, 118, 18, 128, "#C9C2B0"); c.R(3, 128, 19, 129, "#A8A090")
    c.R(9, 100, 13, 118, "#4A5560"); c.R(9, 100, 9, 118, "#6E7A86"); c.disc(11, 97, 3, "#4A5560"); c.R(14, 104, 17, 112, "#4A5560")
    # iron fence + hedge
    c.R(56, 122, 300, 123, "#1F2937")
    for x in range(56, 300, 3): c.R(x, 116, x, 123, "#1F2937")
    c.R(56, 116, 300, 116, "#2F3A48")
    c.R(0, 124, W - 1, 126, "#2F6A1E")
    # path + bollards
    c.poly([(0, 150), (320, 138), (320, 142), (0, 156)], "#DAD6C8"); c.poly([(0, 150), (320, 138), (320, 139), (0, 151)], "#F2F0E8")
    for x in range(20, 320, 26):
        y = int(150 - (x / 320.0) * 12) - 2; c.R(x, y, x + 1, y + 3, "#1F7A4A")
    # topiary cones along the lawn
    def topiary(x, base, s):
        c.R(x - 1, base - 2, x + 1, base, "#5A3A22")
        for i, (dy, r_) in enumerate(((3, 6), (9, 5), (14, 4), (18, 3))):
            yy = base - int(dy * s / 10.0) - 3; rr = max(2, int(r_ * s / 10.0 * 1.15))
            c.disc(x, yy, rr, "#2F6A1E"); c.disc(x - 1, yy - 1, max(1, rr - 1), "#58A02E"); c.disc(x - 2, yy - 2, max(1, rr - 3), "#B6E060")
    for x, base, s in ((30, 138, 9), (44, 136, 8), (58, 136, 8), (72, 138, 9), (88, 140, 10), (104, 142, 10), (124, 144, 10), (148, 138, 10),
                       (170, 138, 11), (192, 142, 14), (222, 144, 16), (252, 140, 13), (278, 148, 18), (306, 144, 15)):
        topiary(x, base, s)
    c.save(path)
    return c.im.copy()


# ================================================================== DUBAI (v2, from the dusk photo)
def dubai2(path):
    c = CO(8)
    sky(c, 144 + 8 + 4); c.go()
    rnd = random.Random(61)
    GL = ("#DDE8F4", "#9FB6D0", "#6A82A4", "#3E5272")
    c.R(0, 144, W - 1, 172, "#E4DDD0")
    # distant haze row
    for x in range(0, W, 5):
        h_ = 128 + rnd.randint(0, 8); c.R(x, h_, x + 4, 146, "#C4CCDC"); c.R(x, h_, x, 146, "#D6DCE8")
    # left cluster (photo left): several mid-rise towers
    for x0, x1, top, kind, sp in ((0, 9, 128, "grey", 0), (10, 18, 124, "white", 0), (19, 27, 130, "beige", 0), (28, 40, 122, "glass", 0),
                                  (41, 50, 130, "white", 0), (51, 59, 124, "dark", 3), (60, 67, 132, "grey", 0), (68, 78, 116, "glass", 8),
                                  (79, 88, 128, "white", 0), (89, 98, 134, "beige", 0), (99, 106, 130, "grey", 0), (108, 114, 124, "dark", 4),
                                  (116, 123, 122, "glass", 0), (124, 131, 130, "white", 0)):
        tower_box(c, x0, x1, top, 148, kind, rnd, sp)
    # pointed dark tower left of Burj
    c.poly([(136, 148), (136, 124), (139, 114), (142, 124), (142, 148)], "#2E3E5C"); c.R(136, 124, 136, 148, "#5A7298"); c.R(139, 106, 139, 114, "#C9D1D8")
    # Address Sky View: twin towers joined by a 3-storey sky-bridge near the top
    for x0, x1, top in ((172, 182, 116), (190, 200, 118)):
        c.R(x0, top + 3, x1, 148, "#9FB0C8"); c.R(x0, top + 3, x0 + 1, 148, "#E3ECF6"); c.R(x1 - 1, top + 3, x1, 148, "#5E6E8A")
        c.poly([(x0, top + 3), (x0 + 2, top), (x1, top), (x1, top + 3)], "#C9D6E8"); c.R(x0 + 2, top, x1, top, "#FFFFFF")
        for y in range(top + 6, 147, 3): c.R(x0 + 2, y, x1 - 2, y, "#7E90AE")
        for x in range(x0 + 3, x1 - 1, 3): c.R(x, top + 4, x, 147, "#B9C8DC")
    c.R(181, 124, 191, 130, "#3E4E6A"); c.R(181, 124, 191, 124, "#E3ECF6"); c.R(181, 127, 191, 127, "#6E7E9C"); c.R(181, 130, 191, 130, "#2A3650")
    for x in range(183, 190, 2): c.P(x, 125, WIN); c.P(x, 128, WIN)
    tower_box(c, 198, 208, 130, 148, "dark", rnd)
    # blue curved-roof tower
    c.R(218, 134, 240, 152, "#3F6EB8"); c.R(218, 134, 220, 152, "#8EC0E8"); c.R(238, 134, 240, 152, "#2A4C8A")
    c.poly([(218, 134), (222, 128), (236, 128), (240, 134)], "#5C8AD0"); c.R(222, 128, 236, 128, "#BFD8F2")
    for y in range(136, 152, 3): c.R(221, y, 237, y, "#2A4C8A")
    # stepped-crown tower (right)
    def stepped(cx, base, top):
        tiers = ((0.00, 1), (0.10, 2), (0.18, 4), (0.30, 6), (0.45, 8), (0.60, 9))
        for y in range(top, base + 1):
            t = (y - top) / float(base - top); h_ = 1
            for thr, hh in tiers:
                if t >= thr: h_ = hh
            for x in range(cx - h_, cx + h_ + 1):
                u = (x - cx + h_) / float(max(1, 2 * h_))
                c.P(x, y, "#EDE3D0" if u < 0.25 else "#C9B898" if u < 0.7 else "#8E7A5A")
            if y > top + 6 and (y - top) % 5 == 0: c.R(cx - h_, y, cx + h_, y, "#6E5E44")
        c.R(cx, top - 8, cx, top, "#C9D1D8")
    stepped(266, 150, 90)
    # gold/brown tower (far right)
    c.R(286, 122, 314, 160, "#A8784A"); c.R(286, 122, 289, 160, "#E8B880"); c.R(312, 122, 314, 160, "#6E4A2C")
    c.R(284, 120, 316, 122, "#D8A878"); c.R(290, 116, 310, 120, "#8E5E36")
    for y in range(126, 160, 3): c.R(291, y, 310, y, "#8E6038")
    for x in range(292, 311, 4): c.R(x, 124, x, 160, "#C9966A")
    c.R(316, 134, 320, 160, "#2E3E5C"); c.R(316, 134, 316, 160, "#5A7298")
    # warm low city (Downtown blocks)
    def lowrow(base, x0, x1, wr, hr, skip=None):
        x = x0
        while x < x1:
            w_ = rnd.randint(*wr); h_ = rnd.randint(*hr)
            if skip and skip(x, x + w_): x += w_ + 1; continue
            c.R(x, base - h_, x + w_, base, "#E8DECE"); c.R(x + w_ - 2, base - h_, x + w_, base, "#C9BEAA"); c.R(x, base - h_, x + w_, base - h_, "#FFFFFF")
            for wy in range(base - h_ + 2, base - 1, 3):
                for wx in range(x + 2, x + w_ - 2, 3):
                    if rnd.random() < 0.45: c.P(wx, wy, WIN)
            x += w_ + rnd.randint(1, 2)
    lowrow(152, 0, W, (8, 13), (6, 10), lambda a, b: 130 < a < 190)
    # Burj Khalifa: Y-plan with spiral setbacks (left and right edges step at different heights), telescoping spire
    cx, base, top = 158, 152, 3
    HL = ((0.00, 0), (0.17, 1), (0.30, 2), (0.41, 3), (0.52, 4), (0.62, 6), (0.72, 7), (0.82, 9), (0.91, 10))
    def half(t, shift):
        h_ = 0
        for thr, hh in HL:
            if t - shift >= thr: h_ = hh
        return h_
    for y in range(top, base + 1):
        t = (y - top) / float(base - top)
        hl_ = half(t, 0.0); hr_ = half(t, 0.045)
        if y >= base - 7: hl_ += 2; hr_ += 2
        xl, xr = cx - hl_, cx + hr_
        for x in range(xl, xr + 1):
            u = (x - xl) / float(max(1, xr - xl))
            col = GL[0] if u < 0.28 else GL[1] if u < 0.7 else GL[2]
            if hl_ + hr_ >= 5:
                if x == cx: col = GL[0] if u < 0.5 else GL[1]
                if x == cx - hl_ // 2 or x == cx + hr_ // 2: col = GL[1] if u < 0.5 else GL[2]
            if x == xl or x == xr: col = GL[3]
            c.P(x, y, col)
    for thr, hh in HL[2:]:
        for sh, side in ((0.0, -1), (0.045, 1)):
            y = top + int((thr + sh) * (base - top))
            hw_ = half(thr + sh, sh)
            c.R(cx - half(thr + sh, 0.0) - 1, y, cx + half(thr + sh, 0.045) + 1, y, GL[3])
    for y in range(top + 40, base - 6, 5): c.P(cx - 1, y, "#FFFFFF"); c.P(cx + 2, y + 2, WIN)
    c.R(cx, top - 1, cx, top + 20, "#DDE4EC")
    c.P(cx, top + 22, "#FFFFFF"); c.R(cx, top + 8, cx, top + 8, GL[3])
    # foreground: podium, roads, lake, drum, domes
    c.R(0, 152, W - 1, 172, "#DCD3C2")
    # irregular sandy podium edge, then a natural lake: wet sand -> shallow -> deep, ragged banks
    blob(c, [(-6, 152), (60, 151), (118, 150), (132, 156), (122, 164), (112, 174), (-6, 174)], "#DCD3C2", 1.4, 51, 5)
    ctrl = [(6, 158), (24, 154), (52, 152), (84, 152), (108, 155), (120, 160), (114, 167), (98, 173), (70, 175), (30, 175), (4, 172)]
    lake = organic(ctrl, 1.7, 52, 5, 4)
    def ring(r, col):
        for dx, dy in ((0, -r), (-r, 0), (r, 0), (-r, -r), (r, -r), (0, r), (r, r), (-r, r)):
            c.poly([(x + dx, y + dy) for x, y in lake], col)
    ring(3, "#C9BDA2"); ring(2, "#9FDCEA")
    c.poly(lake, "#4FC0DC")
    lk = pmask(lake)
    for _ in range(70):
        x = rnd.randint(8, 112); y = rnd.randint(156, 172)
        if lk[x, y] and lk[min(W - 1, x + 5), y]: c.R(x, y, x + rnd.randint(2, 5), y, "#A8E8F4")
    for k in range(6):
        x, y = 22 + k * 14, 162 + (k % 3) * 3
        if lk[x, y]: c.P(x, y, WIN)
    blob(c, [(-6, 148), (40, 148), (62, 152), (50, 158), (22, 161), (-6, 161)], "#4E8A46", 1.3, 53, 5)
    blob(c, [(32, 147), (70, 146), (88, 151), (72, 155), (46, 155)], "#3F7A44", 1.3, 54, 5)
    for x, y, rx_, ry_, sd_ in ((14, 154, 9, 4, 55), (52, 150, 10, 4, 56), (78, 150, 8, 3, 57)):
        canopy(c, x, y, rx_, ry_, sd_, "#2F6A2A", "#4F9A3E", "#7CC24F", "#B4E070")
    DM = ("#FFFFFF", "#EDF0F2", "#C9D0D6", "#8E9AA8")
    c.R(88, 150, 112, 158, "#E4E8EC"); c.R(88, 150, 112, 150, "#FFFFFF"); dome(c, 100, 150, 11, 7, DM, fin=False)
    blob(c, [(170, 168), (184, 163), (200, 162), (214, 166), (216, 176), (170, 176)], "#4E8A46", 1.3, 58, 5)
    blob(c, [(176, 170), (190, 166), (206, 167), (194, 172)], "#6AAE4E", 1.0, 59, 4)
    def palm(px, by, h, lean):
        tp = [(px + lean * (t * t) * h, by - t * h) for t in [i / 12.0 for i in range(13)]]
        for (x0, y0), (x1, y1) in zip(tp, tp[1:]):
            c.line(x0, y0, x1, y1, "#8A6A4A"); c.line(x0 + 1, y0, x1 + 1, y1, "#B5906A")
        for i in range(1, 12, 2): c.P(tp[i][0] + 1, tp[i][1], "#6A4E34")
        tx, ty = tp[-1]
        for ang, ln in ((160, 9), (135, 9), (110, 8), (90, 7), (70, 8), (45, 9), (20, 9)):
            r_ = math.radians(ang); pts = []
            for s in [i / 8.0 for i in range(9)]:
                pts.append((tx + math.cos(r_) * ln * s, ty - math.sin(r_) * ln * s * 0.8 + (ln * 0.55) * s * s))
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                c.line(x0, y0, x1, y1, "#2F6A2A"); c.line(x0, y0 + 1, x1, y1 + 1, "#4F9A3E")
            c.P(pts[3][0], pts[3][1] - 1, "#7CC24F")
        c.disc(int(tx), int(ty), 1, "#6A4E34")
    palm(184, 172, 20, 0.12); palm(196, 171, 15, -0.08); palm(208, 172, 22, 0.1)
    dome(c, 252, 172, 24, 12, DM, fin=False)
    # roads with light-trail dots
    c.poly([(118, 158), (136, 158), (180, 172), (150, 172)], "#7A8494"); c.poly([(208, 152), (230, 152), (270, 172), (220, 172)], "#7A8494")
    for k in range(10):
        c.P(132 + k * 5, 160 + k, WIN); c.P(236 + k * 4, 154 + k * 2, WIN)
    canopy(c, 150, 156, 14, 5, 41, "#2F6A2A", "#4F9A3E", "#7CC24F", "#B4E070"); canopy(c, 292, 164, 20, 6, 42, "#2F6A2A", "#4F9A3E", "#7CC24F", "#B4E070")
    c.save(path)
    return c.im.copy()


if __name__ == "__main__":
    br = brisbane("/tmp/brisbane.png"); sg = singapore("/tmp/singapore.png"); bg = bengaluru("/tmp/bengaluru.png")
    strip(br, "/tmp/brisbane_tod.png", [(22, 50), (170, 22), (300, 50)], (230, 30), "Brisbane")
    strip(sg, "/tmp/singapore_tod.png", [(150, 80), (130, 22), (292, 44)], (180, 36), "Singapore")
    strip(bg, "/tmp/bengaluru_tod.png", [(24, 50), (170, 20), (298, 52)], (60, 30), "Bengaluru")
    du = dubai2("/tmp/dubai.png"); strip(du, "/tmp/dubai_tod.png", [(28, 80), (60, 30), (290, 70)], (230, 30), "Dubai")
    print("ok")
