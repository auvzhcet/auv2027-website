# Drawn surfaces for the electronics: board art, labels, printed legends. Flat colour, height, and a mask for bare metal.
import random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
O=__import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/tex/'; IN='/usr/share/fonts/opentype/inter/'
def F(sz,w='Medium'): return ImageFont.truetype(f'{IN}Inter-{w}.otf',int(sz))
def board(name,wmm,hmm,k,base,trace,seed,silk=(205,210,205),blocks=(),texts=(),holes=(),pads=()):
    R=random.Random(seed); W,H=int(wmm*k),int(hmm*k)
    c=Image.new('RGB',(W,H),base); h=Image.new('L',(W,H),90); m=Image.new('L',(W,H),0); dc,dh,dm=(ImageDraw.Draw(i) for i in (c,h,m)); w=lambda v:max(1,int(v*k))
    # copper pours: faint larger areas
    for _ in range(26):
        x,y=R.uniform(0,wmm),R.uniform(0,hmm); a,b=R.uniform(6,26),R.uniform(4,18); t=tuple(int(base[i]*.75+trace[i]*.25) for i in range(3)); dc.rounded_rectangle([x*k,y*k,(x+a)*k,(y+b)*k],w(.8),fill=t); dh.rounded_rectangle([x*k,y*k,(x+a)*k,(y+b)*k],w(.8),fill=104)
    # bundles of traces with 45 degree turns
    for _ in range(int(wmm*hmm/52)):
        n=R.choice((1,2,4,6,8)); x,y=R.uniform(2,wmm-2),R.uniform(2,hmm-2); d=R.randrange(8); pts=[(x,y)]
        for s in range(R.randint(2,4)):
            l=R.uniform(3,17); a=d*math.pi/4; x+=l*math.cos(a); y+=l*math.sin(a); pts.append((x,y)); d+=R.choice((-1,1))
        for j in range(n):
            q=[]
            for i,(px,py) in enumerate(pts):
                a0=math.atan2(pts[min(i+1,len(pts)-1)][1]-pts[max(i-1,0)][1],pts[min(i+1,len(pts)-1)][0]-pts[max(i-1,0)][0]); o=(j-(n-1)/2)*.42; q.append(((px-o*math.sin(a0))*k,(py+o*math.cos(a0))*k))
            dc.line(q,fill=trace,width=w(.17),joint='curve'); dh.line(q,fill=132,width=w(.17),joint='curve')
            for e in (q[0],q[-1]): r=w(.24); dc.ellipse([e[0]-r,e[1]-r,e[0]+r,e[1]+r],fill=(176,142,74)); dm.ellipse([e[0]-r,e[1]-r,e[0]+r,e[1]+r],fill=255); r2=max(1,r//2); dc.ellipse([e[0]-r2,e[1]-r2,e[0]+r2,e[1]+r2],fill=(8,8,8)); dm.ellipse([e[0]-r2,e[1]-r2,e[0]+r2,e[1]+r2],fill=0); dh.ellipse([e[0]-r2,e[1]-r2,e[0]+r2,e[1]+r2],fill=20)
    for _ in range(int(wmm*hmm/9)):
        x,y=R.uniform(1,wmm-1)*k,R.uniform(1,hmm-1)*k; r=w(.17); dc.ellipse([x-r,y-r,x+r,y+r],fill=tuple(int(v*1.25) for v in trace)); dh.ellipse([x-r,y-r,x+r,y+r],fill=140)
    # legend
    i=0
    for x,y,a,b in blocks: dc.rectangle([(x-a/2)*k,(y-b/2)*k,(x+a/2)*k,(y+b/2)*k],outline=silk,width=w(.14))
    for _ in range(int(wmm*hmm/60)):
        x,y=R.uniform(2,wmm-6),R.uniform(2,hmm-3); dc.text((x*k,y*k),R.choice('CRULQDJ')+str(R.randint(1,399)),font=F(1.05*k),fill=silk)
    for x,y,s,t in texts: dc.text((x*k,y*k),t,font=F(s*k,'SemiBold'),fill=silk)
    for x,y,a,b in pads: dc.rounded_rectangle([(x-a/2)*k,(y-b/2)*k,(x+a/2)*k,(y+b/2)*k],w(.2),fill=(196,158,84)); dm.rounded_rectangle([(x-a/2)*k,(y-b/2)*k,(x+a/2)*k,(y+b/2)*k],w(.2),fill=255); dh.rounded_rectangle([(x-a/2)*k,(y-b/2)*k,(x+a/2)*k,(y+b/2)*k],w(.2),fill=150)
    for x,y,r in holes:
        for rr,f in ((r+1.5,(196,158,84)),(r,(4,4,4))): dc.ellipse([(x-rr)*k,(y-rr)*k,(x+rr)*k,(y+rr)*k],fill=f)
        dm.ellipse([(x-r-1.5)*k,(y-r-1.5)*k,(x+r+1.5)*k,(y+r+1.5)*k],fill=255); dm.ellipse([(x-r)*k,(y-r)*k,(x+r)*k,(y+r)*k],fill=0); dh.ellipse([(x-r)*k,(y-r)*k,(x+r)*k,(y+r)*k],fill=0)
    c.save(O+name+'_c.png'); h.filter(ImageFilter.GaussianBlur(k*.03)).save(O+name+'_h.png'); m.save(O+name+'_m.png')
board('jet',100,79,34,(6,17,13),(11,40,28),7,blocks=[(30,20,16,9),(78,60,12,12),(12,60,14,8)],texts=[(4,3,1.7,'J41  40-PIN EXPANSION'),(70,3,1.7,'CSI0'),(83,3,1.7,'CSI1'),(3,33,1.7,'FAN'),(60,70,1.5,'DC IN 9-20V'),(86,40,1.5,'M.2 KEY M')],holes=[(4,4,1.5),(96,4,1.5),(4,75,1.5),(96,75,1.5)])
board('mod',70,45,34,(5,14,11),(12,36,26),11,texts=[(3,40,1.5,'699-13767')],holes=[(4,22,1.4),(66,22,1.4)],pads=[(3.5+i*.8,44.2,.45,1.6) for i in range(80)])
board('esc',40,40,50,(5,8,18),(14,22,44),5,texts=[(3,18.4,1.7,'4-IN-1 ESC'),(23,6,1.4,'M1'),(23,33,1.4,'M4'),(15,6,1.4,'M2'),(15,33,1.4,'M3')],holes=[(4.5,4.5,1.6),(35.5,4.5,1.6),(4.5,35.5,1.6),(35.5,35.5,1.6)],pads=[(10+i*4,1.7,2.7,2.4) for i in range(6)]+[(10+i*4,38.3,2.7,2.4) for i in range(6)])
# autopilot case: top face
k=44; W,H=84*k,44*k; c=Image.new('RGB',(W,H),(15,16,17)); m=Image.new('L',(W,H),0); d=ImageDraw.Draw(c); dm=ImageDraw.Draw(m); wh=(196,199,202); g=(120,124,128)
def T(x,y,s,t,f=wh,w='SemiBold',an='la'): d.text((x*k,y*k),t,font=F(s*k,w),fill=f,anchor=an)
T(42,18.2,6.3,'PIXHAWK 4',an='mm'); T(42,24.2,2.1,'AUTOPILOT   FMU V5',g,'Medium','mm')
d.polygon([(42*k,30*k),(45*k,37*k),(42*k,35.2*k),(39*k,37*k)],fill=wh)
for i,t in enumerate(('POWER1','POWER2','TELEM1','TELEM2','CAN1','CAN2')): x=6.5+i*14.2; T(x+.4,5.0,1.75,t,an='mm'); d.rounded_rectangle([(x-5.2)*k,3.2*k,(x+6)*k,6.8*k],int(.5*k),outline=g,width=int(.16*k))
for i,t in enumerate(('GPS MODULE','I2C A','UART I2C B','SPI','DSM RC','SBUS')): x=6.5+i*14.2; T(x+.4,40.6,1.55,t,an='mm')
d.line([3*k,8.6*k,81*k,8.6*k],fill=(52,54,56),width=int(.14*k)); d.line([3*k,38.6*k,81*k,38.6*k],fill=(52,54,56),width=int(.14*k)); T(70,31,1.5,'PWR',g,an='mm'); T(74.5,31,1.5,'B/E',g,an='mm'); T(79,31,1.5,'ACT',g,an='mm')
c.save(O+'px_c.png')
# battery wrap, side face
k=26; W,H=132*k,32*k; c=Image.new('RGB',(W,H),(7,8,10)); d=ImageDraw.Draw(c)
d.rectangle([0,0,W,2*k],fill=(14,52,160)); d.rectangle([0,30*k,W,H],fill=(14,52,160)); d.text((30*k,16.4*k),'8000',font=F(17*k,'Bold'),fill=(222,224,228),anchor='lm'); d.text((74*k,20.2*k),'mAh',font=F(6*k,'SemiBold'),fill=(222,224,228),anchor='lm')
d.text((96*k,6*k),'LITHIUM POLYMER\nDO NOT PUNCTURE\nKEEP DRY',font=F(1.9*k,'Medium'),fill=(136,142,152),spacing=int(.9*k))
for i in range(28): x=96+i*.9; d.rectangle([x*k,19*k,(x+random.Random(i).choice((.3,.5,.7)))*k,26*k],fill=(206,208,212))
c.save(O+'bat_c.png')
