"""Hand-drawn 16:9 pixel illustrations from owner reference pictures (viewed by eye, not traced).
320 x 180 cells, drawn at 4x. Light from top-left, 3 tones + outline per object, no text/logos."""
import math, random
from PIL import Image
from illus import C, hx, SKY, sky, sun, dome, arch, W, H, SCALE

class CO(C):
    """canvas with a global y offset (set .dy after drawing the sky) so the sky can be made taller"""
    def __init__(self, dy=0):
        super().__init__(); self.dy = 0; self._dy = dy
    def go(self): self.dy = self._dy
    def P(self, x, y, c): super().P(x, y + self.dy, c)
    def R(self, x0, y0, x1, y1, c): super().R(x0, y0 + self.dy, x1, y1 + self.dy, c)
    def poly(self, pts, c): super().poly([(a, b + self.dy) for a, b in pts], c)
    def line(self, x0, y0, x1, y1, c): super().line(x0, y0 + self.dy, x1, y1 + self.dy, c)
    def disc(self, cx, cy, r, c): super().disc(cx, cy + self.dy, r, c)

WIN = "#2B1810"      # window slot: dark by day, lit warm at dusk/night
SEE = "#CBEEF0"      # sky seen through openings
FACE = "#F4EFE1"     # clock face: cream by day, lit at dawn/dusk/night
GLOW = "#FFD36C"     # emissive (torch flame etc): never tinted
STONE = ("#E7DFCF", "#CFC4AE", "#A89C84", "#6B604F")
BASALT = ("#DACBAA", "#BBA784", "#8E7D5F", "#54493A")
ROOF = ("#E8794F", "#CB5535", "#8F3A24", "#5A2316")
SAND = ("#D6704E", "#B04A32", "#7E3022", "#4A1C14")
MARBLE = ("#FFFFFF", "#F4EFE6", "#CFC8BC", "#8A8478")
WHITE = "#F3F6F6"

def shade_rect(c, x0, y0, x1, y1, ramp, lit_left=2, shade_right=2, top=0):
    l, m, d, o = ramp
    c.R(x0 - 1, y0 - 1, x1 + 1, y1 + 1, o)
    c.R(x0, y0, x1, y1, m)
    if lit_left: c.R(x0, y0, x0 + lit_left - 1, y1, l)
    if shade_right: c.R(x1 - shade_right + 1, y0, x1, y1, d)
    if top: c.R(x0, y0, x1, y0 + top - 1, l)

def tree(c, cx, base, r, trunk=True):
    if trunk: c.R(cx, base - r // 2, cx + 1, base, "#5A3A22")
    c.disc(cx, base - r - 1, r + 1, "#0F5A2C"); c.disc(cx, base - r - 1, r, "#16A34A")
    c.disc(cx - r // 3, base - r - 1 - r // 3, max(1, r // 2), "#22C55E")
    c.P(cx - r // 2, base - r - 2 - r // 2, "#86EFAC")

def people(c, y, x0, x1, seed=4, step=3):
    rnd = random.Random(seed)
    cols = ["#0EA5B3", "#FFFFFF", "#F59E0B", "#1F2937", "#22C55E", "#E8794F", "#F3E5C5"]
    for x in range(x0, x1, step):
        if rnd.random() < 0.75:
            c.P(x, y, "#8C5A3C"); c.P(x, y + 1, rnd.choice(cols))

def water(c, y0, seed=2):
    rnd = random.Random(seed)
    for y in range(y0, H):
        t = (y - y0) / max(1, H - y0)
        base = "#46BDB0" if t < 0.18 else "#2FB0A6" if t < 0.45 else "#1F9A98" if t < 0.75 else "#16858A"
        c.R(0, y, W - 1, y, base)
    for _ in range(200):
        y = rnd.randint(y0 + 2, H - 2); x = rnd.randint(0, W - 8); ln = rnd.randint(2, 7)
        t = (y - y0) / max(1, H - y0)
        c.R(x, y, x + ln, y, "#9FE6DA" if t < 0.5 else "#6CCFC6")
    for _ in range(60):
        c.P(rnd.randint(0, W - 1), rnd.randint(y0 + 1, H - 2), "#FFFFFF")

def reflect(c, x0, x1, y0, col, n=14, seed=1):
    rnd = random.Random(seed)
    for _ in range(n):
        x = rnd.randint(x0, x1); y = y0 + rnd.randint(1, 8); ln = rnd.randint(2, 6)
        c.R(x, y, x + 1, y + ln, col)

def ferry(c, x, y):
    # big double-deck ferry, x = left end, y = water line row
    c.R(x, y - 6, x + 84, y, "#FFFFFF"); c.R(x, y - 1, x + 84, y - 1, "#D9E6E6")      # white hull
    c.R(x, y - 3, x + 84, y - 2, "#1F8F4F")                                            # green stripe
    c.R(x + 2, y, x + 80, y + 1, "#8F3A24")                                             # red keel line
    for tx in range(x + 22, x + 82, 5): c.disc(tx, y - 5, 1, "#111827")                 # tyres
    c.R(x + 4, y - 14, x + 74, y - 7, "#FFFFFF"); c.R(x + 4, y - 14, x + 74, y - 14, "#E6F7F7")  # lower cabin
    for wx in range(x + 8, x + 72, 6): c.R(wx, y - 12, wx + 3, y - 9, "#2B7F96")
    c.R(x + 2, y - 15, x + 78, y - 15, "#1F8F4F")
    c.R(x + 10, y - 22, x + 70, y - 16, "#E6F7F7"); c.R(x + 10, y - 22, x + 70, y - 22, "#2A3C44")  # upper deck + roof
    for wx in range(x + 12, x + 68, 4): c.R(wx, y - 20, wx + 1, y - 17, "#2B7F96")
    for rx in range(x + 2, x + 80, 3): c.P(rx, y - 16, "#FFFFFF")
    c.R(x + 4, y - 17, x + 8, y - 16, "#1F8F4F")
    c.R(x + 20, y + 2, x + 70, y + 2, "#5FC4BA")

def small_boat(c, x, y, w=26, cab="#F5B83D", band="#2F7FD0"):
    c.R(x, y - 3, x + w, y, "#FFFFFF"); c.R(x, y - 1, x + w, y - 1, band); c.R(x + 1, y, x + w - 1, y, "#8F3A24")
    c.R(x + 3, y - 8, x + w - 4, y - 4, cab); c.R(x + 3, y - 9, x + w - 4, y - 9, "#2A3C44")
    for wx in range(x + 5, x + w - 6, 4): c.R(wx, y - 7, wx + 1, y - 6, "#2B7F96")
    for tx in range(x + 4, x + w - 2, 4): c.P(tx, y - 2, "#111827")


def parch(c, x, bottom, w, h, fill, rim=None):
    """pointed arch: straight sides up to the spring line, then a pointed head"""
    hwm = w / 2.0; cx = x + w / 2.0 - 0.5; rise = int(w * 0.95)
    top = bottom - h + 1
    for y in range(top, bottom + 1):
        if y >= top + rise:
            xl, xr = x, x + w - 1
        else:
            t = (top + rise - y) / float(rise)
            hw = hwm * (1 - t ** 1.7)
            xl, xr = int(round(cx - hw + 0.5)), int(round(cx + hw - 0.5))
        if xr >= xl:
            if rim: c.P(xl - 1, y, rim); c.P(xr + 1, y, rim)
            c.R(xl, y, xr, y, fill)

def stripe(c, x0, x1, y, light, dark):
    c.R(x0, y, x1, y, light); c.R(x0, y + 1, x1, y + 1, dark)

def blind_arches(c, x0, x1, bottom, h, w, gap, fill, rim):
    for x in range(x0, x1 - w + 1, gap): arch(c, x, bottom, w, h, fill, rim=rim)

def diamonds(c, x0, x1, y, col, dark=None):
    for x in range(x0 + 2, x1 - 2, 4):
        c.P(x, y, col); c.P(x - 1, y + 1, col); c.P(x + 1, y + 1, col); c.P(x, y + 2, col)
        if dark: c.P(x, y + 1, dark)

def wall_design(c, x0, x1, y0, ramp, arches=True):
    """Red Fort style wall panel: marble inlay stripe, row of blind arches, stripe, diamond lattice, stripe"""
    l, m, d, o = ramp
    stripe(c, x0, x1, y0, "#EBCFB0", d)
    if arches: blind_arches(c, x0 + 3, x1 - 2, y0 + 12, 9, 5, 8, d, o)
    stripe(c, x0, x1, y0 + 14, "#EBCFB0", d)
    diamonds(c, x0, x1, y0 + 17, "#EBCFB0", d)
    stripe(c, x0, x1, y0 + 22, "#EBCFB0", d)

# ============================================================== MUMBAI (from the owner's photo)
def mumbai(path):
    c = CO(12); hor = 116
    sky(c, hor + 12); c.go()
    # --- far left low town + trees
    c.R(0, 96, 44, 112, STONE[2]); c.R(0, 96, 44, 97, STONE[1])
    for x in range(2, 42, 6): c.R(x, 100, x + 2, 104, WIN)
    from illus4 import canopy as _cp
    _cp(c, 22, 107, 25, 6, 71, "#14532D", "#16A34A", "#4ADE80", "#86EFAC")
    # --- Taj Mahal Palace hotel
    tl, tm, td, to = STONE
    top = 79; base = 112
    c.R(42, top - 1, 134, base + 1, to)
    c.R(43, top, 133, base, tm)
    c.R(43, top, 46, base, tl); c.R(130, top, 133, base, td)
    for fy in range(top + 8, base, 7):                      # balcony ledges
        c.R(43, fy, 133, fy, tl); c.R(43, fy + 1, 133, fy + 1, td)
    for fy in range(top + 3, base - 2, 7):                  # windows
        for wx in range(46, 130, 4):
            if 88 <= wx <= 110 and fy < top + 14: continue
            c.R(wx, fy, wx + 1, fy + 3, WIN); c.P(wx, fy - 1 + 8 if fy + 8 < base else fy, tl)
    for ax in range(46, 130, 6):                            # ground arcade
        if 88 <= ax <= 110: continue
        arch(c, ax, base - 1, 4, 6, WIN, rim=to)
    # red roof ridge with dormers
    c.R(42, top - 4, 134, top - 1, ROOF[1]); c.R(42, top - 4, 134, top - 4, ROOF[0]); c.R(42, top - 1, 134, top - 1, ROOF[2])
    for dx in range(52, 128, 11):
        c.poly([(dx - 3, top - 4), (dx, top - 9), (dx + 3, top - 4)], ROOF[1]); c.line(dx - 3, top - 4, dx, top - 9, ROOF[0]); c.line(dx, top - 9, dx + 3, top - 4, ROOF[2])
    # central tower drum + big red dome
    c.R(88, 64, 111, 79, to); c.R(89, 65, 110, 78, tm); c.R(89, 65, 92, 78, tl); c.R(107, 65, 110, 78, td)
    c.R(88, 64, 111, 66, tl)
    for ax in (92, 98, 104): arch(c, ax, 77, 4, 9, WIN, rim=to)
    for fx in (88, 108):                                    # little corner domes
        c.R(fx, 66, fx + 3, 72, to); c.R(fx + 1, 67, fx + 2, 72, tm)
        dome(c, fx + 2, 66, 3, 4, ROOF, fin=True)
    dome(c, 99, 64, 9, 16, ROOF, fin=True)
    # end tower with red dome (left)
    c.R(42, 76, 51, 112, to); c.R(43, 77, 50, 112, tm); c.R(43, 77, 45, 112, tl)
    dome(c, 46, 77, 5, 7, ROOF, fin=True)
    # --- Taj Tower (white, blue window band), behind the Gateway
    c.R(168, 34, 206, 80, "#8FA3A8"); c.R(169, 35, 205, 80, WHITE); c.R(169, 35, 171, 80, "#FFFFFF"); c.R(202, 35, 205, 80, "#C9D6D8")
    c.R(168, 34, 206, 36, "#E6F0F0")
    for wx in range(171, 203, 3): c.R(wx, 36, wx + 1, 38, "#9AAFB4")
    c.R(170, 43, 204, 49, "#2F6FB8")
    for wx in range(171, 204, 3): c.R(wx, 44, wx + 1, 48, "#7EC0F0")
    for fy in range(52, 80, 4):
        for wx in range(172, 202, 4): c.R(wx, fy, wx + 1, fy + 1, "#9AAFB4")
    # --- right: old red-roofed building and trees
    c.R(238, 90, 300, 112, "#C9B79A"); c.R(238, 90, 300, 92, "#E5D9C2"); c.R(297, 90, 300, 112, "#9C8B70")
    for wx in range(241, 296, 5): c.R(wx, 97, wx + 2, 100, WIN); c.R(wx, 104, wx + 2, 107, WIN)
    c.R(238, 94, 300, 94, "#6B3A24"); c.R(238, 101, 300, 101, "#6B3A24")
    for gx, gw in ((246, 9), (272, 11)):                    # gables
        c.poly([(gx - gw, 90), (gx, 80), (gx + gw, 90)], ROOF[1]); c.line(gx - gw, 90, gx, 80, ROOF[0]); c.line(gx, 80, gx + gw, 90, ROOF[2])
    c.poly([(292, 90), (297, 80), (302, 90)], ROOF[1]); c.R(297, 76, 297, 80, "#5A2316")
    c.R(238, 88, 300, 90, ROOF[1]); c.R(238, 88, 300, 88, ROOF[0])
    _cp(c, 232, 107, 22, 6, 72, "#14532D", "#16A34A", "#4ADE80", "#86EFAC")
    _cp(c, 292, 107, 32, 6, 73, "#14532D", "#16A34A", "#4ADE80", "#86EFAC")
    # --- low quay wall across the whole width
    c.R(0, 112, W - 1, 126, "#7B7261"); c.R(0, 112, W - 1, 113, "#A49A86")
    for yy in range(116, 126, 4): c.R(0, yy, W - 1, yy, "#625A4B")
    for xx in range(3, W, 9): c.R(xx, 114, xx, 125, "#625A4B")
    # --- the Gateway of India: two tall piers (turrets) joined by the arch band, side blocks
    gl, gm, gd, go = BASALT
    dark = "#2A1C10"
    # filler right of the Gateway: extend Taj Tower base + a low cream building
    c.R(168, 80, 206, 108, WHITE); c.R(168, 80, 169, 108, "#FFFFFF"); c.R(202, 80, 206, 108, "#C9D6D8")
    for fy in range(81, 108, 4):
        for wx in range(172, 202, 4): c.R(wx, fy, wx + 1, fy + 1, "#9AAFB4")
    c.R(206, 98, 238, 112, "#C9B79A"); c.R(206, 98, 238, 99, "#E5D9C2"); c.R(234, 98, 238, 112, "#9C8B70")
    for wx in range(209, 234, 5): c.R(wx, 103, wx + 2, 106, WIN)
    G = 166                                                   # mirror axis of the Gateway
    def mx(x): return 2 * G - x
    def wing(x0, x1, top):
        c.R(x0 - 1, top, x1 + 1, 110, go); c.R(x0, top + 1, x1, 110, gm)
        c.R(x0, top + 1, x0 + 1, 110, gl); c.R(x1 - 1, top + 1, x1, 110, gd)
        c.R(x0, top + 1, x1, top + 4, gl); c.R(x0, top + 5, x1, top + 5, gd)
        for px in range(x0, x1 - 1, 3): c.R(px, top - 2, px + 1, top, go); c.R(px, top - 1, px + 1, top, gm)
        cx_ = (x0 + x1) // 2
        parch(c, cx_ - 3, 102, 7, 15, dark, rim=go); parch(c, cx_ - 2, 99, 5, 9, "#7A6A50", rim=go)
    # wings (equal, mirrored)
    wing(126, 139, 68); wing(mx(139), mx(126), 68)
    # central block between the turrets: carved band + lattice parapet
    c.R(140, 54, mx(140), 110, go); c.R(141, 55, mx(141), 110, gm)
    c.R(141, 55, mx(141), 61, gl); c.R(141, 62, mx(141), 62, gd)
    for px in range(141, mx(141) + 1, 2): c.P(px, 57, gd); c.P(px + 1, 59, gd)      # lattice parapet
    c.R(158, 66, 174, 80, gm)
    for yy in range(67, 80, 3):
        for k in range(-2, 3): c.P(G + 3 * k, yy, gd); c.P(G + 3 * k + 1, yy + 1, gl)   # carved panel
    c.R(158, 64, 174, 65, gl); c.R(158, 81, 174, 82, gd)
    # the great pointed arch
    parch(c, 158, 109, 17, 28, dark, rim=go)
    parch(c, 160, 109, 13, 22, "#4A3A28", rim=None)
    c.R(161, 100, 171, 109, "#5A4A34")
    for yy in range(70, 109, 3): c.P(156, yy, gl); c.P(mx(156), yy, gd)
    # four turrets, mirrored about the arch: tall inner pair + outer corner pair
    def turret(x0, x1, top, cap_h, rings):
        c.R(x0 - 1, top, x1 + 1, 110, go); c.R(x0, top + 1, x1, 110, gm)
        c.R(x0, top + 1, x0 + 1, 110, gl); c.R(x1 - 1, top + 1, x1, 110, gd)
        for yy in rings: c.R(x0 - 1, yy, x1 + 1, yy + 1, gl); c.R(x0 - 1, yy + 2, x1 + 1, yy + 2, gd)
        c.R((x0 + x1) // 2, top + 8, (x0 + x1) // 2, top + 13, dark)
        dome(c, (x0 + x1) // 2, top, (x1 - x0) // 2 + 2, cap_h, BASALT, fin=True)
    turret(150, 156, 46, 9, (52, 70, 84)); turret(mx(156), mx(150), 46, 9, (52, 70, 84))
    turret(141, 147, 56, 7, (62, 78)); turret(mx(147), mx(141), 56, 7, (62, 78))
    # steps at the foot
    for i, (x0_, x1_) in enumerate(((140, mx(140)), (137, mx(137)), (134, mx(134)))):
        c.R(x0_, 107 + i * 2, x1_, 108 + i * 2, gl if i % 2 == 0 else gm)
    # --- water + boats + reflections
    water(c, 126)
    reflect(c, 140, 230, 127, "#7AD3C9", 10, 4); reflect(c, 240, 316, 127, "#7AD3C9", 8, 5)
    ferry(c, 46, 136)
    small_boat(c, 150, 125, 30, "#F5B83D", "#2F7FD0")
    small_boat(c, 232, 122, 26, "#FFFFFF", "#0EA5B3"); small_boat(c, 262, 121, 24, "#F5B83D", "#2F7FD0")
    small_boat(c, 292, 123, 28, "#FFFFFF", "#F59E0B")
    small_boat(c, 10, 124, 26, "#FFFFFF", "#2F7FD0")
    c.save(path)
    return c.im.copy()

# ============================================================== DELHI: Red Fort, Lahori Gate (from the owner's photo)
def dome_ribbed(c, cx, by, r, hh, ramp):
    dome(c, cx, by, r, hh, ramp, fin=True)
    l, m, d, o = ramp
    for dx in range(-r + 4, r - 2, 5):
        for y in range(by - hh + 3, by):
            if abs(dx) <= r * math.sqrt(max(0.0, 1 - ((by - y) / hh) ** 2)) - 1: c.P(cx + dx, y, d)

def pavilion(c, cx, base, top, ramp, wdt=30):
    l, m, d, o = ramp
    x0, x1 = cx - wdt // 2, cx + wdt // 2
    c.R(x0 - 1, top, x1 + 1, base, o); c.R(x0, top + 1, x1, base, m)
    c.R(x0, top + 1, x0 + 2, base, l); c.R(x1 - 2, top + 1, x1, base, d)
    c.R(x0 - 2, top, x1 + 2, top + 2, l); c.R(x0 - 2, top + 3, x1 + 2, top + 3, d)
    n = 4
    gap = (wdt - 2) // n
    for i in range(n):
        arch(c, x0 + 2 + i * gap + 1, base - 1, gap - 2, base - top - 6, WIN, rim=o)
    c.R(x0 - 2, base - 2, x1 + 2, base, d)

def delhi(path):
    c = CO(22); hor = 110
    sky(c, hor + 22); c.go()
    sl, sm, sd, so = SAND
    # --- left and right low curtain wall (receding)
    for x0_, x1_ in ((0, 46), (282, 319)):
        c.R(x0_, 106, x1_, 134, so); c.R(x0_, 107, x1_, 134, sm); c.R(x0_, 107, x1_, 110, sl); c.R(x0_, 111, x1_, 111, sd)
        for px in range(x0_, x1_, 4): c.R(px, 103, px + 1, 106, so); c.R(px, 104, px + 1, 106, sm)
        stripe(c, x0_, x1_, 113, "#EBCFB0", sd); diamonds(c, x0_, x1_, 116, "#EBCFB0", sd)
        c.R(x0_, 121, x1_, 121, sd)
        for ax in range(x0_ + 3, x1_ - 5, 11): arch(c, ax, 130, 6, 12, WIN, rim=so)
    # --- central gate wall
    c.R(114, 61, 213, 134, so); c.R(115, 62, 212, 134, sm)
    c.R(115, 62, 118, 134, sl); c.R(208, 62, 212, 134, sd)
    for px in range(115, 212, 4): c.R(px, 57, px + 2, 62, so); c.R(px + 1, 58, px + 1, 62, sm)   # merlons
    c.R(115, 62, 212, 64, sl); c.R(115, 65, 212, 65, sd)
    # open arcade with seven white domes above
    c.R(126, 47, 200, 62, so); c.R(127, 48, 199, 62, sm)
    for i in range(9): arch(c, 129 + i * 8, 61, 6, 13, "#1E4F8F", rim=so)
    for i in range(9): c.R(129 + i * 8 + 2, 56, 129 + i * 8 + 3, 60, SEE)
    for i in range(7):
        dx = 133 + i * 10
        dome(c, dx, 47, 4, 7, MARBLE, fin=True)
    c.R(126, 47, 200, 48, sl)
    wall_design(c, 119, 208, 66, SAND)
    c.R(119, 90, 208, 90, sd)
    # three tall recessed niches + porch canopy
    for nx in (125, 156, 186):
        arch(c, nx, 126, 16, 36, sd, rim=so)
        arch(c, nx + 3, 126, 10, 30, "#5E241A", rim=sd)
    c.R(118, 100, 208, 103, so); c.R(119, 100, 207, 102, sl); c.R(119, 103, 207, 103, sd)
    c.R(116, 82, 210, 82, sd)
    # --- minarets with small cupolas
    for mx in (122, 201):
        c.R(mx - 1, 24, mx + 7, 60, so); c.R(mx, 25, mx + 6, 60, sm); c.R(mx, 25, mx + 1, 60, sl); c.R(mx + 5, 25, mx + 6, 60, sd)
        for yy in range(34, 60, 6): c.R(mx - 1, yy, mx + 7, yy, so)
        c.R(mx - 2, 20, mx + 8, 24, so); c.R(mx - 1, 21, mx + 7, 24, sl)
        dome(c, mx + 3, 20, 4, 6, SAND, fin=True)
    # --- big octagonal side towers with domed open pavilions
    for cx_ in (79, 248):
        l_, r_ = cx_ - 35, cx_ + 35
        c.R(l_ - 1, 59, r_ + 1, 134, so); c.R(l_, 60, r_, 134, sm)
        c.R(l_, 60, l_ + 5, 134, sl); c.R(r_ - 5, 60, r_, 134, sd)
        c.R(l_ + 6, 60, l_ + 6, 134, sd)
        for px in range(l_, r_, 4): c.R(px, 55, px + 2, 60, so); c.R(px + 1, 56, px + 1, 60, sm)
        c.R(l_, 60, r_, 62, sl); c.R(l_, 63, r_, 63, sd)
        for ax in (cx_ - 20, cx_ - 4, cx_ + 12): arch(c, ax, 130, 9, 28, sd, rim=so)
        for ax in (cx_ - 20, cx_ - 4, cx_ + 12): arch(c, ax + 2, 130, 5, 22, "#5E241A", rim=sd)
        c.R(l_, 100, r_, 102, sl); c.R(l_, 103, r_, 103, sd)
        wall_design(c, l_ + 8, r_ - 6, 66, SAND)
        c.R(l_ + 8, 90, r_ - 6, 91, sd)
        pavilion(c, cx_, 56, 36, SAND, wdt=34)
        dome_ribbed(c, cx_, 36, 17, 19, SAND)
    # --- lawn mound + steps + railing
    rows = range(132, 150)
    for y in rows:
        c.R(0, y, W - 1, y, "#22C55E")
    c.R(0, 132, W - 1, 132, "#16A34A")
    for y in range(128, 140):
        t = (y - 128) / 12.0; hw = int(52 * math.sqrt(max(0.0, 1 - (1 - t) ** 2)))
        c.R(160 - hw, y, 160 + hw, y, "#86EFAC" if y < 131 else "#22C55E")
    # mottled lawn: symmetric patchwork of four greens, tufts, mirrored round shrubs, gate path through the railing
    GRS = ("#22C55E", "#2BCF66", "#1FB955", "#4ADE80")
    for y in range(133, 150):
        for x in range(0, W):
            xm = x if x <= 160 else 320 - x
            h = (((xm // 5) * 73856093) ^ ((y // 3) * 19349663)) % 11
            h2 = (xm * 7919 + y * 104729) % 53
            col = GRS[0] if h < 4 else GRS[1] if h < 7 else GRS[2] if h < 9 else GRS[3]
            if h2 == 0: col = "#16A34A"
            elif h2 == 1: col = "#86EFAC"
            c.P(x, y, col)
    c.R(0, 132, W - 1, 132, "#16A34A")
    for i in range(6): c.R(142 + i, 130 + i, 178 - i, 130 + i, "#E7DFCF" if i % 2 == 0 else "#CFC4AE")
    for bx in (20, 44, 68, 92, 116):
        for sx in (bx, 320 - bx):
            c.disc(sx, 136, 4, "#14532D"); c.disc(sx, 135, 3, "#16A34A"); c.disc(sx - 1, 134, 2, "#4ADE80"); c.P(sx - 2, 133, "#86EFAC")
    for rx in range(0, W, 4):
        if not (152 <= rx <= 168): c.R(rx, 140, rx, 146, "#F3F6F6")
    c.R(0, 140, 151, 140, "#F3F6F6"); c.R(169, 140, W - 1, 140, "#F3F6F6"); c.R(0, 146, W - 1, 146, "#CFC8BC")
    for y in range(138, 150):                       # stone path from the steps through the gate
        hw = 6 + (y - 138) // 3
        c.R(160 - hw, y, 160 + hw - 1, y, "#E7DFCF" if (y % 3) else "#CFC4AE")
    c.R(151, 139, 151, 146, "#F3F6F6"); c.R(168, 139, 168, 146, "#F3F6F6")
    # --- foreground red stone wall
    c.R(0, 150, W - 1, H - 1, sm); c.R(0, 150, W - 1, 152, sl); c.R(0, 153, W - 1, 153, so)
    for yy in range(158, H, 8):
        c.R(0, yy, W - 1, yy, sd)
        off = 6 if (yy // 8) % 2 else 0
        for xx in range(off, W, 12): c.R(xx, yy, xx, min(H - 1, yy + 7), sd)
    rnd = random.Random(6)
    for _ in range(160):
        x = rnd.randint(0, W - 3); y = rnd.randint(155, H - 2); c.R(x, y, x + 1, y, sl if rnd.random() < .5 else sd)
    c.save(path)
    return c.im.copy()

# ============================================================== time of day by palette swap
SKY_TOD = {
    "night": ["#050B1A", "#071226", "#0A1A33", "#0D2240", "#112B4D", "#16355A", "#1B3F66", "#214973", "#27527E", "#2D5B88"],
    "dawn":  ["#1F2F5B", "#34427A", "#5A5C94", "#8D6C9F", "#C77F9A", "#EE9A8A", "#F8B987", "#FCD7A0", "#FDE6BE", "#FFF1D6"],
    "day":   SKY,
    "dusk":  ["#16264F", "#2A3568", "#4D3F7A", "#7B4A80", "#B05A7B", "#D9706D", "#EF8F5F", "#F7B070", "#FBD08E", "#FDE5B2"],
}
TINT = {"night": (0.34, 0.42, 0.70), "dawn": (1.0, 0.86, 0.84), "day": (1, 1, 1), "dusk": (1.0, 0.78, 0.66)}

def tod_image(day, tod, sun_pos=None, moon_pos=None, seed=9):
    im = day.copy(); px = im.load()
    sky_map = {hx(a): hx(b) for a, b in zip(SKY, SKY_TOD[tod])}
    sky_set = set(sky_map) | {hx(SEE)}
    sky_mask = set()
    t = TINT[tod]
    win = hx(WIN)
    for y in range(H):
        for x in range(W):
            p = px[x, y]
            if p in sky_map:
                sky_mask.add((x, y)); px[x, y] = sky_map[p]; continue
            if p == hx(SEE):
                sky_mask.add((x, y)); px[x, y] = hx(SKY_TOD[tod][-3]); continue
            if p == hx(GLOW): continue
            if p == hx(FACE) and tod != "day": px[x, y] = hx("#FFE9A0"); continue
            if p == win and tod in ("night", "dusk", "dawn"):
                px[x, y] = hx("#FFD36B") if tod != "dawn" else hx("#F2B866"); continue
            px[x, y] = tuple(max(0, min(255, int(v * k))) for v, k in zip(p, t))
    if tod == "night":
        rnd = random.Random(seed)
        for _ in range(70):
            x, y = rnd.randint(0, W - 1), rnd.randint(0, 70)
            if (x, y) in sky_mask: px[x, y] = hx("#FFFFFF") if rnd.random() < .5 else hx("#9FC4E6")
    def disc(cx, cy, r, col, halo=None):
        for yy in range(cy - r - 2, cy + r + 3):
            for xx in range(cx - r - 2, cx + r + 3):
                if (xx, yy) not in sky_mask: continue
                d = math.hypot(xx - cx, yy - cy)
                if d <= r: px[xx, yy] = hx(col)
                elif halo and d <= r + 2: px[xx, yy] = hx(halo)
    if sun_pos: disc(*sun_pos, 7, "#FFF6C8" if tod != "dusk" else "#FFD08A", "#FFFFFF" if tod == "day" else "#FFE3B0")
    if moon_pos:
        disc(*moon_pos, 6, "#F4F1E6", "#9FB8D8")
        mx, my = moon_pos
        for yy in range(my - 6, my + 7):
            for xx in range(mx - 6, mx + 7):
                if (xx, yy) in sky_mask and math.hypot(xx - mx - 3, yy - my) <= 5.5: px[xx, yy] = hx(SKY_TOD["night"][2])
    return im

def strip(day, path, suns, moon, label):
    names = ["night", "dawn", "day", "dusk"]
    pos = {"night": (None, moon), "dawn": (suns[0], None), "day": (suns[1], None), "dusk": (suns[2], None)}
    sw = 640; sh = 360
    out = Image.new("RGB", (sw * 2, sh * 2), (17, 24, 39))
    for i, n in enumerate(names):
        s, m = pos[n]
        im = tod_image(day, n, s, m).resize((sw, sh), Image.NEAREST)
        out.paste(im, ((i % 2) * sw, (i // 2) * sh))
    out.save(path)

if __name__ == "__main__":
    mm = mumbai("/tmp/mumbai.png"); dd = delhi("/tmp/delhi.png")
    strip(mm, "/tmp/mumbai_tod.png", [(30, 112), (150, 20), (292, 108)], (236, 26), "Mumbai")
    strip(dd, "/tmp/delhi_tod.png", [(22, 80), (160, 12), (298, 80)], (36, 26), "Delhi")
    print("ok")
