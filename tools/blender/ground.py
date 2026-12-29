# The sand SEA 6.0 rests on, as one height function, shared by the Blender scene and the water simulation.
import numpy as np, math
SS=np.array([.4067,-.9135]); AA=np.array([.9135,.4067])   # up the beach, and along the shore
TILT=(math.radians(-2.7),math.radians(.6),math.radians(0)); DROP=.030   # how the vehicle lies: down towards the sea, one side deeper
def rotm():
    a,b,c=TILT; cx,sx,cy,sy=math.cos(a),math.sin(a),math.cos(b),math.sin(b); Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]); Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); return Ry@Rx
R=rotm()
def plate(x,y,z0=-.89):   # height of the bottom plate's upper face after the tilt
    n=R[:,2]; p=n*z0+np.array([0,0,DROP]); return p[2]-(n[0]*(x-p[0])+n[1]*(y-p[1]))/n[2]
_P=np.load(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/plate.npy')   # outline of the bottom plate
def onplate(x,y): n=_P.shape[0]; i=np.clip(((x+2.7)/5.4*n).astype(int),0,n-1); j=np.clip(((y+2.7)/5.4*n).astype(int),0,n-1); return _P[j,i]*(np.maximum(abs(x),abs(y))<2.69)
_G={}
def grad(seed):
    if seed not in _G: _G[seed]=np.random.default_rng(seed).random((256,256))*2*np.pi
    return _G[seed]
def pn(x,y,f,seed):
    x=x*f+seed*3.17; y=y*f+seed*7.31; i=np.floor(x).astype(np.int64); j=np.floor(y).astype(np.int64); u=x-i; v=y-j; g=grad(seed); a=lambda p,q:(lambda t:np.cos(t)*(u-p)+np.sin(t)*(v-q))(g[(i+p)&255,(j+q)&255])
    s=u*u*u*(u*(u*6-15)+10); t=v*v*v*(v*(v*6-15)+10); return ((a(0,0)*(1-s)+a(1,0)*s)*(1-t)+(a(0,1)*(1-s)+a(1,1)*s)*t)*1.5
def fb(x,y,f,seed,o=4,g=.5): return sum(pn(x,y,f*2.03**k,seed+k)*g**k for k in range(o))
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def bump(x,y,cx,cy,rx,ry,an): c,s=math.cos(an),math.sin(an); u=(x-cx)*c+(y-cy)*s; v=-(x-cx)*s+(y-cy)*c; return np.exp(-(u/rx)**2-(v/ry)**2)
CORNER={'front':(2.0,-2.2),'right':(2.0,2.2),'left':(-2.0,-2.2),'back':(-2.0,2.2)}
def base(x,y):
    s=x*SS[0]+y*SS[1]; a=x*AA[0]+y*AA[1]; z=-.965+.047*s; z=np.where(s<-3.5,z-.040*(-3.5-s)-.004*np.minimum(-3.5-s,6)**2,z); z+=.06*sm(3.2,6.5,s+.8*pn(a,s,.22,4))   # flat by the hull, falling away to the sea, a low berm behind
    return z,s,a
def sand(x,y,fine=True):
    z,s,a=base(x,y); z=z+.062*fb(x,y,.23,11,3)
    up=sm(-4.5,-1.5,s)
    # shallow scour channels where the backwash runs out past the hull
    ch=np.exp(-((a-3.5-.35*np.sin(s*.8))/.55)**2)+.8*np.exp(-((a+3.3-.3*np.sin(s*.9+1))/.5)**2); z-=.050*ch*sm(-5.5,-2.,s)*(1-sm(2.6,4.4,s))
    r=np.hypot(x,y)
    # dug out by the water: in front of the seaward corners and along the leading arm
    z-=.115*bump(x,y,2.55,-2.75,.75,.50,-.75)+.100*bump(x,y,2.75,2.35,.55,.9,.6)+.085*bump(x,y,-2.6,2.75,.7,.55,-.8)+.060*bump(x,y,2.35,.1,.45,1.3,0)
    # drifts: sand that piled up against the hull and over parts of the bottom plate, never evenly
    k=.72+.80*fb(x,y,1.3,31,4); D=(.265*bump(x,y,-1.55,-2.15,.85,.50,.50)+.17*bump(x,y,-2.75,-1.35,.55,.75,.2)+.15*bump(x,y,1.15,-2.15,.62,.36,-.35)+.10*bump(x,y,.35,-1.35,.7,.30,.15)+.215*bump(x,y,2.45,1.45,.34,.42,.7)+.10*bump(x,y,-1.2,1.9,.8,.4,-.3)+.13*bump(x,y,-3.1,-2.9,.8,.5,.7)+.20*bump(x,y,1.25,-2.85,.55,.42,-.5)+.12*bump(x,y,-1.05,-1.35,.5,.35,.6)+.10*bump(x,y,1.75,1.75,.35,.4,.7))
    z+=D*np.clip(k,.1,1.6); z-=.075*bump(x,y,1.55,1.0,.75,.55,.75)+.05*bump(x,y,-1.5,-.95,.6,.5,.4)   # and hollows beside the arms, so the plate stands clear there
    if fine or True:   # bare footprints of the two people who carried it down, softened by the wind
        for cx,cy,an,m in ((-1.9,-5.0,.62,1),(-.2,-4.9,.55,-1),(-4.6,-6.6,.70,1),(-2.6,-7.2,.66,-1),(4.9,-4.4,2.3,1),(5.6,-6.2,2.2,-1)):
            c,q=math.cos(an),math.sin(an); u=(x-cx)*c+(y-cy)*q; v=(-(x-cx)*q+(y-cy)*c)*m; h=np.exp(-((u+.78)/.36)**2-(v/.31)**2)+1.0*np.exp(-((u-.52)/.42)**2-((v-.05)/.41)**2)+.62*np.exp(-((u+.10)/.62)**2-((v-.17)/.20)**2)
            for tu,tv,tr in ((1.20,-.22,.155),(1.17,.02,.12),(1.09,.20,.11),(.98,.35,.10),(.84,.47,.09)): h=np.maximum(h,.9*np.exp(-((u-tu)**2+(v-tv)**2)/tr**2))
            h=np.minimum(h,1.08); z+=-.115*h+.034*np.exp(-((np.hypot(u/1.42,v/.62)-1.06)/.16)**2)*(.6+.8*fb(x,y,1.9,41,3))
    if fine:
        near=np.exp(-np.maximum(np.maximum(abs(x),abs(y))-2.5,0)**2/.55)
        # low sand ripples along the shore, broken and faded in patches
        ph=s*9.2+2.6*pn(x,y,.42,51)+1.1*pn(x,y,1.15,52); ri=np.sin(ph+.55*np.sin(ph)); pat=sm(-.05,.42,pn(x,y,.36,53)+.12)*sm(-3,0,s); z+=.0135*ri*pat*(1-.8*near)
        z+=.0125*fb(x,y,1.25,61,3)*up+.0085*fb(x,y,3.6,64,3)*(.55+.75*near)+.0050*fb(x,y,11.,68,3)*(.5+.8*near)+.0024*fb(x,y,34.,72,2)
        # crumbly, disturbed sand where the machine was set down
        c=pn(x,y,6.5,81); z+=near*.020*sm(.18,.5,c)*sm(-.1,.35,pn(x,y,1.1,83)); 
        # thin leftovers on top of the plate: only here and there does sand stay on the plastic
        pt=plate(x,y); on=onplate(x,y)>.5; film=pt+.010+.030*fb(x,y,1.7,91,4)+.012*pn(x,y,9.,95)-.0255; z=np.where(on,np.maximum(z,np.where(film>pt-.006,film,z)),z)
    return z
