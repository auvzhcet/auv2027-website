# What is inside the hull: autopilot, Jetson, two four-way speed controllers, battery, depth camera, and the wiring between them.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix
import surfaces as mats
from surfaces import surface, art, plain, brushed, layers, glass, glow
S = .01
def build(G, M):
    h = M.h; box, lathe, tube, curve_plate, rrect, circ, group, obj, col = (h[k] for k in ('box', 'lathe', 'tube', 'curve_plate', 'rrect', 'circ', 'group', 'obj', 'col')); R = random.Random(12)
    for k in ('battery', 'pixhawk', 'pi', 'esc'):
        for o in list(G[k].children_recursive): bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.objects.remove(G.pop(k), do_unlink=True)
    for o in list(G['tray'].children_recursive): bpy.data.objects.remove(o, do_unlink=True)
    tr = G['tray']; core = group('core', tr); bat = group('battery', tr)
    E = {}
    E['tin'] = surface('tin', (.62, .62, .60), .30, 1, tex=plain(.0010, 160)); E['gold'] = surface('goldpin', (.83, .56, .20), .24, 1); E['al'] = surface('al', (.66, .67, .69), .34, 1, tex=brushed(8, 260, 260)); E['port'] = surface('port', (.55, .56, .58), .28, 1, tex=brushed(10, 200, 10, .0006))
    E['chip'] = surface('ic', (.013, .013, .014), .46, tex=plain(.0016, 220)); E['plastic'] = surface('blk', (.010, .010, .011), .40, tex=plain(.0010, 120)); E['cream'] = surface('cream', (.62, .57, .46), .42, sss=0, tex=plain(.0006, 90)); E['tan'] = surface('mlcc', (.27, .17, .09), .42)
    E['fin'] = surface('fin', (.022, .023, .026), .34, .85, tex=brushed(260, 8, 260, .0014)); E['case'] = surface('case', (.026, .027, .030), .40, .35, tex=plain(.0016, 170)); E['ferr'] = surface('ferrite', (.055, .055, .058), .55, .2, tex=plain(.004, 80))
    E['yellow'] = surface('xt', (.80, .42, .012), .34, tex=plain(.0008, 60)); E['sleeve'] = surface('sil', (.010, .010, .011), .46, tex=plain(.0012, 60)); E['wred'] = surface('wred', (.42, .008, .010), .40); E['wblue'] = surface('wblue', (.010, .055, .42), .40); E['wwht'] = surface('wwht', (.62, .63, .62), .42); E['wyel'] = surface('wyel', (.62, .40, .03), .42)
    E['usb'] = surface('usbblue', (.012, .09, .55), .40); E['label'] = surface('foil', (.60, .61, .62), .36, .8); E['tray'] = surface('trayp', (.014, .015, .017), .50, tex=layers('Y', .0060, .0012)); E['tie'] = surface('tie', (.016, .016, .017), .38)
    E['jet'] = surface('jetb', (1, 1, 1), .34, coat=.55, tex=art('jet', -4, -39.5, 100, 79)); E['mod'] = surface('modb', (1, 1, 1), .34, coat=.55, tex=art('mod', 11, -22.5, 70, 45)); E['px'] = surface('pxt', (1, 1, 1), .40, .25, tex=art('px', -98, -44, 84, 44, height=False)); E['bat'] = surface('batw', (1, 1, 1), .30, coat=.8, tex=art('bat', -92, -43, 132, 32, height=False, plane='xz'))
    e1 = surface('esc1', (1, 1, 1), .34, coat=.5, tex=art('esc', -99, 3, 40, 40)); e2 = surface('esc2', (1, 1, 1), .34, coat=.5, tex=art('esc', -55, 3, 40, 40))
    E['ledb'] = glow('ledb2', (.03, .16, 1.), 60); E['ledg'] = glow('ledg2', (.05, 1., .22), 26); E['leda'] = glow('leda2', (1., .30, .03), 30); E['ir'] = glow('ir', (1., .02, .01), 90)
    font = bpy.data.fonts.load('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf')
    def boxes(name, L, m, parent, bev=0, seg=1):
        V = []; F = []
        for b in L:
            x, y, z, w, d, hh = b[:6]; a = b[6] if len(b) > 6 else 0; c, s_ = math.cos(a), math.sin(a); n = len(V)
            for i in range(8):
                p, q, t = (w / 2 if i & 1 else -w / 2), (d / 2 if i & 2 else -d / 2), (hh / 2 if i & 4 else -hh / 2); V.append(((x + p * c - q * s_) * S, (y + p * s_ + q * c) * S, (z + t) * S))
            F += [[n + k for k in f] for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5))]
        me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = obj(name, me, m, parent, 30, bevel=bev)
        if bev: o.modifiers['b'].segments = seg
        return o
    def text(s, x, y, z, size, m, parent, align='CENTER', rot=0):
        c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = font; c.size = size * S; c.align_x = align; c.align_y = 'CENTER'; c.extrude = .00004; o = bpy.data.objects.new('t', c); col.objects.link(o); c.materials.append(m); o.parent = parent; o.location = (x * S, y * S, z * S); o.rotation_euler.z = rot; return o
    grey = surface('laser', (.30, .30, .31), .5)
    def ic(x, y, w, d, z, parent, hh=1.2, pins=0, both=True, mark=None):
        boxes('ic', [(x, y, z + hh / 2 + .12, w, d, hh)], E['chip'], parent, .14, 2)
        if pins:
            P = []
            for i in range(pins):
                t = (i - (pins - 1) / 2) * (w * .88 / max(1, pins - 1)); P += [(x + t, y + s_ * (d / 2 + .45), z + .22, .24, 1.1, .16) for s_ in (-1, 1)]
                if both: t2 = (i - (pins - 1) / 2) * (d * .88 / max(1, pins - 1)); P += [(x + s_ * (w / 2 + .45), y + t2, z + .22, 1.1, .24, .16) for s_ in (-1, 1)]
            boxes('pins', P, E['tin'], parent)
        lathe('dot', [(.05, 0), (.32, 0), (.32, .02), (.05, .02)], grey, parent, 12, mw=Matrix.Translation(((x - w / 2 + .9) * S, (y + d / 2 - .9) * S, (z + hh + .12) * S)), closed=False)
        if mark: text(mark, x, y, z + hh + .14, min(w / len(mark) * 1.2, d * .28), grey, parent)
    def port(x, y, z, w, hh, d, parent, tongue=None, dirn=-1, m=None, lip=.5):   # an open metal shell facing -y
        bm = bmesh.new(); y0 = y + dirn * d / 2; y1 = y - dirn * d / 2; o_ = [(-w / 2, -hh / 2), (w / 2, -hh / 2), (w / 2, hh / 2), (-w / 2, hh / 2)]; i_ = [(p * (1 - 2 * lip / w), q * (1 - 2 * lip / hh)) for p, q in o_]
        ring = lambda pts, yy: [bm.verts.new(((x + p) * S, yy * S, (z + q) * S)) for p, q in pts]
        A = ring(o_, y1); B_ = ring(o_, y0); C = ring(i_, y0); D = ring(i_, y0 - dirn * d * .8)
        for a, b in ((A, B_), (B_, C), (C, D)): [bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])) for i in range(4)]
        bm.faces.new(A); bm.faces.new(D); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('port'); bm.to_mesh(me); bm.free(); obj('port', me, m or E['port'], parent, 30, bevel=.22)
        if tongue: box('tongue', x, y - dirn * d * .04, z + tongue[1], w * .78, d * .8, tongue[0], tongue[2], parent, .1)
    def can(x, y, z, r, hh, parent):   # electrolytic capacitor
        boxes('canb', [(x, y, z + .7, r * 2.15, r * 2.15, 1.4)], E['plastic'], parent, .3); T = Matrix.Translation((x * S, y * S, (z + 1.2) * S)); lathe('can', [(.05, 0), (r, 0), (r, .8), (r * .955, 1.3), (r, 1.8), (r, hh - .5), (r - .5, hh), (.05, hh)], E['al'], parent, 40, mw=T, closed=False)
        me = bpy.data.meshes.new('mk'); n = 14; me.from_pydata([((x + r * .86 * math.cos(-.95 + 1.9 * i / n)) * S, (y + r * .86 * math.sin(-.95 + 1.9 * i / n)) * S, (z + hh + 1.23) * S) for i in range(n + 1)], [], [list(range(n + 1))]); obj('mk', me, E['plastic'], parent, 0)
    def smd(area, z, n, parent, avoid):
        K = {'chip': [], 'tan': [], 'tin': []}
        for _ in range(n * 6):
            if n <= 0: break
            x, y = R.uniform(area[0], area[2]), R.uniform(area[1], area[3])
            if any(a - 1 < x < c + 1 and b - 1 < y < d + 1 for a, b, c, d in avoid): continue
            w, d, hh = R.choice(((1., .5, .36), (1.6, .8, .5), (1.6, .8, .7), (2., 1.25, .9), (1., .5, .36))); a = R.choice((0, math.pi / 2)); k = R.choice((1, 1, 2, 3, 4)); c, s_ = math.cos(a), math.sin(a)
            for j in range(k):
                px, py = x - s_ * j * d * 1.9, y + c * j * d * 1.9; K[R.choice(('chip', 'tan', 'tan')) if j == 0 else kind].append((px, py, z + hh / 2, w * .62, d * .96, hh, a)) if j else None
                if j == 0: kind = R.choice(('chip', 'tan', 'tan')); K[kind].append((px, py, z + hh / 2, w * .62, d * .96, hh, a))
                for e in (-1, 1): K['tin'].append((px + e * c * w * .4, py + e * s_ * w * .4, z + hh / 2, w * .22, d, hh * 1.04, a))
            n -= 1
        for k, L in K.items(): L and boxes('smd', L, E[k], parent, .05)
    def twist(P, n, rad, r, turns, ms, parent, seg=140):   # n strands laid around a path
        P = [Vector(p) for p in P]
        def at(t):
            t = t * (len(P) - 1); i = min(int(t), len(P) - 2); u = t - i; a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]; return .5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
        Q = [at(i / seg) for i in range(seg + 1)]; up = Vector((.13, .21, .97)); fr = []
        for i in range(seg + 1):
            t = (Q[min(i + 1, seg)] - Q[max(i - 1, 0)]).normalized(); u = (up - t * up.dot(t)).normalized(); up = u; fr.append((u, t.cross(u)))
        for k in range(n):
            c = bpy.data.curves.new('tw', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r * S; c.bevel_resolution = 3; s = c.splines.new('POLY'); s.points.add(seg)
            for i, q in enumerate(Q): a = 2 * math.pi * (k / n + turns * i / seg); v = (q + (fr[i][0] * math.cos(a) + fr[i][1] * math.sin(a)) * rad) * S; s.points[i].co = (*v, 1)
            o = bpy.data.objects.new('tw', c); col.objects.link(o); c.materials.append(ms[k % len(ms)]); o.parent = parent
    def tie(p, d, r, parent):
        q = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4(); m = Matrix.Translation(Vector(p) * S) @ q; lathe('tie', [(r, -1.1), (r + .8, -1.1), (r + .8, 1.1), (r, 1.1)], E['tie'], parent, 28, mw=m); box('tieh', r + 1.6, 0, 0, 3, 3.4, 3.2, E['tie'], parent, .4, mw=m)

    # tray
    for y in (-48, 48): box('rail', 0, y, -8, 232, 4, 11, E['al'], tr, .7)
    curve_plate('deck', [rrect(228, 93, 5)] + [circ(x, y, 1.7, 20) for x in (-108, 108) for y in (-40, 0, 40)] + [rrect(5, 30, 2.4, x, 0) for x in (-104, -8)], -7, 4, .5, E['tray'], tr)
    # --- Jetson: carrier, module, heatsink, fan ---
    J = core; jz = 6.6; box('jpcb', 46, 0, 5.8, 100, 79, 1.6, E['jet'], J, .12)
    for x in (0, 92):
        for y in (-35.5, 35.5): lathe('so', [(.05, -3), (2.6, -3), (2.6, 5), (.05, 5)], E['tin'], J, 6, mw=Matrix.Translation((x * S, y * S, 0)), closed=False); h['bolt'](J, (x, y, jz), (0, 0, 1), 1.9)
    h['SCREWS'][-4:] = []
    box('sodimm', 46, 24, jz + 2.2, 72, 7, 4.4, E['plastic'], J, .3); box('mod', 46, 0, jz + 4.6, 70, 45, 1.2, E['mod'], J, .1)
    hz = jz + 6.2; box('hsb', 46, -1, hz + 1.2, 68, 44, 2.6, E['fin'], J, .4); fins = []; FR = 19.2
    for i in range(25):
        x = 46 - 33 + i * 2.75; dx = x - 46
        if abs(dx) < FR: g_ = math.sqrt(FR * FR - dx * dx); fins += [(x, -1 + s_ * (22 + g_) / 2, hz + 8.2, .95, 22 - g_, 12) for s_ in (-1, 1) if 22 - g_ > .6]
        else: fins.append((x, -1, hz + 8.2, .95, 44, 12))
    boxes('fins', fins, E['fin'], J, .16)
    T = Matrix.Translation((.46, -.01, hz * S)); lathe('fring', [(18.4, 3), (19.1, 3), (19.1, 14.6), (18.4, 14.6)], E['plastic'], J, 72, mw=T); lathe('fhub', [(.05, 4), (8.6, 4), (8.6, 12.4), (7.9, 13.2), (.05, 13.2)], E['plastic'], J, 48, mw=T, closed=False); lathe('flab', [(.05, 13.22), (7.2, 13.22), (7.2, 13.3), (.05, 13.3)], E['label'], J, 48, mw=T, closed=False); text('5V  PWM', 46, -1, hz + 13.34, 2.1, E['plastic'], J)
    bm = bmesh.new(); nB = 11
    for b in range(nB):
        V = []
        for i in range(7):
            r = 8.4 + 9.6 * i / 6; row = []
            for j in range(6): c = j / 5 - .5; a = b * 2 * math.pi / nB + c * .62 + .34 * (i / 6) ** 1.4; row.append(bm.verts.new((r * S * math.cos(a), r * S * math.sin(a), (8.6 - c * 7.2 + .5 * math.cos(c * 3)) * S)))
            V.append(row)
        for i in range(6):
            for j in range(5): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
    me = bpy.data.meshes.new('fan'); bm.to_mesh(me); bm.free(); fan = group('fan', J); fan.matrix_local = T; o = obj('fanb', me, E['plastic'], fan, 180); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .8 * S; s.offset = 0
    for i in range(3): bx = box('fst', 13.5, 0, 3.6, 11, 1.6, 1.2, E['plastic'], J, .2); bx.matrix_local = T @ Matrix.Rotation(i * 2.094 + .5, 4, 'Z')
    # ports on the near edge
    y = -36.5
    box('dc', 3.5, y + 1.4, jz + 5.4, 9, 14, 10.8, E['plastic'], J, .5); lathe('dch', [(.05, 0), (3.1, 0), (3.1, 6), (3.9, 6), (3.9, -1), (.05, -1)], E['chip'], J, 32, mw=Matrix.Translation((.035, -.4215, (jz + 5.6) * S)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), closed=False); lathe('dcp', [(.05, 0), (.9, 0), (.9, 5), (.05, 5.4)], E['gold'], J, 16, mw=Matrix.Translation((.035, -.4215, (jz + 5.6) * S)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), closed=False)
    port(16.8, y + 1.5, jz + 3.6, 15, 6.4, 12, J, (1.4, .2, E['plastic']))
    for k, x in enumerate((33.5, 50)):
        box('usbs', x, y + 3, jz + 8, 14.6, 15, 15.6, E['port'], J, .3)
        for zz in (4.4, 11.6): port(x, y - 5, jz + zz, 13.4, 6, 3, J, None, lip=.45); box('usbt', x, y - 3.6, jz + zz + .9, 10.6, 4, 1.7, E['usb'], J, .1)
    box('ethb', 68.5, y + 3.6, jz + 6.8, 16.4, 17, 13.4, E['port'], J, .3); port(68.5, y - 5.6, jz + 6, 13.4, 10.4, 3, J, None, m=E['plastic'], lip=.9); boxes('etp', [(68.5 - 4 + i * 1.14, y - 4.6, jz + 10, .5, 3, .3) for i in range(8)], E['gold'], J); box('etl', 63.4, y - 5.4, jz + 12.6, 2.6, .6, 1.3, E['ledg'], J, .1); box('etl', 73.6, y - 5.4, jz + 12.6, 2.6, .6, 1.3, E['leda'], J, .1)
    port(84.5, y + 1, jz + 1.7, 9, 3.2, 8, J, (.8, 0, E['plastic']), lip=.35)
    # header, sockets, chips
    boxes('hdr', [(45 - 24.13 + i * 2.54, 36, jz + 1.3, 2.4, 5, 2.6) for i in range(20)], E['plastic'], J, .2); boxes('pin', [(45 - 24.13 + i * 2.54, 36 + k * 1.27, jz + 5, .64, .64, 8) for i in range(20) for k in (-1, 1)], E['gold'], J, .12)
    for x in (84, 90.5): box('csi', x, 14, jz + 1.4, 3.6, 18, 2.8, E['cream'], J, .2); box('csl', x + 1.4, 14, jz + 2.2, 1.4, 19, 2, E['plastic'], J, .2)
    ic(5, 9, 9, 9, jz, J, 1.1, 14, mark='BQ'); ic(5, -14, 6, 5, jz, J, 1., 6, False); ic(88, -9, 7, 7, jz, J, 1., 12, mark='RTL'); ic(5, 24, 5, 4, jz, J, 1., 5, False); ic(74, 33, 5, 4, jz, J, 1., 5, False)
    for x, y_ in ((4, -4), (90, -22), (3, 32)): box('ind', x, y_, jz + 1.7, 6.6, 6.6, 3.2, E['ferr'], J, .5); text('2R2', x, y_, jz + 3.34, 2.1, grey, J)
    can(89.5, 30, jz, 3.1, 6, J); can(82, 30, jz, 3.1, 6, J); can(10.4, -21.5, jz, 2.5, 5, J); box('xt', 88, 1, jz + .7, 5, 3.2, 1.4, E['tin'], J, .5); box('jled', 95, -28, jz + .5, 1.6, .9, .7, E['ledg'], J, .1)
    smd((-2, -28, 94, 38), jz, 230, J, [(11, -24, 82, 28), (19, 32, 72, 40), (-1, 4, 11, 14), (81, 4, 93, 24), (84, -13, 92, -5), (1, -8, 8, 0), (86, -26, 94, -18), (-1, 28, 7, 36), (78, 26, 94, 34), (1, -17, 9, -11), (7, -25, 14, -18)])
    smd((12, -22, 80, 22), jz + 5.2, 60, J, [(12, -24, 80, 21)])
    # --- autopilot ---
    P = core; cx, cy = -56, -22; curve_plate('pxb', [rrect(84, 44, 3.2, cx, cy)], -1, 9.6, .8, E['case'], P); curve_plate('pxl', [rrect(83, 43, 2.9, cx, cy)], 9.4, 2.6, .55, E['px'], P); boxes('pxg', [(cx, cy, 9.1, 84.1, 44.1, .5)], E['chip'], P)
    for sx in (-1, 1):
        for sy in (-1, 1): h['bolt'](P, (cx + sx * 39.2, cy + sy * 19.2 - sy * 6.2, 11.9), (0, 0, 1), 1.25)
    h['SCREWS'][-4:] = []
    for i, c in enumerate(('ledg', 'ledb', 'leda')): box('pl', -98 + 70 + i * 4.5, -44 + 44 - 28.6, 12, 1.9, 1.1, .5, E[c], P, .15)
    W = [E['wred'], E['sleeve'], E['sleeve'], E['sleeve'], E['sleeve'], E['wblue']]
    ends = []
    for i in range(6):
        x = -98 + 6.9 + i * 14.2; box('soc', x, -44.4, 5, 10.2, 2.4, 5, E['chip'], P, .3); box('plug', x, -47, 5, 9, 5.4, 3.8, E['cream'], P, .35); boxes('ribs', [(x + (j - 2.5) * 1.4, -48, 7.1, .5, 3, .5) for j in range(6)], E['cream'], P)
        n = 6; gather = (-20 + i * 2.2, -52 + (i % 3) * 1.6, 15 + (i // 2) * 2.2)
        for j in range(n):
            o_ = (j - 2.5) * 1.25; a = j * 1.05 + i; g_ = (gather[0] + math.cos(a) * .9, gather[1] + math.sin(a) * .9, gather[2] + math.sin(a * 2) * .7); lift = 9 + i * 1.1 + R.uniform(-.8, .8)
            tube('w', [(x + o_, -49, 5), (x + o_ * .9 + 1, -53.5, 5.6 + R.uniform(-.4, .4)), (x + o_ * .5 + 7 + (5 - i) * 1.4, -55 + R.uniform(-.6, .6), lift), g_], .62, W[j], P, 12)
        ends.append(gather)
    m0 = (-12, -51, 18.6); twist([(-22, -52, 17), (-12, -51, 19), (-3, -46, 25), (3, -34, 29), (4, -20, 27), (0, -8, 20), (-6, 6, 14), (-14, 14, 13)], 9, 2.15, .82, 2.6, [E['sleeve'], E['sleeve'], E['wred'], E['sleeve'], E['wblue'], E['sleeve'], E['sleeve'], E['wwht'], E['sleeve']], P, 200); tie((-12, -51.2, 19), (1, .3, .5), 3.0, P); tie((3.4, -30, 28.7), (.1, 1, -.1), 3.0, P)
    twist([(33.5, -44, jz + 11.6), (33.5, -53, jz + 11), (22, -57, 21), (6, -55, 23), (-6, -51, 21)], 2, .95, .95, 3.2, [E['sleeve'], E['sleeve']], P, 120); box('uplug', 33.5, -47.4, jz + 11.6, 11.6, 9, 4.6, E['plastic'], P, .7); tube('ulead', [(33.5, -51, jz + 11.6), (33.4, -55, jz + 11.2), (26, -58, 21)], 1.9, E['sleeve'], P)
    # --- speed controllers ---
    for k, (x0, m) in enumerate(((-99, e1), (-55, e2))):
        z = 7.2 if k == 0 else 7.2; xc, yc = x0 + 20, 23; box('escb', xc, yc, z, 40, 40, 1.6, m, core, .1); t = z + .8
        for sx in (-1, 1):
            for sy in (-1, 1): lathe('so', [(.05, -11), (2.4, -11), (2.4, 0), (.05, 0)], E['gold'], core, 6, mw=Matrix.Translation(((xc + sx * 15.5) * S, (yc + sy * 15.5) * S, z * S)), closed=False); h['bolt'](core, (xc + sx * 15.5, yc + sy * 15.5, t), (0, 0, 1), 1.75)
        h['SCREWS'][-4:] = []
        fets = [(xc + (i - 2.5) * 4.05 * 1.0, yc + s_ * q) for i in range(6) for s_ in (-1, 1) for q in (12.6,)] + [(xc + s_ * 12.8, yc + (i - 1.5) * 5.4) for i in range(4) for s_ in (-1, 1)]
        boxes('fet', [(a, b, t + .5, 3.3, 3.3, 1.) for a, b in fets], E['chip'], core, .12); boxes('fett', [(a + e * .85, b + s_ * 1.75, t + .2, .5, .7, .3) for a, b in fets for e in (-1.2, -.4, .4, 1.2) for s_ in (-1, 1)], E['tin'], core)
        for a in (-1, 1):
            for b in (-1, 1): ic(xc + a * 5.4, yc + b * 4.2, 4.6, 4.6, t, core, .8, 7)
        boxes('shunt', [(xc, yc, t + .6, 6.4, 3.0, 1.1)], E['ferr'], core, .2); smd((xc - 10, yc - 8.6, xc + 10, yc + 8.6), t, 44, core, [(xc + a * 5.4 - 3.4, yc + b * 4.2 - 3.4, xc + a * 5.4 + 3.4, yc + b * 4.2 + 3.4) for a in (-1, 1) for b in (-1, 1)])
        for i in range(6):
            x = x0 + 10 + i * 4; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.5 * S); me = bpy.data.meshes.new('sol'); bm.to_mesh(me); bm.free(); o = obj('sol', me, E['tin'], core, 180); o.scale = (.9, 1.05, .62); o.location = (x * S, (yc + 17.8) * S, t * S)
            tube('mw', [(x, yc + 17.6, t + .9), (x - .5, yc + 21, t + 3.4), (x - 5 - i * .5, yc + 27 - (i % 2) * 1.5, t + 7 + (i % 3) * 2.4), (x - 24, yc + 28 - (i % 3) * 2, t + 5 + (i % 3) * 3.4), (-112, yc + 14 + (i % 3) * 3.4, t + 2 + (i % 2) * 3.6 + k * 6)], 1.35, (E['sleeve'], E['sleeve'], E['sleeve'])[i % 3], core, 12)
        for i in range(2): x = x0 + 14 + i * 12; T = Matrix.Translation((x * S, (yc - 19.2) * S, (t + 5.2) * S)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    for q, xx in enumerate((-61, -17)): can(xx, 9 if q else 9, -2.2, 3.9, 15, core) if q == 1 else None
    # power lead
    for s_, m in ((-1, E['wred']), (1, E['sleeve'])): tube('pw', [(-12 + s_ * 2.2, 37, 9), (-10 + s_ * 2.4, 42, 11), (-9 + s_ * 2.6, 47, 6), (-8 + s_ * 2.6, 49, -8), (-9 + s_ * 2.6, 40, -24)], 2.1, m, core, 12)
    box('xtb', -12, 30, 11.4, 16, 15, 8, E['yellow'], core, 1.4); box('xtl', -12, 22.2, 11.4, 13, 2, 6, E['yellow'], core, .8)
    # --- battery ---
    B_ = bat; box('cell', -26, 0, -27, 130, 46, 31, E['bat'], B_, 3.2)
    for x in (-74, 26): box('strap', x, 0, -27, 11, 47.4, 32.4, E['sleeve'], B_, 1.6)
    for s_, m in ((-1, E['wred']), (1, E['sleeve'])): tube('lead', [(38, s_ * 8, -24), (52, s_ * 9, -20), (68, s_ * 6, -18), (80, s_ * 4, -22)], 2.3, m, B_)
    box('xt2', 86, 0, -22, 15, 16, 8, E['yellow'], B_, 1.4); twist([(38, -2, -34), (52, -3, -33), (66, -8, -30), (78, -14, -30)], 5, 1.7, .8, 1.2, [E['wred'], E['sleeve'], E['wyel'], E['wblue'], E['wwht']], B_, 80); box('bal', 82, -15, -30, 8, 13, 5, E['wwht'], B_, .5)
    M.E = E; M.text = text; M.glass2 = glass; M.twist = twist; M.boxes = boxes; return E
