"""Berlin and San Francisco from the owner's pictures (hand-drawn by eye, not traced)."""
import math, random
from PIL import Image
from illus import W, H, hx, sky, dome, arch
from illus2 import CO, WIN, SEE, STONE, tree, water, strip, mumbai, delhi, tod_image

GREEN = ("#8FE0C0", "#34A98C", "#1F6F5F", "#0F3F36")   # weathered copper
SILVER = ("#EEF4F5", "#BCCBD0", "#7E8E96", "#445158")
GOLD = "#F2C14E"
ORANGE = ("#EE7A4E", "#C9482C", "#8A2C1C", "#4F160E")   # bridge orange (muted, not the risk-scale red)

# ------------------------------------------------------------------ BERLIN
def window_arch(c, x, bottom, w, h, rim):
    arch(c, x, bottom, w, h, WIN, rim=rim)

def rect_windows(c, x0, x1, y0, h, step, skip=None):
    for wx in range(x0, x1, step):
        if skip and skip(wx): continue
        c.R(wx, y0, wx + 2, y0 + h - 1, WIN)

def berlin(path):
    c = CO(10)
    sky(c, 134 + 10 + 4); c.go()
    sl, sm, sd, so = ("#D8CDB8", "#B9AD94", "#8A7F69", "#4D4638")
    cx = 156                                   # dome centre = picture centre
    # --- TV tower (right)
    tx = 262
    c.R(tx - 2, 78, tx + 2, 134, "#445158"); c.R(tx - 1, 78, tx + 1, 134, "#BCCBD0"); c.R(tx - 1, 78, tx - 1, 134, "#EEF4F5"); c.R(tx + 1, 78, tx + 1, 134, "#7E8E96")
    c.poly([(tx - 7, 134), (tx - 2, 118), (tx + 2, 118), (tx + 7, 134)], "#7E8E96")
    c.poly([(tx - 5, 134), (tx - 2, 118), (tx - 1, 118), (tx - 2, 134)], "#BCCBD0")
    c.R(tx - 3, 96, tx + 3, 98, "#445158"); c.R(tx - 3, 96, tx + 3, 96, "#BCCBD0")
    c.disc(tx, 70, 11, "#445158"); c.disc(tx, 70, 10, "#BCCBD0")
    for yy in range(62, 80):
        for xx in range(tx - 10, tx + 11):
            d = math.hypot(xx - tx, yy - 70)
            if d <= 10:
                if (xx + yy) % 5 == 0: c.P(xx, yy, "#EEF4F5")
                elif d > 7 and xx > tx: c.P(xx, yy, "#7E8E96")
    c.R(tx - 13, 68, tx + 13, 70, "#445158"); c.R(tx - 12, 68, tx + 12, 68, "#EEF4F5")
    c.R(tx - 2, 54, tx + 2, 60, "#445158"); c.R(tx - 1, 55, tx + 1, 60, "#BCCBD0")
    c.R(tx, 20, tx, 54, "#445158")
    for i, yy in enumerate(range(22, 54, 4)):
        c.R(tx - 1, yy, tx + 1, yy + 3, "#D9503F" if i % 2 == 0 else "#FFFFFF")
    c.R(tx, 14, tx, 20, "#445158")
    # --- right-hand buildings + lamps
    c.R(298, 92, 320, 136, "#C9B089"); c.R(298, 92, 320, 94, "#EADFC4"); c.R(298, 92, 300, 136, "#EADFC4"); c.R(314, 94, 320, 136, "#9C8B70")
    for fy in range(98, 132, 6):
        for wx in range(302, 318, 5): c.R(wx, fy, wx + 2, fy + 3, WIN)
    c.R(288, 106, 298, 136, "#8F3A24"); c.R(288, 106, 298, 108, "#CB5535")
    for fy in range(111, 132, 6): c.R(290, fy, 292, fy + 3, WIN); c.R(294, fy, 296, fy + 3, WIN)
    for lx in (236, 282):
        c.R(lx, 100, lx, 135, "#1F2937"); c.R(lx - 4, 99, lx, 99, "#1F2937"); c.R(lx - 4, 100, lx - 4, 101, WIN)
    # --- Berlin Cathedral: strict symmetry about cx
    L, R_ = cx - 76, cx + 76
    c.R(L - 1, 90, R_ + 1, 135, so); c.R(L, 91, R_, 135, sm)
    c.R(L, 91, L + 3, 135, sl); c.R(R_ - 3, 91, R_, 135, sd)
    c.R(L, 90, R_, 93, sl); c.R(L, 94, R_, 94, sd)
    for fy in (106, 120):
        c.R(L, fy, R_, fy, sl); c.R(L, fy + 1, R_, fy + 1, sd)
    tw = lambda x: (abs(x + 1 - cx) > 50 and abs(x + 1 - cx) < 62) or abs(x + 1 - cx) < 26
    rect_windows(c, L + 6, R_ - 6, 97, 8, 7, skip=lambda x: abs(x + 1 - cx) < 28 or abs(x + 1 - cx) > 44)
    rect_windows(c, L + 4, R_ - 4, 109, 9, 7, skip=lambda x: abs(x + 1 - cx) < 28 or 44 < abs(x + 1 - cx) < 72)
    rect_windows(c, L + 4, R_ - 4, 123, 9, 7, skip=lambda x: abs(x + 1 - cx) < 28)
    # flat copper roofs beside the drum
    for sgn in (-1, 1):
        x0_ = cx + sgn * 26 if sgn > 0 else cx - 44
        c.R(x0_, 84, x0_ + 18, 90, GREEN[1]); c.R(x0_, 84, x0_ + 18, 84, GREEN[0]); c.R(x0_, 90, x0_ + 18, 90, GREEN[2])
    # corner towers: square blocks, semicircle domes
    for sgn in (-1, 1):
        tcx = cx + sgn * 56
        x0, x1 = tcx - 14, tcx + 14
        c.R(x0 - 1, 62, x1 + 1, 135, so); c.R(x0, 63, x1, 135, sm)
        c.R(x0, 63, x0 + 3, 135, sl); c.R(x1 - 3, 63, x1, 135, sd)
        c.R(x0 - 2, 62, x1 + 2, 65, sl); c.R(x0 - 2, 66, x1 + 2, 66, sd)
        for wx in (tcx - 9, tcx - 3, tcx + 4):
            c.R(wx, 70, wx + 2, 84, WIN); c.R(wx, 90, wx + 2, 104, WIN)
        c.R(x0, 87, x1, 87, sl); c.R(x0, 88, x1, 88, sd)
        dome(c, tcx, 62, 13, 13, GREEN, fin=False)
        c.R(tcx - 3, 44, tcx + 3, 49, GREEN[2]); c.R(tcx - 2, 44, tcx + 2, 49, GREEN[1])
        dome(c, tcx, 44, 3, 3, GREEN, fin=False)
        c.R(tcx, 32, tcx, 40, GOLD); c.R(tcx - 1, 35, tcx + 1, 35, GOLD)
    # central drum + big dome, exactly centred
    c.R(cx - 27, 60, cx + 27, 91, so); c.R(cx - 26, 61, cx + 26, 91, sm)
    c.R(cx - 26, 61, cx - 22, 91, sl); c.R(cx + 22, 61, cx + 26, 91, sd)
    c.R(cx - 28, 60, cx + 28, 63, sl); c.R(cx - 28, 64, cx + 28, 64, sd)
    for wx in range(cx - 19, cx + 18, 6): c.R(wx, 70, wx + 2, 84, WIN)
    dome(c, cx, 60, 27, 27, GREEN, fin=False)
    for k in (-20, -13, -6, 0, 6, 13, 20):
        for yy in range(36, 60):
            hw = 27 * math.sqrt(max(0.0, 1 - ((60 - yy) / 27.0) ** 2))
            if abs(k) < hw - 1: c.P(cx + k * (hw / 27.0), yy, GREEN[2])
    c.R(cx - 7, 25, cx + 7, 33, so); c.R(cx - 6, 26, cx + 6, 33, GREEN[1]); c.R(cx - 6, 26, cx - 5, 33, GREEN[0]); c.R(cx + 5, 26, cx + 6, 33, GREEN[2])
    c.R(cx - 2, 28, cx - 1, 31, WIN); c.R(cx + 1, 28, cx + 2, 31, WIN)
    dome(c, cx, 25, 7, 7, GREEN, fin=False)
    c.R(cx, 6, cx, 15, GOLD); c.R(cx - 2, 9, cx + 2, 9, GOLD); c.disc(cx, 17, 2, GOLD)
    # portico: flat entablature, triangle pediment, round arch
    c.R(cx - 26, 96, cx + 26, 99, sl); c.R(cx - 26, 100, cx + 26, 100, sd)
    c.poly([(cx - 26, 96), (cx, 86), (cx + 26, 96)], sl); c.poly([(cx - 20, 96), (cx, 89), (cx + 20, 96)], sm)
    c.line(cx - 26, 96, cx, 86, so); c.line(cx, 86, cx + 26, 96, so)
    for px in (cx - 24, cx - 20, cx + 18, cx + 22): c.R(px, 101, px + 2, 135, sl); c.R(px + 2, 101, px + 2, 135, sd)
    arch(c, cx - 14, 135, 28, 30, "#2A241C", rim=so)
    arch(c, cx - 10, 135, 20, 25, "#4A4234", rim=sd)
    # --- trees, planters, lawn, paving
    for cx_, r_ in ((4, 8), (18, 8), (32, 7), (46, 8), (60, 7), (74, 7)):          # mirrored about the dome axis
        tree(c, cx_, 138, r_, trunk=True); tree(c, 2 * cx - cx_, 138, r_, trunk=True)
    pl, pm, pd = "#B7B1A6", "#9E988C", "#7E786C"
    c.R(0, 136, W - 1, 180, pm); c.R(0, 136, W - 1, 137, pl)
    rnd = random.Random(4)
    y = 140; step = 4
    while y < 180:
        c.R(0, y, W - 1, y, pd); y += step; step += 1
    for yy in range(140, 180):
        stepx = 8 + (yy - 140) // 3
        for xx in range((yy * 7) % stepx, W, stepx): c.P(xx, yy, pd)
    for _ in range(140): c.P(rnd.randint(0, W - 1), rnd.randint(138, 178), pl)
    # two mirrored lawn panels (mown stripes, irregular grass edge, stone kerb)
    from nat import organic, pmask, mirror
    outl = organic([(-10, 140), (88, 140), (90, 146), (88, 152), (-10, 152)], 0.9, 41, 5, 3)
    for pts in (outl, mirror(outl, cx)):
        m = pmask(pts)
        for yy in range(138, 156):
            for xx in range(0, W):
                if not m[xx, yy]: continue
                xm = xx if xx <= cx else 2 * cx - xx
                hsh = (xm * 7919 + yy * 104729) % 97
                col = "#22C55E" if (xm // 9) % 2 == 0 else "#2BCF66"
                if hsh < 9: col = "#16A34A"
                elif hsh > 90: col = "#86EFAC"
                if yy <= 141 or not m[xx, yy - 1]: col = "#4ADE80" if hsh % 3 else "#86EFAC"
                if not m[xx, yy + 1] if yy + 1 < 180 else True: col = "#16A34A"
                c.P(xx, yy, col)
    for xx in range(0, 92):                      # grass blades breaking the top edge, mirrored
        if (xx * 31) % 7 < 2:
            c.P(xx, 139, "#4ADE80"); c.P(2 * cx - xx, 139, "#4ADE80")
    c.R(0, 153, 94, 155, sd); c.R(0, 153, 94, 153, sl); c.R(2 * cx - 94, 153, W - 1, 155, sd); c.R(2 * cx - 94, 153, W - 1, 153, sl)
    for fx in (14, 30, 46, 62, 78):              # flower dots along the kerb, mirrored
        for col, dx in (("#F9A8D4", 0), ("#FDE047", 2)):
            c.P(fx + dx, 151, col); c.P(2 * cx - fx - dx, 151, col)
    for bx0 in range(cx - 66, cx - 20, 10):          # planters, exact mirror pairs
        for bx in (bx0, 2 * cx - bx0 - 7):
            c.R(bx, 138, bx + 7, 144, "#6B3A24"); c.R(bx, 138, bx + 7, 139, "#8F5A3C")
            c.disc(bx + 3, 134, 5, "#0F5A2C"); c.disc(bx + 3, 134, 4, "#16A34A"); c.P(bx + 1, 132, "#86EFAC")
    c.save(path)
    return c.im.copy()

# ------------------------------------------------------------------ SAN FRANCISCO (Golden Gate)
def cable(c, pts, col):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): c.line(x0, y0, x1, y1, col)

def y_on(pts, x):
    """y of a poly-line at x"""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x0 <= x <= x1: return y0 + (y1 - y0) * (x - x0) / float(x1 - x0)
    return pts[-1][1]

def sf(path):
    c = CO(10)
    sky(c, 120 + 10 + 4); c.go()
    rnd = random.Random(2)
    # --- far right hills (Marin / Sausalito), hazy, with a few town lights
    c.poly([(176, 110), (196, 105), (222, 101), (246, 102), (272, 104), (296, 106), (320, 104), (320, 122), (176, 122)], "#9A90BC")
    c.poly([(220, 108), (246, 105), (272, 108), (300, 110), (320, 110), (320, 122), (212, 122)], "#837AA6")
    c.line(196, 105, 222, 101, "#B7AED2"); c.line(222, 101, 246, 102, "#B7AED2"); c.line(246, 102, 272, 104, "#B7AED2")
    for _ in range(26): c.P(rnd.randint(230, 316), rnd.randint(111, 116), WIN)
    # --- water
    for yy in range(121, 180):
        t_ = (yy - 121) / 59.0
        c.R(0, yy, W - 1, yy, "#6F8BD2" if t_ < .06 else "#5673C2" if t_ < .25 else "#4660B2" if t_ < .6 else "#3A52A0")
    for _ in range(200):
        x, y = rnd.randint(0, 200), rnd.randint(124, 178); c.R(x, y, x + rnd.randint(2, 7), y, "#86A0E2" if y < 140 else "#5E7AC8")
    # --- cape on the right (olive rock with trees)
    c.poly([(158, 127), (166, 120), (180, 116), (200, 114), (216, 119), (232, 127)], "#6E6A58")
    c.poly([(166, 120), (180, 116), (200, 114), (212, 117), (190, 119), (174, 122)], "#4F6B3C")
    c.line(166, 120, 180, 116, "#8FA06A"); c.line(180, 116, 200, 114, "#8FA06A")
    # --- Marin Headlands: one faceted mountain sloping down to the water, no slab
    top = [(0, 86), (14, 84), (28, 88), (44, 93), (64, 99), (78, 108), (92, 118), (102, 128), (108, 134)]
    c.poly(top + [(0, 134)], "#6A5878")                                                       # far ridge
    c.poly([(0, 86), (14, 84), (26, 87), (14, 94), (0, 96)], "#9C7C8A")
    c.poly([(30, 90), (46, 93), (64, 98), (50, 98)], "#7E6A92")
    c.poly([(0, 97), (12, 97), (22, 95), (27, 93), (36, 95), (48, 99), (60, 103), (72, 110), (84, 119), (94, 127), (100, 134), (0, 134)], "#8C5E6E")
    c.poly([(0, 98), (12, 97), (22, 95), (27, 93), (20, 106), (10, 118), (0, 126)], "#B78285")                 # lit left face
    c.poly([(27, 93), (24, 116), (26, 134), (10, 134), (10, 118), (20, 106)], "#A8727A")                        # lit ridge face
    c.poly([(0, 126), (10, 118), (10, 134), (0, 134)], "#9A6A76")
    c.poly([(27, 93), (36, 95), (48, 99), (44, 112), (40, 124), (34, 134), (26, 134), (24, 116)], "#5B4259")    # shadow side
    c.poly([(48, 99), (60, 103), (72, 110), (66, 122), (56, 118), (50, 108)], "#A8727A")                        # lit right ridge
    c.poly([(60, 103), (72, 110), (84, 119), (94, 127), (100, 134), (70, 134), (66, 122), (72, 112)], "#5B4259")
    c.poly([(56, 118), (66, 122), (70, 134), (52, 134), (52, 126)], "#9A6A76")
    c.poly([(40, 124), (52, 126), (52, 134), (34, 134)], "#6C4B62")
    c.poly([(70, 134), (66, 122), (72, 112), (80, 121), (86, 128), (90, 134)], "#7A5470")                       # shaded lower slope
    for pts, col in (([(27, 93), (20, 106), (10, 118), (0, 126)], "#E0A58E"), ([(27, 93), (36, 95), (48, 99)], "#D79B86"), ([(48, 99), (60, 103), (72, 110), (84, 119), (94, 127)], "#D79B86")):
        cable(c, pts, col)
    cable(c, [(27, 96), (24, 116), (26, 134)], "#4A3550"); cable(c, [(48, 101), (44, 112), (40, 124), (34, 134)], "#3E2C48"); cable(c, [(60, 105), (66, 122), (68, 134)], "#3E2C48")
    for _ in range(46):
        x = rnd.randint(2, 82); y = rnd.randint(100, 130)
        if y > y_on(top, x) + 4: c.P(x, y, "#4A3550" if rnd.random() < .6 else "#C79488")
    # ragged rocky toe + foam
    for x in range(0, 106, 2):
        hh = rnd.randint(1, 3); c.R(x, 134 - hh, x + 1, 134, "#4A3550" if rnd.random() < .7 else "#6C4B62")
    c.R(0, 134, 108, 134, "#8FA6E8")
    for x in range(2, 108, 6): c.R(x, 135, x + 2, 135, "#B8C4E6")
    # --- far tower
    fx0, fx1 = 85, 96
    for lx0, lx1 in ((fx0, fx0 + 3), (fx1 - 3, fx1)):
        c.R(lx0 - 1, 66, lx1 + 1, 134, ORANGE[3]); c.R(lx0, 67, lx1, 134, ORANGE[1])
        c.R(lx0, 67, lx0, 134, ORANGE[0]); c.R(lx1, 67, lx1, 134, ORANGE[2])
    c.R(fx0 - 1, 66, fx1 + 1, 69, ORANGE[3]); c.R(fx0, 67, fx1, 68, ORANGE[0])
    for yy in (76, 90, 102):
        c.R(fx0 + 3, yy, fx1 - 3, yy + 2, ORANGE[3]); c.R(fx0 + 3, yy, fx1 - 3, yy, ORANGE[0]); c.R(fx0 + 3, yy + 1, fx1 - 3, yy + 1, ORANGE[1])
    c.R(fx0 + 3, 118, fx1 - 3, 120, ORANGE[3])
    c.R(fx0 - 3, 134, fx1 + 3, 137, "#8A7458"); c.R(fx0 - 3, 134, fx1 + 3, 134, "#C9A27A"); c.R(fx1 + 1, 135, fx1 + 3, 137, "#5A4A38")
    c.R(fx0 - 5, 138, fx1 + 5, 138, "#E6EEFF"); c.R(fx0 - 3, 139, fx1 + 3, 139, "#B8C8F0")
    for k in range(3, 9):
        for x in range(fx0 - 1, fx1 + 2):
            if (x + k) % 3: c.P(x, 136 + k, "#34509C")
    # --- dark hillside (right), cypress ridge
    cliff = "#0E1424"
    ground = [(206, 180), (208, 170), (210, 160), (211, 150), (214, 142), (220, 135), (236, 132), (240, 126), (260, 120), (280, 114), (300, 116), (320, 114), (320, 180)]
    c.poly(ground, cliff)
    for cx_, cy_, r_ in ((246, 128, 6), (256, 122, 7), (268, 118, 7), (280, 112, 8), (292, 112, 8), (304, 110, 8), (316, 110, 8), (236, 134, 5)):
        c.disc(cx_, cy_, r_, cliff)
    cable(c, [(206, 180), (208, 170), (210, 160), (211, 150), (214, 142), (220, 135)], "#4A5688")
    for yy in (166, 174): c.R(201, yy, 205, yy, "#B8C4E6")
    for cx_, cy_ in ((258, 116), (270, 112), (282, 106), (298, 105)): c.P(cx_, cy_, "#2B3550")
    for x, y in ((214, 146), (226, 140), (244, 132)): c.P(x, y, "#4A3A3A")
    # --- the roadway: curved deck from the far tower, through the near tower, descending to the right
    deck = [(72, 114), (84, 114), (100, 111), (126, 111), (160, 122), (200, 128), (236, 133)]
    # under-truss on the viaduct (right of the near tower), thicker toward the viewer
    for xx in range(138, 236, 3):
        yt = y_on(deck, xx) + 4; th = 4 + int((xx - 138) / 98.0 * 9)
        c.line(xx, yt, xx + 3, yt + th, "#6B2A1C"); c.line(xx + 3, yt, xx, yt + th, "#6B2A1C")
        c.P(xx, yt, ORANGE[1])
    for xx in range(138, 236):
        yt = y_on(deck, xx) + 4; th = 4 + int((xx - 138) / 98.0 * 9)
        c.P(xx, yt + th, ORANGE[2])
    # concrete piers rising out of the water + one steel bent at the shore
    def pier(x0, x1, top, wl):
        c.R(x0 - 1, top, x1 + 1, top + 2, "#E8B06A"); c.R(x0 - 1, top + 3, x1 + 1, top + 3, "#8A5A34")
        c.R(x0, top + 4, x1, wl, "#C98A4E"); c.R(x0, top + 4, x0 + 2, wl, "#E8B06A"); c.R(x1 - 2, top + 4, x1, wl, "#8A5A34")
        for yy in range(top + 14, wl - 6, 12): c.R(x0, yy, x1, yy, "#A96F3E")
        c.R(x0, wl - 6, x1, wl, "#8A5A3C"); c.R(x0, wl - 6, x0 + 2, wl, "#A87250"); c.R(x1 - 2, wl - 6, x1, wl, "#5E3E2A")
        c.R(x0 - 1, wl - 1, x1 + 1, wl, "#5E3E2A")
        c.R(x0 - 5, wl + 1, x1 + 5, wl + 1, "#E6EEFF"); c.R(x0 - 3, wl + 2, x1 + 3, wl + 2, "#B8C8F0"); c.R(x0 - 7, wl + 1, x0 - 6, wl + 1, "#B8C8F0"); c.R(x1 + 6, wl + 1, x1 + 7, wl + 1, "#B8C8F0")
        for k in range(3, 13):
            for x in range(x0 - 1, x1 + 2):
                if (x + k) % 3: c.P(x, wl + k, "#34509C" if k < 8 else "#3E58A6")
    pier(153, 167, int(y_on(deck, 153)) + 8, 164)
    pier(179, 191, int(y_on(deck, 179)) + 8, 159)
    for bx, by in ((206, 150),):
        yt = int(y_on(deck, bx)) + 6
        for k in (0, 5):
            c.R(bx + k, yt, bx + k + 1, by, ORANGE[1]); c.R(bx + k, yt, bx + k, by, ORANGE[0])
        for yy in range(yt + 3, by - 4, 7):
            c.line(bx, yy, bx + 6, yy + 6, "#6B2A1C"); c.line(bx + 6, yy, bx, yy + 6, "#6B2A1C")
    # --- deck itself
    for (x0, y0), (x1, y1) in zip(deck, deck[1:]):
        for dy_, col in ((0, "#F2B8A0"), (1, ORANGE[0]), (2, ORANGE[1]), (3, ORANGE[1]), (4, ORANGE[2]), (5, ORANGE[3])):
            c.line(x0, y0 + dy_, x1, y1 + dy_, col)
    for (x0, y0), (x1, y1) in zip(deck[1:], deck[2:]):
        for k in range(5):
            lx = x0 + (x1 - x0) * k / 5.0; ly = y0 + (y1 - y0) * k / 5.0
            c.P(lx, ly - 2, WIN)
    c.R(70, 111, 73, 120, "#5B4259"); c.R(70, 111, 73, 111, "#C9A27A"); c.R(71, 112, 73, 120, "#1E1626")
    # --- near tower
    n0, n1 = 114, 137
    for lx0, lx1 in ((n0, n0 + 8), (n1 - 8, n1)):
        c.R(lx0 - 1, 24, lx1 + 1, 152, ORANGE[3]); c.R(lx0, 25, lx1, 152, ORANGE[1])
        c.R(lx0, 25, lx0 + 2, 152, ORANGE[0]); c.R(lx1 - 2, 25, lx1, 152, ORANGE[2])
    c.R(n0 - 2, 20, n1 + 2, 26, ORANGE[3]); c.R(n0 - 1, 21, n1 + 1, 26, ORANGE[1]); c.R(n0 - 1, 21, n1 + 1, 21, ORANGE[0])
    c.poly([(n0 - 2, 20), (n0 + 1, 16), (n0 + 4, 20)], ORANGE[1]); c.poly([(n1 - 4, 20), (n1 - 1, 16), (n1 + 2, 20)], ORANGE[1])
    for y0_, y1_ in ((32, 38), (48, 52), (88, 98)):
        c.R(n0 + 8, y0_, n1 - 8, y1_, ORANGE[3]); c.R(n0 + 8, y0_ + 1, n1 - 8, y1_ - 1, ORANGE[1])
        for xx in range(n0 + 10, n1 - 9, 3): c.P(xx, (y0_ + y1_) // 2, ORANGE[2])
    for y0_ in (118, 130, 142):
        c.line(n0 + 8, y0_, n1 - 8, y0_ + 11, ORANGE[3]); c.line(n1 - 8, y0_, n0 + 8, y0_ + 11, ORANGE[3])
    c.R(n0 + 8, 111, n1 - 8, 117, "#5A2A24")
    for dy_, col in ((0, "#F2B8A0"), (1, ORANGE[1]), (2, ORANGE[1]), (3, ORANGE[2]), (4, ORANGE[3])):
        c.line(n0 + 8, 111 + dy_, n1 - 8, 111 + dy_, col)
    # tower pier with its curved concrete fender
    c.R(111, 152, 140, 160, "#8A7458"); c.R(111, 152, 140, 153, "#C9A27A"); c.R(111, 154, 113, 160, "#C9A27A"); c.R(138, 154, 140, 160, "#5A4A38")
    c.R(96, 158, 112, 160, "#8A7458"); c.R(96, 158, 112, 158, "#C9A27A"); c.R(100, 160, 112, 161, "#6E7FB8")
    # --- cables: two on each side of the near tower, fanning to the deck, with suspenders
    cab, cab2 = ORANGE[1], ORANGE[2]
    left_front = [(117, 24), (110, 44), (103, 68), (96, 92), (90, 106), (85, 113)]
    left_back = [(122, 26), (116, 52), (108, 80), (100, 100), (92, 110)]
    right_front = [(133, 24), (141, 44), (150, 66), (158, 92), (164, 112), (170, 124)]
    right_back = [(129, 26), (138, 50), (148, 74), (157, 98), (163, 116), (168, 124)]
    cable(c, left_front, cab); cable(c, right_front, cab); cable(c, left_back, cab2); cable(c, right_back, cab2)
    for xx in range(142, 170, 2):
        ycab = y_on(right_front, xx); ydeck = y_on(deck, xx)
        if ydeck > ycab: c.R(xx, ycab, xx, ydeck, cab2)
    for xx in range(88, 112, 2):
        pts = list(reversed(left_front)); ycab = y_on(pts, xx) if False else None
        for (x0, y0), (x1, y1) in zip(left_front, left_front[1:]):
            if x1 <= xx <= x0: ycab = y0 + (y1 - y0) * (xx - x0) / float(x1 - x0)
        if ycab is not None: c.R(xx, ycab, xx, y_on(deck, xx), cab2)
    # surf at the foot of the rocks
    for sx in (120, 132, 144):
        c.R(sx, 172, sx + 6, 172, "#B8C4E6"); c.R(sx + 2, 176, sx + 9, 176, "#B8C4E6")
    c.save(path)
    return c.im.copy()

if __name__ == "__main__":
    bb = berlin("/tmp/berlin.png"); ss = sf("/tmp/sf.png")
    strip(bb, "/tmp/berlin_tod.png", [(20, 100), (250, 24), (296, 96)], (60, 22), "Berlin")
    strip(ss, "/tmp/sf_tod.png", [(30, 92), (240, 30), (300, 100)], (200, 40), "San Francisco")
    print("ok")
