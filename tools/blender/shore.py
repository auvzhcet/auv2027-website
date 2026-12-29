# SEA 6.0 on the beach, one picture per lamp. shore.py kind width samples out
import sys, os, json, time, math, numpy as np
KIND=sys.argv[1]; W=int(sys.argv[2]); SPP=int(sys.argv[3]); OUT=sys.argv[4]
HERE=os.path.dirname(os.path.abspath(__file__)); src=open(HERE+'/opening.py').read(); cut=src.index("vl.use_pass_object_index=True"); sys.argv=['opening.py',str(W),str(SPP),OUT]; exec(src[:cut])
import ground, bmesh
from mathutils import Matrix
wo.hide_render=True; wo.hide_viewport=True
LT={o.name.split('.')[0]:o for o in bpy.data.objects if o.type=='LIGHT'}
for o in LT.values(): o.light_linking.receiver_collection=None
pose=bpy.data.objects.new('pose',None); sc.collection.objects.link(pose); keep={'pose','cam','sky','water','l0','l1','l2','l3','l4'}|{LT['top'].name,LT['front'].name,cam.name}
for o in list(bpy.data.objects):
    if o.parent is None and o.name not in keep: o.parent=pose
pose.matrix_world=Matrix.Translation((0,0,ground.DROP))@Matrix(ground.R.tolist()).to_4x4(); bpy.context.view_layer.update()
for o in V.objects: o.pass_index=1
so.pass_index=0; so.visible_diffuse=True; so.visible_glossy=True
# the sand, as a grid laid out from the camera so its cells are even on the picture
def grid(dl,dd,L=(-9.5,9.5),D=(-9.5,19)):
    fv=np.array([bk.x,bk.y]); rv=np.array([rt.x,rt.y]); l=np.arange(L[0],L[1],dl); q=[D[0]]
    while q[-1]<D[1]: q.append(q[-1]+dd*(1+max(0,q[-1]-3)*.10))
    A,B=np.meshgrid(l,np.array(q)); wide=1+np.maximum(B-4,0)*.06; A=A*wide; return A*rv[0]+B*fv[0],A*rv[1]+B*fv[1]
def mesh(name,X,Y,Z):
    h,w=X.shape; co=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32); i=np.arange(h*w).reshape(h,w); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4).astype(np.int32)
    me=bpy.data.meshes.new(name); me.vertices.add(len(co)); me.vertices.foreach_set('co',co.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,4,dtype=np.int32)); me.polygons.foreach_set('use_smooth',np.ones(len(f),bool)); me.update(); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); return o
q=max(.5,min(1.,W/3840)); X,Y=grid(.0125/q,.021/q) if KIND=='hero' else grid(.05,.07); Z=ground.sand(X,Y,KIND=='hero'); bed=mesh('bed',X,Y,Z); print('sand',X.shape,flush=True)
m=bpy.data.materials.new('sand'); N=mats.Net(m); b=N.t.nodes.get('Principled BSDF')
if KIND=='hero':
    # grains: each a slightly different colour, a few dark ones, a few that catch the light
    v=N.t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=74; N.t.links.new(N.obj((1,1,1)),v.inputs['Vector']); sp=N.t.nodes.new('ShaderNodeSeparateColor'); N.t.links.new(v.outputs['Color'],sp.inputs[0])
    tone=N.math('ADD',N.math('MULTIPLY',sp.outputs[0],.62),N.math('MULTIPLY',N.noise(.55,4),.75)); dark=N.math("LESS_THAN",sp.outputs[1],.060); lite=N.math('GREATER_THAN',sp.outputs[2],.955)
    mx=lambda f,a,c:(lambda n:(n.inputs[0].__setattr__('default_value',f) if isinstance(f,(int,float)) else N.t.links.new(f,n.inputs[0]),[(n.inputs[k].__setattr__('default_value',(*x,1)) if isinstance(x,tuple) else N.t.links.new(x,n.inputs[k])) for k,x in ((6,a),(7,c))],n.outputs[2])[-1])(N.t.nodes.new('ShaderNodeMix')) if False else None
    def mix(f,a,c):
        n=N.t.nodes.new('ShaderNodeMix'); n.data_type='RGBA'; N.t.links.new(f,n.inputs[0])
        for k,x in ((6,a),(7,c)):
            if isinstance(x,tuple): n.inputs[k].default_value=(*x,1)
            else: N.t.links.new(x,n.inputs[k])
        return n.outputs[2]
    col=mix(N.ramp(tone,.35,1.05),(.255,.222,.185),(.455,.410,.350)); col=mix(dark,col,(.125,.115,.105)); col=mix(lite,col,(.74,.71,.66)); N.t.links.new(col,b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.82; b.inputs['Specular IOR Level'].default_value=.32
    gr=N.math('ADD',N.math('MULTIPLY',v.outputs['Distance'],-.0052),N.math('ADD',N.math('MULTIPLY',N.noise(26,3),.0045),N.math('MULTIPLY',N.noise(120,2),.0016))); N.t.links.new(N.bump(gr,1.,1.),b.inputs['Normal'])
else: b.inputs['Base Color'].default_value=(.85,.85,.85,1); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
bed.data.materials.append(m)
if KIND=='hero':
    # stones and bits of shell, half sunk
    rg=np.random.default_rng(12); pal=[((.075,.078,.085),.55),((.17,.165,.16),.6),((.30,.28,.26),.6),((.62,.59,.55),.45),((.42,.33,.27),.55)]; PM=[]
    for c,r_ in pal:
        t=bpy.data.materials.new('stone'); k=mats.Net(t); bb=k.t.nodes.get('Principled BSDF'); bb.inputs['Base Color'].default_value=(*c,1); bb.inputs['Roughness'].default_value=r_; k.t.links.new(k.bump(k.noise(30,3),.4,.02),bb.inputs['Normal']); PM.append(t)
    bases=[]
    for n in range(7):
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)
        for vv in bm.verts: c=vv.co; f=1+.22*math.sin(c.x*2.1+n)+.16*math.sin(c.y*2.7+n*2)+.10*math.sin(c.z*3.3+n*3); vv.co=c*f
        me=bpy.data.meshes.new('st'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); bases.append(me)
    cnt=0
    while cnt<430:
        l=rg.uniform(-8.5,8.5); dd=rg.uniform(-8,12); p=rt*l+bk*dd; s=p.x*ground.SS[0]+p.y*ground.SS[1]
        if max(abs(p.x),abs(p.y))<2.75 or s<-6: continue
        if ground.pn(np.array([p.x]),np.array([p.y]),.5,101)[0]<rg.uniform(-.5,.5): continue
        r_=.016+.05*rg.random()**3.2+(.05 if rg.random()<.012 else 0); me=bases[rg.integers(7)].copy(); me.materials.append(PM[rg.choice(5,p=[.30,.27,.2,.13,.10])]); o=bpy.data.objects.new('stone',me); sc.collection.objects.link(o); o.scale=(r_*rg.uniform(.9,1.5),r_,r_*rg.uniform(.45,.75)); o.rotation_euler=(rg.uniform(-.3,.3),rg.uniform(-.3,.3),rg.uniform(0,6.3)); o.location=(p.x,p.y,float(ground.sand(np.array([p.x]),np.array([p.y]))[0])+r_*rg.uniform(-.05,.28)); cnt+=1
    vl.use_pass_object_index=True; vl.use_pass_position=True
veh=[o for o in V.objects if o.name!='sky']
if KIND in ('light','mirror'):
    cam.data.dof.use_dof=False
    for o in veh: o.visible_camera=False
if KIND=='mirror':
    bed.hide_render=True; wo.hide_render=False; wo.location.z=float(os.environ.get('WZ','-.90'))-WZ
    RC=bpy.data.collections.new('recv'); [RC.objects.link(o) for o in veh]
    for o in LT.values(): o.light_linking.receiver_collection=RC
    so.light_linking.receiver_collection=RC
    t=bpy.data.materials.new('mirror'); k=mats.Net(t); k.t.nodes.clear(); mo=k.t.nodes.new('ShaderNodeOutputMaterial'); gl=k.t.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=0; gl.inputs['Color'].default_value=(1,1,1,1); k.t.links.new(gl.outputs[0],mo.inputs[0]); wo.data.materials.clear(); wo.data.materials.append(t)
vl.cycles.denoising_store_passes=True
r=sc.render; r.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(r.image_settings,'media_type') else None; r.image_settings.file_format='OPEN_EXR_MULTILAYER'; r.image_settings.color_depth='32' if KIND=='hero' and W<3000 else '16'; r.image_settings.exr_codec='ZIP'
if __name__=='__main__' and not os.environ.get('NORENDER'): r.filepath=OUT; t=time.time(); bpy.ops.render.render(write_still=True); print('render',round(time.time()-t,1),flush=True)
