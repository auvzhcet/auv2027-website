import sys, time, os; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import sea6; from sea6 import *
W=int(sys.argv[1]); SPP=int(sys.argv[2]); OUT=sys.argv[3]; H=W*9//16
G,M=make(1.); sc=engine(SPP,.012,W,H,clamp=8); vl=bpy.context.view_layer
sc.cycles.use_denoising=False; NAMES=['l0','l1','l2','l3','l4','top','front','own','sea']
for n in NAMES: vl.lightgroups.add(name=n)
# water: a black sheet with small waves. The lower plate sits just under it.
WZ=-.80; me=bpy.data.meshes.new('water'); me.from_pydata([(-200,-200,WZ),(200,-200,WZ),(200,200,WZ),(-200,200,WZ)],[],[(0,1,2,3)]); wo=bpy.data.objects.new('water',me); sc.collection.objects.link(wo); wo.pass_index=1
m=bpy.data.materials.new('water'); N=mats.Net(m); b=N.t.nodes.get('Principled BSDF'); N.put(b.inputs['Base Color'],(.0,.0008,.0022)); N.put(b.inputs['Roughness'],.035); N.put(b.inputs['IOR'],1.40); N.put(b.inputs['Specular IOR Level'],.62)
a1=N.noise(1,3,N.obj((.42,.55,1))); a2=N.noise(1,2,N.obj((1.6,1.9,1),(3,1,0))); a3=N.noise(1,2,N.obj((6,7,1)))
# rings spreading from the vehicle
geo=N.t.nodes.new('ShaderNodeNewGeometry'); ln=N.t.nodes.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; N.t.links.new(geo.outputs['Position'],ln.inputs[0]); r=ln.outputs['Value']
ring=N.math('MULTIPLY',N.math('SINE',N.math('MULTIPLY',N.math('ADD',r,N.math('MULTIPLY',a1,1.3)),6.4)),N.math('DIVIDE',.055,N.math('ADD',1.,N.math('MULTIPLY',r,.22))))
hgt=N.math('ADD',N.math('ADD',N.math('MULTIPLY',a1,.30),N.math('MULTIPLY',a2,.030)),N.math('ADD',N.math('MULTIPLY',a3,.0020),N.math('MULTIPLY',ring,.30))); N.t.links.new(N.bump(hgt,1.,.42),b.inputs['Normal']); me.materials.append(m)
AZ=-31; cam=camera(AZ,23,29,(.05,.12,-.86),86,f=11,focus=26.4)
rt=Vector((-math.sin(math.radians(AZ)),math.cos(math.radians(AZ)),0)); bk=Vector((-math.cos(math.radians(AZ)),-math.sin(math.radians(AZ)),0))
P=lambda phi,R,z: tuple(bk*math.cos(math.radians(phi))*R+rt*math.sin(math.radians(phi))*R+Vector((0,0,z)))
light('l0',P(-108,14,3.2),(0,0,.0),1.4,6,1000,(1,.985,.96),group='l0'); light('l1',P(-58,14,6.5),(0,0,.2),1.6,10,1500,(.88,.94,1),group='l1'); light('l2',P(2,14,10.5),(0,0,.3),12,1.6,1500,(.94,.97,1),group='l2'); light('l3',P(62,14,6.5),(0,0,.2),1.6,10,1500,(.88,.94,1),group='l3'); light('l4',P(112,14,3.2),(0,0,.0),1.4,6,1000,(1,.985,.96),group='l4')
light('top',(.6,-.6,9),(0,0,0),7,3.2,420,(1,1,1),100,group='top'); light('front',P(178,18,3.5),(0,0,-.1),9,4,650,(.88,.94,1),group='front')
# the back strip lights the vehicle and leaves the water alone
V=bpy.data.collections.new('vehicle'); [V.objects.link(o) for o in bpy.data.objects if o.type in ('MESH','CURVE','FONT') and o.name!='water']
for n in ('l1','l2','l3'): bpy.data.objects[n].light_linking.receiver_collection=V
# a dim night sky far behind, seen only in reflections: it draws the ripples
pm=bpy.data.materials.new('sky'); pn=mats.Net(pm); pn.t.nodes.clear(); po=pn.t.nodes.new('ShaderNodeOutputMaterial'); pg=pn.t.nodes.new('ShaderNodeNewGeometry'); ps=pn.t.nodes.new('ShaderNodeSeparateXYZ'); pn.t.links.new(pg.outputs['Position'],ps.inputs[0]); z=pn.ramp(ps.outputs[2],4,62); fall=pn.math('POWER',pn.math('SUBTRACT',1.,z,clamp=True),2.6); nz=pn.ramp(pn.noise(.045,3),.35,.75)
em=pn.n('ShaderNodeEmission',Color=(.10,.30,1.),Strength=pn.math('MULTIPLY',fall,pn.math('ADD',.05,pn.math('MULTIPLY',nz,.30)))); pn.t.links.new(em.outputs[0],po.inputs[0])
c0=bk*70; q=[c0-rt*120+Vector((0,0,4)),c0+rt*120+Vector((0,0,4)),c0+rt*120+Vector((0,0,62)),c0-rt*120+Vector((0,0,62))]; sm=bpy.data.meshes.new('sky'); sm.from_pydata([tuple(v) for v in q],[],[(0,1,2,3)]); so=bpy.data.objects.new('sky',sm); sc.collection.objects.link(so); sm.materials.append(pm); so.lightgroup='sea'; so.visible_camera=False; so.visible_diffuse=False; so.visible_shadow=False
# its own lights
own=[]
for n in ('LAMP',): bpy.data.materials[n].node_tree.nodes['Emission'].inputs[1].default_value=26
for o in bpy.data.objects:
    if o.type=='MESH' and any(x and x.name in ('LAMP','ir','ledb2','ledg2','leda2') for x in o.data.materials): o.lightgroup='own'
for k in (-1,1):
    l=bpy.data.lights.new('head','SPOT'); l.energy=420; l.color=(.82,.91,1); l.spot_size=math.radians(74); l.spot_blend=.8; l.shadow_soft_size=.12; o=bpy.data.objects.new('head',l); sc.collection.objects.link(o); o.location=(1.62,k*1.18,-.52); o.rotation_euler=Vector((1,k*.05,-.10)).to_track_quat('-Z','Y').to_euler(); o.lightgroup='own'
l=bpy.data.lights.new('in','AREA'); l.energy=16; l.color=(.30,.55,1); l.size=.9; l.shape='RECTANGLE'; l.size_y=.3; o=bpy.data.objects.new('in',l); sc.collection.objects.link(o); o.location=(.3,0,.60); o.rotation_euler=(0,0,0); o.lightgroup='own'; o.visible_camera=False
vl.use_pass_object_index=True; vl.use_pass_z=True; vl.cycles.denoising_store_passes=True
r=sc.render; r.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(r.image_settings,'media_type') else None; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='16'; r.image_settings.exr_codec='ZIP'
r.filepath=OUT; t=time.time(); bpy.ops.render.render(write_still=True); print('render',round(time.time()-t,1),flush=True)
