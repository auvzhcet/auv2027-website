# Packs the beach renders for the page. enc_shore.py hero.exr | then one lamp at a time in processes of its own, because a 4K layer is large
import sys, json, os, gc, subprocess, numpy as np, cv2, OpenEXR; from PIL import Image; from mix import *
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; D=HERE+'beach/'; out=HERE+'../../assets/open/'; T='/tmp/shore/'; os.makedirs(T,exist_ok=True); src=sys.argv[1]
N=['l3','l4','l2','l1','l0','top','front','own']
if len(sys.argv)<3:
    E=OpenEXR.File(src); nx={}; ps={}
    for p in E.parts:
        for k,v in p.channels.items():
            a=np.asarray(v.pixels); n=k.split('ViewLayer.')[-1]
            if n.startswith('Combined_') or n=='Denoising Albedo': np.save(T+n.replace('Combined_','')+'.npy',np.nan_to_num(a[...,:3]).astype(np.float16 if n.startswith('Combined') else np.float32))
            elif 'Denoising Normal' in n: nx[n[-1]]=np.asarray(a,np.float32)
            elif 'Object Index' in n: np.save(T+'idx.npy',np.asarray(a,np.float32))
            elif n.startswith('Position'):
                if a.ndim==3: ps['Z']=np.asarray(a[...,2],np.float32)
                else: ps[n[-1]]=np.asarray(a,np.float32) if n[-1]=='Z' else None
    np.save(T+'nrm.npy',np.stack([nx[c] for c in 'XYZ'],-1)); np.save(T+'posz.npy',ps['Z']); del E,nx; gc.collect()
    s=np.load(T+'own.npy').astype(np.float32)+1.05*np.load(T+'sea.npy').astype(np.float32); np.save(T+'own.npy',s.astype(np.float16)); del s
    for f in ('a.pfm','n.pfm'):
        if os.path.exists(T+f): os.remove(T+f)
    for n in N: subprocess.run([sys.executable,__file__,src,n],check=True)
    J=dict(shot={n:json.load(open(T+n+'.json')) for n in N})
    idx=np.load(T+'idx.npy'); z=np.load(T+'posz.npy'); H,W=idx.shape; hull=(idx>.5).astype(np.float32)
    # hull height only from hull pixels, spread a little past its edge
    k=(idx>.5); _,lab=cv2.distanceTransformWithLabels((~k).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(k); look=np.zeros(lab.max()+1,np.float32); look[lab[ys,xs]]=z[ys,xs]; zf=look[lab]
    mw,mh=1920,1080; rs=lambda a,m:cv2.resize(a,(mw,mh),interpolation=m); hit=np.load(D+'hit.npy'); hv=cv2.resize((hit>0).astype(np.float32),(mw,mh),interpolation=cv2.INTER_LINEAR); bad=hit<=0; _,lab=cv2.distanceTransformWithLabels(bad.astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); ys,xs=np.where(~bad); look=np.zeros(lab.max()+1,np.float32); look[lab[ys,xs]]=hit[ys,xs]; hf=cv2.resize(cv2.GaussianBlur(look[lab],(0,0),1.5),(mw,mh))
    M=np.stack([rs(hull,cv2.INTER_AREA),np.clip((rs(zf,cv2.INTER_LINEAR if W<=mw else cv2.INTER_AREA)+1.35)/1.2,0,1),np.where(hv>.5,np.clip(hf/8,.012,1),0)],-1)
    yy,xx=np.mgrid[0:mh,0:mw]; M[...,1]=np.where((((xx/mw-.5566)/.050)**2+((yy/mh-.455)/.090)**2<1)&(M[...,0]>.01),1,M[...,1])   # nothing gets wet behind the camera window
    M[...,1]=np.where(M[...,0]>.01,M[...,1],0); Image.fromarray((M*255).round().astype(np.uint8)).save(out+'beach-map.webp',lossless=True,method=6)
    def grp(f):
        C=load(f); a=np.clip(group(C,'Denoising Albedo'),0,1); n=group(C,'Denoising Normal'); r={k:denoise(group(C,'Combined_'+k)+(1.05*group(C,'Combined_sea') if k=='own' else 0),a,n) for k in N}; return r
    def atlas(L,box,tw,th,cap,name,q):
        A=np.zeros((th*3,tw*3,3),np.uint8); S={}; g=np.random.default_rng(5)
        for i,k in enumerate(N):
            x=L[k]; h,w=x.shape[:2]; x=x[round(box[1]*h):round(box[3]*h),round(box[0]*w):round(box[2]*w)]; x=cv2.GaussianBlur(x,(0,0),sigmaX=x.shape[1]/200,sigmaY=x.shape[1]/64) if name=='beach-mirror' else x; s=float(np.clip(np.percentile(x.max(2),99.95)*1.1,.002,cap.get(k,3.))); S[k]=round(s,5)
            y=np.clip(cv2.resize(x,(tw,th),interpolation=cv2.INTER_AREA)/s,0,1)**(1/2.2)*255; A[i//3*th:(i//3+1)*th,i%3*tw:(i%3+1)*tw]=np.clip(y+g.random(y.shape)*.9-.45,0,255).round()
        Image.fromarray(A).save(out+name+'.webp',quality=q,method=6); return S
    J['box']=[.17,.30,.81,.96]; J['mirror']=atlas(grp(D+('mirror.exr' if os.path.exists(D+'mirror.exr') else 't_mirror2.exr')),J['box'],1024,round(1024*.66/.64*9/16),{'own':5.},'beach-mirror',86); J['light']=atlas(grp(D+('light.exr' if os.path.exists(D+'light.exr') else 't_light.exr')),[0,0,1,1],640,360,{'own':3.},'beach-light',84)
    json.dump(J,open(out+'open.json','w')); print(J); print({f:os.path.getsize(out+f)//1024 for f in sorted(os.listdir(out))}); sys.exit()
n=sys.argv[2]
for f,g in (('a','Denoising Albedo'),('n','nrm')):
    if not os.path.exists(T+f+'.pfm'): z=np.load(T+g+'.npy'); pfm(T+f+'.pfm',np.clip(z,0,1) if f=='a' else z); del z
z=np.load(T+n+'.npy'); pfm(T+'c.pfm',z.astype(np.float32)); del z; gc.collect()
r=subprocess.run([B,'--hdr',T+'c.pfm','--alb',T+'a.pfm','--nrm',T+'n.pfm','-o',T+'o.pfm','--maxmem','900','--threads','2'],capture_output=True,text=True); assert r.returncode==0,(r.returncode,r.stdout[-400:],r.stderr[-400:])
x=np.maximum(rpfm(T+'o.pfm'),0); H,W=x.shape[:2]
if n=='own':
    q=cv2.resize(np.minimum(x,12),(W//4,H//4),interpolation=cv2.INTER_AREA); s=W/3840; b=sum(cv2.GaussianBlur(q,(0,0),r_*s)*w for r_,w in ((3,.5),(11,.3),(42,.2))); x*=.94; x+=np.maximum(cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC),0)*.12
S=float(np.clip(np.percentile(x[::3,::3].max(2),99.97)*1.15,.02,{'own':5.}.get(n,2.4))); x/=S; np.clip(x,0,1,out=x); x**=1/2.2; x*=255; u=np.empty(x.shape,np.uint8); g=np.random.default_rng(3)
for y in range(0,H,128): u[y:y+128]=np.clip(x[y:y+128]+g.random(x[y:y+128].shape,np.float32)*.9-.45,0,255).round().astype(np.uint8)
del x; im=Image.fromarray(u); json.dump(round(S,4),open(T+n+'.json','w'))
for tag,w,ql in (('x',3840,80),('l',2560,82),('m',1600,82)): (im if w>=W else im.resize((w,w*9//16),Image.LANCZOS)).save(f'{out}{n}-{tag}.webp',quality=ql,method=5)
print(n,S,flush=True)
