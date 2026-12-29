# SEA 6.0 in Blender, from the dimensions in the site's rov.js. 1 unit = 100 mm, x forward, y left, z up.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Quaternion
S = .01; U = math.sqrt(.5); DX, DY = 95, 115; ARM = 124; HALF = 62; TOP = 92; BOT = -92

SCREWS = []
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, color, rough=.4, metal=0, coat=0, trans=0, ior=1.45, emit=None, estr=0, bump=0, bscale=900):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .08; b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = estr
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; t.inputs['Detail'].default_value = 2; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .004
        c = n.new('ShaderNodeTexCoord'); L = m.node_tree.links; L.new(c.outputs['Object'], t.inputs['Vector']); L.new(t.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    return m

class B:
    pass

def build():
    M = B()
    M.white = mat('hdpe', (.80, .82, .85), .36, bump=.12, bscale=60); M.black = mat('black', (.010, .011, .013), .34, coat=.25, bump=.10, bscale=90)
    M.blue = mat('blue', (.012, .085, .70), .30, coat=.55); M.anod = mat('anod', (.02, .13, .80), .26, metal=.75, coat=.2)
    M.steel = mat('steel', (.72, .73, .75), .22, metal=1); M.gold = mat('gold', (.85, .55, .18), .3, metal=1)
    M.rubber = mat('rubber', (.012, .012, .013), .62); M.pcb = mat('pcb', (.008, .055, .16), .42, coat=.4); M.green = mat('green', (.01, .13, .05), .42, coat=.4)
    M.chip = mat('chip', (.016, .016, .018), .45); M.red = mat('red', (.62, .012, .02), .35, coat=.3); M.wrap = mat('wrap', (.015, .10, .62), .38, coat=.6); M.wlabel = mat('wlabel', (.8, .8, .82), .5)
    M.lens = mat('lens', (.004, .005, .01), .04, coat=1); M.led = mat('led', (1, 1, 1), .4, emit=(.85, .92, 1), estr=5); M.ledb = mat('ledb', (.1, .3, 1), .4, emit=(.08, .25, 1), estr=9)
    M.blade = mat('blade', (.015, .10, .75), .28, coat=.4)
    g = bpy.data.materials.new('acrylic'); g.use_nodes = True; nt = g.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.80, .88, .97, 1)
    gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .03; fr = nt.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.85; mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(fr.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2]); ad = nt.nodes.new('ShaderNodeAddShader'); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (.22, .46, 1, 1); lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3.2; ml = nt.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = .55
    nt.links.new(lw.outputs['Facing'], pw.inputs[0]); nt.links.new(pw.outputs[0], ml.inputs[0]); nt.links.new(ml.outputs[0], em.inputs[1]); nt.links.new(mx.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], o.inputs[0]); M.glass = g
    w = bpy.data.materials.new('window'); w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); gl = nt.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .02; fr = nt.nodes.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.18; mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(fr.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(gl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs[0]); M.window = w
    col = bpy.context.scene.collection
    G = {}
    def group(name, parent=None):
        e = bpy.data.objects.new(name, None); col.objects.link(e); e.parent = parent; G[name] = e; return e
    root = group('root')
    def obj(name, me, m, parent, smooth=35, bevel=0, mw=None):
        o = bpy.data.objects.new(name, me); col.objects.link(o); o.data.materials.clear(); o.data.materials.append(m); o.parent = parent
        if mw is not None: o.matrix_local = mw
        if bevel:
            b = o.modifiers.new('b', 'BEVEL'); b.width = bevel * S; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(38); b.harden_normals = False
        if smooth: me.shade_smooth(); 
        if smooth and smooth < 180:
            me.set_sharp_from_angle(angle=math.radians(smooth))
        return o
    def curve_plate(name, splines, z0, depth, bev, m, parent, mw=None):
        c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(0, depth / 2 - bev) * S; c.bevel_depth = bev * S; c.bevel_resolution = 2; c.offset = -bev * S
        for pts in splines:
            s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
            for p, q in zip(s.points, pts): p.co = (q[0] * S, q[1] * S, 0, 1)
        t = bpy.data.objects.new('t', c); col.objects.link(t); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(t.evaluated_get(dg)); bpy.data.objects.remove(t)
        me.transform(Matrix.Translation((0, 0, (z0 + depth / 2) * S))); me.name = name
        return obj(name, me, m, parent, 30, mw=mw)
    circ = lambda x, y, r, n=72: [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    def rrect(w, h, r, x=0, y=0, n=8):
        P = []
        for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
            for i in range(n + 1): a = math.radians(a0 + 90 * i / n); P.append((x + cx + r * math.cos(a), y + cy + r * math.sin(a)))
        return P
    def lathe(name, pts, m, parent, seg=96, axis='z', mw=None, smooth=35, closed=True):
        bm = bmesh.new(); rings = []
        P = list(pts) + ([pts[0]] if closed else [])
        for r, z in P[:len(pts)]: rings.append([bm.verts.new((r * S * math.cos(2 * math.pi * i / seg), r * S * math.sin(2 * math.pi * i / seg), z * S)) for i in range(seg)])
        n = len(rings)
        for k in range(n if closed else n - 1):
            a, b = rings[k], rings[(k + 1) % n]
            for i in range(seg):
                try: bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
                except ValueError: pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if axis == 'x': bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(name, me, m, parent, smooth, mw=mw)
    def box(name, x, y, z, w, d, h, m, parent, bev=1.2, mw=None):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, verts=bm.verts, vec=(w * S, d * S, h * S)); bmesh.ops.translate(bm, verts=bm.verts, vec=(x * S, y * S, z * S)); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(name, me, m, parent, 30, bevel=bev, mw=mw)
    def prof(name, pts, half, m, parent, mw, bev=1.4):  # (s, z) outline swept across the arm (local y)
        bm = bmesh.new(); a = [bm.verts.new((p[0] * S, -half * S, p[1] * S)) for p in pts]; b = [bm.verts.new((p[0] * S, half * S, p[1] * S)) for p in pts]; n = len(pts)
        bm.faces.new(a); bm.faces.new(b[::-1]); [bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n])) for i in range(n)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(name, me, m, parent, 30, bevel=bev, mw=mw)
    def tube(name, pts, r, m, parent, res=10):
        c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r * S; c.bevel_resolution = 4; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.resolution_u = res
        for p, q in zip(s.bezier_points, pts): p.co = Vector(q) * S; p.handle_left_type = p.handle_right_type = 'AUTO'
        o = bpy.data.objects.new(name, c); col.objects.link(o); c.materials.append(m); o.parent = parent; return o
    # one cap screw, shared
    bm = bmesh.new()
    def ring(r, z, seg=20): return [bm.verts.new((r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)]
    hexr = lambda r, z: [bm.verts.new((r * math.cos(2 * math.pi * (i // (20 / 6)) / 6), r * math.sin(2 * math.pi * (i // (20 / 6)) / 6), z)) for i in range(20)]
    hx = lambda r, z, seg=20: [bm.verts.new((q * math.cos(2 * math.pi * i / seg), q * math.sin(2 * math.pi * i / seg), z)) for i in range(seg) for q in [r * math.cos(math.pi / 6) / math.cos((2 * math.pi * i / seg) % (math.pi / 3) - math.pi / 6)]]
    R = [ring(1.72, 0), ring(1.72, .19), ring(1.66, .24), ring(.88, .24), ring(.88, 1.02), ring(.80, 1.12), hx(.56, 1.12), hx(.52, .46)]
    for a, b in zip(R, R[1:]):
        for i in range(20): bm.faces.new((a[i], a[(i + 1) % 20], b[(i + 1) % 20], b[i]))
    bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); screw = bpy.data.meshes.new('screw'); bm.to_mesh(screw); bm.free(); screw.materials.append(M.steel); screw.shade_smooth(); screw.set_sharp_from_angle(angle=math.radians(35))
    def bolt(parent, p, d, r=5.2, mw=None):
        o = bpy.data.objects.new('screw', screw); col.objects.link(o); o.parent = parent; q = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized())
        m = Matrix.Translation(Vector(p) * S) @ q.to_matrix().to_4x4() @ Matrix.Scale(r * S, 4); o.matrix_local = (mw @ m) if mw is not None else m
        dd = (mw.to_3x3() if mw is not None else Matrix.Identity(3)) @ Vector(d).normalized(); o['d'] = tuple(dd); o['p0'] = tuple(o.location); SCREWS.append(o); return o

    corners = [(1, 1), (1, -1), (-1, 1), (-1, -1)]
    def arm(sx, sy):
        ex, ey = sx * (DX + ARM * U), sy * (DY + ARM * U); u = Vector((sx * U, sy * U, 0)); k = Vector((0, 0, 1)); v = k.cross(u)
        m = Matrix((u, v, k)).transposed().to_4x4(); m.translation = Vector((ex, ey, 0)) * S; return m
    def qcurve(a, c, b, n=10): return [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]) for t in [i / n for i in range(1, n + 1)]]
    a, b, h = DX + ARM * U, DY + ARM * U, HALF * U
    q = [(118, 26)] + qcurve((118, 26), (124, 54), (156, b - h - (a + h - 156))) + [(a + h, b - h), (a - h, b + h), (a - h - (b + h - 176), 176)] + qcurve((a - h - (b + h - 176), 176), (52, 146), (26, 146))
    outline = q + [(-x, y) for x, y in q[::-1]] + [(-x, -y) for x, y in q] + [(x, -y) for x, y in q[::-1]]
    holes = [circ(sx * DX, sy * DY, 48) for sx, sy in corners]
    oct1 = [(-20, -46), (-24, -42), (-24, 42), (-20, 46), (20, 46), (24, 42), (24, -42), (20, -46)]
    ears = [[(-19, 70 * m), (-9, 62 * m), (9, 62 * m), (19, 70 * m), (13, 90 * m), (-13, 90 * m)] for m in (1, -1)]
    hexb = lambda x, w, l, t: [(x - w, -l), (x, -l - t), (x + w, -l), (x + w, l), (x, l + t), (x - w, l)]
    slots = [hexb(x, 8.6, 45, 9) for x in (-47, 47)]
    pt = group('plate_top', root); curve_plate('top', [outline] + holes + [oct1] + ears + slots, TOP - 7, 8, 1.3, M.white, pt)
    for x in (-47, 47): curve_plate('bar', [hexb(x, 8.5, 45, 9), hexb(x, 6.1, 43.4, 6.8)], TOP - 15, 17.6, .5, M.blue, pt)
    pb = group('plate_bot', root); curve_plate('bot', [outline] + holes + [rrect(70, 150, 12)], BOT - 3, 6, 1, M.white, pb)
    # corners
    for i, (sx, sy) in enumerate(corners):
        m = arm(sx, sy); X, Y = sx * DX, sy * DY
        d = group(f'duct{i}', root); T = Matrix.Translation((X * S, Y * S, 0))
        lathe('collar', [(47.6, TOP - 4), (47.6, TOP + 5), (49.5, TOP + 6.4), (56.5, TOP + 6.4), (58.5, TOP + 4.6), (58.5, TOP + 1.2), (51.4, TOP + 1.2), (51.4, 44), (47.6, 44)], M.black, d, mw=T)
        lathe('liner', [(47.6, 46), (50.6, 46), (50.6, -46), (47.6, -46)], M.white, d, mw=T)
        lathe('foot', [(47.6, -44), (51.4, -44), (51.4, -72), (59, -79), (59, BOT + 3.4), (47.6, BOT + 3.4)], M.black, d, mw=T)
        c = group(f'cap{i}', root)
        prof('cap', [(-46, TOP + 1.4), (-46, TOP + 6.6), (2, TOP + 6.6), (31, TOP - 32), (31, TOP - 39), (25, TOP - 39), (-1, TOP + 1.4)], HALF, M.black, c, m)
        for k in (-1, 1): bolt(c, (-22, k * 46, TOP + 6.4), (0, 0, 1), mw=m); bolt(c, (17.2, k * 40, TOP - 13.4), (.8, 0, .6), mw=m)
        c2 = group(f'capb{i}', root); prof('capb', [(-34, BOT - 3), (-1, BOT - 3), (25, BOT + 33), (31, BOT + 33), (31, BOT + 26), (2, BOT - 8), (-34, BOT - 8)], HALF, M.black, c2, m)
        p = group(f'panel{i}', root); w, hh, e = HALF + 3, 60, 9
        R90 = Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
        curve_plate('panel', [[(-w + e, -hh), (w - e, -hh), (w, -hh + e), (w, hh - e), (w - e, hh), (-w + e, hh), (-w, hh - e), (-w, -hh + e)]], 26, 11, 3, M.blue, p, mw=m @ R90)
        for k in (-1, 1):
            curve_plate('cheek', [[(-6, TOP - 8), (8, TOP - 8), (28, TOP - 36), (28, BOT + 34), (8, BOT + 6), (-6, BOT + 6), (16, BOT + 40), (16, TOP - 40)]], -k * (HALF - 3) - 2, 4, .7, M.blue, p, mw=m @ Matrix.Rotation(math.pi / 2, 4, 'X'))
            bolt(p, (37, k * 47, 40), (1, 0, 0), mw=m); bolt(p, (37, k * 47, -42), (1, 0, 0), mw=m)
        for y, z in ((0, 0), (9, 8), (-9, 8), (9, -8), (-9, -8)): bolt(p, (37, y, z), (1, 0, 0), 2.6, mw=m)
    # thrusters
    def blades(name, m, parent):
        N, C = 14, 8; bm = bmesh.new(); r0, r1 = 11, 41.5
        for b in range(3):
            V = [[None] * (C + 1) for _ in range(N + 1)]
            for i in range(N + 1):
                t = i / N; r = r0 + (r1 - r0) * t; ch = (.50 + .32 * math.sin(math.pi * min(1, t * .9 + .12))) * (math.sqrt(max(0, 1 - ((t - .84) / .17) ** 2)) if t > .84 else 1) + .02; tw = 1.0 - .6 * t; sk = .35 * t * t
                for j in range(C + 1):
                    c = (j / C - .5) * ch * 1.55; ang = b * 2 * math.pi / 3 + c + sk; V[i][j] = bm.verts.new((r * S * math.cos(ang), r * S * math.sin(ang), (-c * r * math.tan(tw) * .5 + 3 * math.cos(c * 1.6)) * S))
            for i in range(N):
                for j in range(C): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = obj(name, me, m, parent, 180); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 2.2 * S; s.offset = 0; bv = o.modifiers.new('b', 'BEVEL'); bv.width = .7 * S; bv.segments = 2; return o
    def thruster(name, parent, mw):
        g = group(name, parent); g.matrix_local = mw
        lathe('noz', [(43.4, 0), (44, 18), (45.6, 26), (47.4, 27.4), (49.4, 25.6), (50.2, 19), (49.6, -4), (48.4, -22), (46.4, -25.4), (44.4, -24)], M.black, g, 80)
        lathe('nose', [(.05, 30), (5, 29), (10, 24.5), (13.2, 16), (14, 8), (14, 4), (.05, 4)], M.black, g, 40, closed=False)
        lathe('body', [(.05, -3), (14, -3), (14.4, -8), (14, -26), (11, -35), (6, -40), (.05, -41.5)], M.black, g, 40, closed=False)
        for i in range(3):
            o = box('strut', 30, 0, -18, 35, 3.2, 12, M.black, g, .8); o.matrix_local = Matrix.Rotation(i * 2.0944 + .4, 4, 'Z')
        r = group(name + '_r', g); blades('blade', M.blade, r); lathe('hub', [(.05, 5.4), (12.6, 5.4), (13.6, 4), (13.6, -2.4), (.05, -2.4)], M.black, r, 36, closed=False)
        return g
    ang = [45, -45, 135, -135]
    for i, (sx, sy) in enumerate(corners):
        m = arm(sx, sy); a = math.radians(ang[i]); d = Vector((math.cos(a), -math.sin(a), 0)); pos = (m @ Vector((-24 * S, 0, 0))); thruster(f'th{i}', root, Matrix.Translation(pos) @ Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4())
        thruster(f'tv{i}', root, Matrix.Translation(Vector((sx * DX, sy * DY, 8)) * S) @ Matrix.Rotation(math.pi, 4, 'X') @ Matrix.Scale(.93, 4))
    # hull
    hu = group('hull', root); lathe('tube', [(69, -140), (69, 140), (65, 140), (65, -140)], M.glass, hu, 128, 'x', smooth=40)
    for k, nm in ((1, 'front'), (-1, 'back')):
        f = group(nm, root); rot = Matrix.Rotation(0 if k > 0 else math.pi, 4, 'Z')
        lathe('flange', [(60, 138), (87, 138), (92, 142), (92, 153), (89, 156.4), (67, 156.4), (63.4, 153.6), (60, 153.6)], M.anod, f, 128, 'x', mw=rot); lathe('neck', [(64.4, 112), (70.6, 112), (70.6, 138), (60, 138), (60, 120)], M.anod, f, 128, 'x', mw=rot)
        for z in (122, 129): lathe('oring', [(70.8, z - 1.6), (72.2, z - .8), (72.2, z + .8), (70.8, z + 1.6)], M.rubber, f, 96, 'x', mw=rot)
        for i in range(6): a = i * math.pi / 3; bolt(f, (156, math.cos(a) * 78, math.sin(a) * 78), (1, 0, 0), 5.8, mw=rot)
    f = G['front']; lathe('window', [(.05, 146), (62, 146), (62, 151), (.05, 151)], M.window, f, 96, 'x', closed=False)
    f = G['back']; lathe('bulk', [(.05, -152), (62, -152), (62, -144), (.05, -144)], M.anod, f, 96, 'x', closed=False)
    pen = []
    for i in range(8):
        a = i * math.pi / 4 + .2; r = 40 if i % 2 else 22; y, z = math.cos(a) * r, math.sin(a) * r; pen.append((y, z)); T = Matrix.Translation((-152 * S, y * S, z * S)) @ Matrix.Rotation(math.pi, 4, 'Z')
        lathe('pen', [(.05, 0), (9, 0), (9, 5), (7.4, 6), (7.4, 11), (5.6, 13), (.05, 13)], M.anod, f, 24, 'x', mw=T, closed=False)
    lathe('plug', [(.05, 0), (12, 0), (12, 8), (10, 9), (10, 24), (7, 30), (.05, 30)], M.red, f, 32, 'x', mw=Matrix.Translation((-152 * S, 4 * S, -48 * S)) @ Matrix.Rotation(math.pi, 4, 'Z'), closed=False)
    wires = group('wires', root)
    for i in range(8):
        y, z = pen[i]; sy = 1 if y >= 0 else -1; bk = i % 2
        tube('wire', [(-162, y, z), (-204, y * 1.5, z - 16), (-196, sy * (62 + i * 4), -40 - i * 3), (-150, sy * 108, -52 + i * 4), (-140 if bk else -70, sy * 170, -32)], 2.7, M.rubber, wires, 16)
    # what is inside: tray, battery, computers, speed controllers, cameras
    tr = group('tray', root)
    for y in (-47, 47): box('rail', 0, y, -8, 224, 4, 9, M.steel, tr, .8)
    curve_plate('deck', [rrect(220, 92, 6)] + [circ(x, y, 3, 20) for x in (-96, -32, 32, 96) for y in (-38, 38)], -6, 3, .5, M.black, tr)
    bat = group('battery', tr); box('cell', -18, 0, -27, 150, 46, 34, M.wrap, bat, 3); box('stripe', -18, 0, -27, 58, 46.6, 34.6, M.wlabel, bat, 3); box('strap', -66, 0, -27, 14, 47.6, 36, M.rubber, bat, 2); box('strap', 34, 0, -27, 14, 47.6, 36, M.rubber, bat, 2)
    tube('lead', [(57, 8, -22), (72, 14, -20), (88, 18, -14)], 2.6, M.red, bat); tube('lead', [(57, -8, -22), (72, -12, -22), (88, -14, -16)], 2.6, M.rubber, bat)
    random.seed(4)
    fc = group('pixhawk', tr); box('fc', -58, 0, 13, 84, 44, 13, M.black, fc, 2); box('fclid', -58, 0, 20.4, 62, 30, 2, M.steel, fc, .8); box('fcled', -30, 0, 21.8, 5, 5, 1, M.ledb, fc, .3)
    for y in (-16, -8, 0, 8, 16): box('port', -100, y, 13, 4, 6, 5, M.wlabel, fc, .5)
    pi = group('pi', tr); box('pcb', 34, 0, 6, 85, 56, 1.8, M.green, pi, .3); box('soc', 24, 4, 9, 16, 16, 2.6, M.steel, pi, .5); box('ram', 42, 4, 8.6, 11, 14, 1.8, M.chip, pi, .3); box('usbc', -2, -20, 9, 10, 8, 4, M.steel, pi, .4)
    for y in (-18, 0): box('usb', 70, y, 15, 17, 13, 15, M.steel, pi, .6)
    box('eth', 68, 19, 14, 21, 15, 13, M.steel, pi, .6); box('hdr', 20, 24.4, 10.4, 51, 5, 7, M.chip, pi, .3)
    for i in range(20): box('pin', -4.2 + i * 2.54, 24.4, 15, .7, .7, 4, M.gold, pi, 0)
    for i in range(26): box('smd', random.uniform(-4, 58), random.uniform(-24, 18), 7.6, random.choice((2, 3, 1.6)), random.choice((1.4, 2)), 1.2, random.choice((M.chip, M.steel, M.gold)), pi, 0)
    esc = group('esc', tr)
    for k, x in ((0, -58), (1, 34)):
        z = 33 if k == 0 else 34; box('escb', x, 0, z, 46, 46, 1.8, M.pcb, esc, .3); box('sink', x, 0, z + 5, 30, 34, 5, M.steel, esc, .5)
        for j in range(8): box('fin', x - 13 + j * 3.7, 0, z + 9, 1.2, 34, 5, M.steel, esc, .2)
        for sx in (-1, 1):
            for sy in (-1, 1): lathe('so', [(.05, -20), (2.4, -20), (2.4, 0), (.05, 0)], M.gold, esc, 14, mw=Matrix.Translation(((x + sx * 20) * S, sy * 20 * S, z * S)), closed=False)
        for j in range(4):
            for s_ in (-1, 1): lathe('pad', [(.05, 0), (2.2, 0), (2.2, 1.4), (.05, 1.4)], M.gold, esc, 12, mw=Matrix.Translation(((x - 15 + j * 10) * S, s_ * 21 * S, z * S)), closed=False)
    for i in range(4): tube('w', [(-34, -12 + i * 7, 36), (-14, -14 + i * 8, 46 - i), (10, -12 + i * 7, 37)], 1.3, (M.red, M.rubber, M.blue, M.wlabel)[i], esc)
    cam = group('camera', root); 
    R90 = Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    pill = [(-34 + 12.5 * math.cos(math.radians(a)), 12.5 * math.sin(math.radians(a))) for a in range(90, 271, 10)] + [(34 + 12.5 * math.cos(math.radians(a)), 12.5 * math.sin(math.radians(a))) for a in range(-90, 91, 10)]
    curve_plate('rs', [pill], 116, 24, 2.4, M.steel, cam, mw=Matrix.Translation((0, 0, 8 * S)) @ R90); curve_plate('rsf', [[(x * .92, y * .78) for x, y in pill]], 139, 2, .4, M.lens, cam, mw=Matrix.Translation((0, 0, 8 * S)) @ R90)
    for y in (-28, -8, 14, 29): lathe('ln', [(.05, 0), (5.4, 0), (5.4, 1.4), (4.4, 1.8), (.05, 1.0)], M.lens if y != -8 else M.chip, cam, 28, 'x', mw=Matrix.Translation((1.412, y * S, 8 * S)), closed=False)
    box('bracket', 118, 0, -8, 22, 84, 4, M.anod, cam, .8)
    li = group('lights', root)
    for k in (-1, 1): box('lampb', 146, k * 118, -76, 16, 36, 32, M.black, li, 2.4); box('lamp', 154.8, k * 118, -76, 2, 27, 23, M.led, li, 1)
    M.h = dict(locals()); M.h['SCREWS'] = SCREWS; return G, M
