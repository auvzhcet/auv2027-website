import sys, numpy as np, OpenEXR, os, subprocess, cv2, tempfile
B=os.path.join(os.path.dirname(__import__('pyoidn').__file__),'oidn/bin/oidnDenoise')
def pfm(p,a): a=np.ascontiguousarray(a[::-1].astype('<f4')); f=open(p,'wb'); f.write(f'PF\n{a.shape[1]} {a.shape[0]}\n-1.0\n'.encode()); f.write(a.tobytes()); f.close()
def rpfm(p):
    f=open(p,'rb'); f.readline(); w,h=map(int,f.readline().split()); f.readline(); return np.frombuffer(f.read(),'<f4').reshape(h,w,3)[::-1].copy()
def load(path):
    E=OpenEXR.File(path); C={}
    for p in E.parts:
        for k,v in p.channels.items(): C[(p.name() or '')+'|'+k]=np.asarray(v.pixels)
    return C
def group(C,name):
    ks=[k for k in C if name in k]
    for k in ks:
        a=C[k]
        if a.ndim==3: return np.nan_to_num(np.ascontiguousarray(a[...,:3],np.float32),posinf=0,neginf=0)
    return np.nan_to_num(np.ascontiguousarray(np.stack([next(C[k] for k in ks if k.endswith(x)) for x in 'XYZ'],-1)).astype(np.float32))
def denoise(col,alb,nrm):
    import pyoidn; return np.maximum(pyoidn.denoise(col,alb,nrm,hdr=True),0)
# a compact AgX (same curve as the page's shader)
AI=np.array([[0.842479062253094,0.0784335999999992,0.0792237451477643],[0.0423282422610123,0.878468636469772,0.0791661274605434],[0.0423756549057051,0.0784336,0.879142973793104]],np.float32)
AO=np.array([[1.19687900512017,-0.0980208811401368,-0.0990297440797205],[-0.0528968517574562,1.15190312990417,-0.0989611768448433],[-0.0529716355144438,-0.0980434501171241,1.15107367264116]],np.float32)
def agx(x,exp=1.,power=1.35,sat=1.15):
    v=(x*exp)@AI.T; v=np.clip((np.log2(np.maximum(v,1e-10))+12.47393)/(4.026069+12.47393),0,1); a=v*v; b=a*a; c=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232; c=np.maximum(c,0)**power; l=(c@np.array([.2126,.7152,.0722],np.float32))[...,None]; c=l+sat*(c-l); c=c@AO.T; return np.clip(c,0,1)   # display-encoded
if __name__=='__main__':
    C=load(sys.argv[1]); print([ (k,v.shape) for k,v in C.items()][:60])
