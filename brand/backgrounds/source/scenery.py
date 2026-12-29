"""weatherwarden pixel scenery v2 - standalone (python3 only, no deps).

scene(W,H,P=6,seed=11,mode='night'|'day',moon=True,text_box=None,skyline=True) -> (Grid, P)

Night and day share ONE layout: same random draws, same cells. Only colours change
(sky, moon -> sun, clouds, stars fade, greens lift). Palette: teal, emerald, charcoal, off-white only.
"""
import math, random

TEAL, EMERALD, CHARCOAL, OFFWHITE = '#0EA5B3', '#22C55E', '#111827', '#FAFAFA'
BAYER = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]

def _rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def mix(a,b,t):
    t=max(0.0,min(1.0,t)); ra,rb=_rgb(a),_rgb(b)
    return '#%02X%02X%02X'%tuple(round(x+(y-x)*t) for x,y in zip(ra,rb))
def svg_doc(w,h,body,bg=None):
    r=f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{r}{body}</svg>'

class Grid:
    def __init__(s,W,H,P):
        s.P=P; s.cols=-(-W//P); s.rows=-(-H//P); s.W=W; s.H=H
        s.g=[[None]*s.cols for _ in range(s.rows)]
    def put(s,c,r,col):
        if 0<=c<s.cols and 0<=r<s.rows: s.g[r][c]=col
    def get(s,c,r): return s.g[r][c] if 0<=c<s.cols and 0<=r<s.rows else None
    def rect(s,c0,r0,c1,r1,col):
        for r in range(int(r0),int(r1)+1):
            for c in range(int(c0),int(c1)+1): s.put(c,r,col)
    def disc(s,cx,cy,rad,col,maxr=None):
        for r in range(int(cy-rad)-1,int(cy+rad)+2):
            if maxr is not None and r>maxr: continue
            for c in range(int(cx-rad)-1,int(cx+rad)+2):
                if (c+0.5-cx)**2+(r+0.5-cy)**2<=rad*rad: s.put(c,r,col)
    def svg(s):
        out=[]; P=s.P
        for r in range(s.rows):
            c=0
            while c<s.cols:
                col=s.g[r][c]
                if col is None: c+=1; continue
                c2=c
                while c2+1<s.cols and s.g[r][c2+1]==col: c2+=1
                out.append(f'<rect x="{c*P}" y="{r*P}" width="{(c2-c+1)*P}" height="{P}" fill="{col}"/>')
                c=c2+1
        return '<g shape-rendering="crispEdges">'+''.join(out)+'</g>'

# ------------------------------------------------------------------ palettes (colour only, no layout)
def palette(mode):
    d = mode=='day'
    K={}
    if not d:
        K['sky']=[CHARCOAL,mix(CHARCOAL,TEAL,.07),mix(CHARCOAL,TEAL,.16),mix(CHARCOAL,TEAL,.28),mix(CHARCOAL,TEAL,.45),mix(TEAL,EMERALD,.25)]
        K['sk']=mix(CHARCOAL,TEAL,.30); K['win']=mix(CHARCOAL,EMERALD,.55)
        K['far']=mix(CHARCOAL,TEAL,.40); K['farr']=mix(K['far'],TEAL,.35)
        K['mid']=mix(TEAL,EMERALD,.30);  K['midr']=mix(K['mid'],OFFWHITE,.18)
        K['near']=mix(EMERALD,CHARCOAL,.18); K['nearr']=mix(EMERALD,OFFWHITE,.18)
        K['front']=mix(EMERALD,CHARCOAL,.45); K['frontr']=mix(EMERALD,CHARCOAL,.20)
        K['t_far']=(mix(K['far'],CHARCOAL,.25),mix(K['far'],TEAL,.35),mix(K['far'],CHARCOAL,.4))
        K['t_mid']=(mix(K['mid'],CHARCOAL,.40),mix(K['mid'],OFFWHITE,.25),mix(CHARCOAL,TEAL,.5))
        K['t_near']=(mix(EMERALD,CHARCOAL,.50),mix(EMERALD,OFFWHITE,.30),mix(CHARCOAL,TEAL,.4))
        K['t_frame']=(mix(EMERALD,CHARCOAL,.62),mix(EMERALD,CHARCOAL,.18),mix(CHARCOAL,TEAL,.35))
        K['cloud']=(mix(CHARCOAL,TEAL,.36),mix(CHARCOAL,TEAL,.52),mix(CHARCOAL,TEAL,.24))   # base, top, underside
        K['cloud_far']=(mix(CHARCOAL,TEAL,.26),mix(CHARCOAL,TEAL,.36),mix(CHARCOAL,TEAL,.18))
        K['halo']=(TEAL,.10,.20); K['flower']=(mix(EMERALD,OFFWHITE,.55),mix(TEAL,OFFWHITE,.45))
        K['firefly']=mix(EMERALD,OFFWHITE,.45)
        K['moon']=(OFFWHITE,mix(OFFWHITE,TEAL,.16),mix(OFFWHITE,TEAL,.26))
    else:
        K['sky']=[mix(TEAL,CHARCOAL,.10),TEAL,mix(TEAL,OFFWHITE,.25),mix(TEAL,OFFWHITE,.48),mix(TEAL,OFFWHITE,.70),mix(OFFWHITE,EMERALD,.16)]
        K['sk']=mix(TEAL,OFFWHITE,.34); K['win']=mix(OFFWHITE,TEAL,.12)
        K['far']=mix(TEAL,EMERALD,.22); K['farr']=mix(K['far'],OFFWHITE,.38)
        K['mid']=mix(TEAL,EMERALD,.55);  K['midr']=mix(K['mid'],OFFWHITE,.30)
        K['near']=mix(EMERALD,OFFWHITE,.04); K['nearr']=mix(EMERALD,OFFWHITE,.36)
        K['front']=mix(EMERALD,CHARCOAL,.26); K['frontr']=mix(EMERALD,OFFWHITE,.22)
        K['t_far']=(mix(K['far'],CHARCOAL,.18),mix(K['far'],OFFWHITE,.30),mix(K['far'],CHARCOAL,.30))
        K['t_mid']=(mix(K['mid'],CHARCOAL,.24),mix(K['mid'],OFFWHITE,.36),mix(CHARCOAL,TEAL,.40))
        K['t_near']=(mix(EMERALD,CHARCOAL,.36),mix(EMERALD,OFFWHITE,.46),mix(CHARCOAL,TEAL,.40))
        K['t_frame']=(mix(EMERALD,CHARCOAL,.46),mix(EMERALD,OFFWHITE,.10),mix(CHARCOAL,TEAL,.35))
        K['cloud']=(OFFWHITE,OFFWHITE,mix(OFFWHITE,TEAL,.30))
        K['cloud_far']=(mix(OFFWHITE,TEAL,.14),OFFWHITE,mix(OFFWHITE,TEAL,.38))
        K['halo']=(OFFWHITE,.22,.42); K['flower']=(OFFWHITE,mix(OFFWHITE,TEAL,.35))
        K['firefly']=mix(EMERALD,OFFWHITE,.75)
        K['moon']=(OFFWHITE,mix(OFFWHITE,TEAL,.05),mix(OFFWHITE,TEAL,.08))
    K['day']=d
    return K

# ------------------------------------------------------------------ sky
def sky(G,horizon_r,stops):
    n=len(stops)-1
    for r in range(G.rows):
        p=min(r/max(horizon_r,1),1.0)*n
        i=min(int(p),n-1); fr=p-i
        for c in range(G.cols):
            thr=(BAYER[r%4][c%4]+0.5)/16
            G.put(c,r,stops[i+1] if fr>thr else stops[i])

def stars(G,rnd,rows_max,avoid,n,K):
    for _ in range(n):
        c=rnd.randrange(G.cols); r=rnd.randrange(max(3,int(rows_max*0.8)))
        skip=rnd.random()<0.8; b=rnd.random()
        if avoid and avoid[0]<=c<=avoid[2] and avoid[1]<=r<=avoid[3] and skip: continue
        old=G.get(c,r)
        if K['day']: col=mix(old,OFFWHITE,.10+.10*b)
        else: col=OFFWHITE if b>0.8 else mix(CHARCOAL,OFFWHITE,0.35+0.3*b)
        G.put(c,r,col)
        if b>0.94:
            for dc,dr in((1,0),(-1,0),(0,1),(0,-1)):
                o=G.get(c+dc,r+dr)
                if o is None: continue
                G.put(c+dc,r+dr, mix(o,OFFWHITE,.10) if K['day'] else mix(CHARCOAL,OFFWHITE,0.45))

def moon_or_sun(G,K):
    mc,mr=int(G.cols*0.925),int(G.rows*0.14); mrad=max(5.0,G.rows*0.066)
    hc,t1,t2=K['halo']
    for rad,t in ((mrad+4.5,t1),(mrad+2.5,t2)):             # flat concentric halo, no dither
        for r in range(int(mr-rad)-1,int(mr+rad)+2):
            for c in range(int(mc-rad)-1,int(mc+rad)+2):
                if (c+.5-mc)**2+(r+.5-mr)**2<=rad*rad:
                    old=G.get(c,r)
                    if old: G.put(c,r,mix(old,hc,t))
    body,shade,crater=K['moon']
    G.disc(mc,mr,mrad,body)                                  # perfect pixel circle
    for r in range(int(mr-mrad)-1,int(mr+mrad)+2):            # soft crescent shade, inside the circle only
        for c in range(int(mc-mrad)-1,int(mc+mrad)+2):
            if (c+.5-mc)**2+(r+.5-mr)**2<=mrad*mrad and (c+.5-(mc+mrad*.24))**2+(r+.5-(mr-mrad*.24))**2>(mrad*.95)**2:
                G.put(c,r,shade)
    for (dx,dy,rr) in ((-.36,.26,1.25),(.20,.42,.85)):
        G.disc(mc+dx*mrad,mr+dy*mrad,rr,crater)

# ------------------------------------------------------------------ clouds
def cloud(G,c0,r0,w,rnd,cols):
    base,top,under=cols
    h=max(4,int(w*0.30)); n=max(3,w//8); cells=set()
    for i in range(n):
        u=(i+.5)/n
        rad=h*(0.38+0.34*(1-abs(2*u-1)))*rnd.uniform(.80,1.18)
        cx=w*u+rnd.uniform(-.8,.8); cy=h-rad*.55
        for y in range(0,h+1):
            for x in range(-1,w+2):
                if (x+.5-cx)**2+(y+.5-cy)**2<=rad*rad: cells.add((x,y))
    for x in range(int(w*.08),int(w*.92)): cells.add((x,h)); cells.add((x,h-1))
    for (x,y) in cells:
        if y>h: continue
        col=top if (x,y-1) not in cells else (under if (x,y+1) not in cells else base)
        G.put(c0+x,r0+y,col)
    return h

# ------------------------------------------------------------------ organic terrain
def _anchors(rnd,cols,gap,amp):
    pts=[]; x=-gap
    while x<cols+gap:
        pts.append((x,rnd.uniform(-1,1)*amp)); x+=int(gap*rnd.uniform(.7,1.4))+1
    return pts
def _sample(pts,c):
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        if x0<=c<x1:
            t=(c-x0)/(x1-x0); s=t*t*(3-2*t); return y0+(y1-y0)*s
    return pts[-1][1]
def terrain(cols,base,amp,gap,seed,detail=.22):
    rnd=random.Random(seed)
    A=_anchors(rnd,cols,gap,amp); B=_anchors(rnd,cols,max(6,gap//3),amp*detail)
    ys=[int(round(base+_sample(A,c)+_sample(B,c))) for c in range(cols)]
    n=len(ys)
    for _ in range(4):                                       # slope <=1 per column, no 1-cell blips
        for i in range(1,n): ys[i]=max(ys[i-1]-1,min(ys[i-1]+1,ys[i]))
        for i in range(n-2,-1,-1): ys[i]=max(ys[i+1]-1,min(ys[i+1]+1,ys[i]))
        for i in range(1,n-1):
            if ys[i-1]==ys[i+1] and ys[i]!=ys[i-1]: ys[i]=ys[i-1]
    return ys

def fill_hill(G,ys,col,rim,bands):
    """bands: [(depth_from_crest, colour)...] contour-following, so the ground reads as rolling land"""
    for c,t in enumerate(ys):
        for r in range(max(t,0),G.rows):
            d=r-t; cc=col
            for (d0,cb) in bands:
                if d>=d0: cc=cb
            G.put(c,r,cc)
        G.put(c,t,rim)

def pine(G,cx,base_r,h,dark,light,trunk):
    w=max(3,int(h*0.42)); tiers=max(3,h//5)
    for k in range(tiers):
        top=base_r-h+int(k*h/tiers*0.95); tw=int(1+(w/2)*(k+1)/tiers)
        for rr in range(top,top+max(2,int(h/tiers))+1):
            span=tw+(rr-top)//2
            for c in range(cx-span,cx+span+1):
                col=light if c<cx-span*0.15 and rr<top+2 or c==cx-span else dark
                if c>cx+span*0.4: col=mix(dark,CHARCOAL,0.25)
                G.put(c,rr,col)
    for rr in range(base_r-2,base_r+1): G.put(cx,rr,trunk)

def round_tree(G,cx,base_r,h,dark,light,trunk):
    rad=h*0.42; cy=base_r-h*0.62
    G.disc(cx,cy,rad,dark)
    G.disc(cx-rad*0.25,cy-rad*0.3,rad*0.62,mix(dark,light,0.55))
    G.disc(cx-rad*0.38,cy-rad*0.42,rad*0.28,light)
    for r in range(int(cy+rad*0.6),base_r+1): G.put(cx,r,trunk)

def tuft(G,c,r,col,rnd):
    for dx in (-1,0,1):
        for k in range(rnd.randint(1,3)): G.put(c+dx,r-k,col)

def bush(G,cx,base_r,rad,dark,light):
    G.disc(cx,base_r-rad*.45,rad,dark,maxr=base_r)
    G.disc(cx-rad*.28,base_r-rad*.75,rad*.55,mix(dark,light,.55),maxr=base_r)
    G.put(int(cx-rad*.4),int(base_r-rad*.95),light)

# ------------------------------------------------------------------ scene
def scene(W,H,P=6,seed=11,mode='night',moon=True,text_box=None,skyline=True,snap=None):
    # snap: a list; when given, a copy of the grid is appended after each stage (sky, stars, moon, clouds, far hills), for the layer export
    K=palette(mode); G=Grid(W,H,P); rnd=random.Random(seed); R,C=G.rows,G.cols
    shot=lambda: snap.append([row[:] for row in G.g]) if snap is not None else None
    horizon=int(R*0.72)
    sky(G,horizon,K['sky']); shot()
    avoid=None
    if text_box: avoid=(int(text_box[0]*C),int(text_box[1]*R),int(text_box[2]*C),int(text_box[3]*R))
    stars(G,rnd,horizon*0.75,avoid,int(C*R/60),K); shot()
    if moon: moon_or_sun(G,K)
    shot()
    # clouds: more of them, varied size, flat-bottomed, lit on top
    placed=[]; tries=0; want=max(6,C//22)
    while len(placed)<want and tries<300:
        tries+=1
        w=int(C*rnd.choice((0.045,0.06,0.075,0.09,0.11))); c0=rnd.randint(0,max(0,C-w)); r0=rnd.randint(int(R*.10),int(R*.50))
        h=max(4,int(w*.30)); box=(c0-3,r0-2,c0+w+3,r0+h+2)
        bad=False
        if moon and box[2]>C*.86 and box[1]<R*.27 and box[3]>R*.03: bad=True
        if avoid and not(box[2]<avoid[0] or box[0]>avoid[2] or box[3]<avoid[1] or box[1]>avoid[3]): bad=True
        for b in placed:
            if not(box[2]<b[0] or box[0]>b[2] or box[3]<b[1] or box[1]>b[3]): bad=True
        if bad: continue
        placed.append(box)
        cloud(G,c0,r0,w,rnd,K['cloud'] if r0<R*.34 else K['cloud_far'])
    shot()
    if skyline:
        rr=random.Random(5); c=0; base=int(R*.66)
        while c<C:
            bw=rr.randint(3,6); bh=rr.randint(int(R*.04),int(R*.17))
            if 0.18<c/C<0.55 or c/C>0.7: bh=int(bh*.55)
            G.rect(c,base-bh,c+bw-1,base+14,K['sk'])  # runs down under the far hills, so a dip in the hills never shows a gap under a building
            for wy in range(base-bh+2,base-1,3):
                for wx in range(c+1,c+bw-1,2):
                    if rr.random()<.30: G.put(wx,wy,K['win'])
            c+=bw+rr.randint(0,1)
    # ---- far hills
    far,farr=K['far'],K['farr']
    t_far=terrain(C,R*.70,R*.030,int(C*.30),2)
    fill_hill(G,t_far,far,farr,[(2,far),(8,mix(far,CHARCOAL,.06))])
    c=rnd.randint(2,4)
    while c<C-3:
        if rnd.random()<.6: pine(G,c,t_far[c]+1,max(5,int(R*.06)),*K['t_far'])
        c+=rnd.randint(2,4)
    shot()
    # ---- mid hills
    mid,midr=K['mid'],K['midr']
    t_mid=terrain(C,R*.78,R*.040,int(C*.24),4)
    fill_hill(G,t_mid,mid,midr,[(1,mix(mid,midr,.45)),(2,mid),(10,mix(mid,CHARCOAL,.07)),(20,mix(mid,CHARCOAL,.13))])
    c=rnd.randint(3,6)
    while c<C-4:
        if rnd.random()<.78:
            h=int(R*rnd.uniform(.09,.14)); (pine if rnd.random()<.6 else round_tree)(G,c,t_mid[c]+1,h,*K['t_mid'])
        c+=rnd.randint(4,9)
    # ---- near hills (+ bushes, grass fringe)
    near,nearr=K['near'],K['nearr']
    t_near=terrain(C,R*.865,R*.040,int(C*.20),9)
    fill_hill(G,t_near,near,nearr,[(1,mix(near,nearr,.45)),(2,near),(7,mix(near,CHARCOAL,.06)),(15,mix(near,CHARCOAL,.12)),(26,mix(near,CHARCOAL,.18))])
    c=rnd.randint(3,7)
    while c<C-3:
        if rnd.random()<.68:
            h=int(R*rnd.uniform(.13,.20)); (round_tree if rnd.random()<.55 else pine)(G,c,t_near[c]+1,h,*K['t_near'])
        c+=rnd.randint(7,14)
    c=rnd.randint(2,6)
    while c<C-2:
        if rnd.random()<.45:
            for _k in range(rnd.randint(2,3)):
                bush(G,c+rnd.randint(-3,3),t_near[min(max(c,0),C-1)]+rnd.randint(2,4),rnd.uniform(1.8,3.2),mix(near,CHARCOAL,.28),nearr)
        c+=rnd.randint(9,20)
    for c in range(C):
        if rnd.random()<.16:
            for k in range(1,rnd.randint(2,3)): G.put(c,t_near[c]-k,nearr)
        if rnd.random()<.30:
            r=t_near[c]+rnd.randint(2,max(3,R-t_near[c]-1))
            if r<R: G.put(c,r,nearr if rnd.random()<.7 else K['flower'][0])
    for _ in range(int(C*R/700)):
        c=rnd.randrange(C); r=t_near[c]+rnd.randint(3,12); tuft(G,c,r,mix(near,CHARCOAL,.14),rnd)
    # ---- front meadow
    front,frontr=K['front'],K['frontr']
    t_front=terrain(C,R*.955,R*.028,int(C*.26),6)
    fill_hill(G,t_front,front,frontr,[(1,mix(front,frontr,.5)),(2,front),(5,mix(front,CHARCOAL,.07)),(10,mix(front,CHARCOAL,.14))])
    for c in range(C):
        if rnd.random()<.20:
            for k in range(1,rnd.randint(2,4)): G.put(c,t_front[c]-k,frontr if k<3 else front)
        if rnd.random()<.07:
            r=t_front[c]+rnd.randint(2,max(3,R-t_front[c]-1))
            if r<R:
                col=K['flower'][rnd.randint(0,1)]
                G.put(c,r,col)
                if rnd.random()<.4: G.put(c+1,r,col)
    for _ in range(int(C*R/500)):
        c=rnd.randrange(C); r=t_front[c]+rnd.randint(2,max(3,R-t_front[c]-1))
        if r<R: tuft(G,c,r,mix(front,frontr,.7) if rnd.random()<.6 else mix(front,CHARCOAL,.2),rnd)
    # ---- framing pines
    for (u,h) in((0.025,0.46),(0.085,0.31),(0.965,0.42),(0.915,0.27)):
        c=int(u*C); pine(G,c,t_front[min(c,C-1)]+3,int(R*h),*K['t_frame'])
    # ---- fireflies / pollen
    for _ in range(int(C/9)):
        c=rnd.randrange(C); r=rnd.randint(int(R*.62),int(R*.95)); G.put(c,r,K['firefly'])
    return G,P

def crop_rows(G,r0,r1):
    N=Grid(G.W,(r1-r0)*G.P,G.P)
    for r in range(r0,r1):
        for c in range(G.cols): N.g[r-r0][c]=G.g[r][c]
    return N

def fade_top(G,rows,colour):
    for r in range(rows):
        keep=r/rows
        for c in range(G.cols):
            if keep<=(BAYER[r%4][c%4]+0.5)/16: G.g[r][c]=colour

def png_1x(path,grid):
    """One pixel per cell, RGBA, transparent where the cell is None. No dependencies: zlib and struct only."""
    import zlib,struct
    rows=len(grid); cols=len(grid[0]); raw=bytearray()
    for r in range(rows):
        raw.append(0)
        for c in range(cols):
            col=grid[r][c]
            raw+=bytes(_rgb(col))+bytes([255]) if col else bytes(4)
    chunk=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    sig=bytes([137,80,78,71,13,10,26,10])
    data=sig+chunk(b'IHDR',struct.pack('>IIBBBBB',cols,rows,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(bytes(raw),9))+chunk(b'IEND',b'')
    open(path,'wb').write(data)

def hero_layers(mode,out_dir):
    """The hero split into layers that can move on their own: sky (with the moon or sun), three groups of stars, clouds, far hills, land."""
    snap=[]; G,P=scene(1920,1080,P=6,seed=11,mode=mode,snap=snap)
    sky0,stars1,moon2,clouds3,far4=snap; final=G.g
    def diff(a,b):  # cells that changed from a to b, in b's colour
        return [[b[r][c] if b[r][c]!=a[r][c] else None for c in range(len(b[0]))] for r in range(len(b))]
    def keep(g,test):
        return [[g[r][c] if g[r][c] and test(r,c) else None for c in range(len(g[0]))] for r in range(len(g))]
    back=[[moon2[r][c] if moon2[r][c]!=stars1[r][c] else sky0[r][c] for c in range(len(sky0[0]))] for r in range(len(sky0))]
    star=[[v if moon2[r][c]==stars1[r][c] else None for c,v in enumerate(row)] for r,row in enumerate(diff(sky0,stars1))]  # the moon covers some stars
    layers={'sky':back,'clouds':diff(moon2,clouds3),'far':diff(clouds3,far4),'land':diff(far4,final)}
    for k in range(3):  # star groups twinkle out of step
        layers['stars-%d'%(k+1)]=keep(star,lambda r,c,k=k:(r*7+c*13)%3==k)
    for name,grid in layers.items():
        png_1x(f'{out_dir}/weatherwarden-hero-layer-{mode}-{name}.png',grid)
        print('wrote',name,mode)

if __name__=="__main__":
    import sys
    if sys.argv[1:2]==['layers']:
        out=sys.argv[2] if len(sys.argv)>2 else '.'
        for m in ('night','day'): hero_layers(m,out)
        raise SystemExit
    for m in ('night','day'):
        G,P=scene(1920,1080,P=6,seed=11,mode=m)
        open(f'scenery-hero-{m}.svg','w').write(svg_doc(G.cols*P,G.rows*P,G.svg(),bg=CHARCOAL if m=='night' else OFFWHITE))
        print('wrote',f'scenery-hero-{m}.svg')
