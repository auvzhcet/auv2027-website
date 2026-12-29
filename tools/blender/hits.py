import sys, os; os.environ['NORENDER']='1'; HERE=os.path.dirname(os.path.abspath(__file__)); OUTB=HERE+'/beach/'; sys.argv=['shore.py','light','640','1',OUTB+'x.exr']
exec(open(HERE+'/shore.py').read())
bed.hide_viewport=True; so.hide_viewport=True; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); cast=bpy.context.scene.ray_cast; C=cam.matrix_world.translation.copy(); R3=cam.matrix_world.to_3x3(); rx,ry,rz=(R3@Vector(v) for v in ((1,0,0),(0,1,0),(0,0,1))); fw=-rz; Z=-.90; w,h=800,450; hit=np.full((h,w),-1.,np.float32)
for j in range(int(h*.12),int(h*.98)):
    for i in range(int(w*.1),int(w*.9)):
        d=(fw+rx*(((i+.5)/w-.5)*36/86)+ry*((.5-(j+.5)/h)*20.25/86)).normalized(); p=C+d*((Z-C.z)/d.z); r=Vector((d.x,d.y,-d.z)); ok,loc,n,k,ob,m=cast(dg,p+r*.002,r)
        if ok: hit[j,i]=(loc-p).length
np.save(OUTB+'hit.npy',hit); print('hit',(hit>0).mean())
