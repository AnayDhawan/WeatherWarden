"""16:9 pixel illustrations (320 x 180 cells, drawn at 4x = 1280 x 720).
Hand-drawn with primitives. Light from top-left, 3 tones + outline per object, no text, no AA."""
import math, random
from PIL import Image, ImageDraw

W, H = 320, 180
SCALE = 4

def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

class C:
    def __init__(self):
        self.im = Image.new("RGB", (W, H), (0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def P(self, x, y, c):
        if 0 <= x < W and 0 <= y < H: self.im.putpixel((int(x), int(y)), hx(c))

    def R(self, x0, y0, x1, y1, c):
        x0, x1 = sorted((int(x0), int(x1))); y0, y1 = sorted((int(y0), int(y1)))
        self.d.rectangle([x0, y0, x1, y1], fill=hx(c))

    def poly(self, pts, c):
        self.d.polygon([(int(a), int(b)) for a, b in pts], fill=hx(c))

    def line(self, x0, y0, x1, y1, c):
        self.d.line([(int(x0), int(y0)), (int(x1), int(y1))], fill=hx(c))

    def disc(self, cx, cy, r, c):
        self.d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=hx(c))

    def save(self, path):
        self.im.resize((W * SCALE, H * SCALE), Image.NEAREST).save(path)

# ------------------------------------------------------------------ shared pieces
SKY = ["#0E6F80", "#117C8E", "#178B9D", "#1F9AAC", "#3BB0BF", "#62C4CF", "#8DD6DD", "#B2E3E7", "#D0EEF0", "#E6F7F7"]

def sky(c, horizon):
    n = len(SKY); step = horizon / n
    for y in range(horizon):
        i = min(n - 1, int(y / step)); col = SKY[i]
        # 2-row checker dither into the next band
        rem = (i + 1) * step - y
        if i + 1 < n and rem <= 2.0:
            col = SKY[i + 1] if ((y + 0) % 2 == 0) else col
            for x in range(W):
                c.P(x, y, SKY[i + 1] if (x + y) % 2 == 0 else SKY[i])
            continue
        c.R(0, y, W - 1, y, col)

def sun(c, cx, cy, r=7):
    c.disc(cx, cy, r + 2, "#F4FBFB"); c.disc(cx, cy, r, "#FFFFFF")

def gulls(c, pts):
    for x, y in pts:
        for dx, dy in ((-2, 0), (-1, -1), (0, 0), (1, -1), (2, 0)): c.P(x + dx, y + dy, "#FFFFFF")

def sea(c, y0, y1, seed=1):
    bands = [(0, "#43BDCB"), (8, "#27A9BC"), (18, "#15929F"), (30, "#0F7E8E"), (46, "#0B6B7A")]
    for y in range(y0, y1):
        col = bands[0][1]
        for off, cc in bands:
            if y - y0 >= off: col = cc
        c.R(0, y, W - 1, y, col)
    rnd = random.Random(seed)
    for _ in range(130):
        y = rnd.randint(y0 + 2, y1 - 2); x = rnd.randint(0, W - 8); ln = rnd.randint(2, 6)
        depth = (y - y0) / max(1, y1 - y0)
        col = "#9BE3EA" if depth < 0.4 else "#6FD0DB"
        c.R(x, y, x + ln, y, col)
    for _ in range(40):
        y = rnd.randint(y0 + 1, y1 - 2); x = rnd.randint(0, W - 3)
        c.P(x, y, "#FFFFFF")

def dome(c, cx, by, r, hh, ramp, fin=True):
    """half-ellipse dome standing on row by. ramp = (light, mid, dark, outline)"""
    l, m, d, o = ramp
    top = by - hh
    for y in range(top, by + 1):
        t = (by - y) / max(1, hh)
        hw = r * math.sqrt(max(0.0, 1 - t * t))
        xl, xr = int(round(cx - hw)), int(round(cx + hw))
        c.R(xl, y, xr, y, m)
        wd = xr - xl
        if wd >= 3:
            c.R(xl, y, xl + max(0, wd // 4), y, l)
            c.R(xr - max(0, wd // 3), y, xr, y, d)
        c.P(xl - 1, y, o); c.P(xr + 1, y, o)
    for x in range(cx - 2, cx + 3): c.P(x, top - 1, o)
    if fin:
        c.R(cx, top - 5, cx, top - 2, o); c.P(cx, top - 6, l)

def arch(c, x, bottom, w, h, fill, rim=None, o=None):
    """arched opening, bottom row inclusive, width w, total height h"""
    r = w / 2.0
    cx = x + r - 0.5
    for y in range(bottom - h + 1, bottom + 1):
        if y >= bottom - h + 1 + r:
            xl, xr = x, x + w - 1
        else:
            t = (bottom - h + 1 + r - y) / r
            hw = r * math.sqrt(max(0.0, 1 - t * t))
            xl, xr = int(round(cx - hw + 0.5)), int(round(cx + hw - 0.5))
        if xr >= xl:
            if rim: c.P(xl - 1, y, rim); c.P(xr + 1, y, rim)
            c.R(xl, y, xr, y, fill)
    if rim:
        for xx in range(x + 1, x + w - 1): c.P(xx, bottom - h, rim)

def palm(c, x, base, h, lean=0):
    trunk = ["#7A5230", "#5A3A22"]
    pts = []
    for i in range(h):
        px = x + int(round(lean * (i / h) ** 2 * 8))
        c.P(px, base - i, trunk[0]); c.P(px + 1, base - i, trunk[1])
        pts.append((px, base - i))
    tx, ty = pts[-1]
    leaf_d, leaf_m, leaf_l = "#0F7A3A", "#22C55E", "#86EFAC"
    for ang, ln in ((-175, 11), (-155, 13), (-130, 11), (-105, 8), (-75, 8), (-50, 11), (-25, 13), (-5, 11), (165, 8), (15, 8)):
        a = math.radians(ang)
        for i in range(ln):
            fx = tx + math.cos(a) * i
            fy = ty + math.sin(a) * i * 0.55 + (i * i) * 0.035
            c.P(fx, fy, leaf_m if i % 3 else leaf_l); c.P(fx, fy + 1, leaf_d)
    c.disc(tx, ty + 1, 1, "#5A3A22")

def person(c, x, base, top_col, leg_col="#1F2937"):
    c.P(x, base - 5, "#8C5A3C"); c.P(x, base - 4, top_col); c.P(x, base - 3, top_col)
    c.P(x - 1, base - 4, top_col); c.P(x + 1, base - 4, top_col)
    c.P(x, base - 2, leg_col); c.P(x, base - 1, leg_col); c.P(x - 1 if x % 2 else x + 1, base, leg_col); c.P(x, base, leg_col)

def lamp(c, x, base, h=13):
    c.R(x, base - h, x, base, "#1F2937"); c.R(x - 1, base - h - 2, x + 1, base - h, "#1F2937"); c.P(x, base - h - 1, "#F4FBFB")

def dhow(c, x, y, s=1):
    """lateen-sail boat"""
    c.R(x - 6 * s, y, x + 6 * s, y + 1, "#5A3A22"); c.R(x - 5 * s, y + 2, x + 5 * s, y + 2, "#3A2616")
    c.poly([(x - 1, y - 1), (x - 1, y - 12 * s), (x + 7 * s, y - 1)], "#FFFFFF")
    c.poly([(x - 2, y - 1), (x - 2, y - 9 * s), (x - 7 * s, y - 1)], "#E6F7F7")
    c.R(x - 1, y - 13 * s, x - 1, y, "#3A2616")

# ------------------------------------------------------------------ landmarks
GATE = ("#F2D08F", "#D3A25C", "#9A6B38", "#573C22")      # basalt yellow ramp
TAJ = ("#D98E67", "#B96B47", "#7E432B", "#4A2A1C")        # terracotta ramp
CREAM = "#F3E5C5"
TDOME = ("#A66E52", "#7A4B36", "#4F3022", "#2E1C13")

def gateway(c, x0, b):
    l, m, d, o = GATE
    dark = "#2A1C10"
    cxm = x0 + 40
    # steps down to the water
    for i, wid in enumerate((96, 92, 88)):
        yy = b - i * 2
        c.R(cxm - wid // 2 - 1, yy - 2, cxm + wid // 2, yy - 1, o)
        c.R(cxm - wid // 2, yy - 2, cxm + wid // 2 - 1, yy - 2, l if i % 2 == 0 else m)
        c.R(cxm - wid // 2, yy - 1, cxm + wid // 2 - 1, yy - 1, d)
    b2 = b - 6
    # low wings
    c.R(x0 - 1, b2 - 41, x0 + 80, b2 + 1, o)
    c.R(x0, b2 - 40, x0 + 79, b2, m)
    c.R(x0, b2 - 40, x0 + 79, b2 - 38, l); c.R(x0, b2 - 37, x0 + 79, b2 - 37, d)
    c.R(x0 + 77, b2 - 36, x0 + 79, b2, d)
    c.R(x0, b2 - 26, x0 + 79, b2 - 26, d)
    for wx in (x0 + 5, x0 + 63):
        arch(c, wx, b2 - 2, 12, 22, dark, rim=o)
        arch(c, wx + 3, b2 - 31, 6, 7, dark, rim=o)
    for tx in range(x0, x0 + 79, 4):
        c.R(tx, b2 - 43, tx + 1, b2 - 41, o); c.R(tx, b2 - 42, tx + 1, b2 - 41, m)
    # central block
    cb0, cb1 = x0 + 16, x0 + 63
    top = b2 - 68
    c.R(cb0 - 1, top - 1, cb1 + 1, b2 + 1, o)
    c.R(cb0, top, cb1, b2, m)
    c.R(cb0, top, cb0 + 3, b2, l); c.R(cb1 - 4, top, cb1, b2, d)
    c.R(cb0, top, cb1, top + 3, l); c.R(cb0, top + 4, cb1, top + 5, d)
    c.R(cb0, top + 16, cb1, top + 16, d)
    # the great arch, see-through to sky and sea
    ax, aw, ah = x0 + 27, 26, 54
    arch(c, ax, b2, aw, ah, dark, rim=o)
    for yy in range(b2 - ah + 6, b2 - 6):
        for xx in range(ax + 3, ax + aw - 3):
            if abs((xx - (ax + aw / 2 - 0.5))) > (aw / 2 - 3) * math.sqrt(max(0.0, 1 - max(0, (b2 - ah + 6 + 10 - yy)) / 10.0)) + 0.5: continue
            c.P(xx, yy, "#CBEEF0" if yy < b2 - 20 else "#27A9BC")
    c.R(ax + 3, b2 - 20, ax + aw - 4, b2 - 20, "#8DD6DD")
    for xx in range(ax + 4, ax + aw - 4, 3): c.P(xx, b2 - 14, "#9BE3EA")
    for yy in range(b2 - ah, b2 - 5, 3): c.P(ax - 2, yy, l); c.P(ax + aw + 1, yy, d)
    # small windows above the arch
    for wx in (x0 + 21, x0 + 55):
        arch(c, wx, top + 14, 5, 8, dark, rim=o)
    # four octagonal corner turrets with caps
    for tx in (cb0 - 3, cb1 - 4):
        c.R(tx - 1, top - 17, tx + 7, top + 2, o)
        c.R(tx, top - 16, tx + 6, top + 2, m)
        c.R(tx, top - 16, tx + 1, top + 2, l); c.R(tx + 5, top - 16, tx + 6, top + 2, d)
        c.R(tx + 2, top - 11, tx + 4, top - 6, dark)
        dome(c, tx + 3, top - 17, 5, 5, GATE, fin=True)
    for tx in (cb0 + 12, cb1 - 17):
        c.R(tx - 1, top - 10, tx + 5, top + 1, o)
        c.R(tx, top - 9, tx + 4, top + 1, m); c.R(tx, top - 9, tx, top + 1, l); c.R(tx + 4, top - 9, tx + 4, top + 1, d)
        dome(c, tx + 2, top - 10, 3, 3, GATE, fin=False)
    # central dome on a drum
    cx = x0 + 40
    c.R(cx - 10, top - 6, cx + 10, top + 1, o); c.R(cx - 9, top - 5, cx + 9, top + 1, m)
    c.R(cx - 9, top - 5, cx - 6, top + 1, l); c.R(cx + 6, top - 5, cx + 9, top + 1, d)
    for dx in (-5, 0, 5): c.R(cx + dx - 1, top - 4, cx + dx + 1, top - 1, dark)
    dome(c, cx, top - 6, 10, 9, GATE, fin=True)
    return dict(x=x0 - 6, y=top - 26, w=94, h=b - top + 26)

def taj(c, x0, b):
    l, m, d, o = TAJ
    W_ = 112
    top = b - 58
    # tower wing on the left
    tx0 = x0 - 14
    c.R(tx0 - 1, b - 79, tx0 + 20, b + 1, o)
    c.R(tx0, b - 78, tx0 + 19, b, m); c.R(tx0, b - 78, tx0 + 2, b, l); c.R(tx0 + 16, b - 78, tx0 + 19, b, d)
    c.R(tx0 - 1, b - 79, tx0 + 20, b - 76, CREAM); c.R(tx0 - 1, b - 75, tx0 + 20, b - 75, d)
    # roof of tower wing: tall hip roof + finial
    c.poly([(tx0 - 3, b - 79), (tx0 + 10, b - 98), (tx0 + 23, b - 79)], TDOME[1])
    c.poly([(tx0 - 3, b - 79), (tx0 + 10, b - 98), (tx0 + 4, b - 79)], TDOME[0])
    c.line(tx0 - 3, b - 79, tx0 + 10, b - 98, o); c.line(tx0 + 10, b - 98, tx0 + 23, b - 79, o)
    c.R(tx0 + 10, b - 104, tx0 + 10, b - 98, o); c.P(tx0 + 10, b - 105, CREAM)
    # main block
    c.R(x0 - 1, top - 1, x0 + W_, b + 1, o)
    c.R(x0, top, x0 + W_ - 1, b, m)
    c.R(x0, top, x0 + 2, b, l)
    c.R(x0 + W_ - 4, top, x0 + W_ - 1, b, d)
    c.R(x0, top, x0 + W_ - 1, top + 2, CREAM); c.R(x0, top + 3, x0 + W_ - 1, top + 3, d)
    # floor bands
    for fy in (top + 17, top + 30, top + 43):
        c.R(x0, fy, x0 + W_ - 1, fy, CREAM); c.R(x0, fy + 1, x0 + W_ - 1, fy + 1, d)
    # windows (skip the portico)
    for row_y in (top + 6, top + 20, top + 33, top + 46):
        for wx in range(x0 + 4, x0 + W_ - 6, 7):
            if x0 + 40 <= wx <= x0 + 70: continue
            c.R(wx - 1, row_y - 1, wx + 3, row_y + 6, CREAM)
            c.R(wx, row_y, wx + 2, row_y + 5, "#2B1810"); c.P(wx + 1, row_y - 1, CREAM)
    # parapet teeth
    for px in range(x0, x0 + W_ - 1, 4):
        c.R(px, top - 3, px + 1, top - 1, o); c.R(px, top - 2, px + 1, top - 1, CREAM)
    # portico / central bay
    px0, px1 = x0 + 38, x0 + 74
    c.R(px0 - 1, top - 17, px1 + 1, b + 1, o)
    c.R(px0, top - 16, px1, b, m); c.R(px0, top - 16, px0 + 2, b, l); c.R(px1 - 3, top - 16, px1, b, d)
    c.R(px0, top - 16, px1, top - 14, CREAM); c.R(px0, top - 13, px1, top - 13, d)
    arch(c, x0 + 49, b - 1, 14, 30, "#2B1810", rim=CREAM)
    c.R(x0 + 50, b - 4, x0 + 61, b - 1, "#3A2218")
    for wx in (x0 + 42, x0 + 66):
        for ry in (top - 8, top + 8):
            c.R(wx - 1, ry - 1, wx + 3, ry + 6, CREAM); c.R(wx, ry, wx + 2, ry + 5, "#2B1810")
    c.R(x0 + 40, top + 22, x0 + 72, top + 22, CREAM)
    # balcony rail
    for bx in range(x0 + 41, x0 + 72, 2): c.P(bx, top + 21, CREAM)
    # big central dome on a drum
    cx = x0 + 56
    c.R(cx - 13, top - 22, cx + 13, top - 17, o); c.R(cx - 12, top - 21, cx + 12, top - 17, m)
    c.R(cx - 12, top - 21, cx - 8, top - 17, l); c.R(cx + 8, top - 21, cx + 12, top - 17, d)
    for dx in range(-9, 10, 6): c.R(cx + dx, top - 20, cx + dx + 2, top - 18, "#2B1810")
    dome(c, cx, top - 22, 13, 15, TDOME, fin=True)
    # flanking domes
    for fx in (x0 + 22, x0 + 90):
        c.R(fx - 6, top - 7, fx + 6, top - 4, o); c.R(fx - 5, top - 6, fx + 5, top - 4, m)
        c.R(fx - 5, top - 6, fx - 3, top - 4, l)
        dome(c, fx, top - 7, 6, 8, TDOME, fin=True)
    # corner turrets
    for tx in (x0 + 3, x0 + W_ - 9):
        c.R(tx - 1, top - 17, tx + 6, top - 1, o)
        c.R(tx, top - 16, tx + 5, top - 1, m); c.R(tx, top - 16, tx + 1, top - 1, l); c.R(tx + 4, top - 16, tx + 5, top - 1, d)
        c.R(tx + 1, top - 12, tx + 4, top - 8, "#2B1810")
        dome(c, tx + 2, top - 17, 4, 5, TDOME, fin=True)
    return dict(x=tx0 - 3, y=b - 105, w=W_ + 20, h=106)

GLASS = {"l": "#B6DDE3", "m": "#86BDC8", "d": "#5C94A2", "o": "#3E7684"}

def tower(c, x, b, w, h, style="flat", glass=GLASS, win=True):
    l, m, d, o = glass["l"], glass["m"], glass["d"], glass["o"]
    top = b - h
    c.R(x - 1, top - 1, x + w, b, o)
    # vertical gradient: lighter at top
    for y in range(top, b):
        t = (y - top) / max(1, h)
        col = l if t < 0.18 else m
        c.R(x, y, x + w - 1, y, col)
    c.R(x, top, x + 1, b - 1, l)                 # lit left edge
    c.R(x + w - 3, top, x + w - 1, b - 1, d)       # shaded right edge
    if win:
        for y in range(top + 3, b - 2, 3): c.R(x + 2, y, x + w - 4, y, d)
        for xx in range(x + 4, x + w - 4, 4): c.R(xx, top + 2, xx, b - 2, l if (xx // 4) % 2 else m)
    if style == "slant":
        sc = "#%02X%02X%02X" % c.im.getpixel((min(W - 1, x + w + 1), max(0, top - 3)))
        c.poly([(x - 1, top - 1), (x + w, top - 1), (x + w, top + w // 2 + 2)], sc)
        c.line(x - 1, top - 1, x + w, top + w // 2 + 2, o)
    elif style == "crown":
        c.R(x + w // 4, top - 4, x + w - w // 4 - 1, top - 1, o); c.R(x + w // 4 + 1, top - 3, x + w - w // 4 - 2, top - 1, m)
        c.R(x + w // 2 - 1, top - 12, x + w // 2 - 1, top - 4, o)
    elif style == "step":
        c.R(x + 2, top - 5, x + w - 3, top - 1, o); c.R(x + 3, top - 4, x + w - 4, top - 1, m)
        c.R(x + 5, top - 9, x + w - 6, top - 5, o); c.R(x + 6, top - 8, x + w - 7, top - 5, l)
    elif style == "pods":
        for xx in range(x + 1, x + w - 2, 4): c.R(xx, top - 3, xx + 1, top - 1, o)

def promenade(c, y0, seed=3, wall=True):
    rnd = random.Random(seed)
    c.R(0, y0, W - 1, H - 1, "#C3BCA8")
    for y in range(y0 + 4, H, 6):
        c.R(0, y, W - 1, y, "#A8A18D")
    off = 0
    for y in range(y0 + 4, H, 6):
        off = 8 if off == 0 else 0
        for x in range(off, W, 16):
            c.R(x, y, x, min(H - 1, y + 5), "#A8A18D")
    for _ in range(140):
        x = rnd.randint(0, W - 3); y = rnd.randint(y0 + 6, H - 2)
        c.R(x, y, x + 1, y, "#D8D2C0")
    if wall:
        c.R(0, y0 - 2, W - 1, y0 - 1, "#EFE7D2"); c.R(0, y0, W - 1, y0 + 2, "#8F8878"); c.R(0, y0 + 3, W - 1, y0 + 3, "#6F6A5C")

def lawn(c, x0, x1, y0, y1, seed=5):
    rnd = random.Random(seed)
    c.R(x0, y0, x1, y1, "#22C55E")
    c.R(x0, y0, x1, y0, "#86EFAC"); c.R(x0, y1, x1, y1, "#16A34A")
    for _ in range(int((x1 - x0) * (y1 - y0) / 14)):
        x = rnd.randint(x0, x1); y = rnd.randint(y0 + 1, y1 - 1)
        c.P(x, y, "#16A34A" if rnd.random() < .6 else "#86EFAC")

def shrub(c, x, b, w=8, h=5):
    c.d.ellipse([x - w // 2 - 1, b - h * 2 - 1, x + w // 2 + 1, b + 1], fill=hx("#0F5A2C"))
    c.d.ellipse([x - w // 2, b - h * 2, x + w // 2, b], fill=hx("#16A34A"))
    c.d.ellipse([x - w // 2, b - h * 2, x + w // 4, b - h], fill=hx("#22C55E"))
    for dx, dy in ((-2, -h), (1, -h - 2), (2, -3)): c.P(x + dx, b + dy, "#86EFAC")

# ------------------------------------------------------------------ Mumbai
def mumbai_v1(path):
    c = C(); hor = 100
    sky(c, hor); sun(c, 96, 30)
    gulls(c, [(150, 24), (160, 30), (138, 36)])
    c.R(212, 14, 220, 15, "#FFFFFF"); c.R(210, 16, 222, 16, "#E6F7F7"); c.P(216, 13, "#FFFFFF")  # tiny plane
    sea(c, hor, H)
    # far shore + BKC glass towers (hazy)
    c.R(0, hor - 1, W - 1, hor + 2, "#5C94A2")
    bk = [(196, 40, 11, "flat"), (209, 62, 12, "slant"), (223, 48, 10, "pods"), (234, 76, 13, "crown"), (249, 54, 11, "flat"),
          (262, 68, 12, "step"), (276, 44, 12, "slant"), (290, 58, 11, "pods"), (303, 38, 12, "flat")]
    for x, hh, w, st in bk: tower(c, x, hor + 1, w, hh, st)
    c.R(180, hor + 1, W - 1, hor + 3, "#3E7684")
    # boats
    dhow(c, 258, 120, 1); dhow(c, 150, 116, 1)
    # ground: sea wall + plaza
    promenade(c, 136)
    # Taj hotel behind (left), base on the sea wall line
    tj = taj(c, 20, 136)
    # lawn + palms in front of the Taj
    lawn(c, 0, 58, 140, 150, seed=2)
    palm(c, 150, 142, 30, lean=-1); palm(c, 164, 140, 24, lean=1)
    # Gateway (nearer, right of centre)
    gt = gateway(c, 176, 162)
    shrub(c, 168, 162, 9, 4); shrub(c, 274, 162, 9, 4)
    lamp(c, 90, 150); lamp(c, 284, 162); lamp(c, 20, 168)
    palm(c, 296, 172, 34, lean=-1); palm(c, 24, 178, 28, lean=1)
    for px, py, col in ((120, 168, "#FFFFFF"), (126, 170, "#0EA5B3"), (231, 166, "#F59E0B"), (238, 164, "#FFFFFF"), (150, 174, "#22C55E")):
        person(c, px, py, col)
    c.save(path)
    return dict(taj=tj, gate=gt)

def sealink_pylon(c, px, deck_y, top, col):
    l, m, d, o = col
    # inverted-Y mast
    c.R(px - 2, top - 1, px + 2, top + 40, o)
    c.R(px - 1, top, px + 1, top + 40, m); c.R(px - 1, top, px - 1, top + 40, l); c.R(px + 1, top, px + 1, top + 40, d)
    for i in range(0, deck_y - top - 40):
        sp = int(i * 0.17)
        c.R(px - 2 - sp, top + 40 + i, px - 1 - sp + 1, top + 40 + i, m)
        c.R(px + 1 + sp, top + 40 + i, px + 2 + sp, top + 40 + i, d)
        c.P(px - 3 - sp, top + 40 + i, o); c.P(px + 3 + sp, top + 40 + i, o)

def mumbai_v2(path):
    c = C(); hor = 96
    sky(c, hor); sun(c, 250, 28)
    gulls(c, [(60, 22), (72, 28), (84, 20)])
    sea(c, hor, H, seed=7)
    # Sea Link across the left: cable-stayed deck with two pylons
    deck = 112
    c.R(0, deck, 168, deck + 1, "#E6F7F7"); c.R(0, deck + 2, 168, deck + 3, "#5C94A2"); c.R(0, deck + 4, 168, deck + 4, "#3E7684")
    for x in range(6, 168, 12): c.R(x, deck + 5, x, deck + 11, "#3E7684"); c.R(x + 1, deck + 5, x + 1, deck + 11, "#5C94A2")
    for px in (44, 124):
        top = 30 if px == 44 else 38
        pcol = ("#F2F7F7", "#C8D9DC", "#8FAAB0", "#4F6A70")
        sealink_pylon(c, px, deck, top, pcol)
        for i in range(9):
            sy = top + 8 + i * 5
            c.line(px, sy, px - 12 - i * 5, deck, "#E6F7F7"); c.line(px, sy, px + 12 + i * 5, deck, "#E6F7F7")
    # BKC cluster on the right, nearer and larger
    base = hor + 14
    c.R(150, hor, W - 1, base + 1, "#3E7684")
    bk = [(166, 70, 13, "flat"), (181, 104, 15, "crown"), (198, 82, 13, "slant"), (213, 118, 16, "step"), (231, 90, 14, "pods"),
          (247, 108, 15, "slant"), (264, 78, 13, "flat"), (279, 96, 14, "crown"), (295, 70, 13, "pods"), (308, 84, 12, "flat")]
    for x, hh, w, st in bk: tower(c, x, base, w, hh, st)
    # shore, mangroves + boats
    c.R(0, hor + 38, W - 1, hor + 40, "#0B6B7A")
    dhow(c, 96, 144, 1); dhow(c, 205, 150, 2)
    promenade(c, 158)
    lawn(c, 0, 40, 162, 172, seed=9); lawn(c, 270, 319, 162, 172, seed=11)
    palm(c, 14, 168, 32, lean=1); palm(c, 300, 170, 36, lean=-1); palm(c, 40, 172, 26, lean=-1)
    lamp(c, 120, 170); lamp(c, 200, 170)
    for px, py, col in ((150, 172, "#0EA5B3"), (158, 174, "#FFFFFF"), (228, 170, "#F59E0B")):
        person(c, px, py, col)
    c.save(path)

if __name__ == "__main__":
    import sys
    print(mumbai_v1("/tmp/m1.png")); mumbai_v2("/tmp/m2.png")
