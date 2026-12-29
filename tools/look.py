# One film-like grade for every photo: true colours, a little quieter, deeper blacks, cool shadows.
import numpy as np
def look(a, sat=.80, wb=.45, con=1.):
    x=a.astype(np.float32)/255; m=x.reshape(-1,3); lum=m@np.array([.3,.59,.11],np.float32); k=(lum>.08)&(lum<.92); g=m[k].mean(0) if k.any() else m.mean(0); gain=(g.mean()/np.maximum(g,.02))**wb; x=np.clip(x*np.clip(gain,.8,1.25),0,1)
    lo,hi=np.percentile(x@np.array([.3,.59,.11],np.float32),(.6,99.6)); lo=min(lo,.09); hi=max(hi,.72); x=np.clip((x-lo)/(hi-lo),0,1)
    s=x*x*(3-2*x); x=x*(1-.42*con)+s*.42*con; l=(x@np.array([.3,.59,.11],np.float32))[...,None]; mx=x.max(2,keepdims=True); mn=x.min(2,keepdims=True); sv=(mx-mn)/np.maximum(mx,1e-3)
    x=l+(x-l)*(sat*(1-.28*np.clip((sv-.55)/.45,0,1))); sh=np.clip(1-l*2.6,0,1); x=x+sh*np.array([-.010,-.001,.014],np.float32); return (np.clip(x*.985,0,1)*255+.5).astype(np.uint8)
