import sys, time, os, json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import sea6; from sea6 import *
from model import SCREWS
N=100
def ease(t): t=max(0,min(1,t)); return t*t*t*(t*(6*t-15)+10)
def seg(t,a,b): return ease((t-a)/(b-a))
def pchip(keys,t):
    xs=[k[0] for k in keys]; ys=[k[1] for k in keys]; n=len(xs)
    if t<=xs[0]: return ys[0]
    if t>=xs[-1]: return ys[-1]
    d=[(ys[i+1]-ys[i])/(xs[i+1]-xs[i]) for i in range(n-1)]; m=[0]*n
    for i in range(1,n-1): m[i]=0 if d[i-1]*d[i]<=0 else 2/(1/d[i-1]+1/d[i])
    i=max(j for j in range(n-1) if xs[j]<=t); h=xs[i+1]-xs[i]; u=(t-xs[i])/h
    return (2*u**3-3*u**2+1)*ys[i]+(u**3-2*u**2+u)*h*m[i]+(-2*u**3+3*u**2)*ys[i+1]+(u**3-u**2)*h*m[i+1]
corners=[(1,1),(1,-1),(-1,1),(-1,-1)]
OFF={'plate_top':((0,0,235),.14,.46),'plate_bot':((0,0,-215),.18,.50),'lights':((40,0,-215),.18,.50),'hull':((-330,0,0),.30,.62),'back':((-520,0,0),.26,.62),'wires':((-520,0,0),.26,.62),'front':((190,0,0),.24,.56),'camera':((90,0,0),.34,.62),'battery':((0,0,-74),.46,.66)}
for i,(sx,sy) in enumerate(corners):
    OFF[f'cap{i}']=((sx*70,sy*70,285),.10,.42); OFF[f'capb{i}']=((sx*70,sy*70,-280),.16,.48); OFF[f'panel{i}']=((sx*190,sy*190,0),.07,.40); OFF[f'th{i}']=((sx*105,sy*105,0),.12,.48); OFF[f'duct{i}']=((sx*120,sy*150,0),.18,.54); OFF[f'tv{i}']=((sx*120,sy*150,165),.22,.56)
# ends of the two rests: everything apart at APART, the tray alone from TRAY on
APART,TRAY=.66,1.
CORE={'battery'}
KEEP={'tray','core','battery'}
def kids(o): return [o]+list(o.children_recursive)
def pose(G,f):
    t=f/(N-1); push=seg(t,.68,1)
    for k,(v,a,b) in OFF.items():
        s=seg(t,a,b); m=1-.12*push if k in CORE else 1+2.6*push; G[k].location=Vector(G[k]['p0'])+Vector(v)*S*s*m
    p=seg(t,.03,.28)
    for o in SCREWS: o.location=Vector(o['p0'])+Vector(o['d'])*S*36*p
    for i in range(4):
        for j,k in enumerate((f'th{i}_r',f'tv{i}_r')): G[k].rotation_euler.z=math.radians((f*8+i*31+j*50)*(1 if (i+j)%2 else -1))
    G['fan'].rotation_euler.z=math.radians(f*11)
    az=pchip([(0,-31),(.35,-46),(.66,-62),(1,-112)],t); el=pchip([(0,23),(.35,22),(.66,19),(1,34)],t); d=math.exp(pchip([(0,math.log(29)),(.08,math.log(29.6)),(.42,math.log(50)),(.62,math.log(56)),(.70,math.log(55)),(1,math.log(9.7))],t))
    tz=pchip([(0,-.86),(.40,.02),(.66,.02),(1,-.27)],t); tx=pchip([(0,.05),(.5,-.55),(.70,-.55),(1,-.02)],t); ty=pchip([(0,.12),(.5,0),(1,-.06)],t); T=Vector((tx,ty,tz)); a,e=math.radians(az),math.radians(el)
    c=bpy.context.scene.camera; c.location=T+Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))*d; c.rotation_euler=(T-c.location).to_track_quat('-Z','Y').to_euler(); c.data.dof.focus_distance=max(1,d-pchip([(0,2.6),(.66,0),(1,.42)],t)); c.data.dof.aperture_fstop=pchip([(0,11),(.66,8),(1,3.6)],t)
    for n,(e0,e1) in RIG.items(): bpy.data.lights[n].energy=e0*(1-push)+e1*push
    hide=push>.93
    for k in G:
        if k in OFF and k not in KEEP:
            for o in kids(G[k]):
                if o.hide_render!=hide: o.hide_render=hide
    for o in SCREWS: o.hide_render=hide
RIG={}
# a deep blue glow behind the vehicle, black at the edges of the picture. Seen by the camera only, so it draws the dark parts without lighting them
def backdrop(sc):
    N=mats.Net.__new__(mats.Net); t=sc.world.node_tree; n=t.nodes; l=t.links; bg=n['Background']; out=[x for x in n if x.type=='OUTPUT_WORLD'][0]
    tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value=(-.5*1.9,-.5*2.0,0); mp.inputs['Scale'].default_value=(1.9,2.0,0); l.new(tc.outputs['Window'],mp.inputs[0])
    ln=n.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; l.new(mp.outputs[0],ln.inputs[0]); rp=n.new('ShaderNodeValToRGB'); l.new(ln.outputs['Value'],rp.inputs[0]); e=rp.color_ramp; e.interpolation='EASE'
    e.elements[0].position=0; e.elements[0].color=(.0105,.042,.125,1); e.elements[1].position=1.; e.elements[1].color=(0,0,0,1); k=e.elements.new(.45); k.color=(.0042,.0175,.056,1)
    b2=n.new('ShaderNodeBackground'); l.new(rp.outputs[0],b2.inputs[0]); lp=n.new('ShaderNodeLightPath'); mx=n.new('ShaderNodeMixShader'); l.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); l.new(bg.outputs[0],mx.inputs[1]); l.new(b2.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
def build(w,h,spp,thr=.04):
    G,M=make(1.); sc=engine(spp,thr,w,h,clamp=5); sc.view_settings.exposure=0; sc.cycles.denoising_prefilter='ACCURATE'; backdrop(sc)
    X=M.X; X['frost']=mats.surface('FROST',(.55,.68,.80),.35); X['hdpe'].node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=0
    for n in X['gl'].node_tree.nodes:
        if n.type=='FRESNEL': n.inputs[0].default_value=1.62
        if n.type=='BSDF_TRANSPARENT': n.inputs[0].default_value=(.66,.80,.92,1)
    for k in OFF: G[k]['p0']=tuple(G[k].location)
    camera(-31,23,29,(0,0,0),86,11,26)
    def L(n,*a,e1=0,**k): light(n,*a,**k); RIG[n]=(k['power'],e1)
    # a bright white key from the upper left, hard blue rims from behind on both sides, a long strip for the highlights and a little fill
    L('f_top',(-2,4,13),(0,0,0),10,2.2,power=620,color=(1,.99,.97)); L('f_key',(3,-15,9),(0,0,0),3.2,6,power=560,color=(1,.97,.93))
    L('f_back',(-15,9,6),(0,0,0),1.8,16,power=3800,color=(.42,.66,1)); L('f_back2',(-9,15,3),(0,0,0),2,14,power=2300,color=(.30,.56,1))
    L('f_left',(-7,-16,2),(0,0,0),1.2,12,power=620,color=(.70,.84,1)); L('f_right',(16,7,4),(0,0,0),1.2,13,power=1700,color=(.62,.80,1)); L('f_front',(14,-10,0),(0,0,0),8,5,power=240,color=(.86,.92,1)); L('f_low',(4,-6,-12),(0,0,0),9,3,power=420,color=(.22,.46,1))
    bpy.data.materials['LAMP'].node_tree.nodes['Emission'].inputs[1].default_value=26
    l=bpy.data.lights.new('in','AREA'); l.energy=22; l.color=(.30,.55,1); l.size=.9; l.shape='RECTANGLE'; l.size_y=.3; o=bpy.data.objects.new('in',l); sc.collection.objects.link(o); o.location=(.3,0,.60); o.visible_camera=False; RIG['in']=(22,0)
    C=bpy.data.collections.new('core'); [C.objects.link(o) for o in kids(G['tray']) if o.type in('MESH','CURVE','FONT')]
    def E(n,*a,e1=0,**k): o=light(n,*a,power=0,**k); o.light_linking.receiver_collection=C; o.light_linking.blocker_collection=C; RIG[n]=(e1*.35,e1)
    E('e_top',(.6,3.4,5.5),(0,0,.1),4,1.0,color=(1,.98,.95),spread=70,e1=125); E('e_back',(-4.5,5,1.8),(0,0,.1),.8,6,color=(.72,.84,1),e1=460); E('e_left',(-7,-2.2,1.6),(0,0,.1),.5,4,color=(1,.96,.90),e1=150); E('e_low',(6,-5,1.0),(.5,0,.1),.8,3,color=(.7,.82,1),e1=80); E('e_near',(-1,-7,-1.2),(0,0,-.2),5,1.2,color=(.80,.88,1),e1=60)
    H=bpy.data.collections.new('hullc'); [H.objects.link(o) for o in kids(G['hull']) if o.type=='MESH']
    for n,l,t,z,z2,e in (('h_a',(-9,-9,7),(-3,0,0),2.2,9,900),('h_b',(-3,3,9),(-3,0,0),7,1.0,700)):
        o=light(n,l,t,z,z2,power=0,color=(.80,.90,1)); o.light_linking.receiver_collection=H; RIG[n]=(e,0)
    M.h['lathe']('rimg',[(69.2,-140.4),(69.2,-138.6),(64.8,-138.6),(64.8,-140.4)],M.X['frost'],G['hull'],128,'x'); M.h['lathe']('rimg',[(69.2,138.6),(69.2,140.4),(64.8,140.4),(64.8,138.6)],M.X['frost'],G['hull'],128,'x')
    return G,M,sc
LAB={'plates':('plate_top',(-172,-192,92)),'corners':('panel0',(200,234,34)),'horizontal':('th0',(0,0,30)),'vertical':('tv3',(0,0,40)),'hull':('hull',(104,-46,44)),'eyes':('camera',(141,-14,16)),'computer':('core',(46,-24,26)),'autopilot':('core',(-70,-30,12.2)),'esc':('core',(-79,24,10)),'battery':('battery',(10,-23,-24))}
def labels(G,path):
    from bpy_extras.object_utils import world_to_camera_view
    sc=bpy.context.scene; out={k:[] for k in LAB}
    for f in range(N):
        pose(G,f); bpy.context.view_layer.update()
        for k,(g,p) in LAB.items(): v=world_to_camera_view(sc,sc.camera,G[g].matrix_world@(Vector(p)*S)); out[k].append([round(v.x,4),round(1-v.y,4)])
    json.dump(out,open(path,'w'),separators=(',',':'))
if __name__=='__main__':
    mode=sys.argv[1]; w=int(sys.argv[2]); spp=int(sys.argv[3]); G,M,sc=build(w,w*9//16,spp,float(os.environ.get('THR','.04')))
    if mode=='labels': labels(G,'labels.json'); sys.exit()
    D=f'{mode}/'; os.makedirs(D,exist_ok=True)
    fr=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else list(range(0,N,2))+list(range(1,N,2))
    for f in fr:
        p=f'{D}{f:04d}.png'
        if os.path.exists(p) and len(sys.argv)<5: continue
        pose(G,f); sc.render.filepath=p; t=time.time(); bpy.ops.render.render(write_still=True); print('frame',f,round(time.time()-t,1),flush=True)
