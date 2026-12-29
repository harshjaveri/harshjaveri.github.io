"""Renders the project artwork with Blender's Python module (pip install bpy).
usage: python render.py <scene> <out.png> [samples] [quad.json]"""
import bpy, sys, math, json, random
from mathutils import Vector, Matrix
A = sys.argv; scene, out = A[1], A[2]; S = int(A[3]) if len(A) > 3 else 96
quad = A[4] if len(A) > 4 else 'quad.json'
random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection
GREEN = (.035, 1, .05)

def mat(name, c, rough=.5, metal=0, emit=0, coat=0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    return m
BLACK = lambda: mat('black', (.012, .013, .012), .42)
DARK = lambda: mat('dark', (.035, .038, .036), .5)
GREY = lambda: mat('grey', (.16, .17, .165), .45)
STEEL = lambda: mat('steel', (.62, .64, .63), .28, 1)
WHITE = lambda: mat('white', (.78, .8, .77), .55)
GLOW = lambda e=6: mat(f'glow{e}', GREEN, .5, 0, e)
WGLOW = lambda e=4: mat(f'wglow{e}', (1, 1, .97), .5, 0, e)

def add(o, m=None, bevel=0, smooth=False):
    if m: o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    if smooth: o.data.shade_smooth()
    return o
def box(p, s, m, bevel=.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object
    o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return add(o, m, bevel)
def cyl(p, r, h, m, rot=(0, 0, 0), bevel=0, v=64):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=p, rotation=rot, vertices=v); o = bpy.context.object
    o.data.shade_auto_smooth(angle=.6) if hasattr(o.data, 'shade_auto_smooth') else None
    return add(o, m, bevel)
def ball(p, r, m, s=(1, 1, 1), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=p, segments=seg, ring_count=seg // 2); o = bpy.context.object; o.scale = s
    return add(o, m, 0, True)
def line(pts, r, m, cyclic=False):
    c = bpy.data.curves.new('l', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3
    s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = cyclic
    for q, p in zip(s.points, pts): q.co = (*p, 1)
    o = bpy.data.objects.new('l', c); col.objects.link(o); c.materials.append(m); return o
def area(p, target, size, power, c=(1, 1, 1), size_y=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.color = c; l.size = size
    if size_y: l.shape = 'RECTANGLE'; l.size_y = size_y
    o = bpy.data.objects.new('a', l); o.location = p
    o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(o); return o
def cam(p, target, lens=50, f=0):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); o.location = p
    o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(o); sc.camera = o
    if f: c.dof.use_dof = True; c.dof.focus_distance = (Vector(target) - Vector(p)).length; c.dof.aperture_fstop = f
    return o
def floor(rough=.38, c=(.010, .011, .010)):
    bpy.ops.mesh.primitive_plane_add(size=200); return add(bpy.context.object, mat('floor', c, rough))
def world(v=.012):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (v, v * 1.05, v, 1)
def render(path, w=1600, h=1200, samples=S, transparent=False):
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = samples; c.use_denoising = True; c.max_bounces = 6
    c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.film_transparent = transparent
    sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = .15
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def nav():
    floor(.5); world(.02)
    for i in range(-16, 17):
        line([(i * .5, -8, .001), (i * .5, 8, .001)], .002, GREY()); line([(-8, i * .5, .001), (8, i * .5, .001)], .002, GREY())
    walls = [(-3, 1.6, 2.6, .12), (-.4, 2.5, .12, 1.9), (2.2, .2, .12, 2.6), (.9, -1.1, 2.7, .12), (3.4, 2.4, 2.3, .12),
             (-3.6, -1.5, .12, 2.6), (-2.3, -2.7, 2.6, .12), (1.7, 3.6, 4.2, .12), (3.9, -2.1, 1.5, .12)]
    crates = [(-1.9, .1, .55, .55), (3.6, .7, .6, .6), (.7, 1.0, .4, .4), (1.2, -2.7, .6, .45), (-4.6, .4, .5, .5)]
    for x, y, w, d in walls: box((x, y, .3), (w, d, .6), GREY(), .015)
    for x, y, w, d in crates: box((x, y, .2), (w, d, .4), DARK(), .03)
    rects = [(x - w / 2, y - d / 2, x + w / 2, y + d / 2) for x, y, w, d in walls + crates]
    P = [(-1.0, -1.9), (-1.5, -1.2), (-1.2, -.6), (-.7, -.1), (-.1, .3), (.1, .9), (.2, 1.6), (.7, 2.1), (1.4, 2.2), (1.9, 2.0), (2.7, 1.75), (3.3, 1.7)]
    def spline(P, n=14):
        r = []
        for i in range(len(P) - 1):
            a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
            for k in range(n):
                t = k / n; r.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
        return r + [P[-1]]
    pts = spline(P); line([(x, y, .015) for x, y in pts], .022, GLOW(5))
    for r in (.16, .28): line([(3.3 + r * math.cos(a / 24 * math.tau), 1.7 + r * math.sin(a / 24 * math.tau), .015) for a in range(24)], .012, WGLOW(3), True)
    rx, ry = P[0]; yaw = math.atan2(.7, -.5)
    m = bpy.data.meshes.new('d'); me = []
    for k in range(420):
        a = k / 420 * math.tau; dx, dy = math.cos(a), math.sin(a); best = 7
        for x0, y0, x1, y1 in rects:
            tx = sorted(((x0 - rx) / (dx or 1e-9), (x1 - rx) / (dx or 1e-9))); ty = sorted(((y0 - ry) / (dy or 1e-9), (y1 - ry) / (dy or 1e-9)))
            t0, t1 = max(tx[0], ty[0]), min(tx[1], ty[1])
            if 0 < t0 < t1: best = min(best, t0)
        if best < 7: me.append((rx + dx * (best - .012), ry + dy * (best - .012)))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.022, segments=8, ring_count=6); base = bpy.context.object; base.data.materials.append(GLOW(9)); base.location = (*me[0], .31)
    for x, y in me[1:]:
        o = bpy.data.objects.new('h', base.data); o.location = (x, y, .31); col.objects.link(o)
    def L(x, y, z): c, s = math.cos(yaw), math.sin(yaw); return (rx + c * x - s * y, ry + s * x + c * y, z)
    cyl(L(0, 0, .17), .27, .13, WHITE(), bevel=.02); cyl(L(0, 0, .26), .25, .02, DARK()); cyl(L(0, 0, .30), .09, .09, BLACK(), bevel=.01); cyl(L(0, 0, .31), .092, .014, GLOW(8))
    for s in (-1, 1): cyl(L(0, s * .27, .09), .09, .05, BLACK(), rot=(math.pi / 2, 0, yaw), bevel=.01)
    ball(L(.2, 0, .045), .045, STEEL())
    area((-5, -5, 7), (0, 0, 0), 4, 420); area((6, 5, 5), (0, 0, 0), 5, 180, (.55, 1, .6))
    cam((-4.4, -7.0, 5.6), (.15, .05, 0), 42, 0)

def inspect():
    floor(.3); world(.014)
    for y in (-.62, .62): box((0, y, .55), (9, .1, .22), GREY(), .02)
    box((0, 0, .56), (9, 1.12, .1), mat('belt', (.02, .021, .02), .75), .02)
    for x in range(-4, 5): box((x * .98, 0, .612), (.012, 1.12, .004), DARK(), 0)
    for x in (-3, 0, 3):
        for y in (-.62, .62): box((x, y, .22), (.12, .1, .45), DARK(), .01)
    def pen(x, y, a, bad=False):
        d = (math.cos(a), math.sin(a)); R = (0, math.pi / 2, a); z = .68
        at = lambda t: (x + d[0] * t, y + d[1] * t, z)
        cyl(at(0), .05, .62, WHITE(), R, .006); cyl(at(-.38), .054, .2, mat('cap', (.03, .12, .04), .35, 0, 0, .5) if not bad else DARK(), R, .008)
        bpy.ops.mesh.primitive_cone_add(radius1=.05, radius2=.012, depth=.14, location=at(.38), rotation=R); add(bpy.context.object, STEEL())
        if bad: cyl(at(.12), .053, .05, BLACK(), R); box(at(.02), (.07, .02, .104), BLACK(), 0, (0, 0, a + .7))
    pen(-2.75, .05, 1.45); pen(-1.35, -.03, 1.62); pen(0, 0, 1.5, True); pen(1.45, .04, 1.6)
    def frame(x, w, d, m, z=.80):
        k = .13
        for sx in (-1, 1):
            for sy in (-1, 1): line([(x + sx * (w - k), sy * d, z), (x + sx * w, sy * d, z), (x + sx * w, sy * (d - k), z)], .009, m)
    frame(0, .3, .56, WGLOW(7)); frame(-1.35, .26, .54, GLOW(7)); frame(1.45, .26, .54, GLOW(7)); frame(-2.75, .26, .54, GLOW(7))
    for y in (-.95, .95): box((0, y, 1.2), (.09, .09, 2.4), GREY(), .01)
    box((0, 0, 2.38), (.1, 2.0, .1), GREY(), .01); box((0, 0, 2.18), (.34, .34, .3), BLACK(), .03); cyl((0, 0, 1.98), .11, .14, STEEL(), bevel=.01); cyl((0, 0, 1.905), .085, .01, mat('lens', (.01, .03, .015), .05, 0, 0, 1))
    line([(.24 * math.cos(a / 40 * math.tau), .24 * math.sin(a / 40 * math.tau), 1.98) for a in range(40)], .022, WGLOW(14), True)
    for x in (-.62, 2.1):
        for y in (-.74, .74): box((x, y, .78), (.1, .12, .24), BLACK(), .01); ball((x, y * .92, .82), .025, GLOW(12))
        line([(x, -.68, .82), (x, .68, .82)], .004, GLOW(4))
    box((3.0, .78, .82), (.26, .2, .34), mat('servo', (.03, .1, .05), .3), .02); cyl((3.0, .7, 1.01), .06, .05, WHITE()); box((2.78, .3, .8), (.05, .95, .24), STEEL(), .01, (0, 0, -.5))
    box((-.1, -1.62, .06), (1.1, .56, .03), mat('pcb', (.012, .05, .02), .4), .01); box((.18, -1.62, .1), (.4, .3, .05), STEEL(), .01)
    for i in range(12): box((-.55 + i * .075, -1.4, .1), (.035, .035, .1), BLACK(), 0)
    ball((-.5, -1.75, .09), .02, GLOW(14))
    area((-3, -4, 5), (0, 0, .5), 3, 300); area((4, 3.5, 3.4), (0, 0, .6), 4, 190, (.5, 1, .55)); area((0, 0, 1.9), (0, 0, 0), .5, 14)
    cam((-3.5, -4.6, 3.1), (.1, -.1, .78), 46, 5.6)

def load_quad(explode=0):
    q = json.load(open(quad)); M = {}
    look = {'battery': mat('bat', (.02, .55, .05), .35, 0, 0, .6), 'propeller': mat('prop', (.03, .032, .031), .3, 0, 0, .5), 'motor': STEEL(), 'circuit': mat('pcb', (.015, .07, .025), .4),
            'electrical connector': mat('esc', (.09, .095, .09), .35), 'electrical connector2': BLACK(), '8rods': BLACK(), 'part8': STEEL(), 'part6': STEEL(), 'part5': STEEL(), 'spider arm': mat('arm', (.055, .058, .056), .45), }
    z = {'spider top 2': .055, 'battery': .11, 'circuit': .03, 'Part2': -.045, 'part6': .0, '8rods': .045, 'electrical connector2': .045}
    root = bpy.data.objects.new('root', None); col.objects.link(root); K = 10
    objs = []
    for nm, n, mr, t in q['inst']:
        if mr not in M:
            V, F = q['geo'][mr]; me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); me.validate()
            import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
            me.materials.append(look.get(n, STEEL() if ('pan' in n or 'hex' in n) else mat('plate', (.04, .042, .04), .45))); M[mr] = me
        o = bpy.data.objects.new(nm, M[mr]); col.objects.link(o); o.parent = root
        bpy.context.view_layer.objects.active = o
        T = Matrix([list(r) for r in t]).transposed()
        c = T @ (sum((Vector(v.co) for v in M[mr].vertices), Vector()) / len(M[mr].vertices))
        r = Vector((c.x, c.y, 0)); d = Vector((0, 0, 0))
        if n in z and r.length < .05: d.z = z[n]
        elif r.length > .035 and n not in ('Part2', 'spider top 2'):
            d = r.normalized() * .045; d.z = {'propeller': .085, 'part5': .055, 'motor': .028, 'part8': -.03, 'electrical connector': -.02}.get(n, 0)
            if ('pan' in n or 'hex' in n): d.z = .03 if c.z > .02 else -.03
        elif 'pan' in n or 'hex' in n: d.z = .08 if c.z > .02 else -.075
        objs.append((o, T, d))
    for me in M.values():
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); 
        if hasattr(me, 'set_sharp_from_angle'): me.set_sharp_from_angle(angle=.6)
    root.scale = (K,) * 3
    def pose(e):
        for o, T, d in objs: o.matrix_basis = Matrix.Translation(d * e) @ T
    pose(explode); return root, pose

def quadshot():
    root, _ = load_quad(0); root.location = (0, 0, .95); root.rotation_euler = (math.radians(9), math.radians(-7), math.radians(24)); floor(.55); world(.012)
    for i in range(-20, 21):
        line([(i * .5, -10, .001), (i * .5, 10, .001)], .0015, DARK()); line([(-10, i * .5, .001), (10, i * .5, .001)], .0015, DARK())
    for r in (.5, .56): line([(r * math.cos(a / 60 * math.tau), r * math.sin(a / 60 * math.tau), .004) for a in range(60)], .006, GLOW(4), True)
    area((-2.5, -2.5, 4), (0, 0, .8), 2.2, 170); area((3.4, 2.2, 3.4), (0, 0, .9), 2, 120, (.4, 1, .45)); area((0, -1, 5), (0, 0, 1), 1.2, 60)
    cam((-1.8, -5.1, 2.6), (0, 0, .74), 49, 8)

def explode():
    root, pose = load_quad(0); world(.02)
    area((-2.5, -3, 4), (0, 0, .2), 2.4, 200); area((3.4, 3, 2.4), (0, 0, .2), 3, 200, (.4, 1, .45)); area((0, -4, .6), (0, 0, .2), 3, 40)
    cam((0, -7.2, 3.9), (0, 0, .28), 50)
    N = 28
    for f in range(N):
        t = f / (N - 1); e = t * t * (3 - 2 * t)
        pose(e); root.rotation_euler = (0, 0, math.radians(20 + 70 * t)); render(f'{out}{f:02d}.png', 1120, 840, S, True)
    sys.exit()

def rag():
    floor(.25); world(.02)
    def page(x, y, a, hits=(), w=1.05, h=1.45, z=0, seed=0, big=False):
        r = random.Random(seed); R = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.radians(-9), 4, 'X')
        o = box((0, 0, 0), (w, .012, h), mat('paper', (.30, .315, .305), .7) if not big else mat('paper2', (.62, .64, .62), .7), .003); o.matrix_world = R @ Matrix.Translation((0, 0, h / 2 + .02))
        ends = []; yy = h - .16; i = 0
        t = box((0, 0, 0), (w * .5, .004, .06), BLACK(), 0); t.matrix_world = R @ Matrix.Translation((-w * .18, -.009, yy)); yy -= .15
        while yy > .1:
            L = w * (.78 if r.random() > .25 else r.uniform(.3, .6)); hit = i in hits
            b = box((0, 0, 0), (L, .006 if hit else .003, .05 if hit else .026), GLOW(4) if hit else mat('ink', (.09, .095, .09), .8), 0)
            b.matrix_world = R @ Matrix.Translation((-w * .39 + L / 2, -.010, yy))
            if hit: ends.append(R @ Vector((-w * .39 + L, -.02, yy)))
            yy -= .078; i += 1
            if r.random() < .13: yy -= .06
        return ends
    E = []
    for k in range(9):
        x = -3.3 + k * .82; y = 1.7 - .13 * abs(k - 4) * -1 + (k % 2) * .5; H = {1: (4,), 3: (9,), 5: (2,), 7: (7,)}.get(k, ())
        E += page(x, y + .4, math.radians((4 - k) * 5), H, seed=k)
    for k in range(8): page(-3.7 + k * 1.05, 3.6, math.radians(random.uniform(-6, 6)), seed=40 + k)
    ans = page(0, -1.0, 0, (3, 6, 9, 12), 1.5, 1.75, 0, 77, True)
    for a, b in zip(E, sorted(ans, key=lambda v: -v.z)):
        p = [a, a + Vector((0, -.6, .35)), b + Vector((.8 if a.x > 0 else -1.95, -.12, .12)), b if a.x > 0 else b + Vector((-1.18, 0, 0))]
        pts = [((1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]) for t in [i / 40 for i in range(41)]]
        line([tuple(v) for v in pts], .007, GLOW(5))
    area((-3, -5, 5), (0, 0, .7), 3, 260); area((4, 4.5, 4), (0, 1, .7), 4, 130, (.45, 1, .5))
    cam((-1.7, -6.3, 2.5), (0, .4, .84), 48, 4)

def rfid():
    floor(.28); world(.014)
    pcb = mat('pcbk', (.012, .045, .02), .35, 0, 0, .4); cu = mat('cu', (.35, .55, .3), .3, 1)
    box((0, 0, .06), (1.5, 2.2, .05), pcb, .02)
    for i in range(5):
        a, b = .62 - i * .055, .72 - i * .055; line([(-a, -b + .28, .09), (a, -b + .28, .09), (a, b + .28, .09), (-a, b + .28, .09)], .010, cu, True)
    box((0, -.78, .11), (.3, .3, .06), BLACK(), .01); box((.42, -.72, .11), (.2, .1, .07), STEEL(), .01)
    for i in range(8): box((-.45 + i * .13, -1.02, .14), (.04, .04, .16), STEEL(), 0)
    for x in (-.62, .62):
        for y in (-.98, .98): cyl((x, y, .087), .06, .006, STEEL())
    for k, r in enumerate((.45, .75, 1.05, 1.4)): line([(r * math.cos(a / 90 * math.tau), .28 + r * math.sin(a / 90 * math.tau), .22 + k * .13) for a in range(90)], .009 - k * .0013, GLOW([9, 6, 4, 2][k]), True)
    card = box((0, 0, 0), (1.71, 1.08, .025), WHITE(), .012); T = Matrix.Translation((.08, .34, 1.12)) @ Matrix.Rotation(math.radians(24), 4, 'Z') @ Matrix.Rotation(math.radians(-14), 4, 'X') @ Matrix.Rotation(math.radians(8), 4, 'Y')
    card.matrix_world = T
    for p, s, m in [((-.55, .3, .015), (.4, .22, .004), BLACK()), ((-.38, -.02, .015), (.74, .04, .004), GREY()), ((-.48, -.12, .015), (.54, .04, .004), GREY()), ((.55, -.36, .015), (.4, .09, .004), GLOW(3))]:
        o = box((0, 0, 0), s, m, 0); o.matrix_world = T @ Matrix.Translation(p)
    e = Matrix.Translation((-2.1, .7, 0)) @ Matrix.Rotation(math.radians(18), 4, 'Z')
    for p, s, m in [((0, 0, .06), (.85, 1.7, .05), pcb), ((0, .42, .12), (.55, .7, .07), STEEL()), ((0, -.76, .11), (.24, .18, .08), STEEL()), ((-.38, 0, .13), (.05, 1.5, .12), BLACK()), ((.38, 0, .13), (.05, 1.5, .12), BLACK()), ((-.15, -.35, .1), (.16, .16, .04), BLACK())]:
        o = box((0, 0, 0), s, m, .008); o.matrix_world = e @ Matrix.Translation(p)
    for i in range(5):
        s = Vector((-1.72 + i * .02, .1 + i * .13, .2)); t = Vector((-.45 + i * .13, -1.05, .2))
        line([tuple(s.lerp(t, k / 24) + Vector((0, -.55 * math.sin(k / 24 * math.pi) * (1 + i * .12), .28 * math.sin(k / 24 * math.pi)))) for k in range(25)], .017, [DARK(), GREY(), mat('wg', (.02, .3, .04), .4), DARK(), WHITE()][i])
    area((-3, -3.5, 4.5), (0, 0, .4), 2.5, 230); area((3.4, 3, 3), (0, 0, .5), 3, 90, (.45, 1, .5))
    cam((-1.9, -4.7, 3.7), (-.45, .1, .42), 52, 7)

def mask():
    floor(.35); world(.014)
    skin = mat('skin', (.10, .105, .10), .5); fab = mat('fab', (.72, .75, .72), .8)
    def head(x, y, a, m, s=1):
        R = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(s, 4)
        h = ball((0, 0, 0), .5, skin, seg=96)
        for v in h.data.vertices:
            z = v.co.z; k = 1 - .30 * max(0, -z / .5) ** 1.5; v.co.x *= .82 * k; v.co.y *= .95 * (1 - .16 * max(0, -z / .5)); v.co.z *= 1.28
            d = math.exp(-((v.co.x / .07) ** 2 + ((v.co.z + .05) / .13) ** 2)); v.co.y -= .10 * d if v.co.y < 0 else 0
            e = math.exp(-(((abs(v.co.x) - .17) / .10) ** 2 + ((v.co.z - .11) / .065) ** 2)); v.co.y += .055 * e if v.co.y < 0 else 0
        h.matrix_world = R @ Matrix.Translation((0, 0, 1.75))
        n = cyl((0, 0, 0), .2, .7, skin, bevel=0); n.matrix_world = R @ Matrix.Translation((0, .06, 1.05))
        sh = ball((0, 0, 0), .5, skin, seg=64); sh.matrix_world = R @ Matrix.Translation((0, .08, .42)) @ Matrix.Diagonal((1.62, .8, 1.0, 1))
        if m:
            import bmesh; b = bmesh.new(); b.from_mesh(h.data)
            bmesh.ops.delete(b, geom=[f for f in b.faces if not (f.calc_center_median().y < -.02 and -.50 < f.calc_center_median().z < -.01)], context='FACES')
            for v in b.verts:
                p = v.co; v.co = p + Vector((p.x * .06, -.045 - .02 * math.cos(p.z * 60), 0))
            me = bpy.data.meshes.new('m'); b.to_mesh(me); o = bpy.data.objects.new('m', me); col.objects.link(o); me.materials.append(fab); me.shade_smooth(); o.matrix_world = R @ Matrix.Translation((0, 0, 1.75))
            sm = o.modifiers.new('s', 'SOLIDIFY'); sm.thickness = .02
            for sx in (-1, 1): 
                for zz in (-.02, -.33):
                    w = line([(sx * (.40 - (.08 if zz < -.1 else 0)), -.10, zz), (sx * (.425 - (.05 if zz < -.1 else 0)), .05, zz * .6), (sx * .41, .16, -.08)], .008, fab); w.matrix_world = R @ Matrix.Translation((0, 0, 1.75))
        g = GLOW(7) if m else WGLOW(6); k = .16; W, Z0, Z1 = .56, 1.0, 2.5
        for sx in (-1, 1):
            for z, dz in ((Z0, k), (Z1, -k)):
                w = line([(sx * (W - k), -.75, z), (sx * W, -.75, z), (sx * W, -.75, z + dz)], .011, g); w.matrix_world = R
    head(-1.75, .35, .30, True); head(0, -.25, .05, True, 1.06); head(1.75, .35, -.28, False)
    for i, x in enumerate((-2.9, -.95, .95, 2.9)):
        ball((x, 2.6, 1.6), .5, skin, (.85, .9, 1.2)); ball((x, 2.65, .4), .5, skin, (1.6, .8, 1))
    area((-3, -4, 4.5), (0, 0, 1.6), 2, 260); area((3.5, 3.4, 3.4), (0, 0, 1.5), 3, 300, (.4, 1, .45)); area((3, -4, 1.5), (0, 0, 1.5), 3, 40)
    cam((-.55, -7.2, 1.95), (0, 0, 1.55), 52, 4)

def hoarding():
    floor(.16); world(.016)
    def board(x, y, a, s, stripes):
        R = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(s, 4)
        def B(p, d, m, bv=.01): o = box((0, 0, 0), d, m, bv); o.matrix_world = R @ Matrix.Translation(p)
        for px in (-1.5, 1.5): B((px, .2, 1.1), (.14, .14, 2.2), GREY())
        B((0, .1, 3.1), (4.4, .14, 2.1), DARK()); B((0, .02, 3.1), (4.24, .03, 1.94), stripes)
        for k in range(3): B((0, .24, 2.3 + k * .75), (4.3, .06, .06), GREY(), 0)
        for px in (-1.5, -.5, .5, 1.5): B((px, -.32, 1.92), (.03, .75, .03), GREY(), 0); B((px, -.68, 1.98), (.26, .1, .08), BLACK())
        return R
    R = board(-.3, 0, math.radians(16), 1, mat('lit', (.9, 1, .9), .6, 0, 1.4))
    def P(p, d, m): o = box((0, 0, 0), d, m, 0); o.matrix_world = R @ Matrix.Translation(p)
    P((-1.05, 0, 3.1), (2.14, .012, 1.94), GLOW(1)); P((.95, -.002, 3.5), (1.5, .012, .2), BLACK()); P((.72, -.002, 3.18), (1.04, .012, .2), BLACK()); P((.5, -.002, 2.55), (.6, .012, .07), GREY())
    for k in range(4): 
        o = cyl((0, 0, 0), .62 - k * .15, .012 + k * .003, BLACK() if k % 2 == 0 else GLOW(1), v=96); o.matrix_world = R @ Matrix.Translation((-1.05, -.002, 3.1)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    board(4.6, 5.5, math.radians(-14), .9, mat('lit2', (.5, .55, .5), .6, 0, .5)); board(-6.2, 7, math.radians(24), .9, GLOW(1))
    for k in range(9): box((2.6 + k * .1, -7 + k * 2.4, .004), (.09, 1.1, .006), mat('road', (.6, .62, .6), .7, 0, .12), 0)
    for k in range(5):
        x, y = 4.2 + k * .35, -2 + k * 3.2; cyl((x, y, 1.6), .04, 3.2, GREY()); box((x - .4, y, 3.2), (.9, .08, .05), GREY(), 0); box((x - .7, y, 3.16), (.3, .1, .03), WGLOW(12), 0)
    pts = [(.9 + k * .1, -8 + k * 1.2, .55) for k in range(16)]
    line(pts, .012, WGLOW(6)); line([(x + .5, y, z + .05) for x, y, z in pts], .009, WGLOW(4)); line([(x + 3.2, y, z) for x, y, z in pts], .009, GLOW(5))
    area((-2, -4, .8), (-.3, 0, 3), 1.5, 60); area((5, 6, 6), (0, 0, 2), 4, 160, (.45, 1, .5)); area((-6, -4, 6), (0, 0, 2), 3, 120)
    cam((-1.7, -8.4, 1.35), (.35, 0, 2.35), 36, 0)

dict(nav=nav, inspect=inspect, quad=quadshot, explode=explode, rag=rag, rfid=rfid, mask=mask, hoarding=hoarding)[scene]()
render(out)
