import sys, os; os.environ['NORENDER']='1'; HERE=os.path.dirname(os.path.abspath(__file__)); OUTB=HERE+'/beach/'; sys.argv=['shore.py','light','960','1',OUTB+'x.exr']
exec(open(HERE+'/shore.py').read())
n=512; A0,S0,EX=-11.5,-11.5,20.   # along the shore, up the beach, size
a=A0+(np.arange(n)+.5)*EX/n; s=S0+(np.arange(n)+.5)*EX/n; Am,Sm=np.meshgrid(a,s); X=Am*ground.AA[0]+Sm*ground.SS[0]; Y=Am*ground.AA[1]+Sm*ground.SS[1]
zs=ground.sand(X,Y); bed.hide_viewport=True; so.hide_viewport=True; bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); cast=bpy.context.scene.ray_cast; dn=Vector((0,0,-1)); up=Vector((0,0,1))
zb=zs.copy(); wall=np.zeros((n,n),bool); t0=time.time()
for j,i in np.argwhere((abs(X)<3.2)&(abs(Y)<3.2)):
    x,y,z=X[j,i],Y[j,i],zs[j,i]; ok,loc,nn,k,ob,m=cast(dg,Vector((x,y,z+.34)),dn,distance=.40)   # what stands within 3 cm above the sand here
    if ok and loc.z>z:
        nm=ob.name.split('.')[0]; low=loc.z<z+.30
        ok2,l2,n2,k2,o2,m2=cast(dg,Vector((x,y,z+.34)),up,distance=1.2); inside=ok2 and n2.z>0
        if inside or not low or (nm!='bot' and not nm.startswith('screw')): wall[j,i]=True
        else: zb[j,i]=loc.z
    else:
        ok2,l2,n2,k2,o2,m2=cast(dg,Vector((x,y,z+.02)),up,distance=1.4)
        if ok2 and n2.z>.0 : wall[j,i]=True
np.savez_compressed(OUTB+'bed.npz',zs=zs,zb=zb,wall=wall); print('bed',round(time.time()-t0),wall.sum(),(zb>zs+.005).sum())
from PIL import Image; v=np.clip((zb+1.5)/1.0,0,1); im=np.stack([v,v,v],-1); im[wall]=(1,.2,.1); im[(zb>zs+.005)&~wall]*=(.5,.8,1.4); Image.fromarray((im.clip(0,1)*255).astype(np.uint8)[::-1]).resize((1024,1024),0).save(OUTB+'bed.png')
