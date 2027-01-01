# The rooms, as miniature sets. python room.py <case-room> <out dir> [samples] [width]
# Writes <name>.png, <name>-map.png (four grey strips: depth, lamplight, lightning, window glass) and <name>.json (where each clue sits, in percent)
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit, who
from bpy_extras.object_utils import world_to_camera_view
name, out, spp, W = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 96, int(sys.argv[4]) if len(sys.argv) > 4 else 1920
H = W*9//16; rnd = random.Random(name); J = lambda a: rnd.uniform(-a, a)
LAMPS, GLOW, STORM, SPOT = [], [], [], {}; YB, WX = 3.0, 5.4      # back wall, side walls
def mark(e, x, y, z): SPOT[e] = Vector((x, y, z))
_m = {}
def M(k, *a, **q): return _m.setdefault(k, None) or _m.__setitem__(k, a[0]() if callable(a[0]) else Mat(*a, **q)) or _m[k]
brass = lambda: M('brass', '#c9973f', .24, metal=1); iron = lambda: M('iron', lambda: Mat('#1b1b1d', .5, metal=.7).grain(26, .3, .02)); white = lambda: M('white', lambda: Mat('#e9e2d2', .35, .25, .05, coat=.3).grain(5, .08, .02))
walnut = lambda: M('walnut', lambda: Mat('#6a3a1e', .32, coat=.45).wood('#321608', 1.3)); oak = lambda: M('oak', lambda: Mat('#8a5a30', .45, coat=.2).wood('#4a2a12', 1.3)); dark = lambda: M('dark', lambda: Mat('#3a1d10', .3, coat=.5).wood('#1a0b05', 1.3))
china = lambda: M('china', '#f1ece0', .16, .7, .1, (1, .8, .6), coat=.9); paperm = lambda: M('paper', lambda: Mat('#efe5cc', .8, .6, .08, (1, .8, .6)).grain(20, .12, .01)); ink = lambda: M('ink', '#2b2420', .8)
linen = lambda: M('linen', lambda: Mat('#eee6d6', .9, .6, .12, (1, .75, .6), sheen=.5).weave(60, .22).grain(4, .4, .05))
def velvet(h): return M('v'+h, lambda: Mat(h, .8, .35, .1, (1, .5, .4), sheen=1).grain(6, .25, .05).grain(90, .25, .01))
glass = lambda: M('glass', '#ffffff', 0, trans=1, ior=1.12)
def lampmat(h, e): m = Mat(h, .5, emit=e); GLOW.append((m, e)); return m
def bulb(loc, e, h='#ffb566', r=.07): l = light('POINT', loc, (loc[0], loc[1], loc[2]-1), e, r, h); LAMPS.append(l); return l

# ---- the set ----
def shell(wall, rail=1.15, pan='#e6dfcf', floor=('#6d4024', '#58301a', '#7d4c2a'), pattern=None, side=True, H_=4.7):
    w = Mat(wall, .85, sheen=.15).grain(3, .2, .05).grain(50, .25, .01)
    if pattern:     # printed wallpaper: a small repeating sprig
        v = w.node('Mapping', {'Vector': w.pos(), 'Scale': (2.1, 2.1, 2.1)}).outputs[0]; w.mixto(pattern, w.ramp(w.node('TexVoronoi', {'Scale': 1.35, 'Vector': v, 'Randomness': 0}, feature='F1').outputs['Distance'], .17, .23, .9, 0)); w.mixto(wall, w.ramp(w.node('TexVoronoi', {'Scale': 1.35, 'Vector': v, 'Randomness': 0}, feature='F1').outputs['Distance'], .085, .12, .9, 0))
    at(box((2*WX+.2, .2, H_), .0, w), (0, YB+.1, H_/2)); walls = [(0, 0)]
    if side: at(box((.2, 9, H_), 0, w), (-WX-.1, YB-4.5, H_/2)); at(box((.2, 9, H_), 0, w), (WX+.1, YB-4.5, H_/2))
    if rail:
        p = Mat(pan, .45, .2, .05, coat=.15).grain(5, .12, .03); n = 9
        for (o, r, L) in [((0, YB, 0), 0, 2*WX)]+([((-WX, YB-4.5, 0), 90, 9), ((WX, YB-4.5, 0), -90, 9)] if side else []):
            g = [at(box((L, .06, rail), .0, p), (0, -.03, rail/2)), at(box((L, .13, .1), .03, p), (0, -.065, rail)), at(box((L, .1, .2), .03, p), (0, -.05, .1))]
            for i in range(n): x = -L/2+L/n*(i+.5); g += [at(box((L/n*.8, .05, .045), .018, p), (x, -.07, z)) for z in (.32, rail-.14)]+[at(box((.045, .05, rail-.42), .018, p), (x+s*L/n*.39, -.07, rail/2+.09)) for s in (1, -1)]
            at(g, o, (0, 0, r))
    at(box((2*WX, .1, .14), .04, M('cornice', pan, .5)), (0, YB-.05, 3.75))
    if floor:
        fm = [Mat(c, .3, coat=.35).wood('#2a130a', 1.1, (1, 9, 9), .15) for c in floor]; y = YB-.2
        light('AREA', (-2.5, -5.5, 5.2), (.5, 1.6, .8), 150, 3, '#ffdcb0'); light('AREA', (4.5, -4, 4.6), (1, 1.8, 1), 45, 3, '#ffcf9a')   # a soft warm key, as if from the room behind the camera
        while y > -6.5:
            x = -WX-rnd.random()*2
            while x < WX: L = rnd.uniform(1.4, 2.8); at(box((L-.012, .288, .1), .012, rnd.choice(fm), 2), (x+L/2, y, -.05+J(.004)), (J(.15), 0, 0)); x += L
            y -= .3
def sky(x, z, w, h, c='#1b3a66', e=1.1):
    g = Mat(c, .1, emit=e); g.mixto('#0a1626', g.ramp(g.noise(1.2), .4, .7)); g.t.links.new(g.b.inputs['Base Color'].links[0].from_socket, g.b.inputs['Emission Color']); o = at(box((w, .02, h), 0, g), (x, YB-.02, z)); o['glass'] = 1
    a = light('AREA', (x, YB-.12, z), (x, -3, .6), 15, max(w, h)*.8, '#7fb0ff'); s = light('AREA', (x, YB-.14, z), (x*.6, -3, .2), 900, max(w, h)*.8, '#cfe0ff'); STORM.append(s); return o
def backdrop(lo, hi):     # night cloud behind an outdoor set
    m = Mat(lo, 1, emit=1); v = m.node('Mapping', {'Vector': m.pos(), 'Scale': (.16, 1, .42)}).outputs[0]; m.mixto(hi, m.ramp(m.noise(1.3, 7, v), .42, .72)); m.t.links.new(m.b.inputs['Base Color'].links[0].from_socket, m.b.inputs['Emission Color']); o = at(grid(lambda u, v: ((u-.5)*70, 0, v*26-6), 2, 2, m), (0, 17, 0)); o['glass'] = 1; o.visible_diffuse = o.visible_glossy = False
def window(x, z=2.45, w=1.25, h=1.75, cur='#9c2a24', rod=True, panes=(2, 2), frame=None, tie=True, glow='#1b3a66'):
    f = frame or white(); sky(x, z, w, h, glow)
    for s in (1, -1): at(box((.11, .2, h+.2), .025, f), (x+s*(w/2+.02), YB-.08, z)); at(box((w+.24, .22 if s < 0 else .2, .11), .025, f), (x, YB-.08, z+s*(h/2+.03)))
    at(box((w+.5, .36, .08), .03, f), (x, YB-.14, z-h/2-.1))
    for i in range(1, panes[0]): at(box((.045, .09, h), .015, f), (x-w/2+w*i/panes[0], YB-.07, z))
    for i in range(1, panes[1]): at(box((w, .09, .045), .015, f), (x, YB-.07, z-h/2+h*i/panes[1]))
    if cur:
        c = M('cur'+cur, lambda: Mat(cur, .85, .75, .22, (1, .45, .35), sheen=.9).weave(46, .25)); top, bot = z+h/2+.2, z-h/2-.42
        for s in (1, -1):
            n = rnd.randint(5, 6)
            def q(u, v, s=s, n=n): pull = .16*math.exp(-((v-.62)/.22)**2) if tie else 0; W_ = (.58-pull)*(1+.06*math.sin(v*5)); xx = x+s*(w/2+.34-W_*(u-.12)+pull*.2); return (xx, YB-.3-.07*math.sin(u*n*2*pi+.6*math.sin(v*4))*(.6+.5*v)-.03*math.sin(u*n*4.3*pi), top+(bot-top)*v)
            grid(q, 110, 50, c, solid=.015)
            if tie: at(ring(.2, .05, c), (x+s*(w/2+.13), YB-.3, top+(bot-top)*.62), (0, s*14, 0), (1.1, .62, 1.3))
        if rod: at(cyl(.035, w+1.5, brass()), (x-w/2-.75, YB-.3, top+.02), (0, 90, 0)); [at(sphere(.075, brass()), (x+s*(w/2+.78), YB-.3, top+.02)) for s in (1, -1)]
def shade(loc, h, r0=.16, r1=.34, H_=.36, e=26, bulbh='#ffb061'):    # a cloth lampshade with a bulb behind it
    m = Mat(h, .8, .9, .35, (1, .55, .35), trans=.25).weave(50, .2); o = at(lathe([(r1, 0), (r1*.97, .02), (r0, H_), (r0*.96, H_)], m, 72, 0), loc); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .012; at(ring(r1, .012, m), loc); at(ring(r0, .012, m), (loc[0], loc[1], loc[2]+H_)); b = lampmat('#ffcf8a', 30); at(sphere(.055, b), (loc[0], loc[1], loc[2]+H_*.5)); return bulb((loc[0], loc[1], loc[2]+H_*.5), e, bulbh, .06)
def lamp(x, y, z, h='#e7a08c', base=None, e=26, s=1): at([lathe([(0, 0), (.16, 0), (.17, .03), (.07, .07), (.05, .14), (.11, .24), (.07, .34), (.03, .4), (.025, .5), (0, .5)], base or brass(), 64, 6)], (x, y, z), s=s); return shade((x, y, z+.42*s), h, .13*s, .29*s, .34*s, e)
def pendant(x, y, z, h, e=90, r=.55): at(cyl(.014, 3, ink()), (x, y, z+.3)); m = Mat(h, .35, coat=.4); o = at(lathe([(r, 0), (r*.98, .03), (r*.55, .2), (.12, .3), (.08, .4), (0, .42)], m, 96, 8), (x, y, z)); o.modifiers.new('s', 'SOLIDIFY').thickness = .02; at(sphere(.09, lampmat('#ffd497', 26)), (x, y, z+.08)); return bulb((x, y, z+.0), e, '#ffbb70', .12)
def sconce(x, z, h='#f0c9a0', e=16): at(box((.1, .16, .2), .03, brass()), (x, YB-.08, z-.1)); return shade((x, YB-.24, z), h, .09, .17, .22, e)
def candle(x, y, z, L=.5, r=.045, e=7, holder=True):
    w = M('wax', lambda: Mat('#f6e6c4', .4, 1, .3, (1, .55, .25), coat=.2).grain(9, .2, .03)); z0 = z
    if holder: at(lathe([(0, 0), (.15, 0), (.16, .025), (.05, .05), (.035, .1), (.07, .16), (.06, .2), (0, .2)], brass(), 48, 6), (x, y, z)); z0 = z+.18
    at(lathe([(0, 0), (r, 0), (r*1.03, L*.5), (r, L*.94), (r*.9, L), (r*.4, L*.97), (0, L*.96)], w, 40, 6), (x, y, z0)); [tube([(x+r*math.cos(a), y+r*math.sin(a), z0+L, .012), (x+r*1.12*math.cos(a), y+r*1.12*math.sin(a), z0+L*(1-d*.5), .014), (x+r*1.1*math.cos(a), y+r*1.1*math.sin(a), z0+L*(1-d), .022)], .015, w, 5) for a, d in ((-1.9, .5), (-.8, .28), (2.5, .4))]
    at(lathe([(0, 0), (.022, .03), (.026, .06), (.012, .12), (0, .17)], lampmat('#ffb84d', 40), 24, 6), (x, y, z0+L+.01)); return bulb((x, y-.01, z0+L+.1), e, '#ff9a3c', .03)
def rug(x, y, w, d, h, edge, rot=0, pat=None):
    m = Mat(h, .95, .2, .05, sheen=.12).weave(26, .7).grain(4, .5, .05); e = Mat(edge, .95, .2, .05, sheen=.1).weave(26, .7); g = [at(box((w, d, .035), .015, m), (0, 0, .018))]
    for s in (1, -1): g += [at(box((w-.3, .07, .04), .012, e), (0, s*(d/2-.17), .021)), at(box((.07, d-.3, .04), .012, e), (s*(w/2-.17), 0, .021)), at(box((w-.62, .03, .04), .01, e), (0, s*(d/2-.31), .0205)), at(box((.03, d-.62, .04), .01, e), (s*(w/2-.31), 0, .0205))]; g += [at(cyl(.009, .11, e, seg=6), (s*(w/2+.1)-.055*1, -d/2+d*(i+.5)/46, .012), (0, 90, J(9))) for i in range(46)]
    if pat:
        p = Mat(pat, .95, .2, .05, sheen=.1).weave(26, .7); n = max(1, round(w/1.5)); g += [at(box((.34*k, .34*k, .04), .01, p if j % 2 == 0 else m), (-w/2+w*(i+.5)/n, 0, .0205+.0006*j), (0, 0, 45)) for i in range(n) for j, k in enumerate((1.6, 1.25, .8))]
    return at(g, (x, y, 0), (0, 0, rot))

# ---- furniture ----
def table(x, y, w, d, h=.95, m=None, rot=0, drawer=0):
    m = m or walnut(); g = [at(box((w, d, .07), .025, m), (0, 0, h-.035)), at(box((w-.2, d-.2, .14), .01, m), (0, 0, h-.14))]+[at(lathe([(0, 0), (.035, 0), (.045, .05), (.032, .12), (.05, h*.5), (.06, h-.3), (.045, h-.24), (.07, h-.2), (.07, h-.08), (0, h-.08)], m, 32, 6), (sx*(w/2-.15), sy*(d/2-.15), 0)) for sx in (1, -1) for sy in (1, -1)]
    if drawer: g += [at(sphere(.03, brass()), (0, -d/2+.08, h-.14))]
    return at(g, (x, y, 0), (0, 0, rot))
def chair(x, y, rot, seat='#8f2620', m=None):
    m = m or dark(); g = [at(box((.52, .5, .05), .02, m), (0, 0, .5)), at(box((.47, .45, .1), .045, velvet(seat)), (0, 0, .555))]
    for sx in (1, -1): g += [tube([(sx*.21, -.2, 0, .022), (sx*.21, -.2, .5, .034)], .03, m), tube([(sx*.21, .27, 0, .024), (sx*.21, .21, .5, .032), (sx*.2, .25, .95, .028), (sx*.19, .31, 1.28, .024)], .03, m)]
    for z in (.78, .96, 1.16): g.append(tube([(-.2, .22+.05*(z-.6), z, .024), (0, .255+.05*(z-.6), z+.02, .034), (.2, .22+.05*(z-.6), z, .024)], .03, m))
    return at(g, (x, y, 0), (0, 0, rot))
def armchair(x, y, rot, h, s=1):
    v = velvet(h); g = [clay([((0, .0, .4), (.5, .48, .2)), ((0, .02, .33), (.56, .5, .2))], v, .035, 4), clay([((i*.17, .42, .5+.14*k), (.2, .17, .2)) for i in (-2, -1, 0, 1, 2) for k in range(6)], v, .035, 5)]
    for sx in (1, -1): g.append(clay(limb((sx*.58, -.42, .66), (sx*.58, .42, .7), .145, .15)+[((sx*.58, yy, zz), (.12, .16, .2)) for yy in (-.36, -.1, .2, .4) for zz in (.25, .45)], v, .035, 5)); g += [at(cyl(.045, .16, dark()), (sx*.46, yy, 0)) for yy in (-.36, .4)]
    g += [at(sphere((.022, .016, .022), v), (i*.2, .25, z)) for i in (-1.5, -.5, .5, 1.5) for z in (.85, 1.07)]; return at(g, (x, y, 0), (0, 0, rot), s)
DY = .1      # how far a door stands proud, so the wall rail stops at its frame
def door(x, h='#3b1d12', w=1.15, H_=2.55, frame=None, knob=1, y=None, panels=2, m=None):
    y = YB-DY if y is None else y; f = frame or white(); m = m or Mat(h, .35, coat=.4).wood('#1a0b05', .9, (7, 7, 1)); g = [at(box((w, .1, H_), .015, m), (0, -.03, H_/2))]
    for i in range(panels): zc = H_*(.27 if i == 0 else .71) if panels == 2 else H_/2; hh = H_*(.36 if i == 0 else .42); g += [at(box((w*.72, .03, hh), .02, m), (0, -.085, zc)), at(box((w*.58, .03, hh-.16), .025, m), (0, -.1, zc))]
    for s in (1, -1): g.append(at(box((.15, .2, H_+.14), .03, f), (s*(w/2+.075), -.03, (H_+.14)/2)))
    g += [at(box((w+.42, .24, .17), .04, f), (0, -.04, H_+.1)), at(sphere(.055, brass()), (knob*w*.4, -.17, H_*.42)), at(cyl(.06, .02, brass()), (knob*w*.4, -.08, H_*.42), (90, 0, 0))]; return at(g, (x, y, 0))
def book(x, y, z, w=.5, d=.36, t=.09, h='#8d1f1c', rot=0): c = Mat(h, .55, .2, .05).grain(60, .25, .01); return at([at(box((w, d, t), .012, c), (0, 0, t/2)), at(box((w-.02, d-.03, t-.03), .004, paperm()), (.012, -.018, t/2)), at(box((w*.6, .03, .002), 0, brass()), (0, d*.2, t))], (x, y, z), (0, 0, rot))
def books(x0, x1, y, z, hh=.42, m=None):
    x = x0; P = ['#7a1d1a', '#1f4a3c', '#22355a', '#a9772d', '#5a2a4a', '#d8cba8', '#3a2418', '#2e5a63', '#8a4a22']
    while x < x1-.09: t, h_ = rnd.uniform(.05, .11), hh*rnd.uniform(.72, .98); k = rnd.choice(P); c = M('bk'+k, lambda: Mat(k, .5, .15, .04, sheen=.2).grain(60, .2, .01)); g = [at(box((t-.004, .28+J(.02), h_), .012, c, 2), (0, 0, h_/2))]; g += [at(box((t, .285, .012), .003, brass(), 1), (0, -.004, h_*q)) for q in ((.2, .8) if rnd.random() < .5 else ())]; at(g, (x+t/2, y, z), (0, J(2) if rnd.random() < .85 else 9, 0)); x += t
def case_(x, w, h, shelves, y=None, m=None, d=.42): m = m or dark(); y = YB-d/2 if y is None else y; at([at(box((w, .03, h), 0, m), (0, d/2-.02, h/2))]+[at(box((.07, d, h), .015, m), (s*w/2, 0, h/2)) for s in (1, -1)]+[at(box((w, d, .06), .015, m), (0, 0, .1+(h-.14)*i/shelves)) for i in range(shelves+1)]+[at(box((w+.2, d+.1, .1), .03, m), (0, -.02, h))], (x, y, 0)); return [.13+(h-.14)*i/shelves for i in range(shelves)]
def sheet(x, y, z, w=.34, h=.44, rot=0, tilt=0, n=7, m=None, curl=.03, hue=None):   # a written page
    pm = m or paperm(); g = [grid(lambda u, v: ((u-.5)*w, (v-.5)*h, .004+curl*((2*u-1)**2*(2*v-1)**2)), 12, 12, pm, solid=.004)]; k = Mat(hue, .7) if hue else ink()
    for i in range(n): L = w*.74*(rnd.uniform(.55, 1) if i else .5); yy = h*(.36-.72*i/max(1, n-1)); g.append(at(box((L, .012, .003), 0, k), (-w*.37+L/2, yy, .01)))
    return at(g, (x, y, z), (tilt, 0, rot))
def openbook(x, y, z, s=1, rot=0, cover='#6b1f1a'):
    g = [at(box((.84, .56, .025), .01, Mat(cover, .5)), (0, 0, .012))]
    for sd in (1, -1):
        g.append(grid(lambda u, v, sd=sd: (sd*(.015+.385*u), (v-.5)*.52, .035+.055*math.sin(pi*min(1, u*1.15+.08))**.7), 24, 4, paperm(), solid=.02))
        for i in range(8): L = .29*(rnd.uniform(.6, 1)); g.append(at(box((L, .011, .002), 0, ink()), (sd*.21-(.145-L/2), .19-.05*i, .098), (0, sd*2.5, 0)))
    return at(g, (x, y, z), (0, 0, rot), s)
def picture(x, z, w, h, kind='hills', fr=None):
    fr = fr or brass(); y = YB-.06; g = [at(box((w, .03, h), 0, M('pic'+kind, {'hills': '#b7c4a5', 'dark': '#20150f', 'note': '#cda873', 'cream': '#e7dcc0'}[kind], .6)), (0, 0, 0))]
    for s in (1, -1): g += [at(box((.1, .09, h+.16), .03, fr), (s*(w/2+.03), -.02, 0)), at(box((w+.16, .09, .1), .03, fr), (0, -.02, s*(h/2+.03)))]
    if kind == 'hills':
        for i, c in enumerate(('#7f9a80', '#557a63', '#31553f')):
            p = [(-w/2, -h/2)]+[(-w/2+w*t/14, h*(.16-.16*i)+h*.17*math.sin(t*.7+i*2.1)*rnd.uniform(.6, 1)) for t in range(15)]+[(w/2, -h/2)]; g.append(at(mesh([(a, -.02-.008*i, b) for a, b in p], [list(range(len(p)))], M('hill'+c, c, .7), False), (0, 0, 0)))
        g.append(at(cyl(.07, .01, M('sunp', '#f0d9a0', .6)), (w*.24, -.018, h*.26), (90, 0, 0)))
    return at(g, (x, y, z))
def small(objs, k):     # skin glows by a fixed depth, so a little head needs a shallower one
    for m in {m for o in objs for m in o.data.materials if m}: next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Subsurface Scale'].default_value *= k
def bust(x, z, s, c, hair, coat):    # a sculpted likeness, pressed flat into its frame
    c = dict(blush='#b05a45', brow='#3a2a20', face={}) | c; h, on = who.head(c, ''); who.CASTON = on; before = h+hair(on); before.append(clay([((0, .2, -2.5), (1.35, .7, .75)), ((0, .15, -1.8), (.55, .5, .4))], velvet(coat), .06, 6)); bpy.context.view_layer.update(); L = []
    for o in before: L += o if isinstance(o, list) else [o]
    small(L, .12); light('SPOT', (x, YB-1.1, z+1.0), (x, YB, z), 26, .1, '#ffe0bd')   # its own picture light
    for m in {m for o in L for m in o.data.materials if m}: next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Subsurface Weight'].default_value = .08
    for o in L: o.matrix_world = Matrix.Translation((x, YB-.1, z+.08*s)) @ Matrix.Diagonal((.2*s, .07*s, .2*s, 1)) @ o.matrix_world
def plate(x, y, z, food=True):
    g = [lathe([(0, .012), (.15, .012), (.2, .03), (.235, .04), (.235, .05), (.19, .035), (.15, .022), (0, .02)], china(), 72, 6), at(ring(.222, .005, brass()), (0, 0, .048))]
    if food: r = M('rice', lambda: Mat('#f5ecd6', .6, .8, .1).grain(70, 1, .03)); g += [clay([((.03, .02, .04), (.085, .075, .04)), ((-.01, .05, .035), (.06, .05, .03))], r, .012, 2), clay([((-.08, -.05, .035), (.05, .07, .025), (0, 0, 40))], M('curry', '#b8561d', .25, .6, .08, coat=.6), .01, 3), at(sphere((.035, .02, .018), M('leafg', '#3f7a2c', .5, .6, .1)), (.07, -.09, .035), (0, 0, 30))]
    g += [at(box((.02, .2, .006), .002, M('silver', '#cfd0d2', .2, metal=1)), (.29, 0, .004)), at(sphere((.025, .04, .01), M('silver', '#cfd0d2', .2, metal=1)), (.29, .11, .008))]; return at(g, (x, y, z))
def wineglass(x, y, z, fill=True, s=1):
    g = [lathe([(0, 0), (.065, 0), (.06, .008), (.01, .02), (.009, .13), (.04, .17), (.062, .23), (.055, .31), (.05, .31), (.056, .23), (.03, .18), (0, .172)], glass(), 48, 6)]
    if fill: g.append(lathe([(0, .175), (.03, .183), (.052, .225), (0, .226)], M('wine', '#5a0714', .05, .4, .08), 40, 5))
    return at(g, (x, y, z), s=s)
def cup(x, y, z, blue=False, saucer=True): g = [lathe([(0, .01), (.05, .0), (.06, .02), (.09, .09), (.095, .13), (.088, .13), (.08, .08), (.05, .035), (0, .03)], china(), 48, 6), tube([(.09, 0, .11), (.14, 0, .1), (.13, 0, .05), (.075, 0, .04)], .012, china())]; saucer and g.append(lathe([(0, .0), (.09, .0), (.14, .02), (.14, .028), (.08, .012), (0, .01)], china(), 48, 5)); blue and g.append(at(cyl(.08, .004, M('blue', '#1480ff', .1, .6, .1, emit=.35)), (0, 0, .098))); return at(g, (x, y, z), (0, 0, rnd.uniform(0, 360)))
def phone(x, y, z, rot=0, scr='#9fd0ff'): g = [box((.19, .38, .025), .012, M('black', '#101114', .2, coat=.8)), at(box((.17, .34, .004), .002, Mat(scr, .3, emit=1.3)), (0, 0, .013))]; return at(g, (x, y, z+.013), (0, 0, rot))
def suitcase(x, y, rot, h, s=1, label=True):
    c = Mat(h, .5, .2, .05, coat=.15).grain(34, .5, .015); g = [at(box((.95, .36, .66), .07, c, 6), (0, 0, .36)), at(tube([(-.15, 0, 0), (-.13, 0, .1), (.13, 0, .1), (.15, 0, 0)], .028, M('lea', '#3a1c10', .5)), (0, 0, .7))]; g += [at(box((.96, .37, .018), .004, M('lea', '#3a1c10', .5)), (0, 0, .5))]+[at(box((.1, .03, .12), .015, brass()), (sx*.28, -.18, .5)) for sx in (1, -1)]+[at(box((.14, .1, .14), .045, brass()), (sx*.43, -.15, zz)) for sx in (1, -1) for zz in (.09, .63)]
    label and g.append(at(sheet(0, 0, 0, .26, .17, n=3, curl=0), (.05, -.19, .26), (90, 0, 0))); return at(g, (x, y, 0), (0, 0, rot), s)
def blanket(w, d, z, h, folds=.03): v = M('bl'+h, lambda: Mat(h, .9, .35, .12, (1, .5, .4), sheen=.9).knit(14, .5).grain(3, .5, .06)); return grid(lambda a, b: ((a-.5)*w, (b-.5)*d, z+folds*math.sin(a*9+b*5)*math.sin(b*7-a*3)-.32*max(0, abs(a-.5)*2-.86)*7*.4-.3*max(0, (.07-b))*8*.4), 90, 90, v, solid=.05)
def pillow(x, y, z, w=.7, d=.45, rot=0, m=None, t=.13): return at(grid(lambda u, v: (lambda a, b: (w/2*math.copysign(abs(a)**.9, a)*(1+.06*b*b*abs(a)), d/2*math.copysign(abs(b)**.9, b)*(1+.06*a*a*abs(b)), t*(1-a**4)**.5*(1-b**4)**.5+.01*math.sin(a*9)*math.sin(b*7)))(2*u-1, 2*v-1), 50, 50, m or linen(), solid=.02), (x, y, z), (0, 0, rot)), at(grid(lambda u, v: (lambda a, b: (w/2*math.copysign(abs(a)**.9, a)*(1+.06*b*b*abs(a)), d/2*math.copysign(abs(b)**.9, b)*(1+.06*a*a*abs(b)), -t*.5*(1-a**4)**.5*(1-b**4)**.5))(2*u-1, 2*v-1), 30, 30, m or linen()), (x, y, z), (0, 0, rot))
def towels(x, y, z, n, w=.56, d=.34, cols=('#efe7d8', '#e3d8c4', '#dfe4e4')):
    for i in range(n): k = rnd.choice(cols); m = M('tw'+k, lambda: Mat(k, .95, .6, .1, (1, .75, .6), sheen=.8).grain(90, .8, .015)); at([at(box((w+J(.03), d, .085), .04, m, 5), (0, 0, .043)), at(box((w*.98, d*.96, .05), .024, m, 4), (.004, -.012, .043))], (x+J(.012), y+J(.01), z+i*.088), (0, 0, J(2)))
def leafmesh(L=.3, w=.07, h='#2f6b2a', fold=.35, sss=.9):
    m = Mat(h, .42, sss, .12, (.5, 1, .25), coat=.25); m.mixto('#5f9c3a', m.ramp(m.noise(4), .45, .7)); o = grid(lambda u, v: (lambda a: (a*w*math.sin(pi*min(1, v*1.02))**.75, v*L, fold*abs(a)*w+.16*L*math.sin(v*2.2)))(2*u-1), 7, 9, m); me = o.data; bpy.data.objects.remove(o); return me
def inst(me, loc, rot, s=1): o = bpy.data.objects.new('i', me); C.objects.link(o); o.matrix_world = Matrix.LocRotScale(Vector(loc), rot if not isinstance(rot, tuple) else Euler([math.radians(a) for a in rot]), Vector((s,)*3)); return o
def bush(x, y, r, n, leaves, berry=None, z=0, flat=.85):
    c = Vector((x, y, z+r*flat*.75)); at(sphere((r*.7, r*.7, r*.62*flat), M('core', '#06140a', 1)), c)
    for i in range(int(n*1.9)):
        a, e = rnd.uniform(0, 2*pi), math.asin(rnd.uniform(-.45, 1)); d = Vector((math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e)))
        if d.y > .35: continue
        q = (d+Vector((J(.5), J(.5), -.15+J(.4)))).to_track_quat('Y', 'Z'); inst(rnd.choice(leaves), c+Vector((d.x*r, d.y*r, d.z*r*flat))*rnd.uniform(.7, 1.02), q, rnd.uniform(.7, 1.25))
        if berry and rnd.random() < .038: [inst(berry, c+Vector((d.x*r, d.y*r, d.z*r*flat))*1.04+Vector((J(.05), J(.05), J(.05))), (0, 0, 0), rnd.uniform(.8, 1.2)) for _ in range(rnd.randint(2, 4))]
def rocks(pts, m, seed=0):
    for (x, y, z, r) in pts: clay([((x, y, z), (r, r*.8, r*.6), (J(20), J(20), J(90))), ((x+r*.4, y-r*.2, z), (r*.6, r*.6, r*.45))], m, r*.12, 2)

# ---- twelve rooms ----
def toast_dining():
    shell('#1f4a3a', pattern='#2f6450'); rug(-.1, -.6, 7.6, 4.2, '#7c1f1c', '#d1a85a', 0, '#3b1210'); window(-3.3, cur='#a32a20'); picture(1.15, 2.6, 1.35, .95); picture(2.9, 2.75, .7, .95, 'dark'); bust(2.9, 2.78, 1, dict(skin='#a9683f', brow='#d9d4ca', browt=.05, face=dict(lid=26, nose=1.15, jaw=1.05, smile=.04)), lambda on: who.sides(who.hairm('#d8d2c8'), 16, -26, 30)+who.tache(who.hairm('#d8d2c8'), on), '#7a1f1d')
    cl = M('cloth', lambda: Mat('#f0e8d8', .85, .6, .15, (1, .75, .6), sheen=.5).weave(60, .2).grain(3, .5, .05)); w, d, z = 6.0, 1.9, .98; table(0, 0, w-.2, d-.2, .95)
    def q(u, v):    # a cloth that hangs over the edge in folds
        a, b = (u-.5)*(w+1.1), (v-.5)*(d+1.0); ox, oy = max(0, abs(a)-w/2), max(0, abs(b)-d/2); o = max(ox, oy); f = .05*math.sin((a if oy > ox else b)*9)*min(1, o*3.5); return (math.copysign(min(abs(a), w/2+.05+(f if ox else 0)), a), math.copysign(min(abs(b), d/2+.05+(f if oy else 0)), b), z-o*.98+.004*math.sin(a*3)*math.sin(b*5))
    grid(q, 200, 90, cl); z += .01
    for x, y, r in ((-2.0, 1.25, 180), (-.6, 1.25, 180), (.9, 1.25, 180)): chair(x, y+.15, r+180)
    for x in (-1.5, 1.1): chair(x, -1.5, 180)
    chair(3.55, .05, 270, '#c08a24'); chair(-3.55, .1, 90)
    for x, y in ((-2.0, .6), (-.6, .62), (.9, .6), (-1.5, -.6), (1.1, -.62), (-2.6, 0)): plate(x, y, z); wineglass(x+.32, y+(.16 if y < .1 else -.16), z, rnd.random() < .7)
    plate(2.55, .0, z, False); mark('plate', 2.55, 0, 1.03); tm = Mat('#dff0f2', .03, coat=1); tm.b.inputs['Alpha'].default_value = .2; tg = at([lathe([(0, .012), (.088, .012), (.096, .05), (.1, .0), (0, .0)], glass(), 48, 0), lathe([(.1, 0), (.12, .34)], tm, 64, 0), lathe([(.092, .05), (.114, .34)], tm, 64, 0), at(ring(.117, .011, M('silver', '#cfd0d2', .2, metal=1)), (0, 0, .34))], (2.02, .28, z), s=1.25); mark('glass', 2.02, .28, 1.25)
    b = Mat('#16351f', .08, .3, .1, (.3, 1, .4), coat=1); at([lathe([(0, 0), (.13, 0), (.14, .03), (.14, .42), (.11, .52), (.048, .62), (.045, .78), (.055, .79), (.055, .83), (0, .83)], b, 64, 8), at(cyl(.143, .22, paperm(), 0), (0, 0, .12)), at(cyl(.05, .15, Mat('#7a1519', .35, coat=.4)), (0, 0, .7))], (.35, .1, z)); mark('bottle', .35, .1, 1.45)
    candle(-1.25, .1, z, .42); candle(1.5, .12, z, .36); phone(.55, -.45, z, 20); mark('photo', .55, -.45, 1.02); sheet(-.95, -.28, z+.004, .34, .44, 12); mark('invite', -.95, -.28, 1.02); mark('seats', 3.5, -.05, .95)
    at(box((1.9, .6, .95), .03, walnut()), (3.9, YB-.34, .48)); [at(box((.85, .03, .7), .02, walnut()), (3.45+.92*i, YB-.65, .48)) for i in (0, 1)]; lamp(4.35, YB-.35, .95, '#e9a58e', e=30); at(lathe([(0, 0), (.1, 0), (.17, .15), (.13, .32), (.07, .38), (.09, .42), (0, .4)], Mat('#3a7f9c', .15, .5, .1, coat=1), 64, 8), (3.3, YB-.35, .95)); lf = leafmesh(.5, .06); [inst(lf, (3.3, YB-.35, 1.33), (55+J(25), 0, rnd.uniform(0, 360)), .8+J(.2)) for _ in range(16)]
    pendant(-.55, .1, 3.0, '#1d6a5c', 70); cam((0, -7.4, 3.75), (0, .35, 1.35), 33)
def toast_hall():
    shell('#a9701c', pattern='#c48a34'); rug(-.1, -1.2, 6.4, 1.5, '#1f4a3c', '#d1b06a', 0, '#122c24'); window(-4.4, w=.9, cur='#274a5c'); door(-1.9, '#3a1d12', knob=1)
    gm = Mat('#24553f', .35, coat=.5).wood('#163c2b', .9, (7, 7, 1)); door(3.0, frame=white(), m=gm, knob=-1); at([at(box((.55, .05, .05), .02, iron()), (0, 0, 0)), at(box((.1, .09, .16), .02, iron()), (.2, 0, 0))], (2.72, YB-.14-DY, 1.65)); picture(.5, 2.75, 1.25, .85)
    d = dark(); cx = -3.35; at([at(box((.72, .44, .5), .03, d), (0, 0, .25)), at(box((.52, .34, 1.35), .03, d), (0, 0, 1.15)), at(box((.72, .44, .78), .03, d), (0, 0, 2.15)), at(lathe([(0, .22), (.1, .2), (.4, .05), (.44, 0), (0, 0)], d, 64, 6), (0, 0, 2.54), (0, 0, 0), (1, .55, 1)), at(cyl(.27, .04, china()), (0, -.2, 2.16), (90, 0, 0)), at(ring(.28, .028, brass()), (0, -.24, 2.16), (90, 0, 0)), *[at(box((w_, .02, L_), .004, ink()), (L_*.45*math.sin(math.radians(a_)), -.255-.006*(L_ > .2), 2.16+L_*.45*math.cos(math.radians(a_))), (0, a_, 0)) for w_, L_, a_ in ((.022, .15, 340), (.015, .235, 120))], at(box((.3, .02, .95), .01, glass()), (0, -.17, 1.15)), at(cyl(.014, .7, brass()), (0, -.14, .9)), at(sphere((.1, .03, .1), brass()), (0, -.15, .85))]+[at(box((.02, .02, .05), 0, ink()), (.22*math.sin(a*pi/6), -.245, 2.16+.22*math.cos(a*pi/6)), (0, a*30, 0)) for a in range(12)], (cx, YB-.3, 0)); mark('clock', cx, YB-.5, 2.16)
    table(.55, YB-.45, 1.5, .62, .95); bk = M('bake', '#15130f', .16, coat=1); at([clay([((0, 0, .1), (.2, .17, .1)), ((0, .03, .17), (.12, .1, .09))], bk, .016, 4), at(cyl(.1, .02, brass()), (0, -.12, .17), (60, 0, 0)), tube([(-.24, .02, .29, .05), (-.15, .02, .33, .03), (0, .02, .345, .028), (.15, .02, .33, .03), (.24, .02, .29, .05)], .03, bk)], (.3, YB-.45, .95)); sheet(.95, YB-.55, .955, .3, .4, -14); mark('phonebill', .95, YB-.55, .97)
    at([at(cyl(.42, .05, walnut()), (0, 0, .9)), at(lathe([(0, 0), (.3, 0), (.26, .05), (.06, .12), (.05, .5), (.08, .8), (.2, .9), (0, .9)], walnut(), 48, 6), (0, 0, 0)), at(ring(.1, .006, M('wet', '#2a1408', .05, coat=1)), (0, 0, .952))], (1.85, 1.35, 0)); mark('halltable', 1.85, 1.3, .97)
    fur = Mat('#5b3219', .9, .3, .1, sheen=.6).grain(38, 1, .05).grain(9, .5, .06); rug(3.05, .35, 1.9, 1.15, '#8c2b25', '#c99a4e', 4); dg = clay([((0, 0, .26), (.55, .34, .27)), ((.42, .03, .25), (.34, .34, .25)), ((-.55, -.08, .3), (.24, .21, .2)), ((-.72, -.16, .24), (.16, .11, .1)), ((-.34, -.3, .1), (.26, .08, .07)), ((.5, -.3, .12), (.22, .12, .1)), ((.72, -.12, .1), (.1, .3, .06), (0, 0, 50))], fur, .028, 5); ears = [clay([((-.5+.05*s, -.08+.17*s, .36), (.09, .05, .15), (20*s, 30, 0))], Mat('#3a1d0f', .9, sheen=.5).grain(38, 1, .05), .02, 3) for s in (1, -1)]; at([dg, *ears, at(sphere((.04, .035, .03), M('black', '#101114', .2, coat=.8)), (-.87, -.19, .27)), tube([(-.62, -.285, .35), (-.57, -.3, .335), (-.52, -.29, .35)], .009, ink())], (3.1, .4, .04), s=1.15); mark('dogbed', 2.9, .2, .5); [at(sphere((.03, .025, .012), M('biscuit', '#c98a3e', .8)), (2.25+J(.16), -.18+J(.1), .05)) for _ in range(7)]
    pendant(-.9, .2, 3.05, '#7d2431', 85); cam((0, -7.2, 3.3), (-.05, .6, 1.5), 33)
def toast_study():
    shell('#4a2026', pattern='#5c2b31', rail=1.05, pan='#4a2716'); rug(.3, -.9, 5.2, 2.6, '#22493f', '#d1a85a', 0, '#142e27'); window(3.35, cur='#2f5c43', w=1.1)
    z = case_(-3.1, 2.3, 3.5, 5); [books(-4.2, -2.0, YB-.22, q, .55) for q in z]; picture(1.2, 2.75, .95, .85, 'note', oak()); at(sheet(0, 0, 0, .42, .56, n=8, curl=.0), (1.2, YB-.1, 2.72), (90, 0, 2)); [at(sphere(.022, brass()), (1.2+s*.17, YB-.13, 2.95)) for s in (1, -1)]; mark('routine', 1.2, YB-.1, 2.72); armchair(-4.3, .3, 60, '#7a2420', 1.15)
    table(.5, .1, 3.3, 1.35, .98, walnut(), 0, 1); openbook(.45, -.12, .985, 1, 4); mark('book', .45, -.12, 1.05); chair(.9, 1.15, 0, '#6b2a22')
    st = M('steel', '#b9bec4', .18, metal=1); at([lathe([(0, 0), (.1, 0), (.11, .02), (.11, .42), (.07, .5), (.07, .52), (0, .52)], st, 48, 6), at(cyl(.085, .13, M('black', '#101114', .2, coat=.8)), (0, 0, .51))], (-.55, .25, .98)); mark('flask', -.55, .2, 1.35)
    br = Mat('#8a4512', .1, .6, .15, (1, .4, .1), coat=.8); at([lathe([(0, 0), (.1, 0), (.105, .02), (.105, .24), (.07, .29), (.07, .31), (0, .31)], br, 48, 6), at(cyl(.082, .08, white()), (0, 0, .3)), at(cyl(.107, .14, paperm(), 0), (0, 0, .06))], (-.85, -.2, .98)); [at(sphere((.026, .026, .012), china()), (-.62+J(.14), -.42+J(.07), .992)) for _ in range(9)]; mark('pills', -.82, -.25, 1.1)
    sheet(1.55, -.3, .985, .36, .46, -12); mark('bank', 1.55, -.3, 1.0); at(tube([(0, 0, 0, .012), (.1, .3, .02, .012)], .012, brass()), (1.25, -.45, 1.0)); lamp(1.65, .32, .98, '#3f9c78', e=34, s=1.05)
    g = Mat('#1e4a38', .35, .2, .05, coat=.4).grain(6, .15, .03); at([at(box((1.05, .9, 1.35), .06, g, 6), (0, 0, .75)), at(box((.82, .08, 1.1), .03, g), (0, -.46, .75)), at(ring(.14, .022, brass()), (-.05, -.56, .8), (90, 0, 0)), at(cyl(.05, .08, brass()), (-.05, -.5, .8), (90, 0, 0)), at(cyl(.1, .05, brass()), (.2, -.49, 1.0), (90, 0, 0)), at(box((.1, .06, .25), .02, brass()), (.43, -.48, 1.05)), at(box((.1, .06, .25), .02, brass()), (.43, -.48, .45))]+[at(tube([(-.05, -.56, .8), (-.05+.19*math.cos(a), -.57, .8+.19*math.sin(a))], .016, brass(), 2), (0, 0, 0)) for a in (0, 2.1, 4.2)], (4.15, 1.75, 0)); mark('safe', 4.1, 1.3, .95); [at(sheet(0, 0, 0, .5, .38, n=0), (4.1+J(.04), 1.75+J(.04), 1.44+.02*i), (0, 0, J(14))) for i in range(6)]
    pendant(-.45, .5, 3.1, '#2f6a50', 60); cam((0, -7.2, 3.5), (0, .4, 1.5), 33)
def toast_path():
    world('#10263e', .7); backdrop('#0d1f33', '#2c4a66'); gd = Mat('#1c2a17', .95, sheen=.3).grain(3, .8, .2).grain(24, 1, .05); gd.mixto('#33240f', gd.ramp(gd.noise(1.1), .5, .7)); grid(lambda u, v: ((u-.5)*24, -7+v*20, .12*math.sin(u*17)*math.sin(v*11)+.9*max(0, v-.45)**1.3*2.2), 120, 90, gd)
    lv = [leafmesh(.25, .075, h) for h in ('#2a7034', '#3a8a3a', '#1f5c2e')]; be = sphere(.045, Mat('#c41e1c', .2, .7, .1, coat=.7), 16); bm_ = be.data; bpy.data.objects.remove(be)
    for x, y, r, n in ((-4.2, -1.7, 1.25, 620), (-2.55, -2.3, .85, 420), (-1.35, .2, .6, 300), (2.15, -.3, .85, 420), (4.5, -2.4, 1.15, 520), (5.2, .4, 1.2, 420), (-5.4, .6, 1.1, 300), (1.2, 2.3, .8, 480), (-.9, 2.6, .8, 480), (3.0, 3.0, 1.1, 620), (.2, 4.6, 1.3, 700), (-2.6, 4.9, 1.3, 500), (5.4, 4.2, 1.5, 800)): bush(x, y, r, n, lv, bm_)
    # the pulping shed
    wd = [Mat(h, .85).wood('#2a180c', 1.2, (6, 6, 1), .5) for h in ('#6b4526', '#5a381e', '#7a5230')]; sx, sy = -2.9, 2.0
    for i in range(16): at(box((.19, .06, 2.3+J(.03)), .012, rnd.choice(wd)), (sx-1.5+.2*i, sy, 1.15), (0, J(.5), 0))
    [at(box((.06, 2.2, 2.3), .01, wd[1]), (sx+s*1.6, sy+1.1, 1.15)) for s in (1, -1)]; tin_ = Mat('#8a4534', .45, metal=.35).grain(5, .4, .03); tin_.mixto('#5a2a1a', tin_.ramp(tin_.noise(3), .5, .65)); at(grid(lambda u, v: ((u-.5)*3.9, -.75+v*2.9, .05*abs(math.sin(u*40))+.45*v), 160, 6, tin_, solid=.03), (sx, sy-.1, 2.3))
    at(box((.85, .05, 1.75), .01, M('hole', '#050403', 1)), (sx-.85, sy-.03, .9)); at(sphere(.085, lampmat('#ffd08a', 40)), (sx-.35, sy-.3, 2.1)); at(cyl(.12, .07, iron()), (sx-.35, sy-.3, 2.17)); bulb((sx-.35, sy-.42, 2.05), 110, '#ffab55', .08)
    at(box((.62, .04, .8), .02, oak()), (sx+.35, sy-.06, 1.35)); at(sheet(0, 0, 0, .46, .62, n=8, curl=0), (sx+.35, sy-.1, 1.35), (90, 0, 1)); mark('genlog', sx+.35, sy-.1, 1.4)
    y_ = Mat('#e9b315', .35, .7, .18, (1, .7, .15), coat=.5).grain(4, .5, .07); rc = at([clay([((0, 0, 1.0), (.27, .15, .5)), ((0, 0, .6), (.33, .17, .35)), ((0, 0, .45), (.35, .17, .28)), ((0, .0, 1.25), (.24, .14, .25)), ((0, .02, 1.45), (.16, .13, .16))]+[q for s in (1, -1) for q in limb((s*.24, 0, 1.25), (s*.36, -.02, .62), .1, .09, 9)], y_, .03, 14), at(cyl(.03, .1, iron()), (0, .1, 1.6), (90, 0, 0))], (sx+1.15, sy-.2, .12)); mark('slips', sx+1.15, sy-.35, 1.05)
    gr = Mat('#6d6f6a', .9).grain(7, .7, .08); at(box((.34, .34, 1.75), .06, gr), (.25, 3.0, .9)); at(box((1.0, .07, .5), .03, M('cast', '#2e4540', .4, metal=.6)), (.25, 2.78, 1.35)); [at(box((.7-.12*(i % 2), .02, .035), .005, brass()), (.25, 2.74, 1.49-.1*i)) for i in range(4)]; mark('plaque', .25, 2.75, 1.35); rocks([(.9+.62*i, 3.2+.05*i, .45+J(.05), .34) for i in range(5)], gr)
    wt = Mat('#1b3550', .04, coat=1); at(box((6, 1.2, .04), 0, wt), (4.0, 4.3, .55))
    # the white van
    vn = Mat('#e8e6df', .2, .15, .04, coat=1); vx, vy = 3.75, 1.6; at([at(box((2.5, 1.15, .75), .2, vn, 8), (0, 0, .75)), at(box((1.75, 1.05, .7), .2, vn, 8), (.28, 0, 1.3)), at(box((1.35, .04, .38), .05, M('dglass', '#0d151c', .05, coat=1)), (.3, -.52, 1.36)), at(box((.05, .8, .4), .05, M('dglass', '#0d151c', .05, coat=1)), (-.6, 0, 1.34)), at(box((2.56, 1.2, .1), .04, iron()), (0, 0, .5)), at(sphere((.05, .11, .11), lampmat('#ffeec9', 1)), (-1.24, -.36, .82))]+[at([cyl(.3, .2, M('tyre', '#121212', .8)), at(cyl(.17, .21, M('silver', '#cfd0d2', .2, metal=1)), (0, 0, 0))], (q, -.48, .32), (90, 0, 0)) for q in (-.8, .85)], (vx, vy, .15), (0, 0, -9))
    for i in range(4): at(box((1.9, .05, .09), .02, white()), (4.25, -.35, .35+.2*i)); [at(box((.1, .09, 1.15), .03, white()), (4.25+s*.95, -.35, .6)) for s in (1, -1)]; at(box((2.0, .04, .08), .02, white()), (4.25, -.4, .65), (0, 21, 0))
    st_ = Mat('#4a3a2a', .85).grain(8, .7, .06); [at(box((1.35+J(.1), .4, .14), .05, st_), (-.15+.5*math.sin(i*.55)*.6, -3.3+.62*i, .1+.035*i), (0, J(2), J(7))) for i in range(9)]
    dl = [leafmesh(.24, .06, h, .2, .5) for h in ('#5a3a18', '#7a4a1e', '#3d5a22')]; [inst(rnd.choice(dl), (-.1+J(.75), -1.9+J(.75), .24+rnd.random()*.05), (J(25), J(25), rnd.uniform(0, 360)), rnd.uniform(.7, 1.2)) for _ in range(90)]; pb = clay([((0, 0, 0), (.07, .05, .035)), ((.03, .01, .005), (.045, .04, .03))], Mat('#77756c', .8).grain(20, .5, .02), .012, 3); pm_ = pb.data; bpy.data.objects.remove(pb); [inst(pm_, (px, py, .02+.12*math.sin((px/24+.5)*17)*math.sin((py+7)/20*11)), (J(20), J(20), J(180)), rnd.uniform(.4, 1.5)) for px, py in [(J(5), -2.2+J(3.2)) for _ in range(170)]]; [inst(rnd.choice(dl), (px, py, .05+.12*math.sin((px/24+.5)*17)*math.sin((py+7)/20*11)), (J(25), J(25), J(180)), rnd.uniform(.5, .9)) for px, py in [(J(5), -2+J(3)) for _ in range(130)]]; lc = Mat('#3a1410', .1, .5, .05, coat=1); [tube([(px, py, .24, .016), (px+J(.03), py+J(.03), .3, .013), (px+J(.07), py+J(.05), .38, .006)], .01, lc, 5) for px, py in [(-.1+J(.7), -1.9+J(.6)) for _ in range(26)]]; mark('leaves', -.1, -1.9, .28)
    lg = Mat('#5a3a20', .9).grain(9, 1, .06); at([cyl(.42, .42, lg), at(cyl(.38, .43, oak()), (0, 0, 0))], (2.75, -2.15, .05)); book(2.75, -2.15, .49, .5, .36, .07, '#2767b5', 12); at(cyl(.018, .34, M('pencil', '#e0a51c', .4)), (2.98, -2.3, .58), (0, 88, 50)); mark('gatebook', 2.75, -2.15, .6)
    for x, y, h in ((4.6, 5.0, 4.6), (-5.2, 4.4, 4.9), (1.9, 7.5, 5)):
        tube([(x, y, 0, .22), (x+.1, y, h*.5, .17), (x+J(.3), y, h, .1)], .2, lg); [bush(x+J(1.5), y+J(.6), 1.0+J(.2), 330, [leafmesh(.5, .15, '#1c4a26')], None, h-1.1+J(.6)) for _ in range(5)]
    light('AREA', (5, 9, 8), (0, 1, .5), 5200, 4, '#8fb6ea'); light('AREA', (-5, -7, 7), (0, 0, .5), 620, 5, '#86aee0'); light('AREA', (6.5, -2, 2.5), (3.6, 1, .9), 90, 1.5, '#ffd9a0'); STORM.append(light('SUN', (2, 6, 9), (0, 0, 0), 7, 4, '#cfe0ff')); cam((0, -8.3, 3.7), (0, .7, 1.15), 31)
def nine_lobby():
    shell('#22314f', pattern='#2f416a', rail=1.1, pan='#3a2014'); rug(-.6, -1.6, 5.0, 2.0, '#8c1f1c', '#d1a85a', 0, '#4a100f'); window(-4.65, w=.75, cur=None)
    picture(-3.1, 2.55, .95, 1.35, 'dark'); bust(-3.1, 2.62, 1.4, dict(skin='#efc3a2', blush='#d07a62', brow='#9a6a40', browt=.022, lips='#b04a4c', lash=1, iris='#3d5a78', face=dict(jaw=.88, chin=.85, lid=30, eye=1.08, browh=.56, frown=-.03, smile=.06)), lambda on: who.bob(who.hairm('#a87a48', '#c99a62'), -.75, False, 30, .1, .16)+who.swept(who.hairm('#a87a48', '#c99a62'), .2, 34, drop=6), '#6a5a9a'); mark('ledger09', -3.1, YB-.1, 2.55); picture(-1.25, 2.55, .85, .95, 'note', dark())
    for i in range(6): kx, kz = -1.5+.25*(i % 3), 2.75-.4*(i//3); at(sphere(.022, brass()), (kx, YB-.12, kz)); at(ring(.045, .01, brass()), (kx, YB-.14, kz-.06), (90, 0, 0)); at(box((.018, .012, .15), .004, brass()), (kx, YB-.14, kz-.18)); i == 4 and mark('keybook', -1.25, YB-.14, 2.55)
    at(box((3.3, .12, 1.45), .04, dark()), (1.55, YB-.07, 2.65)); nine = None
    for i in range(12):
        bx, bz = .25+.52*(i % 6), 3.05-.68*(i//6); b = [tube([(0, 0, .22), (.07, 0, .27), (.12, 0, .2), (.06, 0, .15)], .011, iron()), lathe([(0, .15), (.05, .14), (.075, .05), (.115, -.05), (.12, -.07), (.1, -.07), (0, .1)], brass(), 48, 6), at(sphere(.025, iron()), (0, 0, -.08)), at(cyl(.045, .01, china()), (0, .03, -.19), (90, 0, 0))]; at(b, (bx, YB-.24, bz), (0, 16 if i == 8 else 0, 0))
    c = walnut(); at([at(box((5.2, .95, 1.18), .03, c), (0, 0, .59)), at(box((5.5, 1.2, .09), .035, M('top', lambda: Mat('#8a4a24', .2, coat=.9).wood('#4a200e', 1.2))), (0, -.02, 1.22))]+[at(box((1.1, .05, .8), .03, c), (-1.92+1.28*i, -.49, .6)) for i in range(4)]+[at(box((.85, .05, .56), .03, c), (-1.92+1.28*i, -.52, .6)) for i in range(4)], (1.3, 1.3, 0)); T_ = 1.27
    openbook(-.35, 1.1, T_, .95, 3, '#3a2a4a'); mark('belllog', -.35, 1.1, 1.36); mark('book', -.35, 1.1, 1.36); at([cyl(.12, .03, brass()), at(lathe([(0, .09), (.06, .08), (.09, .02), (.1, 0), (0, 0)], brass(), 48, 6), (0, 0, .03)), at(sphere(.018, iron()), (0, 0, .13))], (-.95, 1.25, T_)); book(.75, 1.05, T_, .52, .38, .03, '#c79a54', -8); at(sheet(0, 0, 0, .4, .3, n=5), (.76, 1.05, T_+.035), (0, 0, -8)); mark('deaths', .75, 1.05, 1.32); sheet(1.95, 1.0, T_+.005, .3, .4, 10, n=5, m=Mat('#d9728c', .6, .5, .08), hue='#5a1226'); mark('legend', 1.95, 1.0, 1.32); [book(3.05+J(.03), 1.2, T_+.11*i, .6, .44, .1, h, J(8)) for i, h in enumerate(('#244a3c', '#7a1d1a', '#22355a'))]; mark('ledgers', 3.05, 1.05, 1.5); lamp(3.7, 1.35, T_, '#e8a48c', e=40, s=1.1)
    armchair(-3.7, .7, 28, '#6e2230', 1.12); table(-2.45, -.35, .75, .6, .62, oak()); cup(-2.45, -.4, .62); mark('cup', -2.45, -.45, .75); mark('chair', -3.65, .5, .78); pendant(-4.05, .2, 3.15, '#8fb4c4', 60); cam((0, -7.2, 3.35), (-.1, .5, 1.5), 33)
def snowmat(): return Mat('#eef3fb', .55, 1, .35, (.55, .75, 1), coat=.1, sheen=.2).grain(1.6, .5, .15).grain(60, .6, .012)
def nine_room9():
    shell('#2c3b5c', pattern='#394b72', pan='#d9d6cd'); rug(.5, -1.4, 3.6, 1.9, '#274a86', '#d4c08c', 0, '#16305c'); door(-3.05, '#33190f', knob=-1); at([at(box((.5, .07, .09), .02, iron()), (0, 0, 0)), at(cyl(.03, .7, iron()), (-.35, -.05, 0), (0, 90, 0)), at(sphere(.05, iron()), (.05, -.1, .03))], (-2.9, YB-.14-DY, 1.55)); mark('door', -2.9, YB-.25, 1.55); at(cyl(.07, 1.1, velvet('#8a2a24')), (-3.6, YB-.22, .08), (0, 90, 0))
    window(1.55, w=1.2, cur='#8ba3bf', glow='#25486f'); mark('window', 1.55, YB-.1, 2.45); tp = Mat('#cbb78d', .55, .5, .06, coat=.2).grain(14, .3, .01); [at(box((.085, .012, 1.83), .004, tp), (1.55+q*.585, YB-.195, 2.45), (0, q*.7, 0)) for q in (1, -1)]; [at(box((1.3, .012, .085), .004, tp), (1.55, YB-.198, 2.45+q*.84), (0, q*.9, 0)) for q in (1, -1)]; sn = snowmat(); at(clay([((.25*i, 0, 0), (.22, .05, .07+.03*math.sin(i*2))) for i in range(-2, 3)], sn, .03, 4), (1.55, YB-.08, 1.66))
    at([at(box((1.15, .65, 2.15), .04, dark()), (0, 0, 1.1)), at(box((1.3, .75, .12), .04, dark()), (0, 0, 2.2))]+[at(box((.5, .04, 1.7), .02, dark()), (s*.27, -.33, 1.1)) for s in (1, -1)]+[at(sphere(.03, brass()), (s*.06, -.38, 1.1)) for s in (1, -1)], (-4.65, 1.2, 0), (0, 0, 24))
    ir = iron(); bx = -.85; g = [at(box((1.45, 2.2, .24), .09, linen(), 6), (0, 0, .58))]; 
    for yy, hh in ((1.15, 1.6), (-1.15, 1.0)): g += [tube([(s*.75, yy, 0), (s*.75, yy, hh)], .04, ir, 2) for s in (1, -1)]+[at(sphere(.065, brass()), (s*.75, yy, hh+.04)) for s in (1, -1)]+[tube([(-.75, yy, hh-.05), (0, yy, hh+(.14 if yy > 0 else .05)), (.75, yy, hh-.05)], .03, ir)]+[tube([(-.5+.25*i, yy, .45), (-.5+.25*i, yy, hh)], .016, ir, 2) for i in range(5)]
    at(g, (bx, 1.35, 0)); at(blanket(1.62, 1.6, .74, '#7c2330'), (bx, 1.02, 0)); at(blanket(1.5, .5, .77, '#e9e0cf', .015), (bx, 1.72, .01)); [pillow(bx+s*.36, 2.2, .8, .66, .42, s*-4) for s in (1, -1)]
    table(-2.1, 1.9, .6, .6, .85, walnut()); lamp(-2.1, 1.95, .85, '#f3c7a2', e=30); table(.55, 1.75, .62, .6, .85, walnut()); openbook(.55, 1.65, .855, .6, 10, '#22355a'); mark('diary', .55, 1.65, .92)
    gx = 2.35; table(gx, 1.0, .72, .72, .72, walnut()); g = [at(cyl(.3, .05, brass()), (0, 0, 0)), at(ring(.3, .014, brass()), (0, 0, .34)), at(ring(.06, .012, brass()), (0, 0, .78), (90, 0, 0))]+[tube([(.29*math.cos(a), .29*math.sin(a), .03), (.3*math.cos(a), .3*math.sin(a), .42), (.17*math.cos(a), .17*math.sin(a), .66), (0, 0, .73)], .007, brass(), 6) for a in [i*pi/9 for i in range(18)]]; bd = Mat('#a5c93a', .7, .5, .08, (.7, 1, .3), sheen=.5).grain(40, .6, .02); g += [clay([((.02, -.06, .08), (.1, .055, .05)), ((-.09, -.07, .085), (.05, .045, .045))], bd, .01, 3), at(sphere((.016, .014, .02), Mat('#e0a24a', .4)), (-.145, -.085, .08))]; at(g, (gx, 1.0, .74)); mark('inventory', gx, .9, 1.1)
    sx, sy = 4.0, 1.5; em = lampmat('#ff6a1f', 18); at(box((1.25, 1.1, .1), .03, Mat('#7a4434', .9).grain(9, .6, .05)), (sx, sy, .05)); at([lathe([(0, .25), (.34, .25), (.38, .32), (.4, .7), (.38, 1.12), (.34, 1.2), (.15, 1.26), (0, 1.26)], ir, 72, 6), at(ring(.39, .03, ir), (0, 0, .45)), at(ring(.39, .03, ir), (0, 0, 1.08)), at(box((.36, .08, .34), .03, ir), (0, -.38, .72)), *[at(box((.045, .1, .24), .01, em), (-.11+.073*i, -.385, .72)) for i in range(4)], at(cyl(.12, 2.6, ir), (0, 0, 1.2)), at(ring(.13, .025, ir), (0, 0, 2.2)), at(cyl(.12, 1.6, ir), (0, 0, 3.75), (-90, 0, 0)), *[at(cyl(.035, .25, ir), (.25*math.cos(a), .25*math.sin(a), .05)) for a in (.8, 2.4, 3.9, 5.5)], at(sphere((.2, .02, .16), M('soot', '#070605', 1)), (0, -.39, 1.0))], (sx, sy, .05)); mark('stove', sx, sy-.4, .85); bulb((sx, sy-.75, .7), 60, '#ff7a2a', .15)
    light('AREA', (-1, -6, 4.5), (0, 1, 1), 45, 4, '#8fa9d8'); cam((0, -7.2, 3.3), (0, .5, 1.4), 33)
def nine_linen():
    shell('#4b3b2c', rail=0, pattern=None); at(box((2*WX, .08, .22), .03, walnut()), (0, YB-.04, .11))
    for cx, w in ((-3.6, 2.0), (4.1, 1.5)):
        for q in case_(cx, w, 3.5, 5, m=oak(), d=.5): [towels(cx-w/2+.36+.6*i, YB-.28, q, rnd.randint(3, 5)) for i in range(int((w-.1)//.6))]
    br = [Mat(h, .85, .1, .03).grain(8, .6, .05).grain(40, .4, .01) for h in ('#9a4226', '#873720', '#a9502f', '#7a2f1c')]; cx, cw = 1.35, 2.0; at(box((cw-.06, .5, 4.6), 0, Mat('#4a4038', .95)), (cx, YB-.22, 2.3))
    for r in range(25):
        for i in range(-3, 4):
            x = i*.34+(.17 if r % 2 else 0)
            if abs(x) < cw/2+.03: at(box((.315+J(.008), .17, .158), .022, rnd.choice(br), 2), (cx+x, YB-.5+J(.014), .1+.184*r), (J(.6), J(.6), J(1)))
    def handle(z, shiny, num):
        p = iron() if shiny else Mat('#54504a', .9).grain(12, .6, .04); m = M('steel', '#b9bec4', .18, metal=1) if shiny else Mat('#6b6358', .9).grain(30, .6, .02); at([at(box((.95, .09, .5), .03, p), (0, 0, 0)), at(cyl(.08, .12, m), (-.12, -.04, -.02), (90, 0, 0)), tube([(-.12, -.18, -.02, .045), (.1, -.2, .05 if shiny else -.03, .038), (.3, -.2, .11 if shiny else -.02, .04)], .04, m), at(sphere(.07, Mat('#b3221b', .25, .3, .05, coat=.7) if shiny else m), (.34, -.2, .12 if shiny else -.02))]+[at(sphere(.025, brass() if shiny else m), (sx*.42, -.05, sz*.2)) for sx in (1, -1) for sz in (1, -1)], (cx-.1, YB-.62, z)); at(box((.14, .02, .16), .01, brass() if shiny else m), (cx+.27, YB-.68, z-.14))
    handle(2.75, True, 9); handle(1.55, False, 2); mark('damper', cx-.1, YB-.8, 2.72); [at(sphere((.03, .02, .008), M('flake', '#8a8378', .9)), (cx-.1+J(.35), 2.0+J(.12), .008), (0, 0, J(90))) for _ in range(14)]
    cu = M('copper', '#c46a35', .28, metal=1); [tube([(cx+.62+.05*i, YB-.63, 0), (cx+.62+.05*i+J(.015), YB-.63, 1.4), (cx+.62+.05*i+J(.02), YB-.63, 2.8), (cx+.62+.05*i, YB-.63, 4.6)], .009, cu) for i in range(6)]; [at(box((.4, .03, .035), .01, iron()), (cx+.75, YB-.645, z)) for z in (.9, 2.1, 3.2)]; tube([(cx+.62, YB-.63, 3.1), (cx+.4, YB-.72, 2.95), (cx+.1, YB-.7, 2.92)], .009, cu); mark('wire', cx+.75, YB-.65, 2.15)
    at(sheet(0, 0, 0, .46, .62, n=8, curl=0), (-.55, YB-.03, 2.35), (90, 0, -2)); at(sphere(.03, M('pinr', '#b3221b', .3)), (-.55, YB-.07, 2.62)); mark('housesheet', -.55, YB-.05, 2.35)
    gr = Mat('#1f6a44', .4, .2, .05, coat=.5).grain(5, .25, .04); gr.mixto('#4a3a22', gr.ramp(gr.noise(5), .6, .72)); lt = M('lea', '#3a1c10', .5); at([at(box((1.5, .85, .68), .05, gr, 5), (0, 0, .36)), grid(lambda u, v: ((u-.5)*1.54, -.44*math.cos(v*pi), .7+.2*math.sin(v*pi)), 4, 30, gr, solid=.05), *[grid(lambda u, v, s=s: (s*.55+(u-.5)*.1, -.47*math.cos(v*pi), .7+.23*math.sin(v*pi)), 3, 30, lt, solid=.02) for s in (1, -1)], *[at(box((.1, .88, .7), .01, lt), (s*.55, 0, .36)) for s in (1, -1)], at(box((.34, .06, .26), .03, brass()), (0, -.44, .6)), *[at(cyl(.035, .03, china()), (-.105+.07*i, -.465, .56), (90, 0, 0)) for i in range(4)], *[at(box((.13, .13, .13), .03, brass()), (sx*.72, -.38, z)) for sx in (1, -1) for z in (.08, .64)], at(clay([((0, 0, 0), (.16, .09, .02), (0, 0, 20)), ((.16, .05, 0), (.06, .06, .02)), ((-.18, -.06, 0), (.1, .03, .015), (0, 0, 20))], Mat('#e8c33a', .5), .012, 2), (-.05, -.18, .905), (22, 0, 0))], (-1.45, .5, 0), (0, 0, 12)); mark('trunk', -1.35, .05, .6)
    du = M('dustm', '#b8ab95', 1); [at(sphere((.11, .2, .006), du), (x, y, .004), (0, 0, r)) for x, y, r in ((.85, .55, 6), (1.2, .5, -4))]; [at(sphere((.05, .05, .006), du), (1.62+.03*i, .75-.28*i, .004)) for i in range(4)]; mark('dust', 1.25, .45, .02)
    wk = Mat('#a9803f', .7, .2, .05).weave(12, 1.2); at(lathe([(0, 0), (.42, 0), (.48, .3), (.5, .6), (.47, .62), (.42, .3), (0, .1)], wk, 72, 6), (-3.9, .1, 0)); towels(-3.9, .1, .5, 3, .6, .5)
    o = oak(); at([at(box((.5, .4, .04), .01, o), (0, 0, .62)), tube([(-.25, -.2, 0), (.2, .2, .6)], .02, o, 2), tube([(.25, -.2, 0), (-.2, .2, .6)], .02, o, 2), tube([(-.25, .2, 0), (-.25, .2, .9)], .02, o, 2), tube([(.25, .2, 0), (.25, .2, .9)], .02, o, 2), at(box((.55, .03, .12), .01, o), (0, .2, .85))], (3.7, .75, 0), (0, 0, -24)); pendant(-.75, .5, 3.05, '#a9c4cc', 120); light('AREA', (0, -6, 4.5), (0, 1, 1), 40, 4, '#ffd9b0'); cam((0, -7.0, 3.1), (0, .6, 1.55), 34)
def nine_porch():
    global YB
    world('#1a2c4a', .55); backdrop('#0a1428', '#1f3558'); sn = snowmat(); grid(lambda u, v: ((u-.5)*22, -8+v*16, .12*math.sin(u*13+v*3)+.1*math.sin(v*17+u*5)+.06*math.sin(u*41)*math.sin(v*29)-(.12 if abs((u-.5)*22) < 2.6 and v > .5 else 0)), 200, 160, sn)
    w = Mat('#5d7494', .8).grain(4, .25, .05); [at(box((13, .09, .3), .03, w), (0, YB+.05+.0, .15+.29*i), (4, 0, 0)) for i in range(19)]
    wd = M('pw', lambda: Mat('#4a2f22', .7).wood('#24140c', 1.2, (6, 6, 1), .3)); dm = Mat('#7c2129', .4, .1, .04, coat=.4).wood('#4a1016', .9, (7, 7, 1)); door(0, w=1.25, H_=2.75, m=dm, frame=white(), knob=-1)
    stl = M('steel', '#b9bec4', .25, metal=1); at([at(box((.15, .06, .62), .02, iron()), (0, 0, 0)), at(cyl(.04, .6, stl), (0, -.07, -.3)), *[at(box((.14, .09, .07), .02, stl), (0, -.06, z)) for z in (-.2, .2)], at(sphere(.06, stl), (0, -.15, .02))], (.05, YB-.14-DY, 2.3)); mark('bolt', .05, YB-.15, 2.3); light('AREA', (0, .9, 2.75), (0, YB, 1.5), 14, .8, '#ffbf78'); sc_ = M('scar', '#3c0e12', .9); [at(sphere((rnd.uniform(.014, .03), .012, rnd.uniform(.014, .03)), sc_), (.25+J(.28), YB-.145-DY, .55+abs(rnd.gauss(0, .42)))) for _ in range(70)]; mark('scratch', .25, YB-.15, .95)
    for s in (1, -1):
        x = s*2.75; win = Mat('#ffae55', .3, emit=1.5); win.mixto('#ffd08a', win.ramp(win.noise(1.2), .4, .7)); GLOW.append((win, 1.5)); at(box((1.35, .03, 1.5), 0, win), (x, YB-.06, 1.95)); c = Mat('#e9c59a', .8, .6, .2, emit=.35); GLOW.append((c, .35)); [grid(lambda u, v, t=t: (x+t*(.66-.34*u*(1-.3*math.sin(v*pi))), YB-.1-.02*math.sin(u*25), 2.68-1.45*v), 50, 12, c) for t in (1, -1)]
        for q in (1, -1): at(box((.12, .16, 1.75), .03, wd), (x+q*.72, YB-.1, 1.95)); at(box((1.6, .2, .12), .03, wd), (x, YB-.1, 1.95+q*.82))
        at(box((.05, .1, 1.5), .015, wd), (x, YB-.11, 1.95)); at(box((1.35, .1, .05), .015, wd), (x, YB-.11, 1.98)); at(clay([((.22*i, 0, 0), (.2, .12, .09+.03*math.sin(i*1.7+s))) for i in range(-3, 4)], sn, .035, 5), (x, YB-.24, 1.22)); l = light('AREA', (x, YB-.3, 1.9), (x*.8, -4, .2), 110, 1.2, '#ffb35c'); LAMPS.append(l)
        at(box((.2, .2, 3.05), .03, wd), (s*1.75, .75, 1.5)); tube([(s*1.75, .75, 2.5), (s*1.35, .75, 2.95)], .06, wd, 2)
    at(box((4.4, 2.8, .16), .03, wd), (0, 1.75, 3.1), (9, 0, 0)); at(clay([((.42*i, .55*j, .05*math.sin(i*2+j)), (.42, .5, .2+.03*math.sin(i*3+j*2))) for i in range(-5, 6) for j in range(-2, 3)], sn, .07, 6), (0, 1.75, 3.28), (9, 0, 0)); [at(lathe([(0, 0), (.03, 0), (.022, -.1), (.012, -rnd.uniform(.2, .4)), (0, -rnd.uniform(.42, .5))], M('ice', '#cfe6ff', .05, .6, .2, (.6, .8, 1), trans=.6), 16, 4), (-2.05+.19*i+J(.05), .32, 2.95), s=rnd.uniform(.5, 1.1) if abs(i-10.8) > 4 else .4) for i in range(22)]
    sl = Mat('#7b8594', .85).grain(7, .5, .05); at(box((3.1, 1.7, .22), .05, sl), (0, 2.1, .32)); at(box((3.7, 2.5, .2), .05, sl), (0, 1.75, .11)); at(clay([((.3*i, 0, 0), (.28, .2, .05)) for i in range(-3, 2)], sn, .03, 4), (-.9, 2.5, .45))
    at(clay([((0, 0, .17), (.34, .24, .2)), ((.15, .02, .12), (.25, .22, .16))], Mat('#8f99a6', .8).grain(8, .5, .05), .03, 5), (1.05, 1.0, .2)); [at(box((.03 if i != 1 else .15, .02, .13 if i == 0 else .03), .004, M('carve', '#2e343c', .9)), (1.0+(0 if i < 2 else -.0), .76, .42+(.05 if i == 1 else 0 if i == 0 else -.1))) for i in range(3)]; mark('stone', 1.05, .78, .42)
    cm = M('clayl', '#b5622f', .8); at([lathe([(0, 0), (.09, 0), (.13, .05), (.11, .06), (0, .03)], cm, 32, 5), at(lathe([(0, 0), (.02, .03), (.022, .06), (0, .15)], lampmat('#ffb84d', 45), 20, 5), (0, 0, .05)), lathe([(.155, 0), (.165, .02), (.165, .3), (.13, .36), (.13, .4), (.12, .4), (.12, .36), (.155, .3), (.155, .02)], glass(), 48, 0)], (1.52, .85, .22), s=1.1); bulb((1.5, .75, .42), 24, '#ff9a3c', .05)
    tp = iron(); at([at(box((.45, .3, .3), .04, M('black', '#101114', .2, coat=.8)), (0, 0, 1.45)), at(cyl(.1, .22, M('black', '#101114', .2, coat=.8)), (.24, 0, 1.45), (0, 90, 0)), at(sphere(.022, lampmat('#ff2a1a', 9)), (-.1, -.16, 1.52)), *[tube([(0, 0, 1.3, .025), (.42*math.cos(a), .42*math.sin(a), 0, .018)], .02, tp, 2) for a in (.3, 2.5, 4.4)], tube([(0, 0, 1.3), (0, 0, .75)], .025, tp, 2)], (-2.6, .2, .0), (0, 0, 20)); at(clay([((0, 0, 0), (.24, .16, .05))], sn, .02, 3), (-2.6, .2, 1.63)); mark('vigil', -2.6, .1, 1.45)
    st = Mat('#3a1d10', .25, coat=.7).wood('#1a0c06'); at([tube([(-.6, 0, 0, .025), (.55, 0, .0, .032)], .03, st, 2), at(sphere((.085, .075, .075), M('silver', '#cfd0d2', .2, metal=1)), (.62, 0, 0)), at(ring(.036, .012, M('silver', '#cfd0d2', .2, metal=1)), (.5, 0, 0), (0, 90, 0))], (-.55, .68, .26), (0, 0, 9)); mark('stick', -.45, .68, .28)
    def gz(x, y): u, v = x/22+.5, (y+8)/16; return .12*math.sin(u*13+v*3)+.1*math.sin(v*17+u*5)+.06*math.sin(u*41)*math.sin(v*29)-(.12 if abs(x) < 2.6 and v > .5 else 0)
    for i in range(9): px, py = 1.1+.42*i+.1*(i % 2), .0-.36*i-.16*(i % 2); at(sphere((.085, .16, .012), M('print', '#6f8cc0', .9, .6, .2, (.5, .7, 1))), (px, py, gz(px, py)+.004), (0, 0, -38)); at(ring(.1, .018, sn), (px, py, gz(px, py)), (0, 0, -38), (.95, 1.75, 1))
    nd = [leafmesh(.42, .05, h, .1, .7) for h in ('#1d4a3a', '#25584a', '#143a30')]
    for l in nd: m = l.materials[0]; n = m.node_tree.nodes; z = n.new('ShaderNodeSeparateXYZ'); m.node_tree.links.new(z.inputs[0], n.new('ShaderNodeNewGeometry').outputs['Normal']); w_ = who.Wrap(m); w_.mixto('#eaf1fb', w_.node('Math', {0: w_.ramp(z.outputs[2], .2, .7), 1: w_.ramp(w_.noise(1.6), .36, .5)}, operation='MULTIPLY').outputs[0])
    for x, y, h in ((-4.75, 1.0, 4.4), (4.75, .9, 4.7), (-6.3, 2.0, 5.3), (6.4, 2.0, 5.1), (4.9, -2.0, 2.3), (-5.2, -1.6, 1.9)):
        tube([(x, y, 0, .14), (x, y, h, .03)], .1, wd, 2); n = int(h*3.4)
        for i in range(n):
            t = i/n; zz = .35+(h-.35)*t; R = (1.45*h/4.8)*(1-t)**.85+.06; k = max(5, int(22*(1-t)+5))
            for j in range(k):
                a = 2*pi*j/k+J(.2)+i; L = R*rnd.uniform(.85, 1.1)
                if math.sin(a) > .5: continue
                for q in range(max(1, int(L/.28))): r_ = .12+q*.27; [inst(rnd.choice(nd), (x+r_*math.cos(a), y+r_*math.sin(a), zz-.28*r_-.1*r_*r_), (-14+J(10), 0, math.degrees(a)-90+b*38+J(10)), .62+.25*(1-t)) for b in (1, -1)]; [inst(rnd.choice(nd), (x+r_*math.cos(a)+J(.06), y+r_*math.sin(a)+J(.06), zz-.28*r_-.1*r_*r_+.03+J(.04)), (-6+J(16), J(30), math.degrees(a)-90+J(34)), .6+.25*(1-t)) for _ in range(3)]
        at(clay([((0, 0, 0), (.08, .08, .14))], sn, .02, 2), (x, y, h-.05))
    light('AREA', (-6, -7, 9), (0, 0, .5), 420, 6, '#86a8e0'); light('AREA', (7, -4, 7), (1, 1, .5), 180, 5, '#a9bff0'); STORM.append(light('SUN', (3, -6, 9), (0, 0, 0), 3, 4, '#cfe0ff')); cam((0, -7.6, 3.0), (0, .8, 1.55), 34)
def carriage(wall, pan, floor=True, lowr=1.15):     # a saloon carriage: panelled, brass-railed, rocking
    shell(wall, rail=lowr, pan=pan, floor=('#4f2b18', '#43220f', '#5d341d') if floor else None, pattern=None); [at(cyl(.035, 2*WX, brass()), (-WX, YB-.1, z), (0, 90, 0)) for z in (lowr+.12, 3.45)]
def trainwin(x, z=2.45, w=1.05, h=1.25, cur='#b8791f'): window(x, z, w, h, cur, panes=(1, 1), frame=walnut(), tie=False, glow='#0b1426')
def berths_saloon():
    carriage('#7c2018', '#4a1f12'); rug(.2, -1.0, 7.4, 3.0, '#1f4038', '#c99a4e', 0, '#12261f'); [trainwin(x) for x in (-2.75, -.5, 1.75)]; [sconce(x, 2.75, e=20) for x in (-3.75, -1.62, .63, 2.85)]; door(3.95, '#35190f', w=1.1, H_=2.5); at(box((.7, .03, .8), .03, M('dglass', '#0d151c', .05, coat=1)), (3.95, YB-.16-DY, 1.75)); mark('doors', 3.55, YB-.2, 1.1)
    picture(-4.35, 2.25, .6, .8, 'cream', brass()); at(sheet(0, 0, 0, .5, .7, n=8, curl=0), (-4.35, YB-.1, 2.25), (90, 0, 0)); mark('seating', -4.35, YB-.1, 2.25)
    for x, y, r, h in ((-2.7, .3, 62, '#b8711d'), (-1.15, 1.35, 18, '#24504f'), (1.35, 1.35, -18, '#6a2a52'), (2.95, .3, -62, '#3c5a22')): armchair(x, y, r, h, 1.12)
    tz = .86; at([at(cyl(1.45, .08, walnut()), (0, 0, tz-.08)), at(ring(1.44, .02, brass(), 96), (0, 0, tz-.04)), lathe([(0, 0), (.7, 0), (.72, .05), (.3, .14), (.13, .25), (.12, .55), (.3, tz-.1), (0, tz-.1)], walnut(), 64, 6)], (.12, -.55, 0)); ox, oy = .12, -.55
    for i in range(7): a = -.12+2.95*i/6; cup(ox+1.17*math.cos(a), oy+1.12*math.sin(a), tz, True)
    mark('cups', ox+1.15*math.cos(1.3), oy+1.1*math.sin(1.3), tz+.12)
    ti = Mat('#1f4f9a', .3, .2, .05, coat=.6, metal=.3); at([cyl(.3, .2, ti, .03), at(cyl(.31, .07, ti, .02), (0, 0, .17)), at(cyl(.22, .01, china()), (0, 0, .236)), at(ring(.25, .01, brass()), (0, 0, .24)), at(box((.2, .06, .1), .02, brass()), (0, -.31, .12)), *[at(cyl(.018, .02, china()), (-.06+.04*i, -.34, .12), (90, 0, 0)) for i in range(4)]], (ox-.85, oy-.1, tz)); mark('tin', ox-.85, oy-.25, tz+.15); sheet(ox-.05, oy-.35, tz+.004, .46, .5, 4, n=6); mark('note', ox-.05, oy-.35, tz+.02)
    at([lathe([(0, 0), (.1, 0), (.15, .09), (.14, .18), (.13, .18), (.135, .09), (0, .03)], china(), 48, 6)]+[at(box((.1, .014, .19), .003, M('tk%d' % (i == 2), '#17130f' if i == 2 else '#e3c98a', .7)), (-.06+.025*i, J(.03), .16), (J(14), J(18), J(30))) for i in range(6)], (ox+.72, oy-.55, tz)); mark('tickets', ox+.72, oy-.6, tz+.2)
    pendant(.15, .1, 3.2, '#8a2a22', 100); cam((0, -7.2, 3.45), (0, .45, 1.45), 33)
def berths_cabin():
    carriage('#1f3f3e', '#5a2c18'); trainwin(1.9); sconce(-3.1, 2.7, e=26); rug(-.2, -2.0, 3.4, 1.5, '#7c2420', '#c99a4e', 0, '#4a1210')
    bx, by = -2.0, 1.55; at([at(box((4.0, 1.5, .55), .04, walnut()), (0, 0, .28)), at(box((3.9, 1.42, .26), .1, linen(), 6), (0, 0, .66)), at(box((.12, 1.5, 1.25), .05, walnut()), (-2.0, 0, .62))], (bx, by, 0)); pillow(bx-1.45, by, .84, .7, .95, 0)
    b = clay([((-.55, 0, .95), (.45, .42, .2)), ((-.1, 0, .95), (.55, .42, .22)), ((.55, .02, .93), (.6, .36, .18)), ((1.25, .03, .92), (.5, .3, .18)), ((1.62, .03, .98), (.16, .26, .22))]+[((i*.35-.9, 0, .8), (.35, .62, .07)) for i in range(9)], M('bedb', lambda: Mat('#5d1c24', .9, .35, .12, (1, .5, .4), sheen=.9).knit(10, .5).grain(3, .5, .06)), .035, 7); at(b, (bx, by, 0)); at(clay([((-.95, j*.16, .93+.05*math.cos(j)), (.12, .16, .09)) for j in range(-3, 4)], linen(), .03, 5), (bx, by, .03))
    c = dict(skin='#c99d80', blush='#b07a68', brow='#d9d4ca', browt=.05, lips='#4f78b8', face=dict(nose=1.2, jaw=1.0, chin=1.05, smile=0)); who.CAST['v'] = c; before = set(C.objects); h, on = who.head(c, 'blink'); who.CASTON = on; who.sides(who.hairm('#dcd6cc'), 16, -26, 30); new = [o for o in C.objects if o not in before]; bpy.context.view_layer.update(); small(new, .24); at(new, (bx-1.28, by-.05, 1.0), (-62, 0, 0), .235); [o.__setattr__('matrix_world', Matrix.Translation((bx-1.28, by-.05, 1.0)) @ Matrix.Rotation(math.radians(38), 4, 'Z') @ Matrix.Translation((-bx+1.28, -by+.05, -1.0)) @ o.matrix_world) for o in new]; mark('body', bx-1.15, by-.3, 1.12)
    sk = new[0].data.materials[0]; arm = clay(limb((-.55, -.5, 1.02), (.12, -.66, .98), .085, .065)+[((.24, -.68, .97), (.11, .07, .045))]+[q for i in range(4) for q in limb((.3, -.73+.035*i, .97), (.44, -.75+.045*i, .95), .022, .018, 4)], sk, .018, 4); pj = Mat('#8fa9b8', .85, .4, .1, sheen=.5).weave(40, .3); at([arm, tube([(-.62, -.48, 1.02, .12), (-.3, -.57, 1.01, .11), (-.1, -.61, 1.0, .1)], .11, pj), at(ring(.078, .024, M('black', '#101114', .2, coat=.8)), (.08, -.655, .985), (0, 82, -12)), at(box((.06, .02, .08), .01, lampmat('#39e07a', 4)), (.085, -.735, 1.0), (10, 0, -10))], (bx, by, 0)); mark('band', bx+.1, by-.72, 1.02)
    table(1.55, 1.6, 2.1, .8, .92, walnut(), 0, 1); sheet(.95, 1.5, .925, .34, .44, 6); mark('invite', .95, 1.5, .95); book(1.7, 1.5, .92, .46, .36, .03, '#c79a54', -6); mark('file', 1.7, 1.45, .97); lamp(2.3, 1.75, .92, '#f0c29a', e=36); at([at(ring(.05, .006, brass()), (s*.065, 0, .05), (78, 0, 0)) for s in (1, -1)], (1.3, 1.85, .93))
    at([at(box((1.35, .7, 2.55), .04, dark()), (0, 0, 1.28))]+[at(box((.58, .04, 2.1), .02, dark()), (s*.32, -.36, 1.3)) for s in (1, -1)]+[at(sphere(.03, brass()), (s*.06, -.4, 1.25)) for s in (1, -1)], (4.35, YB-.4, 0))
    pm = Mat('#eee6d6', .9, .6, .12, (1, .75, .6), sheen=.5).weave(60, .22).grain(4, .4, .05); pm.mixto('#2f8cf0', pm.ball((.02, -.02, .12), .05, .11, .8)); pillow(-2.9, -.35, .12, 1.05, .66, 8, pm, .16); mark('pillow', -2.9, -.45, .24)
    lea = Mat('#5a2f1a', .5, .15, .05, coat=.2).grain(34, .5, .015); at([at(box((1.15, .8, .32), .07, lea, 6), (0, 0, .17)), at(box((1.05, .7, .03), .01, velvet('#8a6a4a')), (0, 0, .33)), at([at(box((1.15, .8, .2), .07, lea, 6), (0, 0, .1)), at(box((1.02, .68, .02), .01, velvet('#8a6a4a')), (0, 0, -.005))], (0, .48, .45), (68, 0, 0)), at(sheet(0, 0, 0, .42, .5, n=5, m=Mat('#eef0e2', .8, .5, .08), hue='#b33a2b'), (-.1, -.02, .36), (0, 0, 10)), at(tube([(-.15, -.08, .002), (-.06, .06, .002), (.03, -.05, .002), (.14, .1, .002)], .007, Mat('#b33a2b', .5), 2), (-.1, 0, .372))], (3.0, -.1, 0), (0, 0, -16)); mark('chart', 2.9, -.25, .42)
    light('AREA', (-1, -6, 4.8), (-.5, 1, 1), 90, 4, '#b9cfe0'); cam((0, -7.2, 3.35), (0, .4, 1.3), 33)
def berths_pantry():
    carriage('#25473a', '#5a2c18', False); tl = [Mat(h, .2, .3, .05, coat=.7).grain(4, .1, .02) for h in ('#e8e0cf', '#16302b')]; [at(box((.56, .56, .08), .012, tl[(i+j) % 2], 2), (-5.1+.57*i, 2.9-.57*j, -.04+J(.003))) for i in range(19) for j in range(17)]
    trainwin(-.1, w=1.0); w = walnut(); at([at(box((5.0, .85, .92), .03, w), (0, 0, .46)), at(box((5.15, .98, .09), .03, Mat('#39433f', .15, coat=.9).grain(6, .1, .02)), (0, -.02, .96))]+[at(box((.84, .04, .7), .03, w), (-2+1.0*i, -.43, .48)) for i in range(5)]+[at(sphere(.035, brass()), (-2+1.0*i, -.48, .7)) for i in range(5)], (-1.55, YB-.5, 0)); T_ = 1.005
    for z in (2.15, 2.75): at(box((2.0, .32, .05), .015, w), (-3.3, YB-.18, z)); [at(cyl(.1, .28, Mat(rnd.choice(['#e8e0cf', '#1f4a5c', '#b3321f', '#d99a2a', '#2f6b4a']), .25, .4, .08, coat=.8), .03), (-4.1+.27*i, YB-.2, z+.025)) for i in range(7)]; [at(cyl(.07, .03, brass()), (-4.1+.27*i, YB-.2, z+.3)) for i in range(7)]
    rd = Mat('#c8281a', .15, .2, .05, coat=1); at([lathe([(0, 0), (.3, 0), (.33, .06), (.3, .22), (.18, .36), (.08, .4), (0, .4)], rd, 72, 8), at(sphere(.045, M('black', '#101114', .2, coat=.8)), (0, 0, .43)), tube([(.24, 0, .16, .075), (.38, 0, .24, .05), (.48, 0, .36, .035)], .05, rd), tube([(-.24, 0, .28), (-.2, 0, .58), (.2, 0, .58), (.24, 0, .28)], .03, M('black', '#101114', .2, coat=.8)), at(cyl(.36, .05, iron()), (0, 0, -.05))], (-2.75, YB-.55, T_+.06)); mark('kettle', -2.75, YB-.8, T_+.3); at([box((.34, .24, .1), .02, M('black', '#101114', .2, coat=.8)), *[at(cyl(.055, .02, M('silver', '#cfd0d2', .2, metal=1)), (s*.08, 0, .05)) for s in (1, -1)], at(sphere(.015, lampmat('#ff2a1a', 9)), (.13, -.1, .05))], (-2.05, YB-.72, T_+.05))
    at(box((1.15, .62, .02), .008, Mat('#d8574a', .9, .4, .1, sheen=.5).weave(20, .8)), (-.95, YB-.65, T_+.01), (0, 0, 3)); at([at(box((.9, .36, .26), .02, Mat('#e9e6dc', .7, .3, .06)), (0, 0, .13))]+[at([lathe([(0, 0), (.035, 0), (.035, .14), (.02, .17), (.02, .2), (0, .2)], M('vial%d' % (i == 5), *((lambda: Mat('#1f86ff', .08, .6, .1, coat=1, emit=.5)),) if i == 5 else ((lambda: Mat('#d5e4ee', .05, trans=.7)),)), 24, 4), at(cyl(.024, .035, M('silver', '#cfd0d2', .2, metal=1)), (0, 0, .2))], (-.36+.103*i, 0, .25)) for i in range(8)], (-.95, YB-.62, T_+.02)); mark('box', -.95, YB-.75, T_+.32)
    sl = M('silver', '#cfd0d2', .2, metal=1); at([tube([(-.3, 0, .01, .016), (-.05, 0, .02, .013), (.16, .0, .1, .014), (.24, 0, .3, .012), (.2, 0, .44, .004)], .014, sl), at(sphere((.075, .045, .02), sl), (-.36, 0, .02))], (.3, YB-.72, T_+.01), (0, 0, 12), 1.05); mark('spoon', .35, YB-.8, T_+.18)
    at(box((2.7, .2, 3.6), .02, Mat('#6a221a', .45, coat=.3).wood('#45130e', .9, (7, 7, 1))), (3.65, YB-.45, 1.8)); door(3.35, w=1.15, H_=2.5, y=YB-.55, m=Mat('#d9c9a0', .4, .2, .05, coat=.4).wood('#c2ae80', .8, (7, 7, 1), .05), knob=-1); at(box((.5, .03, .5), .03, Mat('#cfe0e6', .5, .5, .1, emit=.25)), (3.35, YB-.72, 1.95)); at(box((.7, .05, .17), .03, brass()), (3.35, YB-.62, 2.98)); at([at(cyl(.15, .03, brass()), (0, 0, 0), (90, 0, 0)), at(box((.16, .03, .08), .01, M('redb', '#b3221b', .3)), (0, -.03, 0)), *[at(box((.008, .006, rnd.uniform(.08, .24)), 0, M('scr', '#4a3518', .8)), (.2*math.cos(a)+J(.05), -.0, .2*math.sin(a)+J(.05)), (0, 70-math.degrees(a)*.4+J(14), 0)) for a in (-1.2, -.8, -.5, -.3, -.05, .2, .35, .7, 1.1, 2.6, 3.0, 3.5)]], (2.92, YB-.72, 1.2)); mark('washroom', 2.92, YB-.75, 1.2)
    at([at(cyl(.28, .1, velvet('#9c2a22'), .04), (0, 0, .62)), *[tube([(.1*math.cos(a), .1*math.sin(a), .62, .025), (.25*math.cos(a), .25*math.sin(a), 0, .02)], .02, dark(), 2) for a in (.5, 2.1, 3.7, 5.2)]], (1.75, .1, 0)); pendant(1.25, .5, 3.15, '#c9ccc2', 130); light('AREA', (0, -6, 4.5), (0, 1, 1), 50, 4, '#ffe2bd'); cam((0, -7.2, 3.3), (0, .6, 1.5), 33)
def berths_berths():
    carriage('#4a3320', '#5a2c18'); trainwin(-.1, w=1.05); w = walnut()
    for s in (-1, 1):
        cx = s*3.55; 
        for z, h in ((.72, '#8a2a22'), (2.15, '#24505a')):
            at([at(box((3.2, 1.5, .16), .03, w), (0, 0, z-.14)), at(box((3.05, 1.4, .2), .08, linen(), 6), (0, 0, z+.02))], (cx, YB-.8, 0)); at(blanket(2.2, 1.5, z+.16, h), (cx-s*.1, YB-.78, 0)); pillow(cx+s*1.2, YB-.7, z+.2, .5, .8)
        at(box((.1, 1.6, 3.6), .03, w), (cx-s*1.62, YB-.82, 1.8)); at(cyl(.03, 3.2, brass()), (cx-1.6, YB-1.62, 3.35), (0, 90, 0)); cm = M('bc', lambda: Mat('#a3261e', .85, .7, .2, (1, .45, .35), sheen=.9).weave(46, .25)); [grid(lambda u, v, z0=z0, z1=z1: (cx-s*(1.52-.5*u), YB-1.62-.06*math.sin(u*9*pi+.5*math.sin(v*5)), z0+(z1-z0)*v), 90, 30, cm, solid=.012) for z0, z1 in ((3.33, 2.05), (1.95, .72))]
        for k in (0, 1): tube([(cx-s*(1.78+.0), YB-1.15+.45*k, 0), (cx-s*1.78, YB-1.15+.45*k, 2.6)], .025, brass(), 2); [at(cyl(.02, .45, brass()), (cx-s*1.78, YB-1.15, .4+.42*i), (-90, 0, 0)) for i in range(6)]
    at([at(box((.62, .46, .03), .01, M('film', '#0b1118', .15, coat=.8)), (0, 0, 0)), *[at(tube([(-.2+.11*i, -.14, .018, .024), (-.19+.11*i, 0, .018, .014), (-.2+.11*i, .14, .018, .026)], .02, lampmat('#dfeefa', 1.6), 4), (0, 0, 0)) for i in range(4)]], (-2.9, YB-1.1, .97), (8, 0, 8)); mark('sling', -2.9, YB-1.15, 1.0)
    book(3.35, YB-1.1, .93, .42, .3, .07, '#2c6a3c', -12); at(cyl(.016, .3, M('pencil', '#e0a51c', .4)), (3.65, YB-1.25, .96), (0, 88, 30)); mark('umpire', 3.35, YB-1.1, 1.02)
    table(-.1, 1.45, 1.6, .55, .78, w); wy = [Mat('#f0b81c', .4, .7, .12, (1, .6, .15), coat=.4), Mat('#efe9da', .5, .7, .12, coat=.3)]
    for i in range(6): at([grid(lambda u, v: (.1*math.cos(u*2*pi), .085*math.sin(u*2*pi), v*.085), 40, 3, wy[i == 3], True, solid=.008), at(box((.1, .008, .06), .003, paperm()), (0, -.088, .042))], (-.72+.25*i, 1.4+J(.05), .785), (0, 0, J(16)), 1.12)
    mark('wristbands', -.1, 1.3, .86)
    suitcase(-2.35, -.55, 8, '#9c2a24', 1.15); suitcase(-1.05, -.75, -5, '#2a5470', 1.1); suitcase(.5, -1.0, 6, '#c28a1e', 1.15); mark('luggage', -.98, -1.0, .32)
    ct = Mat('#3a4a5e', .9, .3, .1, sheen=.8).weave(24, .5).grain(5, .5, .06); at([clay([((0, 0, 1.05), (.3, .17, .5)), ((0, 0, .6), (.37, .19, .4)), ((0, .03, 1.48), (.17, .13, .14))]+[q for s in (1, -1) for q in limb((s*.27, 0, 1.35), (s*.43, -.03, .68), .12, .1, 9)], ct, .03, 14), tube([(.24, .2, 1.66), (.1, .06, 1.7), (0, .03, 1.6)], .02, brass()), *[at(sphere((.03, .02, .03), dark()), (0, -.19-.02*i, 1.2-.25*i)) for i in range(3)], at(sheet(0, 0, 0, .2, .26, n=4, curl=0), (.12, -.215, .78), (80, 0, 10))], (1.72, YB-1.85, .82)); mark('lining', 1.84, YB-2.07, 1.55)
    pendant(-.1, .6, 3.3, '#cdd3c9', 95); light('AREA', (-3, -6, 4.5), (-1, 1, 1), 60, 4, '#ffd9b0'); light('AREA', (3.5, -5, 4.5), (2, 1, 1), 40, 4, '#ffd9b0'); cam((0, -7.2, 3.4), (0, .5, 1.5), 33)

# ---- shoot: the picture, then the maps the game moves it with ----
def lowres(path, lamps, storm, grey=True, w=480):
    v = sc.view_settings; v.exposure = 0; sc.render.dither_intensity = 0; W0 = sc.world.node_tree.nodes; bg = next(n for n in W0 if n.type == 'BACKGROUND'); keep = [(l, l.data.energy) for l in C.objects if l.type == 'LIGHT']; e0 = bg.inputs[1].default_value; L, S = set(LAMPS), set(STORM)
    for l, e in keep: l.data.energy = e if (l in L if lamps else l in S if storm else l not in L and l not in S) else 0
    for m, e in GLOW: m.b.inputs['Emission Strength'].default_value = e if lamps else 0
    bg.inputs[1].default_value = 0 if lamps or storm else e0; f = sc.render; shoot(path, w, w*9//16, 24, look='Raw')
    for l, e in keep: l.data.energy = e
    for m, e in GLOW: m.b.inputs['Emission Strength'].default_value = e
    bg.inputs[1].default_value = e0; im = bpy.data.images.load(os.path.abspath(path)); im.colorspace_settings.name = 'Non-Color'; import numpy as np; a = np.array(im.pixels[:]).reshape(w*9//16, w, 4)[::-1, :, :3]; os.remove(path); return a.mean(2) if grey else a
if __name__ == '__main__':
    import numpy as np
    sc.render.use_persistent_data = True; sc.view_settings.exposure = 1.3; world('#2a3448', .7); globals()[name.replace('-', '_')](); S = set(STORM); bpy.context.view_layer.update()
    for l in S: l.data['e'] = l.data.energy; l.data.energy = 0
    sc.render.resolution_x, sc.render.resolution_y = W, H; spots = {e: [round(p.x*100, 1), round(100-p.y*100, 1)] for e, p in ((e, world_to_camera_view(sc, sc.camera, v)) for e, v in SPOT.items())}; json.dump(spots, open(f'{out}/{name}.json', 'w')); print(spots)
    shoot(f'{out}/{name}.png', W, H, spp)
    for l in S: l.data.energy = l.data['e']
    if len(sys.argv) < 6:
        P = lowres(f'{out}/{name}-a.png', True, False); R = lowres(f'{out}/{name}-b.png', False, False); B = lowres(f'{out}/{name}-c.png', False, True); soft = lambda a: sum(np.roll(np.roll(np.pad(a, 4, 'edge'), i, 0), j, 1) for i in range(-2, 3) for j in range(-2, 3))[4:-4, 4:-4]/25; share = np.clip(soft(P)/(soft(P+R)+.012), 0, 1); B = np.clip(B/(np.percentile(B, 97)+1e-4), 0, 1)**.6
        m = bpy.data.materials.new('z'); t = m.node_tree if m.node_tree else (setattr(m, 'use_nodes', True), m.node_tree)[1]; t.nodes.clear(); N = lambda k, **q: (lambda n: ([setattr(n, a, b) for a, b in q.items()], n)[1])(t.nodes.new('ShaderNode'+k))
        z, d, c, e, o = N('CameraData'), N('Math', operation='DIVIDE'), N('CombineColor'), N('Emission'), N('OutputMaterial'); d.inputs[0].default_value = 4; L = t.links.new; L(z.outputs['View Z Depth'], d.inputs[1]); L(d.outputs[0], c.inputs[0]); L(N('ObjectInfo').outputs['Object Index'], c.inputs[1]); L(c.outputs[0], e.inputs[0]); L(e.outputs[0], o.inputs[0])
        for q in C.objects: q.pass_index = 1 if q.get('glass') else 0
        bpy.context.view_layer.material_override = m; Z = lowres(f'{out}/{name}-c.png', True, False, False); D, G = Z[:, :, 0], Z[:, :, 1]; near, far = np.percentile(D, 99), np.percentile(D[G < .5], 2); D = np.clip((D-far)/(near-far), 0, 1); w, h = 480, 270
        a = np.concatenate([D, share, B, G])[::-1]; im = bpy.data.images.new('map', w, h*4); im.colorspace_settings.name = 'Non-Color'; im.pixels = np.dstack([a, a, a, np.ones_like(a)]).astype(np.float32).ravel(); im.filepath_raw = os.path.abspath(f'{out}/{name}-map.png'); im.file_format = 'PNG'; im.save()
