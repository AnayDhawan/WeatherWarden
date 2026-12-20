"""Set 2: NYC, London, Nairobi, Stockholm from the owner's pictures (drawn by eye, no people, no flags)."""
import math, random
from illus import W, H, hx, sky, arch, dome
from illus2 import CO, WIN, SEE, FACE, GLOW, STONE, shade_rect, parch, strip
from illus3 import GREEN, GOLD, cable, y_on
from nat import organic, blob

GR = ("#DAD3C5", "#BDB5A5", "#8F8878", "#5B564B")        # granite


# ------------------------------------------------------------------ shared helpers
def canopy(c, cx, cy, rx, ry, seed, dark="#1B4F2A", mid="#2E8B3A", light="#79BF52", hi="#B4DE74"):
    rnd = random.Random(seed); pts = []
    for _ in range(int(rx * ry / 8)):
        a = rnd.random() * math.tau; rr = math.sqrt(rnd.random())
        pts.append((cx + math.cos(a) * rx * rr, cy + math.sin(a) * ry * rr, rnd.randint(4, 7)))
    pts.sort(key=lambda p: p[1])
    for x, y, r in pts: c.disc(int(x), int(y), r, dark)
    for x, y, r in pts: c.disc(int(x) - 1, int(y) - 2, r - 1, mid)
    for x, y, r in pts:
        if y < cy + ry * 0.2: c.disc(int(x) - 2, int(y) - 3, max(1, r - 3), light)
    for x, y, r in pts[:len(pts) // 3]: c.P(int(x) - 3, int(y) - 4, hi)


def sea2(c, y0, y1, cols, seed, hi, lo):
    rnd = random.Random(seed); n = len(cols)
    for y in range(y0, y1):
        t = (y - y0) / float(max(1, y1 - y0)); c.R(0, y, W - 1, y, cols[min(n - 1, int(t * n))])
    for _ in range(int((y1 - y0) * 3.2)):
        y = rnd.randint(y0 + 1, y1 - 1); x = rnd.randint(0, W - 8); ln = rnd.randint(2, 8)
        t = (y - y0) / float(max(1, y1 - y0)); c.R(x, y, x + ln, y, hi if t < 0.5 else lo)


def block(c, x0, x1, top, base, ramp, rnd, dens=0.25, step=3):
    l, m, d, o = ramp
    c.R(x0, top, x1, base, m); c.R(x0, top, x0, base, l); c.R(x1, top, x1, base, d); c.R(x0, top, x1, top, l)
    for y in range(top + 2, base - 1, step):
        for x in range(x0 + 1, x1, 2):
            if rnd.random() < dens: c.P(x, y, WIN)


# ------------------------------------------------------------------ NEW YORK
def nyc(path):
    c = CO(10); HOR = 76
    sky(c, HOR + 10 + 4); c.go()
    rnd = random.Random(7)
    sea2(c, HOR, 170, ["#86A8DC", "#7396CF", "#5F83C2", "#4C70B2", "#3E62A2", "#345594"], 3, "#A9C4EC", "#5C80C0")
    HAZE = ("#B5BDDD", "#9AA4CB", "#7B86AE", "#5E6890")
    NJ = ("#A8B4D6", "#8D9BC4", "#6F7EA8", "#56648C")
    c.R(0, HOR - 1, W - 1, HOR, "#6A78A4")
    # New Jersey towers (left)
    for x0, x1, top in ((8, 14, 68), (15, 22, 63), (23, 28, 70), (31, 36, 68), (38, 44, 62), (46, 52, 58), (53, 58, 66),
                        (59, 64, 61), (66, 72, 70), (74, 80, 72), (82, 90, 73)):
        block(c, x0, x1, top, HOR, NJ, rnd, 0.22)
    c.R(60, 51, 60, 61, "#6F7EA8"); c.R(56, 51, 70, 51, "#6F7EA8")
    # lower Manhattan, low part
    x = 90
    while x < 188:
        w_ = rnd.randint(5, 8); top = HOR - rnd.randint(3, 10)
        block(c, x, x + w_, top, HOR, HAZE, rnd, 0.18); x += w_ + 1
    # One World Trade Center
    c.R(192, 52, 197, HOR, "#8FA0C8"); c.R(192, 52, 192, HOR, "#D6E0F5"); c.R(196, 52, 197, HOR, "#7080AA")
    c.poly([(192, 52), (197, 52), (196, 47), (193, 47)], "#B8C6E8"); c.R(194, 36, 194, 47, "#D6E0F5")
    for yy in range(56, HOR, 3):
        for xx in (193, 195):
            if rnd.random() < .35: c.P(xx, yy, WIN)
    # downtown + midtown cluster
    for x0, x1, top in ((200, 205, 66), (206, 212, 59), (213, 219, 54), (220, 225, 62), (226, 234, 58), (235, 242, 64),
                        (243, 251, 60), (252, 259, 67), (260, 266, 63), (268, 274, 67), (275, 282, 62), (283, 290, 56),
                        (291, 298, 64), (299, 306, 68), (307, 315, 70), (316, 320, 72)):
        block(c, x0, x1, top, HOR, HAZE, rnd, 0.30)
    for x0, top in ((213, 54), (283, 56), (226, 58)): c.R(x0, top, x0, HOR, "#F0C69A")
    # the island (left) with a few low buildings
    blob(c, [(0, 92), (6, 87), (30, 84), (70, 83), (100, 86), (114, 91), (108, 96), (84, 97), (60, 95), (36, 97), (14, 95), (0, 96)], "#2F5F3E", 1.2, 31, 5)
    for x in range(4, 110, 5): c.P(x, 95 + (x * 7) % 3 - 1, "#6A78A4")
    for x in range(8, 108, 7): c.disc(x, 85 + (x % 3), 3, "#3F7D4A")
    for bx, by, bw in ((28, 85, 9), (46, 84, 7), (74, 84, 10)):
        c.R(bx, by, bx + bw, by + 3, "#C9B8A0"); c.R(bx, by - 1, bx + bw, by - 1, "#B25A44")
    # boats with wakes
    def boat(x, y, w):
        c.R(x - 3, y + 1, x + w + 7, y + 1, "#C9D8F2")
        c.R(x, y - 2, x + w, y, "#FFFFFF"); c.R(x, y - 1, x + w, y - 1, "#2F7FD0")
        c.R(x + 3, y - 5, x + w - 3, y - 3, "#FFFFFF"); c.R(x + 3, y - 6, x + w - 3, y - 6, "#4A5568")
        for wx in range(x + 5, x + w - 4, 3): c.P(wx, y - 4, "#2B7F96")
    boat(64, 102, 16); boat(240, 88, 12); boat(266, 111, 18)
    # dock (left), runs out from the island
    c.R(11, 126, 56, 129, "#6B4A3A"); c.R(11, 126, 56, 126, "#8A6450")
    for x in range(13, 56, 6): c.R(x, 129, x, 132, "#4A3228")
    # Liberty Island: natural irregular shoreline = shallow water, foam, sand, rocks, grass
    shore = [(66, 174), (54, 164), (46, 153), (38, 145), (40, 137), (50, 132), (64, 129), (84, 127), (112, 125), (134, 127), (152, 128),
             (172, 128), (194, 126), (214, 125), (234, 127), (250, 130), (262, 134), (272, 141), (280, 150), (290, 161), (302, 174)]
    isl = organic(shore, 1.4, 11, 5, 4)
    def ring(r, col):
        for dx, dy in ((0, -r), (-r, 0), (r, 0), (-r, -r), (r, -r), (0, r)):
            c.poly([(x + dx, y + dy) for x, y in isl], col)
    ring(4, "#7FB4D2"); ring(3, "#98C6DD"); ring(2, "#C9E4EE")
    ring(1, "#DCCB9C")
    c.poly(isl, "#3E8A3A")
    rr = random.Random(21)
    for i in range(0, len(isl), 2):
        x, y = isl[i]
        if y < 170:
            c.P(int(x), int(y) - 1, rr.choice(("#DCCB9C", "#B8A878", "#7A745F", "#F0E6C4")))
            if rr.random() < .35: c.P(int(x) + rr.choice((-1, 1)), int(y), "#6C6A58")
    canopy(c, 84, 130, 40, 19, 3); canopy(c, 214, 134, 34, 16, 4); canopy(c, 266, 148, 13, 8, 6)
    blob(c, [(56, 160), (74, 152), (100, 149), (130, 150), (144, 152), (144, 172), (66, 172)], "#58A83C", 1.4, 5)
    blob(c, [(64, 158), (84, 152), (100, 150), (118, 151), (84, 156)], "#7CC84E", 0.8, 6, 4)
    blob(c, [(180, 151), (214, 149), (244, 150), (272, 154), (288, 164), (292, 172), (180, 172)], "#58A83C", 1.4, 7)
    blob(c, [(190, 152), (222, 150), (246, 151), (232, 154), (200, 155)], "#7CC84E", 0.8, 8, 4)
    # shore path winding to the fort
    pth = [(52, 133), (62, 141), (70, 147), (80, 153), (86, 160), (88, 170)]
    for k in (-1, 0): cable(c, [(x + k, y) for x, y in pth], "#C9B58A")
    pth2 = [(288, 150), (276, 152), (264, 156), (254, 162), (250, 170)]
    for k in (-1, 0): cable(c, [(x + k, y) for x, y in pth2], "#C9B58A")
    # star fort platform
    c.poly([(92, 142), (230, 142), (246, 170), (80, 170)], "#CFCBC3")
    c.poly([(108, 148), (214, 148), (230, 170), (94, 170)], "#E4E1DA")
    cable(c, [(92, 142), (230, 142)], "#F2F0EA"); cable(c, [(92, 142), (80, 170)], "#9E9A92"); cable(c, [(230, 142), (246, 170)], "#8E8A82")
    cable(c, [(108, 148), (94, 170)], "#B5B1A8"); cable(c, [(214, 148), (230, 170)], "#B5B1A8")
    c.R(120, 150, 200, 151, "#D2CFC8")
    c.poly([(214, 148), (230, 170), (246, 170), (230, 142)], "#B5B1A8"); c.poly([(92, 142), (108, 148), (94, 170), (80, 170)], "#E9E6DF")
    cable(c, [(120, 160), (200, 160)], "#D2CFC8"); cable(c, [(112, 166), (208, 166)], "#CBC8C0")
    # pedestal (stepped granite), lit loggia windows
    shade_rect(c, 140, 135, 182, 146, GR, 3, 4)
    for yy in (138, 142): c.R(141, yy, 181, yy, GR[2])
    shade_rect(c, 144, 125, 178, 134, GR, 2, 3)
    shade_rect(c, 147, 114, 175, 124, ("#9A9384", "#7F786A", "#5E584D", "#3A362F"), 2, 3)
    for wx in (153, 160, 167): c.R(wx, 116, wx + 3, 122, WIN)
    shade_rect(c, 149, 102, 173, 113, GR, 2, 3)
    for xx in range(153, 171, 4): c.R(xx, 103, xx, 112, GR[2])
    shade_rect(c, 146, 98, 176, 101, GR, 2, 3, 1)
    # the statue (complete: torch + fist, raised arm, crown + face + hair + neck, robe, tablet arm + hand)
    SL, SM, SD, SO = "#C9E0AE", "#82B27C", "#4E7C58", "#1B3A2C"
    body = [(159, 45), (167, 45), (169, 48), (170, 56), (171, 72), (172, 88), (174, 98), (150, 98), (152, 86), (153, 70), (154, 56), (156, 48)]
    c.poly(body, SM)
    c.poly([(159, 45), (162, 45), (160, 60), (158, 74), (156, 88), (153, 98), (150, 98), (152, 86), (153, 70), (154, 56), (156, 48)], SL)
    c.poly([(167, 45), (169, 48), (170, 56), (171, 72), (172, 88), (174, 98), (169, 98), (168, 86), (167, 70), (166, 56)], SD)
    for fx0, fy0, fx1, fy1 in ((161, 58, 159, 96), (163, 52, 163, 96), (165, 60, 167, 96), (157, 70, 156, 96)): c.line(fx0, fy0, fx1, fy1, SD)
    c.line(158, 55, 168, 61, SD); c.line(157, 65, 166, 71, SD)
    cable(c, body + [body[0]], SO)
    # raised right arm (viewer's left): leans out from the shoulder to the torch
    arm = [(147, 31), (152, 31), (155, 40), (159, 46), (160, 52), (153, 53), (150, 42)]
    c.poly(arm, SM)
    c.poly([(147, 31), (149, 31), (151, 42), (154, 52), (153, 53), (150, 42)], SL)
    c.poly([(152, 31), (155, 40), (159, 46), (160, 52), (158, 50), (154, 41), (151, 31)], SD)
    c.line(150, 44, 154, 46, SD); c.line(151, 38, 153, 39, SD)
    cable(c, [(147, 31), (150, 42), (153, 53)], SO); cable(c, [(152, 31), (155, 40), (159, 46), (160, 52)], SO)
    # fist gripping the torch handle
    c.R(148, 20, 151, 25, "#B8862A"); c.R(148, 20, 148, 25, GOLD)
    c.poly([(146, 24), (153, 24), (154, 28), (153, 31), (147, 31), (145, 28)], SM)
    c.poly([(146, 24), (148, 24), (147, 31), (145, 28)], SL); c.poly([(152, 24), (153, 24), (154, 28), (153, 31), (151, 31)], SD)
    for fy in (26, 28): c.line(146, fy, 153, fy, SD)
    c.P(144, 25, SM); c.P(144, 26, SM); c.P(145, 24, SL)       # thumb over the handle
    cable(c, [(146, 24), (145, 28), (147, 31)], SO); cable(c, [(153, 24), (154, 28), (153, 31)], SO); c.line(146, 24, 153, 24, SO)
    # torch cup + flame
    c.poly([(143, 16), (156, 16), (154, 21), (145, 21)], "#B8862A"); c.R(142, 15, 157, 16, GOLD)
    c.line(145, 21, 154, 21, "#7A5A1C")
    c.poly([(150, 2), (145, 14), (155, 14)], GLOW); c.poly([(150, 6), (147, 14), (153, 14)], FACE)
    # hair (waves behind the head, falling onto the shoulders), neck, head
    c.poly([(158, 34), (168, 34), (170, 40), (171, 47), (155, 47), (156, 40)], SD)
    for hx_, hy0, hy1 in ((157, 38, 46), (159, 40, 46), (167, 40, 46), (169, 38, 46)): c.line(hx_, hy0, hx_, hy1, SO)
    c.R(161, 41, 165, 46, SM); c.R(161, 41, 161, 46, SL); c.R(165, 41, 165, 46, SD)
    c.poly([(160, 34), (166, 34), (167, 37), (166, 41), (164, 43), (162, 43), (160, 41), (159, 37)], SM)
    c.poly([(160, 34), (162, 34), (161, 40), (160, 41), (159, 37)], SL); c.line(166, 36, 166, 41, SD)
    c.P(161, 37, SO); c.P(164, 37, SO); c.P(163, 39, SD); c.P(162, 41, SD); c.P(163, 41, SD)
    cable(c, [(160, 34), (159, 37), (160, 41), (162, 43), (164, 43), (166, 41), (167, 37), (166, 34)], SO)
    # seven-ray crown fanning round the head
    for ang in (150, 130, 110, 90, 70, 50, 30):
        r_ = math.radians(ang); ux, uy = math.cos(r_), -math.sin(r_)
        bx, by = 163 + ux * 5.0, 36 + uy * 5.5; tx, ty = 163 + ux * 10.5, 36 + uy * 11.0
        px_, py_ = -uy, ux
        c.poly([(bx + px_ * 1.3, by + py_ * 1.3), (bx - px_ * 1.3, by - py_ * 1.3), (tx, ty)], SM)
        c.line(bx, by, tx, ty, SL if ang >= 90 else SD); c.P(tx, ty, SL)
    c.R(159, 33, 167, 34, SL); c.line(159, 34, 167, 34, SM)
    # left arm: sleeve down to the elbow, tablet resting on the forearm, hand gripping its edge
    ua = [(166, 47), (170, 48), (173, 55), (175, 66), (174, 72), (169, 71), (168, 58)]
    c.poly(ua, SM); c.poly([(172, 52), (173, 55), (175, 66), (174, 72), (172, 71), (172, 62)], SD)
    c.line(169, 56, 172, 60, SD); c.line(169, 64, 173, 68, SD)
    cable(c, [(166, 47), (170, 48), (173, 55), (175, 66), (174, 72), (169, 71)], SO)
    c.poly([(169, 50), (178, 52), (176, 65), (167, 62)], "#B5D6A0"); c.poly([(169, 50), (178, 52), (178, 53), (169, 51)], SL)
    c.poly([(178, 52), (179, 54), (177, 66), (176, 65)], SD)
    cable(c, [(169, 50), (178, 52), (179, 54), (177, 66), (176, 65), (167, 62), (169, 50)], SO)
    for ly, lx0, lx1 in ((54, 171, 176), (57, 170, 175), (60, 170, 174)): c.line(lx0, ly, lx1, ly + 1, SD)
    c.poly([(165, 60), (170, 59), (172, 63), (170, 66), (166, 65)], SM); c.poly([(165, 60), (167, 60), (166, 65)], SL)
    c.line(168, 61, 170, 62, SD); c.line(168, 63, 171, 64, SD); c.P(171, 58, SM); c.P(172, 58, SL)
    cable(c, [(165, 60), (166, 65), (170, 66), (172, 63), (170, 59), (165, 60)], SO)
    c.save(path)
    return c.im.copy()


# ------------------------------------------------------------------ LONDON
def london(path):
    c = CO(14); HOR = 96
    sky(c, HOR + 14 + 4); c.go()
    rnd = random.Random(11)
    PAL = ("#EEDDB2", "#D6C08A", "#A8935F", "#5E4E30")
    SL = ("#7E8AA0", "#5A6478", "#434B5C", "#2B3140")
    GRN = "#2F6B55"
    for x in range(140, 182, 6):
        block(c, x, x + 5, HOR - rnd.randint(8, 18), HOR, ("#C6CBDA", "#AEB5C8", "#8F97AE", "#727A92"), rnd, 0.12)
    # ground: pavements + road
    c.poly([(0, HOR), (146, HOR), (0, 150)], "#CFC8BA")
    c.poly([(150, HOR), (320, HOR), (320, 128)], "#BFB8AC")
    c.poly([(0, 150), (146, HOR), (150, HOR), (320, 128), (320, 170), (0, 170)], "#69707C")
    cable(c, [(0, 150), (146, HOR + 1)], "#E2DCD0"); cable(c, [(0, 151), (146, HOR + 2)], "#9A948A"); cable(c, [(150, HOR + 1), (320, 128)], "#E2DCD0")
    c.poly([(0, 156), (88, 126), (94, 131), (0, 164)], "#5E6572"); c.poly([(190, 170), (260, 136), (272, 140), (232, 170)], "#5E6572")
    def lane(x0, y0, x1, y1, w0, w1, col): c.poly([(x0 - w0, y0), (x0 + w0, y0), (x1 + w1, y1), (x1 - w1, y1)], col)
    lane(149, 98, 110, 170, 1, 8, "#E8E6DE")
    for t0, t1 in ((0.05, 0.12), (0.2, 0.3), (0.4, 0.52), (0.65, 0.8), (0.88, 1.0)):
        for (ax, ay, bx, by) in ((153, 98, 232, 170), (152, 98, 320, 152)):
            lane(ax + (bx - ax) * t0, ay + (by - ay) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1, 0.5 + t0 * 2, 0.5 + t1 * 2, "#E8E6DE")
    # Palace of Westminster (left)
    shade_rect(c, 0, 66, 121, HOR, PAL, 0, 3)
    for x in range(0, 121, 4): c.R(x, 62, x + 1, 65, PAL[1]); c.R(x, 62, x + 1, 62, PAL[0])
    c.R(0, 66, 121, 66, PAL[0])
    c.R(0, HOR - 5, 121, HOR, PAL[2]); c.R(0, HOR - 5, 121, HOR - 5, PAL[3])
    for x in range(0, 121, 14): c.R(x, 66, x, HOR - 6, PAL[0]); c.R(x + 1, 66, x + 1, HOR - 6, PAL[2])
    for x in range(4, 118, 7): parch(c, x, 78, 3, 9, WIN, PAL[3]); parch(c, x, 91, 3, 9, WIN, PAL[3])
    for x, top in ((6, 50), (24, 46), (60, 52), (80, 47), (102, 50)):                     # turrets
        shade_rect(c, x, top + 7, x + 5, 66, PAL, 1, 2)
        c.poly([(x - 1, top + 7), (x + 2, top - 3), (x + 6, top + 7)], SL[1]); c.poly([(x - 1, top + 7), (x + 2, top - 3), (x + 2, top + 7)], SL[0])
        c.P(x + 2, top - 4, GOLD)
    shade_rect(c, 38, 40, 48, 66, PAL, 2, 3)                                                # taller tower
    for yy in (46, 56): c.R(41, yy, 41, yy + 5, WIN); c.R(44, yy, 44, yy + 5, WIN)
    c.poly([(36, 42), (43, 28), (50, 42)], SL[1]); c.poly([(36, 42), (43, 28), (43, 42)], SL[0]); c.R(43, 24, 43, 28, GOLD)
    shade_rect(c, 90, 44, 98, 66, PAL, 2, 3); c.poly([(88, 46), (94, 36), (100, 46)], SL[1]); c.poly([(88, 46), (94, 36), (94, 46)], SL[0])
    # Elizabeth Tower (Big Ben)
    cx = 131
    shade_rect(c, cx - 7, 50, cx + 7, HOR, PAL, 2, 3)
    for yy in range(58, HOR, 9): c.R(cx - 7, yy, cx + 7, yy, PAL[0]); c.R(cx - 7, yy + 1, cx + 7, yy + 1, PAL[2])
    for yy in (62, 76):
        for xx in (cx - 4, cx - 1, cx + 2): c.R(xx, yy, xx, yy + 5, WIN)
    shade_rect(c, cx - 8, 30, cx + 8, 49, PAL, 2, 3)
    c.R(cx - 9, 28, cx + 9, 31, PAL[1]); c.R(cx - 9, 28, cx + 9, 28, PAL[0]); c.R(cx - 9, 31, cx + 9, 31, PAL[2])
    c.R(cx - 9, 48, cx + 9, 51, PAL[1]); c.R(cx - 9, 48, cx + 9, 48, PAL[0]); c.R(cx - 9, 51, cx + 9, 51, PAL[2])
    c.disc(cx, 39, 7, "#8F7A3E"); c.disc(cx, 39, 6, FACE)
    for ang in range(0, 360, 90): c.P(cx + int(round(math.cos(math.radians(ang)) * 5)), 39 + int(round(math.sin(math.radians(ang)) * 5)), "#3A3320")
    c.line(cx, 39, cx, 34, "#2A2418"); c.line(cx, 39, cx + 3, 41, "#2A2418")
    shade_rect(c, cx - 8, 20, cx + 8, 27, PAL, 2, 3)
    for xx in (cx - 5, cx - 1, cx + 3): c.R(xx, 21, xx + 1, 26, WIN)
    for px in (cx - 9, cx + 8):
        c.R(px, 17, px + 1, 27, PAL[1]); c.poly([(px - 1, 17), (px, 12), (px + 2, 17)], SL[1])
    c.poly([(cx - 7, 20), (cx, 2), (cx + 7, 20)], SL[1]); c.poly([(cx - 7, 20), (cx, 2), (cx, 20)], SL[0])
    c.R(cx, -2, cx, 2, GOLD)
    # Portcullis House + red-brick building (right)
    shade_rect(c, 178, 74, 268, HOR, ("#C9B598", "#AE9A7D", "#85705A", "#4A3C2C"), 2, 3)
    c.poly([(176, 74), (184, 64), (262, 64), (270, 74)], "#434B58"); cable(c, [(176, 74), (184, 64), (262, 64), (270, 74)], "#6B7585")
    for cxm in (190, 208, 232, 250): c.R(cxm, 56, cxm + 2, 64, "#A8644B"); c.R(cxm, 56, cxm + 2, 56, "#D08566")
    for yy in (78, 85):
        for xx in range(182, 264, 5): c.R(xx, yy, xx + 2, yy + 3, WIN)
    c.R(178, HOR - 8, 268, HOR, "#4A3C2C")
    for xx in range(180, 266, 6): c.R(xx, HOR - 8, xx + 1, HOR, "#C9B598")
    shade_rect(c, 274, 62, 320, HOR, ("#D9755A", "#B5543C", "#8A3C2A", "#4F2016"), 2, 3)
    c.poly([(272, 62), (297, 50), (322, 62)], "#434B58")
    for xx, ry in ((284, 58), (306, 56)): c.R(xx, 44, xx + 2, ry, "#A8644B"); c.R(xx, 44, xx + 2, 44, "#D08566")
    for yy in (68, 76, 84):
        for xx in range(278, 318, 6): c.R(xx, yy, xx + 3, yy + 4, "#F0E6D6"); c.R(xx + 1, yy + 1, xx + 2, yy + 3, WIN)
    # street lamps (green, lit at night)
    def lamp(x, base, top):
        c.R(x, top + 6, x, base, GRN); c.R(x - 1, base - 3, x + 1, base, GRN)
        c.R(x - 3, top + 4, x + 3, top + 5, GRN); c.R(x - 2, top, x + 2, top + 3, GRN); c.R(x - 1, top + 1, x + 1, top + 3, WIN); c.P(x, top - 1, GOLD)
    lamp(44, 112, 70); lamp(95, 102, 82)
    c.save(path)
    return c.im.copy()


# ------------------------------------------------------------------ NAIROBI
def bigpalm(c, x, base, top, fl=1.0, lean=0.0):
    n = base - top
    for i in range(n):
        px = x + int(round(lean * (i / float(n)) ** 2 * 6)); y = base - i
        c.R(px - 1, y, px + 1, y, "#9A7A52"); c.P(px - 1, y, "#B8966A"); c.P(px + 1, y, "#6A4E34")
        if i % 4 == 0: c.R(px - 1, y, px + 1, y, "#6A4E34")
    tx = x + int(round(lean * 6)); ty = top
    for ang, ln in ((-170, 16), (-150, 18), (-125, 16), (-100, 12), (-80, 12), (-55, 16), (-30, 18), (-10, 16), (8, 12), (172, 12)):
        a = math.radians(ang); L = int(ln * fl)
        for i in range(L):
            fx = tx + math.cos(a) * i; fy = ty + math.sin(a) * i * 0.5 + i * i * 0.028
            c.P(fx, fy, "#2FA04A"); c.P(fx, fy - 1, "#7FD36B" if i % 2 else "#2FA04A"); c.P(fx, fy + 1, "#176B32")
    c.disc(tx, ty + 1, 2, "#5A432E")


def nairobi(path):
    c = CO(10); HOR = 140
    sky(c, HOR + 10 + 4); c.go()
    rnd = random.Random(21)
    # plaza
    c.R(0, HOR, W - 1, 170, "#D9CAB1")
    for yy in (146, 153, 161, 170): c.R(0, yy, W - 1, yy, "#D0C1A8")
    for (y0, y1, st) in ((154, 161, 36), (162, 170, 52)):
        for x in range(6, W, st): c.R(x, y0, x, y1, "#D0C1A8")
    # background: left beige block, blue glass tower, curved blade, conical hall
    block(c, 38, 76, 104, HOR, ("#C9BBA3", "#B5A68C", "#8F8068", "#5E5444"), rnd, 0.3)
    c.R(150, 62, 168, 130, "#5C9AD0"); c.R(150, 62, 151, 130, "#8CC0E8"); c.R(166, 62, 168, 130, "#3C78AC"); c.R(150, 62, 168, 63, "#2F6A9E")
    for yy in range(65, 130, 3): c.R(151, yy, 166, yy, "#3C78AC")
    for xx in range(154, 167, 4): c.R(xx, 63, xx, 130, "#4A86BC")
    c.poly([(192, 130), (188, 96), (197, 104), (204, 90), (211, 82), (212, 100), (206, 130)], "#D5D1CB")
    cable(c, [(192, 130), (188, 96)], "#F2F0EC"); cable(c, [(204, 90), (211, 82), (212, 100), (206, 130)], "#A9A49C")
    c.poly([(194, 108), (204, 94), (206, 124), (197, 126)], "#4E8FC4")
    for yy in range(100, 126, 4): c.line(195, yy + 6, 205, yy - 3, "#3C78AC")
    c.poly([(164, 141), (226, 117), (238, 119), (240, 141)], "#7A6858")
    c.poly([(164, 141), (226, 117), (228, 119), (172, 141)], "#B8A48E"); cable(c, [(164, 141), (226, 117), (238, 119)], "#5A4A3E")
    # left stepped terraces
    for top in (116, 124, 132):
        wd = 62 - (top - 116) // 2
        c.R(0, top, wd, top + 2, "#CDBBA0"); c.R(0, top + 2, wd, top + 3, "#5E4A3A")
        for x in range(3, wd - 2, 6): c.R(x, top + 3, x, top + 7, "#6E5A48")
    c.R(0, 139, 62, HOR, "#B5A58A")
    # KICC cylinder
    cx, R = 128, 21
    for y in range(26, 129):
        band = (y - 26) % 3 == 2
        for x in range(cx - R, cx + R + 1):
            u = (x - cx) / float(R)
            col = "#E3CCB6" if u < -0.55 else "#CDAE94" if u < 0.05 else "#AE8A6E" if u < 0.55 else "#7F604C"
            if band and abs(u) < 0.93 and (x % 5): col = WIN
            c.P(x, y, col)
        c.P(cx - R - 1, y, "#5A4333"); c.P(cx + R + 1, y, "#5A4333")
    RED = ("#C85A44", "#9B3A2E", "#6E2620", "#42150F")
    c.poly([(116, 16), (140, 16), (156, 27), (100, 27)], RED[1]); c.poly([(116, 16), (122, 16), (110, 27), (100, 27)], RED[0])
    c.poly([(134, 16), (140, 16), (156, 27), (148, 27)], RED[2])
    for k in range(-5, 6): c.line(cx + k * 2, 16, cx + k * 4.2, 27, RED[2])
    c.R(118, 14, 138, 16, "#D9705A"); c.R(100, 27, 156, 29, "#5A2A20")
    # podium
    c.R(60, 128, 196, 141, "#6E5442")
    for yy in (128, 134, 139): c.R(60, yy, 196, yy + 2, "#D3B9A2")
    for x in range(62, 196, 5): c.R(x, 131, x + 1, 138, "#B89478")
    for x in range(170, 186, 3): c.R(x, 134, x, 141, "#E6F2F6")
    # statue plinth + statue
    shade_rect(c, 228, 138, 244, 160, ("#B7B3AE", "#9A968F", "#6E6B66", "#3F3D3A"), 2, 3)
    c.R(233, 128, 239, 138, "#5A4A3E"); c.R(233, 128, 234, 138, "#7A6A58"); c.disc(236, 125, 2, "#6B5A4A")
    bigpalm(c, 76, 152, 116, 1.1, 0.2); bigpalm(c, 100, 150, 122, 0.9, -0.1)
    bigpalm(c, 210, 162, 100, 1.4, -0.3)
    for bx in (22, 34, 124, 138, 252):
        c.disc(bx, 143, 3, "#1F6F34"); c.disc(bx - 1, 142, 2, "#2E9E48"); c.P(bx + 2, 141, "#E04A8C"); c.P(bx - 2, 143, "#F2C14E")
    # right: yellow low building + trees
    c.R(262, 126, 320, 141, "#E8A33C"); c.R(262, 126, 320, 128, "#F5EBD8"); c.R(262, 134, 320, 135, "#B87F28")
    for wx in range(266, 318, 6): c.R(wx, 130, wx + 2, 132, WIN)
    canopy(c, 292, 134, 28, 15, 5)
    # fountain pool
    c.poly([(196, 160), (320, 158), (320, 170), (206, 170)], "#3FB7D6")
    cable(c, [(196, 160), (320, 158)], "#EFE4D0"); cable(c, [(196, 161), (320, 159)], "#EFE4D0")
    for _ in range(30):
        x = rnd.randint(210, 316); y = rnd.randint(162, 169); c.R(x, y, x + rnd.randint(2, 6), y, "#8FE0F0")
    c.save(path)
    return c.im.copy()


# ------------------------------------------------------------------ STOCKHOLM
def stockholm(path):
    c = CO(8); HOR = 134
    sky(c, HOR + 8 + 4); c.go()
    rnd = random.Random(31)
    PAL = ("#EBCB9C", "#D6AB78", "#A97F55", "#5C4330")
    CH = ("#E8B09A", "#CB8D78", "#9A6252", "#5A3328")
    sea2(c, 140, 172, ["#5C93D6", "#4F86CC", "#4378BE", "#386AAE", "#2F5E9E"], 5, "#8FBCF0", "#5C8ED0")
    c.R(0, HOR, W - 1, 140, "#8F8A84"); c.R(0, HOR, W - 1, HOR, "#B5B0A8"); c.R(0, 139, W - 1, 140, "#5E5A55")
    # left apartment blocks
    shade_rect(c, 0, 100, 16, HOR - 1, ("#F3EAD6", "#E0D2B4", "#B5A585", "#6B5E48"), 2, 3)
    for yy in (104, 112, 120, 128):
        for xx in (3, 8, 13): c.R(xx, yy, xx + 1, yy + 3, WIN)
    c.R(6, 94, 8, 100, "#8F6F5A")
    # palace: main block, projecting pavilions, pediments
    shade_rect(c, 61, 88, 255, HOR - 1, PAL, 2, 3)
    for x0, x1 in ((121, 155), (188, 222), (226, 254)):
        shade_rect(c, x0, 88, x1, 125, PAL, 2, 3)
        c.poly([(x0, 88), ((x0 + x1) // 2, 81), (x1, 88)], PAL[1]); cable(c, [(x0, 88), ((x0 + x1) // 2, 81), (x1, 88)], PAL[0])
    c.R(61, 84, 255, 87, "#E8DCC6")
    for x in range(63, 255, 3): c.R(x, 85, x, 87, "#BFB19A")
    for x in range(70, 255, 22): c.R(x, 81, x + 1, 84, "#9E907A")
    for x in range(61, 255, 19): c.R(x, 90, x + 1, 125, PAL[0]); c.R(x + 2, 90, x + 2, 125, PAL[2])
    for x in range(65, 252, 6): c.R(x, 91, x + 1, 96, WIN)
    c.R(61, 98, 255, 98, PAL[0]); c.R(61, 99, 255, 99, PAL[2])
    for x in range(65, 252, 6): c.R(x, 102, x + 2, 108, WIN)
    for x in range(65, 252, 12): c.R(x - 1, 101, x + 3, 101, PAL[0])
    c.R(61, 110, 255, 110, PAL[0]); c.R(61, 111, 255, 111, PAL[2])
    for x in range(65, 252, 8): arch(c, x, 124, 4, 11, WIN, rim=PAL[3])
    c.R(61, 125, 255, 125, PAL[0]); c.R(61, 126, 255, HOR - 1, PAL[2])
    for yy in range(128, HOR, 3): c.R(61, yy, 255, yy, PAL[3])
    for x in range(65, 252, 8): arch(c, x, 133, 3, 6, WIN, rim=PAL[3])
    # front lower block + right wing with green copper roofs
    shade_rect(c, 104, 112, 157, HOR - 1, ("#F0D4AA", "#DDB586", "#B08760", "#5C4330"), 2, 3)
    c.poly([(102, 108), (108, 98), (153, 98), (159, 108)], "#6FA08E"); cable(c, [(102, 108), (108, 98), (153, 98), (159, 108)], "#9AD0BC")
    c.R(100, 108, 161, 111, "#E8DCC6")
    for x in range(108, 154, 6): c.R(x, 115, x + 1, 120, WIN)
    for x in range(108, 154, 8): arch(c, x, 130, 4, 9, WIN, rim=PAL[3])
    shade_rect(c, 236, 108, 294, HOR - 1, ("#EBCB9C", "#D6AB78", "#A97F55", "#5C4330"), 2, 3)
    c.poly([(234, 110), (240, 102), (290, 102), (296, 110)], "#6FA08E"); cable(c, [(234, 110), (240, 102), (290, 102), (296, 110)], "#9AD0BC")
    c.R(262, 94, 264, 102, "#A8644B")
    for x in range(240, 292, 6): c.R(x, 113, x + 1, 118, WIN); c.R(x, 122, x + 1, 127, WIN)
    # Storkyrkan: church + brick tower with green cupola
    shade_rect(c, 24, 110, 58, HOR - 1, CH, 2, 3)
    c.poly([(22, 110), (41, 100), (60, 110)], "#5A4A56"); c.poly([(22, 110), (41, 100), (41, 110)], "#7A6A76")
    c.disc(40, 121, 3, "#F0E2CC"); c.disc(40, 121, 2, WIN)
    arch(c, 28, 132, 4, 9, WIN, rim=CH[3]); arch(c, 49, 132, 4, 9, WIN, rim=CH[3])
    shade_rect(c, 45, 88, 57, 110, CH, 2, 3)
    for xx in (47, 51, 54): arch(c, xx, 102, 2, 7, WIN, rim=CH[3])
    dome(c, 51, 88, 6, 8, GREEN, fin=False)
    c.R(50, 76, 52, 81, GREEN[1]); dome(c, 51, 77, 2, 3, GREEN, fin=False)
    c.R(51, 64, 51, 74, GOLD); c.R(50, 70, 52, 70, GOLD)
    # trees (right)
    canopy(c, 306, 126, 16, 10, 6)
    # boats along the quay
    def ferry2(x, y, w, stripe="#C8372D"):
        c.R(x, y - 4, x + w, y, "#FFFFFF"); c.R(x, y - 2, x + w, y - 1, stripe)
        for wx in range(x + 3, x + w - 2, 4): c.P(wx, y - 3, "#2A4A6A")
        c.R(x + 4, y - 9, x + w - 6, y - 5, "#FFFFFF")
        for wx in range(x + 6, x + w - 8, 4): c.R(wx, y - 8, wx + 2, y - 7, "#2A4A6A")
        c.R(x + 3, y - 10, x + w - 5, y - 10, "#4A5568")
        mid = x + w // 2; c.R(mid - 1, y - 14, mid + 1, y - 10, stripe); c.R(mid - 1, y - 14, mid + 1, y - 14, "#1F2937")
        c.R(x + 1, y + 1, x + w - 1, y + 1, "#2F5E9E")
    ferry2(70, 143, 44); ferry2(122, 143, 30, "#2F7FD0"); ferry2(182, 143, 50); ferry2(248, 143, 48, "#2F7FD0")
    c.R(160, 138, 182, 143, "#C8372D"); c.R(160, 138, 182, 138, "#E86A5E"); c.R(164, 134, 176, 137, "#FFFFFF")
    for _ in range(40):
        x = rnd.randint(61, 255); y = rnd.randint(146, 160); c.R(x, y, x, y + rnd.randint(1, 3), "#8C93AE")
    c.save(path)
    return c.im.copy()


if __name__ == "__main__":
    ny = nyc("/tmp/nyc.png"); lo = london("/tmp/london.png"); nb = nairobi("/tmp/nairobi.png"); st = stockholm("/tmp/stockholm.png")
    strip(ny, "/tmp/nyc_tod.png", [(24, 66), (258, 20), (296, 62)], (60, 26), "NYC")
    strip(lo, "/tmp/london_tod.png", [(30, 70), (214, 22), (298, 66)], (234, 30), "London")
    strip(nb, "/tmp/nairobi_tod.png", [(24, 76), (232, 24), (296, 76)], (60, 30), "Nairobi")
    strip(st, "/tmp/stockholm_tod.png", [(26, 66), (172, 24), (296, 76)], (236, 34), "Stockholm")
    print("ok")
