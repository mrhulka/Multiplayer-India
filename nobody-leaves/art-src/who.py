# The cast, as wax busts. python who.py <name|all> <out dir> [samples] [width]   Writes <name>.png plus <name>-blink.png and <name>-talk.png
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import kit
name, out, spp, W = (sys.argv+['p1', '.'])[1], (sys.argv+['.', '.', '.'])[2], int(sys.argv[3]) if len(sys.argv) > 3 else 96, int(sys.argv[4]) if len(sys.argv) > 4 else 640
H = W*5//4; rnd = random.Random(name)
def skin(h, blush, age=0):
    m = Mat(h, .42, 1, .17, coat=.12)
    for c, r0, r1, a in [((.56, -.72, -.2), .05, .5, .45), ((-.56, -.72, -.2), .05, .5, .45), ((0, -1.2, -.08), .02, .32, .5), ((1, .1, .0), .1, .42, .6), ((-1, .1, .0), .1, .42, .6), ((0, -.7, -1), .05, .4, .22)]: m.mixto(blush, m.ball(c, r0, r1, a))
    m.grain(14, .1, .03); return m.grain(90, .13, .008)
def cloth(h, weave=34, strength=.35, sheen=.5, sss=.25): return Mat(h, .85, sss, .1, (1, .6, .5), sheen=sheen).weave(weave, strength).grain(5, .25, .05)
def wool(h): return Mat(h, .95, .3, .12, (1, .6, .5), sheen=.8).knit(5, 1).grain(70, .5, .03)
GOLD = lambda: Mat('#e0a63a', .24, metal=1)

def head(c, mouth):
    sk = skin(c['skin'], c['blush']); f = c.get('face', {}); jaw, chin, nose, cheek = f.get('jaw', 1), f.get('chin', 1), f.get('nose', 1), f.get('cheek', 1); j = .1 if mouth == 'talk' else 0
    P = [((0, .14, .34), (.95, 1.0, .92)), ((0, -.1, -.42-j/2), (.74*jaw, .76, .62)), ((0, -.58, -.86-j), (.3*chin, .25, .2)), ((.46, -.47, -.27), .33*cheek), ((-.46, -.47, -.27), .33*cheek), ((0, -.74, -.52-j/2), (.36, .2, .26)),
         ((.34, -.74, .47), (.34, .14, .12), (0, 12, 0)), ((-.34, -.74, .47), (.34, .14, .12), (0, -12, 0))] + limb((0, -.84, .36), (0, -1.1, -.05), .1, .15*nose) + [((0, -1.13, -.1), (.17*nose, .17*nose, .14*nose)), ((.14*nose, -1.0, -.14), .1*nose), ((-.14*nose, -1.0, -.14), .1*nose)] + limb((0, .2, -.7), (0, .25, -1.9), .42*f.get('neck', 1), .46)
    for s in (1, -1): P += [((.96*s, .12, .02), (.09, .2, .29), (0, 8*s, -22*s)), ((.95*s, .05, -.2), (.08, .11, .12))]
    h = clay(P, sk, .032, 14); on = skinof(h); iris = c.get('iris', '#3a2213'); lidm = skin(c['skin'], c['blush']); lidm.b.inputs['Subsurface Weight'].default_value = .3; o = [h]
    white, ir, pup = Mat('#f4ece0', .12, .5, .06, coat=1), Mat(iris, .1, .3, .05, coat=1), Mat('#050302', .05, coat=1)
    for s in (1, -1):
        r = .235*f.get('eye', 1); e = Vector((.345*s, -.72, .13)); b = sphere(r, white, 96); b.data.materials.append(ir.m); b.data.materials.append(pup.m); g = Vector((-.05*s+c.get('gaze', 0), -1, .02)).normalized()
        for p in b.data.polygons: a = math.degrees(Vector(p.center).angle(g)); p.material_index = 2 if a < 17 else 1 if a < 37 else 0
        at(b, e); o.append(b); R = r*1.09; op = 0 if mouth == 'blink' else 1; top, low = f.get('lid', 30)*op + (1-op)*-16, f.get('bag', -36)*op + (1-op)*-20; tilt = f.get('tilt', 0)*s
        def lid(edge, back, th=.035):
            def q(u, w, k=R): a = pi*(.02+.96*u); ph = math.radians(back+(edge-back)*w)+tilt*math.cos(a)*(1 if edge > 0 else .4)*op; return (k*math.cos(a), -k*math.sin(a)*math.cos(ph), k*math.sin(a)*math.sin(ph))
            o.append(at(grid(q, 40, 24, lidm, solid=.03), e)); o.append(at(tube([(*q(.03+.94*i/24, 1, R), th*(.35+.65*math.sin(pi*i/24))) for i in range(25)], th, lidm, 3), e))
            if edge == top: o.append(at(tube([(*[v*1.05 for v in q(.05+.9*i/24, 1.02, R)], (.016 if not c.get('lash') else .026)*math.sin(pi*i/24)+.003) for i in range(25)], .02, Mat('#120a08', .5), 3), e))
        lid(top, 115); lid(low, -115, .03+f.get('pouch', 0))
        bm, hb = Mat(c['brow'], .7, .3, .05), f.get('browh', .46); n = 16      # eyebrows: short tapered strokes
        for i in range(n):
            u = i/(n-1); x = s*(.13+.5*u); z = hb+.1*math.sin(u*pi*.85)+(f.get('frown', 0))*(1-u); p = on(x, z, .01); q = on(x+s*.13, z+.05-.08*u, .03)
            if p and q: k = c.get('browt', .03)*(1-.45*u); o.append(tube([(*p, k), (*((p+q)/2), k*1.1), (*q, .004)], .02, bm, 4))
    lips = Mat(c.get('lips', '#a4523f'), .35, 1, .12, coat=.25); mw = f.get('mouth', .3); sm = f.get('smile', .03); z0 = -.53
    def lipline(z, r, bow, k=17): return [(*(on(mw*(2*i/(k-1)-1), z+sm*abs(2*i/(k-1)-1)**2+bow*(1-abs(2*i/(k-1)-1)**2), -.005) or (0, 0, 0)), r*(1-.72*abs(2*i/(k-1)-1)**2.4)) for i in range(k)]
    if mouth == 'talk':
        o.append(at(sphere((mw*.86, .09, .13), Mat('#2a0a08', .6, .4, .1)), on(0, z0-.06, .0))); o.append(at(box((mw*1.05, .05, .07), .02, Mat('#f6ecdb', .25, .5, .05)), on(0, z0+.02, .05)))
        o += [tube(lipline(z0+.05, .055, .03), .05, lips, 3), tube(lipline(z0-.17, .066, -.02), .05, lips, 3)]
    else: o += [tube(lipline(z0+.035, .05, .012), .05, lips, 3), tube(lipline(z0-.045, .062, -.012), .05, lips, 3), tube(lipline(z0-.004, .018, .002), .02, Mat('#3c130e', .6), 3)]
    return o, on

# hair: clay strands laid along a skull-shaped form
SC, SR = Vector((0, .16, .36)), Vector((1.0, 1.06, .98))
def hp(az, el, k=1.0): a, e = math.radians(az), math.radians(el); return SC+Vector((SR.x*math.sin(a)*math.cos(e), -SR.y*math.cos(a)*math.cos(e), SR.z*math.sin(e)))*k
def strands(paths, m, r=.07): return [tube([(*p, r*(1.15-.9*abs(i/(len(q)-1)-.35)**1.5)) for i, p in enumerate(q)], r, m, 8) for q in paths]
def hairm(h, hi=None): m = Mat(h, .42, .25, .06, coat=.25, sheen=.2); v = m.node('Mapping', {'Vector': m.pos(), 'Scale': (6, 6, 1.2)}).outputs[0]; hi and m.mixto(hi, m.ramp(m.noise(2.2, 2), .52, .68)); return m.bump(m.noise(9, 3, v), .5, .03)
def jit(a): return rnd.uniform(-a, a)
def swept(m, part=.25, line=38, to=150, drop=-12, bun=None, r=.085, side=1):    # parted hair, combed back into a bun or a bob
    px = part*side; P = []; cap = clay([(tuple(SC+Vector((0, .12, .06))), (.985, .96, .96))], m, .06, 2); cutfront(cap, line)
    for s in (1, -1):
        for i in range(17):
            t = i/16; y0 = -.86+1.35*t; st = Vector((px, 0, 0)); st = Vector((px+s*.03, .16+y0*.95, .36+SR.z*math.sqrt(max(0, 1-(y0*.95/SR.y)**2-(px/SR.x)**2)))) ; az0 = math.degrees(math.atan2(s, -y0*1.4)) if t < .6 else s*(110+70*(t-.6))
            e1 = 46-10*t; a1 = s*(line+12+t*75); a2 = s*(74+t*78); a3 = s*(112+t*55); P.append([tuple(st+Vector((-s*.05, 0, .0))), tuple(hp(a1, e1, 1.07)), tuple(hp(a2, 14+jit(4), 1.07)), tuple(hp(a3, drop+jit(3), 1.06))])
    return [cap]+strands(P, m, r)
def cutfront(o, line):    # the hairline
    bm = bmesh.new(); bm.from_mesh(o.data); n = Vector((0, -math.cos(math.radians(line)), -math.sin(math.radians(line))*.9)).normalized(); bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=SC+Vector((0, -.62, .42)), plane_no=n, clear_outer=True); bm.to_mesh(o.data); bm.free(); return o
def bun(m, c=(0, 1.32, .1), r=.42): o = [clay([(c, (r, r*.8, r))], m, .05, 2)]; return o+strands([[tuple(Vector(c)+Vector((math.cos(a+k*.9)*r*1.0*math.sin(.35+k*.55), -.1+.24*k*r, math.sin(a+k*.9)*r*math.sin(.35+k*.55)))*1.0) for k in range(5)] for a in [i*pi/6 for i in range(12)]], m, .07)
def bob(m, length=-.95, fringe=True, line=30, r=.1, flip=.1):
    P = []; cap = clay([(tuple(SC+Vector((0, .1, .07))), (1.0, .99, .97))], m, .06, 2); cutfront(cap, line)
    for i in range(46):
        az = 62+236*i/45; az = az if az <= 180 else az-360; s = 1 if az > 0 else -1; b = hp(az, -4, 1.1); P.append([tuple(hp(az*.5, 82, 1.04)) if fringe else tuple(hp(az, 62, 1.0)), tuple(hp(az, 46, 1.1)), tuple(b), (b.x*1.02, b.y*1.0, (length+.36)/2), (b.x*(1-flip)+jit(.03), b.y*(1-flip), length+jit(.11))])
    if fringe:
        for i in range(15): az = -50+100*i/14; P.append([tuple(hp(az*.4, 84, 1.05)), tuple(hp(az*.9, 56, 1.09)), tuple(hp(az, 24+abs(az)*-.16+jit(2), 1.07))])
    return [cap]+strands(P, m, r)
def curls(m, n=150, lo=22, r=.17, line=34):
    o = [cutfront(clay([(tuple(SC+Vector((0, .1, .1))), (.98, .98, .98))], m, .06, 2), line)]
    for i in range(n):
        el = rnd.uniform(-22, 88); az = rnd.uniform(-180, 180)
        if abs(az) < 78 and el < lo+22*math.cos(math.radians(az)) : continue
        p = hp(az, el, 1.08+jit(.05)); u, v = rnd.uniform(0, 6.3), rnd.uniform(.7, 1.25); N = (p-SC).normalized(); T = N.orthogonal().normalized(); B = N.cross(T)
        o.append(tube([(*(p+(T*math.cos(u+a*.75)+B*math.sin(u+a*.75))*r*(1-a*.11)+N*a*.016), .06*(1-a*.07)) for a in range(9)], .06, m, 3))
    return o
def sides(m, n=16, lo=-22, hi=24, r=.085):    # what is left when the top has gone
    return strands([[tuple(hp(s*(84+6*i/n*2), hi-(hi-lo)*i/n*.5+4, 1.0)), tuple(hp(s*(112+18*i/n), hi-4-(hi-lo)*i/n, 1.06)), tuple(hp(s*(140+20*i/n), hi-10-(hi-lo)*i/n, 1.06)), tuple(hp(s*172, hi-16-(hi-lo)*i/n, 1.05))] for s in (1, -1) for i in range(n)], m, r)
def tache(m, on, w=.42, drop=.1, r=.06, n=12, z=-.36): return strands([[tuple(on(s*.03, z-.02*i/n, .03)), tuple((on(s*w*.5, z+.02-.06*i/n, .05+.03*(i % 3)))), tuple(on(s*w*(1-.03*(i % 4)), z-drop-.05*i/n, .06) or on(s*w*.6, z, .05))] for s in (1, -1) for i in range(n)], m, r)
def glasses(c='#1a1411', R=.33, r=.026, metal=0):
    m = Mat(c, .25, coat=.6, metal=metal); g = Mat('#ffffff', 0, trans=1, ior=1.05); o = []
    for s in (1, -1): o += [at(ring(R, r, m), (.37*s, -1.06, .12), (90, 0, 9*s)), tube([(.66*s, -1.0, .18), (.98*s, -.45, .2), (1.04*s, .05, .17)], r*.8, m)]
    return o+[tube([(-.07, -1.11, .16), (0, -1.14, .2), (.07, -1.11, .16)], r, m)]

def torso(m, w=1, sl=0):
    return clay([((0, .25, -3.0), (1.12*w, .78, 1.25)), ((0, .25, -2.05), (.9*w, .52, .42)), ((0, .25, -1.72), (.5, .42, .3))]+[q for s in (1, -1) for q in limb((.55*s*w, .25, -1.9), (1.12*s*w, .25, -2.2-sl), .4, .42, 4)+limb((1.14*s*w, .25, -2.3-sl), (1.42*s*w, .12, -4.0), .42, .38, 6)], m, .05, 8)
def drape(on, a, b, width, m, folds=7, depth=.05, off=.07, n=60):    # pleated cloth laid on the chest, from a to b
    a, b = Vector(a), Vector(b); d = (b-a).normalized(); q = Vector((-d.y, d.x))
    def f(u, v): p = a.lerp(b, v)+q*(u-.5)*width*(1-.35*v); p.x = max(-1.02, min(1.02, p.x)); h = on(p.x, p.y, off+depth*math.sin(u*folds*2*pi)); return tuple(h) if h else (p.x, .3, p.y)
    return grid(f, folds*12, n, m, solid=.03)
def band(on, a, b, off, m, r=.03, shift=0): a, b = Vector(a), Vector(b); return tube([(*(on(*a.lerp(b, i/20), off) or Vector((0, 0, -9))),) for i in range(21)], r, m, 3)
def placket(on, m, btn, z0=-1.95, z1=-3.3, n=4): return [band(on, (.0, z0), (0, z1), .02, m, .09)]+[at(sphere((.055, .03, .055), btn), on(0, z0-.16+(z1-z0)*i/n, .13)) for i in range(n)]
def collar(m, open_=.34, r=.1, z=-1.55, flat=.55):
    o = []
    for s in (1, -1): o.append(grid(lambda u, v, s=s: ((.5+.16*v)*math.sin(a := .25+u*2.9)*s, .25-(.5+.14*v)*math.cos(a), z+.16-.36*v*(1-.35*u)-.1*(1-u)), 30, 8, m, solid=.05))
    return o
def scarf(m, z=-1.5, r=.2, R=.52): return [tube([(R*math.sin(a*pi/8), .24-R*1.0*math.cos(a*pi/8), z-.1*math.cos(a*pi/8)+k*.19, r*(1+.1*math.sin(a*3+k))) for a in range(16)], r, m, 6, True) for k in (0, 1)]
def hood(m, on, line=.55, folds=True):    # a headscarf: open front, falling to the shoulders
    def f(u, v):
        a = math.radians(-180+360*u); k = 1.16+.02*math.sin(a*9+v*5); z = .36+1.12*math.cos(v*pi*.5)**.9 if v < .55 else None
        return None
    o = []
    def g(u, v):     # u round the face opening from left jaw over the crown to right jaw; v from the face edge to the back
        t = pi*(u*1.24-.12); x, z = -math.cos(t), math.sin(t); X = x*(1.03+.1*math.sin(v*pi)); Z = .34+z*(.9+.28*math.sin(min(1, v*1.5)*pi/2)) if z > 0 else .34+z*1.5; Y = -.52+v*1.72-(.2*max(0, z))*(1-v); ripple = .03*math.sin(u*22+v*7)*v; return (X*(1+ripple)*(1-.28*max(0, v-.75)*4*.6), Y, Z*(1+ripple)-(.35*v*v if z > 0 else 0))
    o.append(grid(g, 90, 40, m, solid=.06)); o.append(tube([(*g(i/40, 0),) for i in range(41)], .05, m, 3)); return o
def pillbox(m, trim, z=1.02, r=.78, h=.55, tilt=-6): return at([lathe([(0, 0), (r, 0), (r*1.03, h*.3), (r*1.02, h*.8), (r*.97, h), (r*.5, h*1.03), (0, h*1.03)], m, 96, 6), at(ring(r*1.03, .05, trim), (0, 0, .07)), at(ring(r*1.03, .03, trim), (0, 0, .2))], (0, .12, z), (tilt, 0, 0))
def beanie(m, pom=None):
    rows = [(1.06, -.02, .1), (1.1, .1, .11), (1.1, .24, .1)]; o = [at(lathe([(1.02, 0), (1.06, .25), (1.0, .62), (.78, .95), (.4, 1.14), (0, 1.2)], m, 96, 10), (0, .16, .58), (-8, 0, 0))]; o += [at(tube([((1.07+.015*math.cos(i*pi/1.0))*math.cos(i*2*pi/80), (1.1)*math.sin(i*2*pi/80), 0) for i in range(80)], .13, m, 0, True), (0, .16, .62), (-8, 0, 0), (1, 1, 1.3))]
    return o+([at(sphere(.24, pom), (0, .33, 1.86))] if pom else [])
def hat(m, trim): return at([lathe([(0, .92), (.45, .9), (.78, .74), (.88, .3), (.92, .04), (1.15, 0), (1.5, .03), (1.56, .07), (1.5, .09), (1.1, .07), (.95, .1)], m, 96, 10), at(ring(.93, .07, trim), (0, 0, .15), s=(1, 1, 1.4))], (0, .14, .78), (-9, 4, 0))
def jhumka(s): g = GOLD(); return [at(sphere(.06, g), (1.0*s, .02, -.3)), at(lathe([(0, .16), (.05, .15), (.11, .04), (.12, 0), (0, 0)], g, 40, 5), (1.02*s, .0, -.52))]
def stud(s, m): return [at(sphere(.07, m), (1.02*s, 0, -.3))]

Y = {'#': 0}
WH = '#e9e4da'
CAST = {
 'farida': dict(skin='#d9a27c', blush='#c05a45', brow='#cfc6ba', lips='#b0574f', iris='#4a3a2a', face=dict(lid=24, bag=-30, pouch=.02, tilt=-.12, smile=.07, jaw=.95, nose=1.12), dress='coat'),
 'nandini': dict(skin='#b9784f', blush='#a63d2c', brow='#1c1210', lips='#9a3032', lash=1, face=dict(lid=27, jaw=.9, chin=.95, frown=.05, browh=.5, smile=-.01), dress='saree'),
 'rohan': dict(skin='#b67a4e', blush='#a8442f', brow='#17100d', browt=.045, face=dict(lid=32, jaw=1.06, chin=1.15, frown=.09, browh=.5, smile=0, nose=1.1), dress='jacket'),
 'thomas': dict(skin='#8a5334', blush='#82301f', brow='#d8d2c6', browt=.05, lips='#7c3f30', face=dict(lid=19, bag=-28, pouch=.025, tilt=-.15, jaw=1.06, nose=1.25, smile=-.02), dress='khaki'),
 'ira': dict(skin='#a5683f', blush='#9c3a28', brow='#1c1210', lips='#93413a', lash=1, face=dict(lid=35, eye=1.1, jaw=.88, chin=.85, browh=.54, frown=.03), dress='kurta'),
 'ponnamma': dict(skin='#70402a', blush='#70241a', brow='#8d8680', lips='#6d3029', face=dict(lid=22, bag=-27, pouch=.03, jaw=1.06, cheek=1.12, nose=1.18, smile=.02, frown=.06), dress='apron'),
 'bhola': dict(skin='#9c6140', blush='#94382a', brow='#e6e1d8', browt=.055, face=dict(lid=24, bag=-28, pouch=.03, tilt=-.22, frown=.08, nose=1.35, jaw=.96), dress='uniform'),
 'devika': dict(skin='#d09a72', blush='#bb5340', brow='#2a1a14', lips='#a1343f', lash=1, face=dict(lid=22, tilt=.08, jaw=.94, smile=-.03, frown=.05, browh=.52), dress='shawl'),
 'leela': dict(skin='#a86a45', blush='#a03c2b', brow='#33231c', lips='#96453b', face=dict(lid=25, bag=-29, pouch=.02, cheek=1.15, tilt=-.14, smile=.03, frown=.04), dress='headscarf'),
 'sonam': dict(skin='#b1744b', blush='#aa4632', brow='#17100d', browt=.04, face=dict(lid=30, cheek=1.12, jaw=1.02, smile=.04, nose=1.05), dress='wool'),
 'zoya': dict(skin='#c68c63', blush='#b84a3c', brow='#1f1411', lips='#8d2a55', lash=1, iris='#5b3b1c', face=dict(lid=38, eye=1.12, jaw=.88, chin=.88, browh=.56, smile=.06), dress='puffer'),
 'mehra': dict(skin='#cf9a78', blush='#bb5846', brow='#eae5dc', browt=.06, face=dict(lid=20, bag=-27, pouch=.03, tilt=-.06, jaw=1.0, chin=1.15, nose=1.22, smile=.05, frown=.02), dress='robe'),
}
def dress(k, on):
    d = CAST[k]['dress']; g = GOLD(); wht = Mat('#f3ece0', .7, .4, .1, (1, .7, .6), sheen=.3).weave(40, .25); o = []
    if d == 'coat':
        t = torso(wht, .98); c = skinof(t); o = [t, *collar(Mat('#7c9bb0', .7, .3, .08).weave(44, .3)), *collar(wht, z=-1.66)]; o[-1].scale = o[-2].scale = (1.12, 1.12, 1.0); rub = Mat('#26333d', .35, .2, .05, coat=.5); o += placket(c, wht, Mat('#cfc3ad', .3, .5, .05))[:]
        o += [tube([(-.16, -.55, -3.0), (-.42, -.68, -2.55), (-.56, -.42, -1.95), (-.5, .2, -1.52), (0, .72, -1.42), (.5, .2, -1.52), (.56, -.42, -1.95), (.44, -.68, -2.5), (.4, -.74, -2.95)], .06, rub), at(cyl(.17, .1, Mat('#c9ccd0', .18, metal=1)), (.4, -.7, -3.08), (78, 0, 0))]
        o += bob(hairm('#e7e0d4', '#b9b0a4'), -.72, False, 30, .1, .16)+[*swept(hairm('#e7e0d4', '#b9b0a4'), .2, 34, drop=6)]+glasses('#7a3a22', .32)+stud(1, Mat('#f6efe2', .15, .8, .1, coat=1))+stud(-1, Mat('#f6efe2', .15, .8, .1, coat=1))
    if d == 'saree' or d == 'apron':
        main, edge = ('#a3161d', '#d79a2c') if d == 'saree' else ('#2c6b4a', '#c9892f'); bl = cloth('#7d1420' if d == 'saree' else '#7a3326', 44); sa = Mat(main, .42, .35, .12, (1, .5, .4), sheen=.9, coat=.1).weave(70, .18); e = Mat(edge, .35, metal=.7).weave(40, .5)
        t = torso(bl, .93); c = skinof(t); o = [t, drape(c, (-1.0, -3.4), (.72, -1.78), 1.6, sa, 6, .035, .08)]
        for w in (.78, -.78): a, b = Vector((-1.0, -3.4)), Vector((.72, -1.78)); q = Vector((-(b-a).y, (b-a).x)).normalized(); o.append(tube([(*(c(*(a.lerp(b, i/20)+q*w*(1-.35*i/20)), .12) or Vector((0, 2, -5))),) if (a.lerp(b, i/20)+q*w*(1-.35*i/20)).x > -1.0 else (-1.0, .0, -3.9) for i in range(21)], .055, e, 3))
        for i in range(18): a = .5+2.15*i/17; o.append(at(sphere(.05, g), (.62*math.sin(a-pi/2-.0), .2-.66*math.sin(a), -1.68-.3*math.sin(a))))
        h = hairm('#17100f') if d == 'saree' else hairm('#cfcac2', '#8c857d'); o += swept(h, .22, 36)+bun(h)+jhumka(1)+jhumka(-1); p = CASTON(0, .5, .02); o.append(at(sphere((.055, .02, .055), Mat('#8d0d16', .5)), p))
        if d == 'apron': o.append(at(sphere(.035, g), CASTON(.17, -.12, .01) or (.2, -1.05, -.12))); o += [drape(c, (0, -3.6), (0, -2.55), 1.5, wht, 3, .02, .22), band(c, (-.55, -2.56), (.55, -2.56), .22, wht, .07)]+[band(c, (s*.46, -2.56), (s*.4, -1.8), .19, wht, .055) for s in (1, -1)]
    if d == 'jacket':
        t = torso(cloth('#1f2f4a', 26), 1.06); c = skinof(t); sh = cloth('#e6ddd0', 50); o = [t, drape(c, (0, -3.5), (0, -1.7), .74, sh, 1, .0, .05), *collar(sh)]; lap = cloth('#1a2840', 26)
        for s in (1, -1): o.append(grid(lambda u, v, s=s: tuple(c(s*(.06+.36*(1-v)+.24*u*math.sin(pi*min(1, v*1.25+.12))), -3.35+1.55*(1-abs(v-1)) , .09+.05*u) or (0, 1, -3)), 14, 30, lap, solid=.05))
        o += curls(hairm('#120c0b', '#2a1a13'))+tache(hairm('#17100d'), CASTON, .36, .07, .045)
    if d == 'khaki':
        m = cloth('#9a8246', 30); t = torso(m, 1.07); c = skinof(t); o = [t, *collar(m), *placket(c, m, Mat('#4a2f1a', .3, coat=.4))]; o += [drape(c, (s*.62, -3.1), (s*.62, -2.55), .56, m, 1, .01, .06) for s in (1, -1)]+[band(c, (s*.62-.26, -2.62), (s*.62+.26, -2.62), .1, m, .045) for s in (1, -1)]; o += hat(Mat('#4b4026', .95, .3, .1, sheen=.9).grain(40, .5, .03), Mat('#2a1c10', .5))+sides(hairm('#d9d3c8'), 12, -18, 12)+tache(hairm('#e3ddd2'), CASTON, .46, .16, .07)
    if d == 'kurta':
        m = cloth('#e09a1e', 30, .4); t = torso(m, .9); c = skinof(t); o = [t, *placket(c, cloth('#b0641a', 40), Mat('#f2e2c0', .3, .5, .05), -1.9, -2.9, 3)]; sc_ = wool('#2f6f7c'); o += scarf(sc_, -1.55, .17, .55)+[drape(c, (-.5, -3.6), (-.34, -1.85), .46, sc_, 2, .04, .13)]; o += bob(hairm('#1b110e', '#3a2118'), -.82, True, 28, .1, -.02)+glasses('#20150f', .325, .03)
    if d == 'uniform':
        m = cloth('#8a1e22', 30); t = torso(m, .98); c = skinof(t); o = [t, at(lathe([(.5, 0), (.53, .12), (.52, .3), (.48, .32)], m, 64, 6), (0, .25, -1.72)), *placket(c, m, g, -1.95, -3.4, 5)]; o += [band(c, (s*.22, -2.0), (s*.3, -3.5), .03, g, .022) for s in (1, -1)]+[at(ring(.3, .035, g, sx=1.3, sy=.8), (1.08*s, .22, -1.83), (0, 14*s, 0)) for s in (1, -1)]; o += pillbox(m, g)+sides(hairm('#ece8df'), 14, -20, 16)+tache(hairm('#f1ede5'), CASTON, .56, .2, .085, 15)
    if d == 'shawl':
        m = cloth('#4b2246', 44); t = torso(m, .93); c = skinof(t); pas = Mat('#b6455a', .8, .5, .14, (1, .5, .5), sheen=1).weave(60, .2).grain(3, .4, .1); o = [t]; o += [drape(c, (s*.95, -3.9), (s*.38, -1.75), 1.05, pas, 4, .05, .12) for s in (1, -1)]; o += [tube([(*(c(s*(.95-.57*i/20)-s*.44, -3.9+2.15*i/20, .18) or Vector((0, 3, 0))),) for i in range(21)], .035, g, 3) for s in (1, -1)]
        pr = Mat('#f6efe2', .12, .9, .12, coat=1); o += [at(sphere(.075, pr), (.6*math.cos(a), .2+.7*math.sin(a)*1.0, -1.62+.3*math.sin(a))) for a in [pi+pi*i/15 for i in range(16)]]; h = hairm('#2a1916', '#5d4640'); o += swept(h, .3, 36, side=-1)+bob(h, -.62, False, 34, .1, .12)+stud(1, pr)+stud(-1, pr)
    if d == 'headscarf':
        m = wool('#2d6e62'); t = torso(m, .98); c = skinof(t); hm = Mat('#e0603c', .8, .6, .16, (1, .4, .25), sheen=.8).weave(46, .25).grain(4, .3, .08); o = [t, *hood(hm, c), *scarf(hm, -1.5, .16, .62)[:1]]; o += [drape(c, (-.55, -3.4), (-.2, -1.75), .6, hm, 3, .04, .1)]; o += strands([[tuple(hp(s*(4+i*3), 66, 1.0)), tuple(hp(s*(22+i*5), 50-i*2, 1.03)), tuple(hp(s*(52+i*4), 24-i, 1.02))] for s in (1, -1) for i in range(5)], hairm('#2a1c18', '#6d5f58'), .07); n = GOLD(); o.append(at(ring(.09, .014, n), (CASTON(.15, -.16, .01) or Vector((.17, -1, -.16))), (70, 0, 40)))
    if d == 'wool':
        m = wool('#4f5157'); t = torso(m, 1.04); o = [t, *scarf(wool('#e2a428'), -1.52, .21, .55)]; c = skinof(t); o += [drape(c, (.5, -3.5), (.3, -1.8), .5, wool('#e2a428'), 1, .0, .16)]; o += beanie(wool('#b5301f'), Mat('#f0e6d6', 1, .5, .1, sheen=1).grain(30, 1, .1)); o += strands([[tuple(hp(s*(10+i*9), 42, 1.03)), tuple(hp(s*(20+i*9), 30-i, 1.05)), tuple(hp(s*(26+i*9), 21-i*2, 1.05))] for s in (1, -1) for i in range(6)], hairm('#14100f'), .08)
        so = Mat('#1a1513', 1); CASTSK.mixto('#2a1d18', CASTSK.node('Math', {0: CASTSK.ball((.5, -.8, -.3), .05, .32, .9), 1: CASTSK.ramp(CASTSK.noise(6), .42, .6)}, operation='MULTIPLY').outputs[0])
    if d == 'puffer':
        m = Mat('#1b1d24', .38, .15, .08, coat=.25, sheen=.2).grain(7, .35, .05); rings = [((0, .25, -2.0-.34*i), ((1.0+.1*min(i, 2)), .66+.04*min(i, 2), .27)) for i in range(7)]; arms = [((1.12*s+.05*i*s, .22-.02*i, -2.2-.32*i), (.48, .48, .25), (0, 12*s, 0)) for s in (1, -1) for i in range(7)]; t = clay(rings+arms+[((0, .25, -1.9), (.75, .5, .3))], m, .045, 2); o = [t, tube([(.52*math.cos(a*2*pi/20), .25+.5*math.sin(a*2*pi/20), -1.62) for a in range(20)], .2, m, 4, True)]; c = skinof(t); o.append(band(c, (0, -1.9), (0, -3.7), .0, Mat('#c9ccd0', .25, metal=1), .035))
        hp_ = Mat('#e9e4f0', .3, coat=.5); o += [tube([(.72*math.cos(a), .2+.62*math.sin(a), -1.36) for a in [pi*.95+(pi*1.1)*-i/16 for i in range(17)]], .07, hp_)]+[at([cyl(.27, .16, hp_, .05), at(cyl(.2, .08, Mat('#6b3fd0', .6), .04), (0, 0, .13))], (.62*s, -.46, -1.6), (80, 0, 28*s)) for s in (1, -1)]; o = [q for l in o for q in (l if isinstance(l, list) else [l])]
        h = hairm('#3b1a4d', '#8d3fb3'); o += swept(h, .15, 34)+bob(h, -1.35, False, 32, .11, -.03)+[at(ring(.1, .016, GOLD()), (1.03, 0, -.34), (90, 0, 90))]
    if d == 'robe':
        m = cloth('#15141a', 34, .3); t = torso(m, 1.02); c = skinof(t); o = [t, drape(c, (0, -3.4), (0, -1.7), .6, wht, 1, 0, .05), *collar(wht)]; o += [drape(c, (s*.1, -2.75), (s*.07, -1.92), .26, wht, 1, .0, .13) for s in (1, -1)]
        for s in (1, -1): o.append(drape(c, (s*.62, -3.9), (s*.42, -1.75), .7, m, 3, .04, .1))
        st = Mat('#3a1d10', .25, coat=.7).wood('#1a0c06'); br = Mat('#c9c9cc', .2, metal=1); o += [tube([(1.02, -1.25, -3.9), (1.0, -1.22, -2.75)], .07, st), at(sphere((.17, .17, .16), br), (1.0, -1.22, -2.58)), at(ring(.085, .03, br), (1.0, -1.22, -2.78))]; hand = clay([((1.0, -1.1, -2.5), (.26, .24, .17))]+[q for i in range(4) for q in limb((.83+.115*i, -1.2, -2.42), (.85+.1*i, -1.42, -2.58), .075, .065, 4)]+limb((1.05, -.95, -2.6), (1.3, -.2, -3.1), .2, .26, 5), CASTSK, .03, 4); o += [hand, tube([(1.12, -.72, -2.72), (1.32, -.1, -3.2)], .33, m)]
        o += sides(hairm('#ece7de', '#cfc8bd'), 18, -26, 30)+glasses('#b08a3c', .3, .022, 1)
    return o
def props(k):
    g = GOLD(); bl = Mat('#17181c', .3, coat=.4); z = -3.55; o = []
    if k == 'bhola': o = [at([lathe([(0, .5), (.1, .49), (.2, .4), (.28, .16), (.4, .03), (.41, 0), (0, 0)], g, 64, 6), at(sphere(.07, g), (0, 0, .56)), at(cyl(.47, .06, Mat('#3a1d10', .3, coat=.5)), (0, 0, -.06))], (-.95, -1.3, z+.1))]
    if k == 'zoya': o = [at([box((.9, .45, .6), .07, bl), at(cyl(.24, .3, bl), (0, -.2, 0), (90, 0, 0)), at(sphere((.19, .05, .19), Mat('#27406a', .03, coat=1)), (0, -.49, 0)), at(box((.36, .3, .14), .04, bl), (0, 0, .34)), at(sphere(.045, Mat('#ff2a1a', .3, emit=6)), (.34, -.24, .2))], (-.9, -1.3, z+.34), (0, 0, 16))]
    if k == 'ira': o = [at([box((.5, .2, .95), .06, bl), at(box((.38, .02, .32), .01, Mat('#a8d8c0', .3, emit=1.2)), (0, -.1, .2)), at(sphere(.05, Mat('#ff2a1a', .3, emit=7)), (0, -.11, -.12))], (-.95, -1.25, z+.5), (-12, 0, 14))]
    if k == 'ponnamma': st = Mat('#c9ccd0', .22, metal=1); o = [at([lathe([(0, 0), (.3, 0), (.34, .05), (.32, .5), (.36, .56), (.3, .55), (.28, .5), (0, .48)], st, 64, 6)], (-.95, -1.3, z+.03))]
    if k == 'farida': le = Mat('#5b2c17', .45, .2, .05, coat=.3).grain(40, .4, .02); o = [at([box((.95, .45, .6), .12, le), at(tube([(-.2, 0, 0), (-.18, 0, .2), (.18, 0, .2), (.2, 0, 0)], .045, le), (0, 0, .28)), at(box((.07, .02, .24), .01, Mat('#efe6d6', .5)), (0, -.235, 0)), at(box((.24, .02, .07), .01, Mat('#efe6d6', .5)), (0, -.235, 0)), at(box((.14, .05, .1), .02, g), (0, -.22, .22))], (-.98, -1.25, z+.33), (0, 0, 14))]
    if k == 'thomas': o = [at([cyl(.24, .5, Mat('#d8d2c4', .25, .5, .1, coat=.8), .05), at(tube([(.22, 0, .1), (.42, 0, .14), (.42, 0, .36), (.22, 0, .4)], .045, Mat('#d8d2c4', .25, .5, .1, coat=.8)), (0, 0, 0)), at(cyl(.215, .01, Mat('#2a130a', .1)), (0, 0, .46))], (-.95, -1.3, z+.03))]
    if k == 'sonam': ba, en = Mat('#4a2c1a', .9).grain(9, 1, .06), Mat('#d8ab6e', .7, .4, .1).grain(24, .3); o = [at([cyl(.2, .95, ba, .03), at(cyl(.17, .97, en, .01), (0, 0, -.007))], p, (100, 0, r)) for p, r in (((-1.2, -1.15, z+.22), 20), ((-.78, -1.1, z+.22), 14), ((-1.0, -1.12, z+.57), 24))]
    if k == 'leela': lin_ = Mat('#f4ede0', .85, .5, .12, (1, .7, .6), sheen=.5).weave(50, .3); o = [at(box((.95, .6, .17), .08, lin_), (-.95, -1.25, z+.12+.17*i), (0, 0, 8+6*(i % 2))) for i in range(3)]
    if k == 'devika': o = [at([at(ring(.2, .028, g), (0, 0, .3), (90, 0, 0)), at([tube([(0, 0, .1), (0, 0, -.45)], .035, g), at(box((.16, .04, .05), .01, g), (.08, 0, -.4)), at(box((.12, .04, .05), .01, g), (.06, 0, -.28))], (-.03, 0, 0), (0, 14, 0)), at(box((.24, .05, .4), .03, Mat('#8a1e22', .4, .4, .08, coat=.5)), (.1, .03, -.12), (0, -18, 0))], (-.95, -1.5, z+.46), (-10, 0, 10))]
    if k == 'nandini': o = [at([lathe([(0, 0), (.1, 0), (.13, .1), (.1, .2), (.16, .34), (.13, .36), (0, .3)], g, 48, 6)], (-.95, -1.3, z+.03)), at(tube([(0, 0, 0, .05), (.0, 0, .08, .055), (0, 0, .2, .004)], .05, Mat('#ffb347', .5, emit=14)), (-.95, -1.3, z+.36))]
    if k == 'rohan': o = [at([lathe([(0, 0), (.25, .0), (.25, .02), (.03, .05), (.03, .42), (.2, .6), (.24, .85), (.2, 1.02), (.19, 1.02), (.22, .85), (.18, .62), (0, .5)], Mat('#ffffff', 0, trans=1), 64, 6), at(lathe([(0, .52), (.17, .62), (.215, .78), (0, .78)], Mat('#5b0812', .05, .2, .1, trans=.5), 48, 5), (0, 0, 0))], (-.95, -1.3, z+.03))]
    return [q for l in o for q in (l if isinstance(l, list) else [l])]
def plinth():
    w = Mat('#5a2c17', .3, coat=.6).wood('#2c130a', 2, (1, 1, 7)); o = [at(lathe([(0, 0), (2.02, 0), (2.06, .06), (2.02, .14), (1.86, .2), (1.84, .3), (1.92, .36), (1.9, .44), (1.8, .48), (0, .48)], w, 128, 6), (0, -.1, -4.0))]; o.append(at(ring(1.86, .035, GOLD(), 96), (0, -.1, -3.76))); return o

def lights(cutout=True):
    light('AREA', (-5, -7, 4.5), (0, 0, -1), 760, 3.2, '#ffe2bd'); light('AREA', (5.5, 4.5, 3.2), (0, 0, -.4), 1100, 1.6, '#ffb877'); light('AREA', (-5, 5, 2), (0, 0, -.8), 520, 2, '#8fb8ff'); light('AREA', (5, -7, -1), (0, 0, -1.4), 130, 5, '#a9c4ff'); world('#26303a', .55)
def person(k, pose):
    global CASTON, CASTSK
    c = CAST[k]; h, on = head(c, pose); CASTON = on; CASTSK = next(iter([]), None) or Wrap(h[0].data.materials[0]); b = dress(k, on)
    bpy.context.view_layer.update()
    for o in C.objects:       # the head is sculpted at the origin, then set down on the shoulders
        if not o.get('keep') and o.type in ('MESH', 'CURVE') and sum((o.matrix_world @ Vector(q)).z for q in o.bound_box)/8 > -1.25: at(o, (0, 0, -.45))
    return h+b
class Wrap(Mat):
    def __init__(s, m): s.m = m; s.t = m.node_tree; s.n = s.t.nodes; s.b = next(n for n in s.n if n.type == 'BSDF_PRINCIPLED'); s.col = s.b.inputs['Base Color'].default_value
FACE = (.28, .2, .72, .56)   # the part of the picture that changes when somebody blinks or talks; game.js lays it back over the same place
PAWN = {'p1': '#e8402a', 'p2': '#1a86c4', 'p3': '#f2a81d', 'p4': '#efe4cf', 'p5': '#1f9a55', 'p6': '#a44fc0'}
if __name__ == '__main__':
    global_cam = cam((0, -19, .1), (0, 0, -1.3), 104)
    lights()
    if name in PAWN:       # the players: one wax pawn each, so the light goes right through them
        h = PAWN[name]; r, g, b, _ = lin(h); m = Mat(h, .3, 1, 2.2, (max(r, .1), max(g, .1), max(b, .1)), coat=.3).grain(3, .2, .06); light('AREA', (3.5, 5, 2.5), (0, 0, -.6), 430, 1.4, '#ffd9a8'); light('AREA', (0, 6, -2.5), (0, 0, -2.5), 260, 2.5, '#ffe6c4')
        lathe([(0, -4), (1.72, -4), (1.86, -3.86), (1.84, -3.62), (1.66, -3.46), (1.6, -3.3), (1.36, -3.1), (1.0, -2.6), (.74, -1.9), (.62, -1.2), (.64, -.86), (.96, -.74), (1.02, -.6), (.92, -.46), (.62, -.38), (.58, -.26)], m, 160); at(sphere(1.02, m, 128), (0, 0, .5)); shoot(f'{out}/{name}.png', W, H, spp, True); sys.exit()
    keep = plinth(); z = -3.56
    for o in keep: o['keep'] = 1
    for pose in ('', 'blink', 'talk') if len(sys.argv) < 6 else ('',):
        for o in [o for o in C.objects if not o.get('keep') and o.type in ('MESH', 'CURVE')]: bpy.data.objects.remove(o)
        rnd.seed(name); person(name, pose); props(name); shoot(f'{out}/{name}{"-"+pose if pose else ""}.png', W, H, spp, True, crop=FACE if pose else None)
