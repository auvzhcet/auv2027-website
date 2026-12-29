import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy, math, random
from mathutils import Vector, Matrix
import model, electronics as elec, surfaces as mats
from surfaces import *
S = .01; BLUE = (.010, .135, .60)
def make(wet=1.):
    model.reset(); G, M = model.build(); h = M.h; E = elec.build(G, M); M.h['SCREWS'] = model.SCREWS
    X = {}
    X['hdpe'] = surface('HDPE', (.76, .775, .79), .34, wet=wet, film=(.46, .58, .8), tex=hdpe, sss=.12); X['cap'] = surface('CAP', (.0085, .0088, .0095), .42, wet=wet * 1.25, film=(.36, .52, 1.), tex=grain); X['collar'] = surface('COLLAR', (.010, .0105, .0115), .46, wet=wet * .6, tex=lambda N, c, r: grain(N, c, r, .7))
    X['panel'] = surface('PANEL', BLUE, .36, coat=.15, wet=wet, tex=layers('Y', .0072, .0012)); X['cheek'] = surface('CHEEK', BLUE, .38, tex=layers('X', .0072, .0012)); X['bar'] = surface('BAR', (.008, .11, .58), .34, wet=wet * .7, tex=layers('Y', .0072, .0010))
    X['flange'] = surface('FLANGE', (.010, .145, .64), .30, coat=.2, wet=wet * .7, aniso=.55, tangent='X', tex=turned); X['neck'] = surface('NECK', (.010, .145, .64), .32, tex=layers('Z', .0080, .0012))
    X['steel'] = surface('STEEL', (.56, .56, .57), .26, 1, tex=plain(.0010, 120)); X['tb'] = surface('TBODY', (.0075, .0078, .0085), .34, coat=.25, wet=wet * .45, tex=plain(.0012, 60)); X['blade'] = surface('BLADE', (.006, .055, .52), .26, coat=.5); X['rub'] = surface('RUB', (.0085, .0085, .009), .52, tex=plain(.0016, 40)); X['shrink'] = surface('SHRINK', (.005, .06, .55), .36); X['redp'] = surface('REDP', (.40, .008, .012), .36)
    X['silver'] = surface('SILVER', (.50, .51, .53), .36, .85, tex=plain(.0014, 200)); X['front'] = surface('RSFRONT', (.004, .004, .0045), .10, coat=1.); X['lens'] = surface('LENS', (.002, .002, .004), .03, coat=1., spec=1.); X['gl'] = glass('GLASS', (.90, .95, .985), .015, 1.32); X['win'] = glass('WIN', (.94, .97, .99), .012, 1.24, .0002); X['lamp'] = glow('LAMP', (.86, .93, 1.), 0.)
    def pick(o, n):
        k = o.name.split('.')[0]
        if n == 'hdpe': return 'hdpe'
        if n == 'black': return 'cap' if k in ('cap', 'capb') else 'collar' if k in ('collar', 'foot') else 'tb'
        if n == 'blue': return {'bar': 'bar', 'cheek': 'cheek'}.get(k, 'panel')
        if n == 'anod': return {'flange': 'flange', 'neck': 'neck', 'pen': 'tb', 'bulk': 'flange'}.get(k, 'tb')
        if n == 'steel': return 'silver' if k == 'rs' else 'steel'
        if n == 'lens': return 'front' if k == 'rsf' else 'lens'
        return {'rubber': 'rub', 'red': 'redp', 'blade': 'blade', 'acrylic': 'gl', 'window': 'win', 'led': 'lamp', 'chip': 'lens'}.get(n)
    old = {m: n for n, m in ((n, getattr(M, a, None)) for a, n in dict(white='hdpe', black='black', blue='blue', anod='anod', steel='steel', gold='gold', rubber='rubber', red='red', blade='blade', glass='acrylic', window='window', led='led', lens='lens', chip='chip').items()) if m}
    done = set()
    for o in bpy.data.objects:
        if o.type not in ('MESH', 'CURVE'): continue
        for i, m in enumerate(o.data.materials):
            if m in old:
                k = pick(o, old[m])
                if k: o.data.materials[i] = X[k]
    col, group, lathe, box, bolt, tube = h['col'], h['group'], h['lathe'], h['box'], h['bolt'], h['tube']
    # clear ring over the front flange, as on the real one, with its two pry notches left out
    for o in list(G['front'].children):
        if o.name.startswith('window'): bpy.data.objects.remove(o, do_unlink=True)
    lathe('win', [(.05, 156.6), (90.5, 156.6), (91.5, 157.4), (91.5, 162.2), (90.5, 163), (.05, 163)], X['win'], G['front'], 160, 'x', closed=False)
    for r in (66.5, 72.5): lathe('oring', [(r - 1.5, 155.4), (r - .9, 156.5), (r + .9, 156.5), (r + 1.5, 155.4)], X['rub'], G['front'], 128, 'x')
    for o in G['front'].children:
        if o.name.startswith('screw'): o.location.x += 6.6 * S; o['p0'] = tuple(o.location)
    # projector dot and lens rings on the depth camera
    cam = G['camera']; lathe('irdot', [(.05, 0), (1.5, 0), (1.5, .4), (.05, .5)], E['ir'], cam, 24, 'x', mw=Matrix.Translation((1.425, .14, .08)), closed=False)
    for y in (-28, -8, 29): lathe('lr', [(4.6, 0), (6.2, 0), (6.2, 1.2), (5.0, 1.2)], X['silver'] if y == -8 else E['plastic'], cam, 40, 'x', mw=Matrix.Translation((1.41, y * S, .08)))
    # blue heat shrink on the first stretch of each thruster cable
    for o in list(G['wires'].children):
        p = o.data.splines[0].bezier_points[0].co / S; a = o.data.splines[0].bezier_points[1].co / S; q = p.lerp(a, .42); tube('shr', [tuple(p), tuple(p.lerp(a, .2)), tuple(q)], 3.3, X['shrink'], G['wires'])
    # lamps: chrome bowl with nine emitters
    for o in list(G['lights'].children): bpy.data.objects.remove(o, do_unlink=True)
    for k in (-1, 1):
        box('lampb', 146, k * 118, -52, 18, 36, 34, E['case'], G['lights'], 3.2); box('lampg', 155.2, k * 118, -52, 1.6, 30, 28, X['front'], G['lights'], 1.4)
        for a in (-1, 0, 1):
            for b in (-1, 0, 1): box('led', 156.3, k * 118 + a * 8.4, -52 + b * 7.8, .7, 5, 5, X['lamp'], G['lights'], .3)
    M.X = X; return G, M
def light(name, loc, tgt, size, sy=None, power=100, color=(1, 1, 1), spread=180, group=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = color; l.size = size; l.spread = math.radians(spread)
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
    if group: o.lightgroup = group
    return o
def camera(az, el, d, tgt, lens=70, f=None, focus=None):
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.sensor_width = 36; c.clip_end = 400; o = bpy.data.objects.new('cam', c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; T = Vector(tgt); a, e = math.radians(az), math.radians(el)
    o.location = T + Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * d; o.rotation_euler = (T - o.location).to_track_quat('-Z', 'Y').to_euler()
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = focus or d
    return o
def engine(spp=64, thr=.02, w=1920, h=1080, clamp=6):
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = thr; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'FAST'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 4; c.transparent_max_bounces = 24; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = clamp; c.use_light_tree = True; c.blur_glossy = .3
    r.use_persistent_data = True; r.resolution_x = w; r.resolution_y = h; r.image_settings.file_format = 'PNG'; r.image_settings.compression = 15; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - High Contrast'
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; b.inputs[0].default_value = (0, 0, 0, 1); b.inputs[1].default_value = 0; return sc
