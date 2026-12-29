# Surfaces. Everything outside the hull is wet: a second gloss layer made of small drops sits over each material.
import bpy, math
T=__import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/tex/'
class Net:
    def __init__(s, m): s.m = m; m.use_nodes = True; s.t = m.node_tree
    def n(s, kind, **k):
        o = s.t.nodes.new(kind)
        for a, v in k.items():
            a = a.replace('_', ' ')
            if a.startswith('.'): setattr(o, a[1:], v)
            elif a in o.inputs: s.put(o.inputs[a], v)
            else: setattr(o, a.replace(' ', '_'), v)
        return o
    def put(s, sock, v):
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        else: sock.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and sock.type == 'RGBA' else v
    def math(s, op, a, b=0., c=None, clamp=False):
        o = s.t.nodes.new('ShaderNodeMath'); o.operation = op; o.use_clamp = clamp; s.put(o.inputs[0], a); s.put(o.inputs[1], b)
        if c is not None: s.put(o.inputs[2], c)
        return o.outputs[0]
    def mix(s, f, a, b):
        o = s.t.nodes.new('ShaderNodeMix'); o.data_type = 'RGBA'; s.put(o.inputs[0], f); s.put(o.inputs[6], a); s.put(o.inputs[7], b); return o.outputs[2]
    def fmix(s, f, a, b): o = s.t.nodes.new('ShaderNodeMix'); s.put(o.inputs[0], f); s.put(o.inputs[2], a); s.put(o.inputs[3], b); return o.outputs[0]
    def obj(s, scale=(1, 1, 1), loc=(0, 0, 0)):
        c = s.t.nodes.new('ShaderNodeTexCoord'); m = s.t.nodes.new('ShaderNodeMapping'); s.t.links.new(c.outputs['Object'], m.inputs[0]); m.inputs['Scale'].default_value = scale; m.inputs['Location'].default_value = loc; return m.outputs[0]
    def noise(s, scale, detail=2, vec=None, rough=.5): o = s.n('ShaderNodeTexNoise', Scale=scale, Detail=detail, Roughness=rough); s.t.links.new(vec or s.obj(), o.inputs['Vector']); return o.outputs[0]
    def ramp(s, v, a, b): o = s.t.nodes.new('ShaderNodeMapRange'); s.put(o.inputs[0], v); o.inputs[1].default_value = a; o.inputs[2].default_value = b; return o.outputs[0]
    def bump(s, h, dist, strength=1., nrm=None):
        o = s.t.nodes.new('ShaderNodeBump'); o.inputs['Strength'].default_value = strength; o.inputs['Distance'].default_value = dist; s.put(o.inputs['Height'], h)
        if nrm is not None: s.t.links.new(nrm, o.inputs['Normal'])
        return o.outputs[0]
def drops(N, amount=1.):
    """mask 0..1 and height (in scene units) of water beads. Larger ones are rarer."""
    H = None; geo = N.t.nodes.new('ShaderNodeNewGeometry'); sep = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.t.links.new(geo.outputs['True Normal'], sep.inputs[0]); up = N.ramp(sep.outputs[2], -.35, .8)
    wob = N.t.nodes.new('ShaderNodeTexNoise'); wob.inputs['Scale'].default_value = 14; c = N.t.nodes.new('ShaderNodeTexCoord'); N.t.links.new(c.outputs['Object'], wob.inputs['Vector']); add = N.t.nodes.new('ShaderNodeVectorMath'); add.operation = 'MULTIPLY_ADD'; N.t.links.new(wob.outputs[1], add.inputs[0]); add.inputs[1].default_value = (.03, .03, .03); N.t.links.new(c.outputs['Object'], add.inputs[2])
    patch = N.ramp(N.noise(1.9, 2), .40, .62)
    for sc, rad, dens in ((7, .040, .50), (17, .022, .62), (44, .0085, .72)):
        v = N.t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = sc; N.t.links.new(add.outputs[0], v.inputs['Vector']); s2 = N.t.nodes.new('ShaderNodeSeparateColor'); N.t.links.new(v.outputs['Color'], s2.inputs[0])
        keep = N.math('GREATER_THAN', N.math('MULTIPLY', N.math('MULTIPLY', patch, up), dens * amount * 1.5), s2.outputs[0]); r = N.math('MULTIPLY', N.math('ADD', N.math('MULTIPLY', s2.outputs[1], .75), .25), rad)
        d = N.math('DIVIDE', v.outputs['Distance'], sc); h = N.math('SUBTRACT', N.math('MULTIPLY', r, r), N.math('MULTIPLY', d, d)); h = N.math('MULTIPLY', N.math('SQRT', N.math('MAXIMUM', h, 0.)), N.math('MULTIPLY', keep, .62)); H = h if H is None else N.math('MAXIMUM', H, h)
    return N.ramp(H, 0, .0012), H
def surface(name, color, rough, metal=0, coat=0, wet=0, film=(.50, .60, .75), tex=None, sss=0, aniso=0, spec=.5, tangent=None):
    m = bpy.data.materials.new(name); N = Net(m); b = N.t.nodes.get('Principled BSDF'); p = lambda k, v: N.put(b.inputs[k], v); nrm = None; col = color; rg = rough
    p('Metallic', metal); p('Specular IOR Level', spec); p('Coat Weight', coat); p('Coat Roughness', .06)
    if tex: col, rg, nrm = tex(N, col, rg)
    if sss: p('Subsurface Weight', sss); p('Subsurface Radius', (1, .95, 1.05)); p('Subsurface Scale', .05)
    if aniso:
        p('Anisotropic', aniso); t = N.t.nodes.new('ShaderNodeTangent'); t.direction_type = 'RADIAL'; t.axis = tangent or 'X'; N.t.links.new(t.outputs[0], b.inputs['Tangent'])
    if wet:
        k, h = drops(N, wet); film = N.math('MULTIPLY', N.ramp(N.noise(1.4, 3), film[0], film[1]), film[2]); k2 = N.math('MAXIMUM', k, film); n2 = N.bump(h, 1., 1.)
        p('Coat Weight', N.math('MAXIMUM', k2, coat)); p('Coat Roughness', .015); p('Coat IOR', 1.45); N.t.links.new(n2, b.inputs['Coat Normal']); col = N.mix(N.math('MULTIPLY', k2, .22), col, (0., 0., 0.)); rg = N.fmix(k, rg, .12); nrm = N.bump(h, 1., .7, nrm)
    p('Base Color', col); p('Roughness', rg)
    if nrm is not None: N.t.links.new(nrm, b.inputs['Normal'])
    return m
# texture recipes: return colour, roughness, normal
def hdpe(N, c, r):
    a = N.noise(3.2, 4); s = N.noise(1, 3, N.obj((420, 9, 9))); s2 = N.noise(1, 3, N.obj((12, 380, 12)))
    scr = N.math('MAXIMUM', N.ramp(s, .66, .74), N.ramp(s2, .68, .75)); f = N.noise(260, 2)
    return N.mix(N.ramp(a, .3, .7), c, tuple(v * .90 for v in c)), N.math('ADD', N.math('MULTIPLY', a, .20), r - .10), N.bump(N.math('ADD', N.math('MULTIPLY', scr, -.0016), N.math('MULTIPLY', f, .0008)), 1.)
def grain(N, c, r, k=1.):   # printed on a textured bed
    f = N.noise(150, 3, rough=.7); g = N.noise(38, 2); return N.mix(N.ramp(f, .42, .66), c, tuple(v * 2.6 + .004 for v in c)), N.math('ADD', N.math('MULTIPLY', g, .22), r - .1), N.bump(N.math('ADD', N.math('MULTIPLY', f, .0052 * k), N.math('MULTIPLY', g, .003 * k)), 1.)
def layers(axis='Z', pitch=.0066, depth=.0011):   # 3D print lines
    def f(N, c, r):
        w = N.t.nodes.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = axis; w.inputs['Scale'].default_value = .314 / pitch; w.inputs['Distortion'].default_value = .25; w.inputs['Detail'].default_value = 1; N.t.links.new(N.obj(), w.inputs['Vector']); g = N.noise(9, 3); f2 = N.noise(120, 2)
        return N.mix(N.ramp(g, .3, .7), c, tuple(v * .78 for v in c)), N.math('ADD', N.math('MULTIPLY', g, .16), r - .06), N.bump(N.math('ADD', N.math('MULTIPLY', w.outputs[1], depth), N.math('MULTIPLY', f2, .0010)), 1.)
    return f
def turned(N, c, r):   # faced on a lathe: fine rings around x
    w = N.t.nodes.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.rings_direction = 'X'; w.inputs['Scale'].default_value = .314 / .0085; w.inputs['Distortion'].default_value = .5; w.inputs['Detail Scale'].default_value = 3; N.t.links.new(N.obj(), w.inputs['Vector']); g = N.noise(5, 3)
    return N.mix(N.ramp(g, .3, .7), c, tuple(v * .74 for v in c)), N.math('ADD', N.math('MULTIPLY', g, .18), r - .07), N.bump(N.math('ADD', N.math('MULTIPLY', w.outputs[1], .0013), N.math('MULTIPLY', N.noise(170, 2), .0008)), 1.)
def brushed(sx=300, sy=6, sz=6, d=.0012):
    def f(N, c, r): s = N.noise(1, 4, N.obj((sx, sy, sz))); g = N.noise(7, 2); return c, N.math('ADD', N.math('MULTIPLY', s, .22), r - .08), N.bump(s, d)
    return f
def plain(amount=.0012, scale=90):
    def f(N, c, r): g = N.noise(scale, 2); return c, N.math('ADD', N.math('MULTIPLY', N.noise(11, 3), .18), r - .08), N.bump(g, amount)
    return f
def art(name, ox, oy, w, h, z=None, height=True, plane='xy'):   # drawn art laid flat over a part; ox, oy = its lower left corner in mm
    def f(N, c, r):
        S = .01; co = N.obj((1 / (w * S), 1 / (h * S), 1), (-ox / w, -oy / h, 0)) if plane == 'xy' else None
        if co is None:
            q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.t.links.new(N.obj(), q.inputs[0]); j = N.t.nodes.new('ShaderNodeCombineXYZ'); N.put(j.inputs[0], N.math('DIVIDE', N.math('SUBTRACT', q.outputs[0], ox * S), w * S)); N.put(j.inputs[1], N.math('DIVIDE', N.math('SUBTRACT', q.outputs[2], oy * S), h * S)); co = j.outputs[0]
        def img(n, data=False):
            t = N.t.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + n, check_existing=True); t.extension = 'EXTEND'; t.interpolation = 'Cubic'
            if data: t.image.colorspace_settings.name = 'Non-Color'
            N.t.links.new(co, t.inputs[0]); return t.outputs[0]
        col = img(name + '_c.png'); b = N.t.nodes.get('Principled BSDF'); nr = None
        if height: m = img(name + '_m.png', True); N.put(b.inputs['Metallic'], m); r = N.fmix(m, r, .24); nr = N.bump(img(name + '_h.png', True), .0035)
        else: nr = N.bump(N.noise(170, 2), .0012)
        return col, r, nr
    return f
def glass(name, tint=(.93, .97, 1.), rough=.02, ior=1.35, scr=.0004, edge=0):
    g = bpy.data.materials.new(name); N = Net(g); N.t.nodes.clear(); o = N.t.nodes.new('ShaderNodeOutputMaterial'); tr = N.n('ShaderNodeBsdfTransparent', Color=tint); s = N.noise(1, 3, N.obj((5, 160, 160))); gl = N.n('ShaderNodeBsdfGlossy', Roughness=N.math('ADD', N.math('MULTIPLY', N.ramp(N.noise(3, 4), .45, .75), .10), rough)); bp = N.bump(s, scr); N.t.links.new(bp, gl.inputs['Normal'])
    fr = N.n('ShaderNodeFresnel', IOR=ior); mx = N.t.nodes.new('ShaderNodeMixShader'); N.t.links.new(N.math('MULTIPLY', fr.outputs[0], 1.25, clamp=True), mx.inputs[0]); N.t.links.new(tr.outputs[0], mx.inputs[1]); N.t.links.new(gl.outputs[0], mx.inputs[2]); N.t.links.new(mx.outputs[0], o.inputs[0]); return g
def glow(name, color, strength):
    m = bpy.data.materials.new(name); N = Net(m); N.t.nodes.clear(); o = N.t.nodes.new('ShaderNodeOutputMaterial'); e = N.n('ShaderNodeEmission', Color=color, Strength=strength); N.t.links.new(e.outputs[0], o.inputs[0]); return m
