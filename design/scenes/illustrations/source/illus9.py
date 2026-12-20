"""Round 9 (owner feedback 2026-12-18): new London (from the Parliament Square photo) and new Nairobi (zebras only).
Same canvas, helpers and time-of-day rules as the other programs. No people, no flags, no text, no signage."""
import math, random
from PIL import Image, ImageDraw
from illus import W, H, hx, sky, dome
from illus2 import CO, WIN, SEE, FACE, GLOW, shade_rect, parch
from illus3 import GREEN, GOLD, cable
from illus4 import canopy, block

# Road geometry for the motion program (final cells, after the y offset). Buses only, no cars.
LONDON_ROAD = {"x0": 0, "x1": 319, "kerb_top": 118, "kerb_bottom": 134, "lane_up_y": 124, "lane_down_y": 131}


def _lamp(c, x, base, top):
    G = "#2F6B55"
    c.R(x, top + 6, x, base, G); c.R(x - 1, base - 3, x + 1, base, G)
    c.R(x - 3, top + 4, x + 3, top + 5, G); c.R(x - 2, top, x + 2, top + 3, G)
    c.R(x - 1, top + 1, x + 1, top + 3, WIN); c.P(x, top - 1, GOLD)


# ================================================================== LONDON (Parliament Square view)
def london2(path):
    c = CO(10); HOR = 104
    sky(c, HOR + 10 + 4); c.go()
    rnd = random.Random(21)
    CREAM = ("#F2E8CE", "#DDD0AE", "#B5A581", "#6A5C40")
    PAL = ("#EEDDB2", "#D6C08A", "#A8935F", "#5E4E30")
    SLATE = ("#8E9AB2", "#6A7690", "#4B5670", "#2B3245")
    DARK = ("#8D929C", "#696E7A", "#4A4E59", "#2A2D35")
    BRONZE = ("#C79A62", "#9A7344", "#6D4F2E", "#3E2C1A")
    HAZE = ("#C6CBDA", "#AEB5C8", "#8F97AE", "#727A92")

    # far haze
    for x0, x1, top in ((0, 9, 70), (12, 22, 64), (82, 92, 60), (150, 160, 66), (166, 176, 60), (186, 196, 70), (200, 212, 62), (214, 224, 72)):
        block(c, x0, x1, top, HOR, HAZE, rnd, 0.1)

    # ---- left: cream Victorian block with a slate dome
    shade_rect(c, 0, 58, 76, HOR, CREAM, 2, 3)
    c.R(0, 58, 76, 59, CREAM[0])
    c.poly([(-2, 58), (6, 48), (70, 48), (78, 58)], SLATE[1]); c.poly([(-2, 58), (6, 48), (70, 48), (78, 58)], SLATE[1])
    c.R(6, 48, 70, 48, SLATE[0]); c.R(-2, 58, 78, 58, SLATE[3])
    for dx in (14, 34, 54):
        c.R(dx, 51, dx + 5, 57, CREAM[1]); c.poly([(dx - 1, 51), (dx + 2, 46), (dx + 6, 51)], SLATE[2]); c.R(dx + 2, 53, dx + 3, 56, WIN)
    for cx_ in (8, 66): c.R(cx_, 40, cx_ + 2, 49, "#A8644B"); c.R(cx_, 40, cx_ + 2, 40, "#D08566")
    shade_rect(c, 26, 36, 48, 48, CREAM, 2, 3)                      # drum
    for xx in (29, 34, 39, 44): c.R(xx, 38, xx + 1, 46, WIN)
    dome(c, 37, 36, 13, 12, (SLATE[0], SLATE[1], SLATE[2], SLATE[3]), fin=True)
    for yy in (64, 74, 84):
        for x in range(5, 72, 8): parch(c, x, yy + 6, 4, 8, WIN, CREAM[3])
    c.R(0, HOR - 9, 76, HOR, CREAM[2]); c.R(0, HOR - 9, 76, HOR - 9, CREAM[3])
    for x in range(3, 74, 8): parch(c, x, HOR - 1, 4, 8, WIN, CREAM[3])

    # ---- centre: Portcullis House, dark glazed front, bronze chimneys
    shade_rect(c, 82, 66, 186, HOR, DARK, 2, 3)
    c.poly([(80, 66), (88, 56), (180, 56), (188, 66)], SLATE[2]); c.R(88, 56, 180, 56, SLATE[1]); c.R(80, 66, 188, 66, SLATE[3])
    for cx_ in (94, 108, 122, 138, 152, 166, 178):
        c.R(cx_, 42, cx_ + 3, 56, BRONZE[1]); c.R(cx_, 42, cx_, 56, BRONZE[0]); c.R(cx_ + 3, 42, cx_ + 3, 56, BRONZE[2])
        c.R(cx_ - 1, 40, cx_ + 4, 42, BRONZE[0]); c.R(cx_ - 1, 42, cx_ + 4, 42, BRONZE[3])
    for yy in (70, 79, 88):
        for x in range(86, 182, 6): c.R(x, yy, x + 3, yy + 5, WIN); c.R(x + 4, yy, x + 4, yy + 5, DARK[0])
    for x in range(84, 186, 8):                                       # arcade columns
        c.R(x, HOR - 14, x + 2, HOR, CREAM[1]); c.R(x, HOR - 14, x, HOR, CREAM[0]); c.R(x + 2, HOR - 14, x + 2, HOR, CREAM[2])
        c.R(x + 3, HOR - 12, x + 7, HOR - 1, WIN)
    c.R(82, HOR - 15, 186, HOR - 14, CREAM[2])

    # ---- right: Elizabeth Tower and the Palace
    shade_rect(c, 262, 68, 322, HOR, PAL, 2, 3)
    c.R(262, 68, 322, 69, PAL[0]); c.R(262, HOR - 6, 322, HOR, PAL[2]); c.R(262, HOR - 6, 322, HOR - 6, PAL[3])
    for x in range(266, 320, 7):
        parch(c, x, 84, 3, 9, WIN, PAL[3]); parch(c, x, 96, 3, 9, WIN, PAL[3])
    for x in range(264, 320, 14): c.R(x, 69, x, HOR - 7, PAL[0]); c.R(x + 1, 69, x + 1, HOR - 7, PAL[2])
    for x, top in ((270, 56), (286, 52), (302, 56), (316, 54)):       # pinnacles
        shade_rect(c, x, top + 7, x + 4, 68, PAL, 1, 2)
        c.poly([(x - 1, top + 7), (x + 2, top - 2), (x + 5, top + 7)], SLATE[1]); c.poly([(x - 1, top + 7), (x + 2, top - 2), (x + 2, top + 7)], SLATE[0])
        c.P(x + 2, top - 3, GOLD)
    cx = 246
    shade_rect(c, cx - 9, 58, cx + 9, HOR, PAL, 2, 3)                 # shaft
    for yy in range(64, HOR, 10): c.R(cx - 9, yy, cx + 9, yy, PAL[0]); c.R(cx - 9, yy + 1, cx + 9, yy + 1, PAL[2])
    for yy in (68, 84):
        for xx in (cx - 6, cx - 1, cx + 4): c.R(xx, yy, xx + 1, yy + 6, WIN)
    c.R(cx - 12, HOR - 10, cx + 12, HOR, PAL[1]); c.R(cx - 12, HOR - 10, cx + 12, HOR - 10, PAL[0]); c.R(cx - 12, HOR, cx + 12, HOR, PAL[3])
    shade_rect(c, cx - 11, 36, cx + 11, 57, PAL, 2, 3)                # clock stage
    c.R(cx - 13, 34, cx + 13, 37, PAL[1]); c.R(cx - 13, 34, cx + 13, 34, PAL[0]); c.R(cx - 13, 37, cx + 13, 37, PAL[2])
    c.R(cx - 13, 56, cx + 13, 59, PAL[1]); c.R(cx - 13, 56, cx + 13, 56, PAL[0]); c.R(cx - 13, 59, cx + 13, 59, PAL[2])
    c.disc(cx, 46, 9, "#8F7A3E"); c.disc(cx, 46, 8, FACE)
    for ang in range(0, 360, 30):
        r_ = 6.5; c.P(cx + int(round(math.cos(math.radians(ang)) * r_)), 46 + int(round(math.sin(math.radians(ang)) * r_)), "#3A3320")
    c.line(cx, 46, cx, 40, "#2A2418"); c.line(cx, 46, cx + 4, 48, "#2A2418")
    shade_rect(c, cx - 11, 24, cx + 11, 33, PAL, 2, 3)                # belfry
    for xx in (cx - 8, cx - 3, cx + 2, cx + 7): c.R(xx, 26, xx + 1, 32, WIN)
    for px in (cx - 13, cx + 12):
        c.R(px, 20, px + 2, 33, PAL[1]); c.poly([(px - 1, 20), (px + 1, 13), (px + 3, 20)], SLATE[1])
    c.poly([(cx - 10, 24), (cx, 0), (cx + 10, 24)], SLATE[1]); c.poly([(cx - 10, 24), (cx, 0), (cx, 24)], SLATE[0])
    c.R(cx, -6, cx, 0, GOLD)
    # fence in front of the palace and tower
    c.R(150, HOR - 5, 322, HOR - 5, "#1C1F26")
    for x in range(150, 322, 4): c.R(x, HOR - 8, x, HOR, "#1C1F26"); c.P(x, HOR - 9, GOLD)

    # ---- ground: pavement, road (empty, buses are animated), lawn
    c.R(0, HOR, W - 1, HOR + 4, "#CFC8BA"); c.R(0, HOR + 3, W - 1, HOR + 4, "#B2AB9D")
    c.R(0, HOR + 5, W - 1, HOR + 20, "#69707C")
    c.R(0, HOR + 4, W - 1, HOR + 4, "#E2DCD0"); c.R(0, HOR + 21, W - 1, HOR + 21, "#E2DCD0"); c.R(0, HOR + 22, W - 1, HOR + 22, "#9A948A")
    for x in range(0, W, 12): c.R(x, HOR + 12, x + 6, HOR + 12, "#E8E6DE")
    for x in range(0, W, 9): c.P(x, HOR + 8, "#7A818D"); c.P(x + 4, HOR + 16, "#5E6572")
    lawn = ("#3E9A4A", "#47A552", "#3E9A4A", "#47A552", "#3E9A4A", "#47A552", "#3E9A4A", "#47A552", "#3E9A4A")
    y = HOR + 23; k = 0; hgt = 3
    while y < 171:
        c.R(0, y, W - 1, min(170, y + hgt - 1), lawn[k % len(lawn)]); y += hgt; k += 1; hgt = min(9, hgt + 1 if k % 2 == 0 else hgt)
    for _ in range(190):
        x = rnd.randint(0, W - 1); yy = rnd.randint(HOR + 26, 169); c.P(x, yy, "#2F7F3A" if rnd.random() < .5 else "#6CC278")
    c.poly([(104, 170), (146, HOR + 23), (158, HOR + 23), (150, 170)], "#CFC8BA"); c.poly([(104, 170), (146, HOR + 23), (148, HOR + 23), (108, 170)], "#E6E0D2")
    # low hedge between road and lawn
    c.R(0, HOR + 23, 100, HOR + 27, "#1F6B34"); c.R(0, HOR + 23, 100, HOR + 24, "#2E8B3A")
    c.R(160, HOR + 23, W - 1, HOR + 27, "#1F6B34"); c.R(160, HOR + 23, W - 1, HOR + 24, "#2E8B3A")
    # trees
    for cx_, base in ((22, HOR + 46), (300, HOR + 44)):
        c.R(cx_ - 1, HOR + 14, cx_ + 1, base, "#5A3A22"); c.R(cx_ - 1, HOR + 14, cx_ - 1, base, "#7A5230")
        canopy(c, cx_, HOR - 2, 16, 12, cx_)
    _lamp(c, 80, HOR + 4, HOR - 38); _lamp(c, 160, HOR + 4, HOR - 36); _lamp(c, 228, HOR + 4, HOR - 38)

    c.save(path)
    return c.im.copy()


# ================================================================== NAIROBI (zebras only, from the savanna photo)
def _zebra_mask(parts, w, h):
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
    for pts in parts: d.polygon(pts, fill=255)
    return m


def zebra(c, x, g, s=1.0, facing=1, pose="stand"):
    """one zebra, side view. x = body centre cell, g = ground row (hooves), s = scale, facing +1 right or -1 left,
    pose 'stand' (head up) or 'graze' (head down). Drawn from polygons, stripes laid over the mask by a rule."""
    WHT, BLK, SHD, MUZ, FAR = "#F6F3EA", "#1B1A1E", "#CFCBC1", "#3E3A3A", "#BDB8AE"
    S = lambda v: v * s
    ox, oy = 50, 90                                   # origin (hooves line) inside a 130 x 100 scratch image
    def P(px, py): return (ox + S(px), oy + S(py))
    body = [P(-18, -23), P(-16, -27), P(-10, -29), P(0, -29), P(9, -30), P(14, -28), P(16, -22), P(15, -16), P(10, -13), P(0, -12), P(-8, -12), P(-14, -14), P(-18, -18)]
    near = [[P(9.5, -16), P(13, -16), P(12.6, -6), P(12, 0), P(9.5, 0), P(9.8, -6)],
            [P(-14.5, -16), P(-10.5, -16), P(-10.8, -6), P(-11.4, 0), P(-14, 0), P(-14, -6)]]
    far = [[P(14, -17), P(17, -17), P(16.6, -6), P(16.2, 0), P(14, 0), P(14.2, -6)],
           [P(-9.5, -16), P(-6.5, -16), P(-7, -6), P(-7.4, 0), P(-9.6, 0), P(-9.4, -6)]]
    neck_up = [P(9, -30), P(15, -37), P(20, -43), P(26, -41), P(23, -33), P(19, -24), P(14, -21)]
    head_up = [P(19, -44), P(25, -47), P(33, -42), P(38, -36), P(37, -33), P(32, -33), P(26, -36), P(21, -38)]
    ear = [P(21, -45), P(22, -50), P(25, -46)]
    neck_dn = [P(9, -30), P(16, -28), P(25, -19), P(27, -11), P(23, -10), P(18, -17), P(13, -22)]
    head_dn = [P(22, -12), P(27, -14), P(31, -8), P(31, -3), P(26, -2), P(22, -7)]
    parts = [body] + near + far + ([neck_up, head_up, ear] if pose == "stand" else [neck_dn, head_dn])
    maskimg = _zebra_mask(parts, 130, 100)
    mask = maskimg.load()
    farmask = _zebra_mask(far, 130, 100).load(); nearmask = _zebra_mask(near, 130, 100).load()
    img = {}
    for yy in range(100):
        for xx in range(130):
            if mask[xx, yy] == 0: continue
            lx = (xx - ox) / s; ly = (yy - oy) / s                       # local cells
            col = WHT
            in_body = -19 <= lx <= 17 and -30.5 <= ly <= -11.5
            if in_body:
                if lx > 6:   t = lx - 0.55 * (ly + 20)                    # shoulder: lean forward
                elif lx < -7: t = lx + 0.7 * (ly + 20)                    # rump: sweep back and down
                else:        t = lx + 0.06 * ly
                col = BLK if (t % 4.6) < 2.5 else WHT
                if ly > -15.5: col = BLK if (t % 4.6) < 1.5 and ly < -13.5 else WHT   # pale belly
            elif ly >= -17 and ly < 0 and (lx < 18):                       # legs
                col = BLK if int((ly + 17) / 1.7) % 2 == 0 else WHT
                if ly > -2.4: col = BLK
                if farmask[xx, yy] and not nearmask[xx, yy]:
                    col = BLK if col == BLK else FAR
            if pose == "stand" and (ly < -30.5 or (lx > 10 and ly < -21 and not in_body)):   # neck and head
                col = BLK if int((lx * 0.75 + ly * 0.75 + 90) % 4.2) < 2.1 else WHT
                if lx > 33.5 and ly > -40: col = MUZ
            if pose == "graze" and ((lx > 11 and ly > -29 and not in_body) or (lx > 14 and ly > -30)):
                col = BLK if int((lx * 0.7 + ly * 0.9 + 80) % 4.2) < 2.2 else WHT
                if lx > 27 and ly > -8: col = MUZ
            img[(xx, yy)] = col
    # mane along the neck, and the tail
    mane = ([(10 + k * 0.9, -30.5 - k * 1.1) for k in range(11)] if pose == "stand" else [(11 + k * 1.5, -30 + k * 1.2) for k in range(9)])
    for px, py in mane:
        for off in (0, -1, 1):
            xx = int(round(ox + S(px))); yy = int(round(oy + S(py))) + (off if pose == "stand" else 0)
            xx2 = xx + (off if pose == "graze" else 0)
            if pose == "stand": img[(xx - 1 + (off == 1), yy)] = BLK
            else: img[(xx2, yy - 1)] = BLK
    for k in range(13):
        px, py = -18.5 - k * 0.28, -24 + k * 0.95
        xx = int(round(ox + S(px))); yy = int(round(oy + S(py)))
        img[(xx, yy)] = BLK
        if k > 8: img[(xx + 1, yy)] = BLK; img[(xx - 1, yy)] = BLK
    # outline pass: edge cells go dark (or soft grey on white), hooves dark
    keys = set(img)
    for (xx, yy) in list(img):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (xx + dx, yy + dy) not in keys:
                img[(xx, yy)] = "#2A2A30" if img[(xx, yy)] != WHT else SHD
                break
    for (xx, yy), col in img.items():
        px = int(round(x + facing * (xx - ox)))
        py = int(round(g + (yy - oy)))
        c.P(px, py, col)


def nairobi3(path):
    c = CO(8); HOR = 112
    sky(c, HOR + 8 + 4); c.go()
    rnd = random.Random(52)
    HZ = ("#C9D2E6", "#AEB9D4", "#8F9CBF", "#7380A8")
    GLASS = ("#9CC4F2", "#5F96DA", "#3E6EB4", "#26457E")
    # far haze skyline, then the two blue glass towers and a lattice mast
    for x0, x1, top in ((20, 30, 100), (34, 44, 94), (48, 58, 102), (62, 72, 96), (76, 86, 100), (90, 100, 92), (196, 206, 98), (210, 220, 92), (224, 236, 100), (240, 252, 94), (256, 268, 102), (272, 282, 98)):
        block(c, x0, x1, top, HOR + 2, HZ, rnd, 0.1)
    block(c, 104, 118, 88, HOR + 2, HZ, rnd, 0.1)
    # tower A (tall, flat top with a spire)
    shade_rect(c, 126, 62, 142, HOR + 2, GLASS, 2, 3)
    for yy in range(66, HOR, 6): c.R(127, yy, 141, yy, GLASS[0])
    c.R(133, 52, 134, 62, "#8FA3C8"); c.R(133, 44, 133, 52, "#B0BAD0")
    # tower B (taller, angled top)
    shade_rect(c, 150, 50, 168, HOR + 2, GLASS, 2, 3)
    c.poly([(150, 50), (168, 42), (168, 50)], GLASS[0]); c.poly([(150, 50), (168, 42), (168, 50)], GLASS[1])
    for yy in range(54, HOR, 6): c.R(151, yy, 167, yy, GLASS[0])
    for xx in (156, 162): c.R(xx, 52, xx, HOR, GLASS[2])
    # mast on the right, lattice
    c.R(183, 70, 189, HOR + 2, "#8FA3C8"); c.R(184, 72, 188, HOR + 2, "#C9D2E6")
    for yy in range(72, HOR, 6): c.line(184, yy, 188, yy + 6, "#8FA3C8"); c.line(188, yy, 184, yy + 6, "#8FA3C8")
    c.R(186, 58, 186, 69, "#8FA3C8")
    # tree belt
    for x in range(0, W, 5): c.disc(x + 2, HOR + 3, 3 + (x * 7 % 5) // 2, "#4E6B45"); c.disc(x + 1, HOR + 1, 2, "#6E8A55")
    c.R(0, HOR + 4, W - 1, HOR + 5, "#8FA070")
    # savanna: golden bands, brighter near the camera
    BANDS = ("#CDB864", "#D8BE5C", "#D3B352", "#CBA748", "#BF9A3E", "#B28C36", "#A67E30")
    for y in range(HOR + 5, 173):
        t = (y - HOR - 5) / float(173 - HOR - 5); c.R(0, y, W - 1, y, BANDS[min(len(BANDS) - 1, int(t * len(BANDS)))])
    for _ in range(420):
        x = rnd.randint(0, W - 1); y = rnd.randint(HOR + 8, 171); h_ = 1 + (y - HOR) // 18
        col = "#8E7A32" if rnd.random() < .4 else ("#F0D88A" if rnd.random() < .6 else "#C8A646")
        c.R(x, y - h_, x, y, col)
    # distant acacia silhouettes (no animals other than the zebras)
    for ax, ay, aw in ((290, HOR + 8, 9), (26, HOR + 9, 8)):
        c.R(ax, ay - 7, ax + 1, ay, "#4A3220"); c.disc(ax, ay - 8, aw // 2, "#46702E"); c.R(ax - aw, ay - 10, ax + aw, ay - 9, "#46702E")
    # zebras: two facing each other and one grazing behind, like the photo. Far one first.
    zebra(c, 122, 140, 1.15, facing=1, pose="graze")
    zebra(c, 62, 152, 1.55, facing=1, pose="stand")
    zebra(c, 204, 158, 1.75, facing=-1, pose="stand")
    # tall grass in front, joined to the ground so nothing floats
    for x in range(0, W, 3):
        base = 172 + (x * 5 % 3); h_ = 5 + (x * 11 % 6)
        c.R(x, base - h_, x, base, "#8E7A32" if x % 2 else "#D8C070")
        if x % 6 == 0: c.R(x + 1, base - h_ + 2, x + 1, base, "#F0D88A")
    c.save(path)
    return c.im.copy()
