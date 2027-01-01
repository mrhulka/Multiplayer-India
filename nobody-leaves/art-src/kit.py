# Shared sculpting kit for the pictures. Run with Blender's Python module: pip install bpy
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; C = bpy.context.collection; pi = math.pi
def lin(h): return tuple((c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2], 16)/255 for i in (1, 3, 5)))+(1,)
SK = (1, .3, .16)   # light travels furthest in red: skin, wax
class Mat:          # a principled material with a few node helpers
    def __init__(s, h, rough=.5, sss=0, scale=.2, radius=None, coat=0, metal=0, sheen=0, trans=0, emit=0, ior=1.45):
        s.m = bpy.data.materials.new('m'); s.m.use_nodes = True; s.t = s.m.node_tree; s.n = s.t.nodes; s.b = next((n for n in s.n if n.type == 'BSDF_PRINCIPLED'), None) or s.n.new('ShaderNodeBsdfPrincipled'); i = s.b.inputs; s.col = lin(h)
        for k, v in {'Base Color': s.col, 'Roughness': rough, 'Coat Weight': coat, 'Coat Roughness': .12, 'Metallic': metal, 'Sheen Weight': sheen, 'Sheen Roughness': .4, 'Transmission Weight': trans, 'IOR': ior}.items(): i[k].default_value = v
        if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = radius or SK; i['Subsurface Scale'].default_value = scale
        if emit: i['Emission Color'].default_value = s.col; i['Emission Strength'].default_value = emit
    def node(s, kind, inp={}, **kw):
        n = s.n.new('ShaderNode'+kind)
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in inp.items():
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, n.inputs[k])
            else: n.inputs[k].default_value = v
        return n
    def pos(s): return s.node('TexCoord').outputs['Object']
    def bump(s, h, strength, dist=.02):
        prev = s.b.inputs['Normal'].links; n = s.node('Bump', {'Height': h, 'Strength': strength, 'Distance': dist})
        if prev: s.t.links.new(prev[0].from_socket, n.inputs['Normal'])
        s.t.links.new(n.outputs[0], s.b.inputs['Normal']); return s
    def noise(s, scale, detail=4, vec=None, **k): return s.node('TexNoise', {'Scale': scale, 'Detail': detail, 'Vector': vec or s.pos(), **k}).outputs[0]
    def grain(s, scale=30, strength=.15, dist=.02): return s.bump(s.noise(scale), strength, dist)
    def mixto(s, h, fac):     # blend the base colour towards another by a mask
        i = s.b.inputs['Base Color']; cur = i.links[0].from_socket if i.links else i.default_value[:]; n = s.node('Mix', data_type='RGBA'); n.inputs['Factor'].default_value = 0
        s.t.links.new(fac, n.inputs[0]); a, b = [q for q in n.inputs if q.type == 'RGBA'][:2]; b.default_value = lin(h)
        if isinstance(cur, bpy.types.NodeSocket): s.t.links.new(cur, a)
        else: a.default_value = cur
        s.t.links.new([q for q in n.outputs if q.type == 'RGBA'][0], i); return s
    def ramp(s, v, a, b, lo=0, hi=1): return s.node('MapRange', {'Value': v, 'From Min': a, 'From Max': b, 'To Min': lo, 'To Max': hi}, interpolation_type='SMOOTHSTEP').outputs[0]
    def ball(s, c, r0, r1, amt=1): return s.ramp(s.node('VectorMath', {0: s.pos(), 1: c}, operation='DISTANCE').outputs['Value'], r0, r1, amt, 0)
    def weave(s, scale=60, strength=.3):
        w = [s.node('TexWave', {'Scale': scale, 'Vector': s.pos(), 'Distortion': .6, 'Detail': 1}, bands_direction=d).outputs['Fac'] for d in 'XZ']
        return s.bump(s.node('Math', {0: w[0], 1: w[1]}, operation='ADD').outputs[0], strength, .012)
    def knit(s, scale=9, strength=.8):
        v = s.node('Mapping', {'Vector': s.pos(), 'Scale': (1, 1, .62)}).outputs[0]
        return s.bump(s.node('TexWave', {'Scale': scale, 'Vector': v, 'Distortion': 3.2, 'Detail': 0, 'Detail Scale': 2.2}, bands_direction='X').outputs['Fac'], strength, .05)
    def wood(s, dark, scale=1.6, stretch=(1, 9, 9), strength=.12):
        v = s.node('Mapping', {'Vector': s.pos(), 'Scale': stretch}).outputs[0]; f = s.noise(scale, 8, v, Distortion=1.6); s.mixto(dark, s.ramp(f, .42, .66)); return s.bump(f, strength, .01)
def setm(o, m): o.data.materials.append(m.m if isinstance(m, Mat) else m); return o
def mesh(v, f, m, smooth=True):
    me = bpy.data.meshes.new('o'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('o', me); C.objects.link(o); setm(o, m)
    if smooth: me.shade_smooth()
    return o
def frombm(bm, m, smooth=True): me = bpy.data.meshes.new('o'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); C.objects.link(o); setm(o, m); (smooth and me.shade_smooth()); return o
def grid(f, nu, nv, m, close=False, solid=0):
    k = nu if close else nu-1; v = [f(u/k, w/(nv-1)) for w in range(nv) for u in range(nu)]; o = mesh(v, [(w*nu+u, w*nu+(u+1) % nu, (w+1)*nu+(u+1) % nu, (w+1)*nu+u) for w in range(nv-1) for u in range(k)], m)
    if solid: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = solid; s.offset = 0
    return o
def smooth(p, k=10):
    out = []
    for i in range(len(p)-1):
        a, b, c, e = p[max(i-1, 0)], p[i], p[i+1], p[min(i+2, len(p)-1)]
        for j in range(k): t = j/k; out.append(tuple(.5*((2*b[q])+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-e[q])*t*t+(3*b[q]-a[q]-3*c[q]+e[q])*t**3) for q in range(len(b))))
    return out+[tuple(p[-1])]
def lathe(prof, m, seg=96, k=10): p = smooth(prof, k) if k else prof; return grid(lambda u, w: (p[round(w*(len(p)-1))][0]*math.cos(u*2*pi), p[round(w*(len(p)-1))][0]*math.sin(u*2*pi), p[round(w*(len(p)-1))][1]), seg, len(p), m, True)
def tube(pts, r, m, k=12, loop=False):   # a point may carry its own radius: (x, y, z, r)
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 5; cu.use_fill_caps = True; s = cu.splines.new('POLY'); q = smooth([p if len(p) == 4 else (*p, r) for p in pts], k) if k else [(*p[:3], p[3] if len(p) == 4 else r) for p in pts]; s.points.add(len(q)-1)
    for a, b in zip(s.points, q): a.co = (*b[:3], 1); a.radius = max(b[3], .001)
    s.use_cyclic_u = loop; s.use_smooth = True; o = bpy.data.objects.new('t', cu); C.objects.link(o); return setm(o, m)
def ring(R, r, m, n=64, sx=1, sy=1): return tube([(R*sx*math.cos(a*2*pi/n), R*sy*math.sin(a*2*pi/n), 0) for a in range(n)], r, m, 0, True)
def box(size, bev, m, seg=4):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); bev and bmesh.ops.bevel(bm, geom=bm.edges[:]+bm.verts[:], offset=min(bev, min(size)*.49), segments=seg, profile=.5, affect='EDGES'); o = frombm(bm, m); return o
def cyl(r, h, m, bev=.02, seg=64): b = min(bev, r*.45, h*.45); return lathe([(0, 0), (r-b, 0), (r-b*.3, b*.3), (r, b), (r, h-b), (r-b*.3, h-b*.3), (r-b, h), (0, h)], m, seg, 0)
def sphere(r, m, seg=48): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2, radius=1); bmesh.ops.scale(bm, vec=(r,)*3 if not isinstance(r, tuple) else r, verts=bm.verts); return frombm(bm, m)
def at(o, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    M = Matrix.LocRotScale(Vector(loc), Euler([math.radians(a) for a in rot]), Vector(s if isinstance(s, tuple) else (s,)*3))
    def go(q): [go(k) for k in q] if isinstance(q, (list, tuple)) else setattr(q, 'matrix_world', M @ q.matrix_world)
    go(o); return o
def clay(parts, m, vox=.04, it=8, extra=()):   # lumps of clay pushed together and smoothed with a thumb
    bm = bmesh.new()
    for p in parts:
        c, r, rot = p[0], p[1], p[2] if len(p) > 2 else (0, 0, 0); g = bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=1)['verts']
        bmesh.ops.transform(bm, matrix=Matrix.LocRotScale(Vector(c), Euler([math.radians(a) for a in rot]), Vector(r if isinstance(r, tuple) else (r,)*3)), verts=g)
    o = frombm(bm, m); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.iterations = it; s.factor = .5
    d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); me.shade_smooth(); o.modifiers.clear(); o.data = me; return o
def limb(a, b, r0, r1=None, n=7): a, b = Vector(a), Vector(b); r1 = r1 or r0; return [(tuple(a.lerp(b, i/(n-1))), r0+(r1-r0)*i/(n-1)) for i in range(n)]
def cut(o, z): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, -1), clear_outer=True); bm.to_mesh(o.data); bm.free(); return o
def skinof(o):      # finds the front surface of a sculpted shape, so things can be laid on it
    d = bpy.context.evaluated_depsgraph_get(); t = BVHTree.FromObject(o, d); M = o.matrix_world.copy(); I = M.inverted()
    def f(x, z, off=0, y=-9, d=(0, 1, 0)): h = t.ray_cast(I @ Vector((x, y, z)), (I.to_3x3() @ Vector(d)).normalized()); return M @ h[0] + (M.to_3x3() @ h[1]).normalized()*off if h[0] else None
    f.near = lambda p, off=0: (lambda h: M @ h[0] + (M.to_3x3() @ h[1]).normalized()*off)(t.find_nearest(I @ Vector(p))); return f
def light(kind, loc, aim, e, size=1, h='#ffffff', spot=60):
    l = bpy.data.lights.new('l', kind); l.energy = e; l.color = lin(h)[:3]
    if kind == 'AREA': l.size = size
    elif kind == 'SUN': l.angle = math.radians(size)
    else: l.shadow_soft_size = size
    if kind == 'SPOT': l.spot_size = math.radians(spot); l.spot_blend = .6
    o = bpy.data.objects.new('l', l); C.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def cam(frm, aim, lens=50, fstop=0, focus=None):
    o = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(o); o.location = frm; o.rotation_euler = (Vector(aim)-Vector(frm)).to_track_quat('-Z', 'Y').to_euler(); o.data.lens = lens; sc.camera = o
    if fstop: o.data.dof.use_dof = True; o.data.dof.aperture_fstop = fstop; o.data.dof.focus_distance = (Vector(focus or aim)-Vector(frm)).length
    return o
def world(h, e): w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = next((n for n in w.node_tree.nodes if n.type == 'BACKGROUND'), None) or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = lin(h); b.inputs[1].default_value = e; return b
def shoot(path, W, H, spp, cutout=False, look='AgX', crop=None):   # crop: left, top, right, bottom, as parts of the picture
    r = sc.render; r.use_border = r.use_crop_to_border = bool(crop)
    if crop: r.border_min_x, r.border_max_y, r.border_max_x, r.border_min_y = crop[0], 1-crop[1], crop[2], 1-crop[3]
    r.engine = 'CYCLES'; y = sc.cycles; y.device = 'CPU'; y.samples = spp; y.use_adaptive_sampling = True; y.adaptive_threshold = .02; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.max_bounces = 7; y.diffuse_bounces = 3; y.glossy_bounces = 3; y.transmission_bounces = 5; y.transparent_max_bounces = 8; y.caustics_reflective = y.caustics_refractive = False; y.sample_clamp_indirect = 4
    r.threads_mode = 'FIXED'; r.threads = THREADS; r.use_persistent_data = True; r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100; r.film_transparent = cutout; sc.view_settings.view_transform = look; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA' if cutout else 'RGB'; r.filepath = path; bpy.ops.render.render(write_still=True)
THREADS = int(__import__("os").environ.get("T", 4))
