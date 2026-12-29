// The opening picture. SEA 6.0 was rendered on real sand, once per lamp. This file adds the lamps together and lays the moving water of flow.js over them.
// For every pixel it finds what the eye meets first, water or ground, then works out what shows through, what is mirrored and where foam floats.
import { flow, A0, S0, EX, SWL, LAG, G } from './flow.js';
const TILE = `#version 300 es
precision highp float;uniform vec2 res;out vec4 o;
vec2 h2(vec2 p,float m){p=mod(p,m);return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float vn(vec2 p,float m){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i,m).x,h2(i+vec2(1,0),m).x,f.x),mix(h2(i+vec2(0,1),m).x,h2(i+1.,m).x,f.x),f.y);}
float fbm(vec2 p,float m){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p,m);p*=2.;m*=2.;a*=.5;}return s/.97;}
vec2 wo(vec2 p,float m){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+h2(i+g,m)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
void main(){vec2 u=gl_FragCoord.xy/res;vec2 w=vec2(fbm(u*6.,6.),fbm(u*6.+vec2(3.,1.)*2.,6.))-.5,w2=vec2(fbm(u*22.,22.),fbm(u*22.+7.,22.))-.5;
vec2 a=wo(u*7.+w*1.6+w2*.35,7.),b=wo(u*17.+w*2.2+w2*.6,17.),c=wo(u*46.+w2*1.4,46.);
float A=exp(-(a.y-a.x)*5.),B=exp(-(b.y-b.x)*4.5),D=exp(-(c.y-c.x)*4.);
o=vec4(max(A,B*.82)*.86+D*.14,D*.6+.4*fbm(u*64.,64.),fbm(u*5.+11.,5.),.5*fbm(u*12.,12.)+.5*(1.-abs(2.*fbm(u*9.+5.,9.)-1.)));}`;

const VERT = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
const BEACH = `
uniform sampler2D mr,li,tl,vw,fm,dr;uniform vec4 box,wv[4];uniform float wm[8],wf[8],wr[8],cyc,st;
const vec3 cC=vec3(22.931772,-13.628757,10.471203),cR=vec3(.515038,.857167,0.),cU=vec3(-.334922,.201241,.920505),cF=vec3(-.789027,.474095,-.390731);
const float WZ=-.90,SL=${SWL};const vec2 KX=vec2(36./86.,20.25/86.),SS=vec2(.4067,-.9135),AA=vec2(.9135,.4067),O0=vec2(${A0},${S0}); // camera, the plane of the mirror, sea level; up the beach and along the shore
vec3 ray(vec2 u){return normalize(cF+cR*((u.x-.5)*KX.x)+cU*((.5-u.y)*KX.y));}
vec2 proj(vec3 p){vec3 q=p-cC;float z=dot(q,cF);return vec2(.5+dot(q,cR)/z/KX.x,.5-dot(q,cU)/z/KX.y);}
vec2 dirAS(vec2 p){return vec2(dot(p,AA),dot(p,SS));}
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),e=6.*f*(1.-f);vec4 h=h4(i);float b=h.y-h.x,c=h.z-h.x,d=h.x-h.y-h.z+h.w;return vec3(h.x+b*u.x+c*u.y+d*u.x*u.y-.5,e*(vec2(b,c)+d*u.yx));}
vec3 chop(vec2 p,float t,int N){float f=1.55,a=.030,r=0.;vec3 s=vec3(0);vec2 q=p;for(int i=0;i<N;i++){float an=sin(float(i)*2.4+1.)*(.35+.045*float(i));vec2 d=vec2(sin(an),cos(an));float x=dot(d,q)*f-t*2.05*sqrt(f)+float(i)*4.1,e=exp(sin(x)-1.),g=e*cos(x);s+=vec3(a*(e-.42),a*g*f*d);q-=d*g*a*1.5;f*=1.235;a*=.795;}return s;}
float LB; // how much ground one pixel covers, for choosing the sharpness of patterns
vec4 tile(vec2 q,float s){return textureLod(tl,q,max(0.,LB+log2(s)));}
vec3 atlas(sampler2D s,vec2 u,int i){vec2 c=vec2(float(i%3),float(i/3));u=clamp(u,.004,.996);return dec(textureLod(s,(c+u)/3.,0.).rgb);}
const vec3 LP[5]=vec3[5](vec3(.7327,13.9808,6.5),vec3(11.1809,8.4254,3.2),vec3(-11.7414,7.6249,10.5),vec3(-12.4741,-6.3559,6.5),vec3(-3.1493,-13.6412,3.2));
const vec3 LX[5]=vec3[5](vec3(-.99863,.05234,0.),vec3(-.60182,.79864,0.),vec3(-.54464,-.83867,0.),vec3(.45399,-.89101,0.),vec3(.97437,-.22495,0.));
const vec3 LY[5]=vec3[5](vec3(-.02148,-.4098,.91192),vec3(-.17796,-.1341,.97486),vec3(.49386,-.32072,.80824),vec3(.36564,.1863,.91192),vec3(.05012,.21711,.97486));
const vec2 LS[5]=vec2[5](vec2(.8,5.),vec2(.7,3.),vec2(6.,.8),vec2(.8,5.),vec2(.7,3.));const float LE[5]=float[5](29.8,37.9,24.9,29.8,37.9);
// the swell further out than the simulation reaches
float swell(vec2 g){float e=0.;for(int j=0;j<4;j++){float ph=wv[j].x+wv[j].z*sin(g.x*.31+wv[j].w)+.12*sin(g.x*.83+wv[j].w*2.3),tt=(st-ph-g.y/3.2)/.36;e+=wv[j].y*(1.+.30*sin(g.x*.42+wv[j].w*1.7)+.14*sin(g.x*1.1+wv[j].w*3.1))*exp(-tt*tt)*(1.-.25*tanh(tt));}return SL+e;}
// smooth reading of the surface: level, ground, speed, depth
vec4 surf(vec2 p){vec2 g=p-O0;vec4 v=texture(vw,g/${EX}.);if(g.y<1.2){float k=smoothstep(1.2,.3,g.y);v.x=mix(v.x,swell(g),k);v.y=mix(v.y,-1.78,k);v.a=v.x-v.y;}return v;}
vec4 soft(vec2 p){vec2 g=(p-O0)/${EX}.;vec2 sz=vec2(textureSize(vw,0)),q=g*sz-.5,f=fract(q),i=floor(q);vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f);f=f*f*f;vec2 ff=fract(q);vec2 b0=(1.-ff)*(1.-ff)*(1.-ff)/6.,b1=(4.-6.*ff*ff+3.*ff*ff*ff)/6.,b3=ff*ff*ff/6.,b2=1.-b0-b1-b3,s0=b0+b1,s1=b2+b3,p0=(i-.5+b1/s0+.0)/sz,p1=(i+1.5+b3/s1)/sz;p0+=vec2(0.);
 return texture(vw,vec2(p0.x,p0.y))*s0.x*s0.y+texture(vw,vec2(p1.x,p0.y))*s1.x*s0.y+texture(vw,vec2(p0.x,p1.y))*s0.x*s1.y+texture(vw,vec2(p1.x,p1.y))*s1.x*s1.y;}
// what the water or wet sand mirrors. rough: how blurred
vec3 mirror(vec2 u,vec3 P,vec3 d,vec3 N,float rough,float gg){vec3 R=reflect(d,N);R.z=max(R.z,.02);R=normalize(R);float co=clamp(-dot(d,N),0.,1.),Fr=.021+.979*pow(1.-co,5.);
 float s=max(texture(mp,clamp(u,0.,1.)).b*8.,.05);vec3 Q=P+R*s;vec2 mu=proj(vec3(Q.xy,2.*WZ-Q.z)),bz=box.zw-box.xy;float cv=0.;vec3 rf=vec3(0);int tn=rough>.1?5:1;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 for(int t=0;t<tn;t++){vec2 of=tn==1?vec2(0):vec2(sin(float(t)*2.4+j*6.28)*.35,(float(t)+j)/5.-.4)*rough*(.010+.030*min(s,2.));vec2 v=mu+of;float c=step(.004,texture(mp,clamp(v,.002,.998)).b);cv+=c;vec2 bu=(v-box.xy)/bz;if(c>.01&&bu.x>0.&&bu.y>0.&&bu.x<1.&&bu.y<1.)for(int i=0;i<8;i++)if(wm[i]>.0004)rf+=atlas(mr,bu,i)*wm[i];}cv/=float(tn);rf/=float(tn);
 float el=R.z/max(length(R.xy),.02),sk=pow(clamp(1.-(70.*el-4.8)/58.,0.,1.),2.6);vec3 env=vec3(.15,.25,.52)*(.32*sk+.11*exp(-el*1.6))*(.45+.55*n(R.xy*5.+vec2(3.,T*.02)))*wr[7];
 vec3 gl=vec3(0);if(gg>.01)for(int i=0;i<5;i++)if(wr[i]>.004){vec3 zn=cross(LX[i],LY[i]);float dn=dot(R,zn),tt=dot(LP[i]-P,zn)/dn;if(tt>0.){vec3 hq=P+R*tt-LP[i];vec2 a=abs(vec2(dot(hq,LX[i]),dot(hq,LY[i])))/LS[i];float k=exp(-dot(a,a)*1.5);gl+=k*LE[i]*wr[i]*mix(vec3(.22,.42,1.),i==1||i==4?vec3(1,.985,.96):vec3(.9,.95,1),k);}}
 return (rf*1.7+(env+gl*.22*gg)*(1.-cv))*Fr;}
// sand outside the rendered picture (tall screens)
vec3 plain(vec2 p,vec3 E){vec2 q=p*1.7;float g=tile(q,1.7).g,a=tile(p*4.1,4.1).a;vec3 r=nd(p*.62+4.);return vec3(.355,.318,.27)*(.74+.38*g+.28*(a-.5)+.3*r.x)*E*(1.+r.z*.12);}
// The foam pattern rides on the water, so it gets stretched and has to start afresh now and then. Two copies take turns: each restarts only while the other covers for it, and every spot keeps its own time.
float turn(vec2 g){return abs(fract(cyc+${LAG})*2.-1.);}
// foam: dense water is covered, thinner foam opens into cells and threads. bub: height of the bubbles, for light and shade
vec2 cells(vec2 q){vec4 a=tile(q*.115,.115),b=tile(q*.27+vec2(.31,.17),.27),c=tile(q*.66+vec2(.1,.7),.66),e=tile(q*1.7+.4,1.7);return vec2(a.r*.40+b.r*.34+c.r*.26+.16*(c.g-.5)+.10*(e.g-.5),.45*c.g+.55*e.g+.35*(b.r-.4));}
// where fast water has stretched the pattern too far, foam becomes a soft blur, as it would in a photograph
float lace(vec2 q,vec4 D,float k,float f,out float bub){const float e=.11;vec2 g=(q-O0)/${EX}.;vec4 X=(texture(dr,g+vec2(e,0)/${EX}.)-D)/e,Y=(texture(dr,g+vec2(0,e)/${EX}.)-D)/e;vec2 st=max(sqrt(vec2((1.-X.x)*(1.-X.x)+X.y*X.y,(1.-X.z)*(1.-X.z)+X.w*X.w)),sqrt(vec2(Y.x*Y.x+(1.-Y.y)*(1.-Y.y),Y.z*Y.z+(1.-Y.w)*(1.-Y.w))));
 vec3 v=vec3(mix(cells(q-D.xy),cells(q-D.zw+3.7),k),clamp(log2(max(.5,mix(st.x,st.y,k)))*.60+.14,0.,1.));float n1=sqrt(k*k+(1.-k)*(1.-k));v.xy=(v.xy-vec2(.44,.47))/n1+vec2(.44,.47);bub=mix(v.y,.5,v.z*.6);float d=clamp(f*.92,0.,1.02);return mix(smoothstep(1.-d,1.-d+.10+.30*d,v.x),clamp(f*.80+.30*(v.x-.44),0.,.96)*smoothstep(.08,.5,f),v.z);}
vec3 beach(vec2 u){vec3 d=ray(u);bool off=u.x<0.||u.y<0.||u.x>1.||u.y>1.;vec4 M=off?vec4(0):texture(mp,u);float hull=M.r;
 if(hull>.996&&M.g>.79)return shot(u); // the upper hull never gets wet
 // the ground, or the hull, at this pixel
 float zs=-.95;vec3 Ps=cC+d*((zs-cC.z)/d.z);if(hull>.5){zs=M.g*1.2-1.35;Ps=cC+d*((zs-cC.z)/d.z);}else for(int i=0;i<3;i++){zs=surf(dirAS(Ps.xy)).y;Ps=cC+d*((zs-cC.z)/d.z);}
 vec2 p=dirAS(Ps.xy);float far=length(Ps-cC);LB=log2(1024.*far*KX.x/fr.z*1.45);
 // does the eye meet water before that? walk down the line of sight
 float top=min(-.42,max(zs,SL)+.55),z0=top,z1=top;bool hit=false;vec4 V=vec4(0);if(zs<-.42||hull<.5){for(int i=1;i<=8;i++){z1=mix(top,zs,float(i)/8.);vec3 P=cC+d*((z1-cC.z)/d.z);V=surf(dirAS(P.xy));if(V.x>z1&&V.x-V.y>.0016){hit=true;break;}z0=z1;}
  if(hit)for(int i=0;i<4;i++){float zm=.5*(z0+z1);vec3 P=cC+d*((zm-cC.z)/d.z);V=surf(dirAS(P.xy));if(V.x>zm&&V.x-V.y>.0016)z1=zm;else z0=zm;}}
 vec4 F=texture(fm,(p-O0)/${EX}.);bool lite=hit||F.r>.02||off||u.y>.88||u.y<.06;vec3 E=vec3(0);vec2 lu=clamp(vec2(u.x,u.y>1.?max(2.-u.y,.70):u.y<0.?min(-u.y,.2):u.y),.003,.997);if(lite)for(int i=0;i<8;i++)if(wf[i]>.0004)E+=atlas(li,lu,i)*wf[i];
 vec2 g0=(p-O0)/${EX}.;float sea=1.-smoothstep(.3,1.2,p.y-O0.y);F.g=max(F.g,sea);
 float low=fr.y+fr.w>res.y-2.?1.:smoothstep(0.,.10,1.-u.y),pic=off?0.:smoothstep(0.,.05,u.x)*smoothstep(0.,.05,1.-u.x)*smoothstep(0.,.05,u.y)*low;if(fr.z>=res.x-2.)pic=off?0.:smoothstep(0.,.05,u.y)*low;
 float damp=(1.-hull)*F.g;
 if(!hit){vec3 col=pic>0.?shot(u):vec3(0);if(pic<1.)col=mix(plain(p,E),col,pic);col*=mix(vec3(.52,.525,.545),vec3(1.),hull);
  // wet sand: darker, and shining while a film of water still lies on it
  float film=smoothstep(.35,1.,F.g)*(1.-hull);col*=mix(1.,.40,smoothstep(0.,.55,damp));if(film>.01){vec3 r=nd(p*2.3),r2=nd(p*7.);vec3 N=normalize(vec3(-(AA*(r.y*.018+r2.y*.007)+SS*(r.z*.018+r2.z*.007)),1.));col+=mirror(u,Ps,d,N,mix(1.6,.45,film),.0)*film*1.1;}
  float b;float fo=F.r>.02?lace(p,texture(dr,g0),turn(p-O0),min(F.r,.62),b)*smoothstep(.04,.2,F.r)*(1.-hull):0.;return mix(col,E*(.70+.2*b)*vec3(.92,.97,1.05),fo*.75);}
 vec3 P=cC+d*((z1-cC.z)/d.z);vec2 q=dirAS(P.xy);vec4 S=soft(q);float h=max(V.x-V.y,0.),th=max(z1-zs,0.)/abs(d.z);
 // slope of the surface: the simulated water, then the small ripples too fine for it
 float e=${EX}./float(textureSize(vw,0).x);vec2 g=vec2(soft(q+vec2(e,0)).x-soft(q-vec2(e,0)).x,soft(q+vec2(0,e)).x-soft(q-vec2(0,e)).x)/(2.*e);if(q.y-O0.y<1.2){vec2 k=q-O0;float m=smoothstep(1.2,.3,k.y);g=mix(g,vec2(0,(swell(k+vec2(0,.1))-swell(k-vec2(0,.1)))*5.),m);}g=clamp(g,-.9,.9);
 float dp=smoothstep(.03,.42,h);g*=mix(.50,1.,smoothstep(.02,.14,h));vec4 G=texture(fm,(q-O0)/${EX}.),D=texture(dr,(q-O0)/${EX}.);float sp=S.z,k=turn(q-O0);
 if(dp>.02)g+=chop(q,T,far>36.?7:11).yz*dp*1.25;
 {vec2 f1=(q-D.xy)*vec2(.55,.55),f2=(q-D.zw)*.55+.37;float x=.006;vec2 r1=vec2(tile(f1+vec2(x,0),.55).a-tile(f1-vec2(x,0),.55).a,tile(f1+vec2(0,x),.55).a-tile(f1-vec2(0,x),.55).a),r2=vec2(tile(f2+vec2(x,0),.55).a-tile(f2-vec2(x,0),.55).a,tile(f2+vec2(0,x),.55).a-tile(f2-vec2(0,x),.55).a);g+=mix(r1,r2,k)/sqrt(k*k+(1.-k)*(1.-k))*(.10+.32*smoothstep(.2,2.2,sp))*smoothstep(.0,.03,h);}
 vec3 N=normalize(vec3(-(AA*g.x+SS*g.y),1.));
 vec3 dN=fwidth(N); // a glint thinner than a pixel would flicker, so it is dimmed instead
 // through the water: the ground, bent and tinted by depth
 vec2 ru=u+vec2(dot(N.xy,cR.xy),-dot(N.xy,cU.xy)*.6)*min(th,.8)*.030;float same=off?0.:1.-step(.5,abs(texture(mp,clamp(ru,0.,1.)).r-hull));ru=mix(u,ru,same);
 vec3 bot=pic>0.?shot(clamp(ru,.001,.999)):vec3(0);if(pic<1.)bot=mix(plain(p,E),bot,pic);bot*=mix(vec3(.25,.255,.265),vec3(.92),hull);vec3 Tr=exp(-th*vec3(3.1,1.75,1.2)-dp*vec3(1.6,1.1,.8));
 float up=clamp((V.x-SL)*1.2+g.y*.35,0.,1.);vec3 col=bot*Tr+(1.-Tr)*(E*vec3(.004,.0125,.026)*(.5+1.6*up)+vec3(.0002,.0008,.0022))+mirror(u,P,d,N,.0,1./(1.+dot(dN,dN)*2500.));
 // foam
 float f=G.r*(1.-sea);if(sea>.01)f+=sea*smoothstep(.10,.22,V.x-SL)*.5;float bub,fo=lace(q,D,k,f,bub)*smoothstep(.03,.16,f);
 fo=max(fo,smoothstep(.92,1.35,f+.55*(bub-.45))*.97);fo*=smoothstep(0.,.012,h);
 float sh=clamp(.74-.42*g.y+.95*(bub-.42),.30,1.45);vec3 fc=E*(.80+.45*clamp(G.b,0.,1.))*sh*mix(vec3(.68,.84,1.10),vec3(1.),smoothstep(.15,.7,fo));col=mix(col,fc,fo*.94);
 return col;}
`;
const FRAG = (runs) => `#version 300 es
precision highp float;uniform sampler2D t0,t1,t2,t3,t4,t5,t6,t7,mp;uniform float w[8];uniform vec4 fr;uniform vec2 res;uniform float T,on,veil;out vec4 o;
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
// a random number for each corner of a cell; steady however long the page stays open
vec4 h4(vec2 i){vec4 a=fract(vec4(i.x,i.x+1.,i.x,i.x+1.)*.1031),b=fract(vec4(i.y,i.y,i.y+1.,i.y+1.)*.1031),d=a*(b+33.33)+b*(a+33.33)+a*(a+33.33);return fract((a+b+2.*d)*(a+d));}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=h4(i);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
vec3 agx(vec3 v){v=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v;v=clamp((log2(max(v,1e-10))+12.47393)/16.500009,0.,1.);vec3 a=v*v,b=a*a;v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232;v=pow(max(v,0.),vec3(1.35));float l=dot(v,vec3(.2126,.7152,.0722));v=l+1.15*(v-l);
v=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v;return clamp(v,0.,1.);}
vec3 shot(vec2 v){float l=max(0.,log2(float(textureSize(t0,0).x)/fr.z));return dec(textureLod(t0,v,l).rgb)*w[0]+dec(textureLod(t1,v,l).rgb)*w[1]+dec(textureLod(t2,v,l).rgb)*w[2]+dec(textureLod(t3,v,l).rgb)*w[3]+dec(textureLod(t4,v,l).rgb)*w[4]+dec(textureLod(t5,v,l).rgb)*w[5]+dec(textureLod(t6,v,l).rgb)*w[6]+dec(textureLod(t7,v,l).rgb)*w[7];}
${runs ? BEACH : ''}
void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),u=(px-fr.xy)/fr.zw;
vec3 c=${runs ? 'beach(u)' : '(u.x<0.||u.y<0.||u.x>1.||u.y>1.)?vec3(0):shot(u)*mix(1.,smoothstep(0.,.12,u.y)*smoothstep(0.,.12,1.-u.y),veil)'};
c=agx(c*on);c*=1.-veil*(1.-smoothstep(0.,.17,px.y/res.y));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+T)*43758.5453)-.5)/190.;o=vec4(c,1);}`;
// Spray. Each drop waits at a random spot along the hull. When the water there hits hard, it is thrown up and away from the wall, and falls back in an arc.
const DROPS = 5000, MOVE = `#version 300 es
precision highp float;precision highp sampler2D;uniform sampler2D fm,vw;uniform float dt,seed;in vec4 a,b;out vec4 oa,ob;const vec2 O0=vec2(${A0},${S0});
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){float id=float(gl_VertexID);oa=a;ob=b;
 if(a.w>0.){vec3 v=b.xyz;v.z-=${G}.*.82*dt;v*=1.-dt*.55;oa.xyz=a.xyz+v*dt;oa.w=a.w-dt;ob.xyz=v;vec4 s=texture(vw,(oa.xy-O0)/${EX}.);if(v.z<0.&&oa.z<max(s.x,s.y))oa.w=0.;}
 else{vec2 p=vec2(h(vec2(id,seed)),h(vec2(seed+7.3,id)))*vec2(6.6,6.6)-3.3;vec2 g=(p-O0)/${EX}.;float hit=texture(fm,g).b,e=.09;if(hit>.30&&h(vec2(id*1.7,seed+3.))<dt*55.*smoothstep(.30,1.6,hit)){vec4 s=texture(vw,g);
  vec2 n=vec2(texture(fm,g+vec2(e,0)/${EX}.).b-texture(fm,g-vec2(e,0)/${EX}.).b,texture(fm,g+vec2(0,e)/${EX}.).b-texture(fm,g-vec2(0,e)/${EX}.).b);float l=length(n);n=l>.01?-n/l:vec2(0);float r1=h(vec2(id,seed+1.)),r2=h(vec2(id,seed+2.)),r3=h(vec2(id,seed+5.)),k=.45+.75*sqrt(min(hit,4.)/4.);
  oa=vec4(p,s.x+.01,.9);ob=vec4(n*(.35+1.1*r1)*k+(vec2(r2,r3)-.5)*1.5*k,(1.5+4.6*r3*r3)*k,.35+.65*r1*r1);}}
 gl_Position=vec4(2);}`, DROP = `#version 300 es
precision highp float;uniform vec4 fr;uniform vec2 res;uniform sampler2D mp,li;uniform float wf[8];in vec4 a,b;out float al;out vec3 col;out vec2 dir;
const vec3 cC=vec3(22.931772,-13.628757,10.471203),cR=vec3(.515038,.857167,0.),cU=vec3(-.334922,.201241,.920505),cF=vec3(-.789027,.474095,-.390731);const vec2 KX=vec2(36./86.,20.25/86.),SS=vec2(.4067,-.9135),AA=vec2(.9135,.4067);
void main(){if(a.w<=0.){gl_Position=vec4(2);gl_PointSize=0.;return;}vec3 P=vec3(AA*a.x+SS*a.y,a.z),q=P-cC,V=vec3(AA*b.x+SS*b.y,b.z);float z=dot(q,cF);vec2 u=vec2(.5+dot(q,cR)/z/KX.x,.5-dot(q,cU)/z/KX.y);
 vec4 M=texture(mp,u);if(M.r>.3&&(M.g>.79||M.g*1.2-1.35>P.z-.02)){gl_Position=vec4(2);gl_PointSize=0.;return;} // drops behind the hull stay hidden
 vec2 px=u*fr.zw+fr.xy;gl_Position=vec4(px.x/res.x*2.-1.,1.-px.y/res.y*2.,0,1);float s=fr.z/1000.;gl_PointSize=max(1.8,(2.0+5.4*b.w)*s);al=smoothstep(0.,.12,a.w)*(.50+.5*b.w)*min(1.,s*1.4);dir=vec2(dot(V,cR),-dot(V,cU));dir=length(dir)>.01?normalize(dir)*clamp(length(dir)*.35,0.,.62):vec2(0);
 vec3 E=vec3(0);for(int i=0;i<8;i++){vec2 c=vec2(float(i%3),float(i/3));vec3 t=textureLod(li,(c+clamp(u,.01,.99))/3.,0.).rgb;E+=pow(t,vec3(2.2))*wf[i];}col=pow(clamp((E*1.1+.03)/(1.+E),0.,1.),vec3(1./2.2))*vec3(.94,.98,1.04);}`, DOT = `#version 300 es
precision highp float;in float al;in vec3 col;in vec2 dir;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float k=length(dir);vec2 d=k>.01?dir/k:vec2(1,0);vec2 q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x))*(1.+k*2.2));float a=smoothstep(1.,.35,length(q))*al;o=vec4(col*a,a);}`;
function spray(gl) {
  const link = (vs, fs, out) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); } gl.bindAttribLocation(pr, 1, 'a'); gl.bindAttribLocation(pr, 2, 'b'); if (out) gl.transformFeedbackVaryings(pr, out, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(pr); return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null; };
  const mv = link(MOVE, `#version 300 es\nprecision highp float;out vec4 o;void main(){o=vec4(0);}`, ['oa', 'ob']), dr = link(DROP, DOT); if (!mv || !dr) return null;
  const B = [0, 1].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, DROPS * 32, gl.DYNAMIC_COPY); return b; }), tf = gl.createTransformFeedback(), main = gl.createVertexArray(), U = (p, n) => gl.getUniformLocation(p, n); let k = 0, seed = 1;
  const src = (b) => { gl.bindVertexArray(main); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [l, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); } };
  gl.useProgram(mv); gl.uniform1i(U(mv, 'fm'), 13); gl.uniform1i(U(mv, 'vw'), 12); gl.useProgram(dr); gl.uniform1i(U(dr, 'mp'), 8); gl.uniform1i(U(dr, 'li'), 9); const u = { dt: U(mv, 'dt'), seed: U(mv, 'seed'), fr: U(dr, 'fr'), res: U(dr, 'res'), wf: U(dr, 'wf') };
  return { move(dt) { gl.useProgram(mv); seed = (seed + 1.37) % 911; gl.uniform1f(u.dt, dt); gl.uniform1f(u.seed, seed); src(B[k]); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, B[1 - k]); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, DROPS); gl.endTransformFeedback(); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null); k = 1 - k; },
    draw(frame, w, h, F) { gl.useProgram(dr); gl.uniform4fv(u.fr, frame); gl.uniform2f(u.res, w, h); gl.uniform1fv(u.wf, F); src(B[k]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, DROPS); gl.disable(gl.BLEND); gl.bindVertexArray(null); } };
}
const LAMPS = ['l3', 'l4', 'l2', 'l1', 'l0', 'top', 'front', 'own'];
export function lamps(cv, { onfirst, onfail }) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const make = (frag) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); } gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const px = Math.max(innerWidth, innerHeight * 1.2) * Math.min(devicePixelRatio, 2), dbg = gl.getExtension('WEBGL_debug_renderer_info'), slow = /swiftshader|llvmpipe|software/i.test(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '');
  // a device that can't run the water still gets the beach and the moving light
  let W0 = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) >= 16 ? flow(gl, slow ? 224 : px > 1700 ? 448 : 352) : null, pr = W0 ? make(FRAG(true)) : null; if (!pr) W0 = null; pr ||= make(FRAG(false)); if (!pr) return null;
  const drops = W0 ? spray(gl) : null; let meta = {}, dead = false, born = 0, last = 0; const loc = {}, W = new Float32Array(8), M = new Float32Array(8), F = new Float32Array(8), R = new Float32Array(8), have = new Array(8).fill(0), names = [...LAMPS.map((_, i) => `t${i}`), 'mp', ...(W0 ? ['li', 'mr', 'tl', 'vw', 'fm', 'dr'] : [])];
  for (let i = 0; i < (W0 ? 12 : 9); i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  if (W0) { // the pattern of the foam, drawn once on the graphics chip
    const tp = make(TILE), s = 1024; if (tp) { const fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE11); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, s, s, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0); gl.viewport(0, 0, s, s); gl.useProgram(tp); gl.uniform2f(gl.getUniformLocation(tp, 'res'), s, s); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteProgram(tp);
      gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], ...(an ? [[an.TEXTURE_MAX_ANISOTROPY_EXT, 4]] : [])]) gl.texParameteri(gl.TEXTURE_2D, k, v); } }
  gl.useProgram(pr); names.forEach((n, i) => gl.uniform1i(gl.getUniformLocation(pr, n), i)); for (const n of ['w', 'fr', 'res', 'T', 'on', 'veil', 'wm', 'wf', 'wr', 'box', 'wv', 'cyc', 'st']) loc[n] = gl.getUniformLocation(pr, n);
  const tier = px > 2900 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 ? 'x' : px > 1700 ? 'l' : 'm';
  const get = async (name) => { const r = await fetch(`assets/open/${name}.webp`); if (!r.ok) throw r; return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
  const put = (i, b, mip = true) => { if (dead) return; gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } b.close?.(); };
  const bed = async () => { const b = await get('beach-bed'); if (dead) return; const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); W0.start(t); gl.deleteTexture(t); };
  Promise.all([fetch('assets/open/open.json').then(r => r.json()).then(j => { meta = j; }), get('beach-map').then(b => put(8, b, false)), ...(W0 ? [bed(), get('beach-light').then(b => put(9, b, false)), get('beach-mirror').then(b => put(10, b, false))] : []), ...LAMPS.map((n, i) => get(`${n}-${tier}`).catch(() => get(`${n}-m`)).then(b => { put(i, b); have[i] = performance.now(); }))])
    .then(() => { if (dead) return; if (W0) { gl.useProgram(pr); gl.uniform4fv(loc.box, meta.box); } born = performance.now(); onfirst(); }).catch(() => { if (!dead) onfail(); });
  return { gl, get born() { return born; }, get water() { return W0; }, draw(weights, frame, t, on, sec) {
    if (!born) return; const ws = { ...weights };
    LAMPS.forEach((n, i) => { const v = have[i] ? (ws[n] || 0) * 1.42 : 0; R[i] = v; W[i] = v * meta.shot[n]; if (W0) { M[i] = v * meta.mirror[n]; F[i] = v * meta.light[n]; } });
    if (W0) { const now = t, h = sec ?? Math.min(.05, Math.max(.004, now - last)); last = now; if (h > 0) W0.run(h); W0.show(); [W0.view, W0.foam, W0.drift].forEach((x, i) => { gl.activeTexture(gl.TEXTURE12 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); if (drops && h > 0) drops.move(h); }
    gl.useProgram(pr); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.uniform1fv(loc.w, W); if (W0) { gl.uniform1fv(loc.wm, M); gl.uniform1fv(loc.wf, F); gl.uniform1fv(loc.wr, R); gl.uniform4fv(loc.wv, W0.waves()); gl.uniform1f(loc.cyc, W0.cycle); gl.uniform1f(loc.st, W0.time); }
    gl.uniform4fv(loc.fr, frame); gl.uniform2f(loc.res, cv.width, cv.height); gl.uniform1f(loc.T, t); gl.uniform1f(loc.on, on); gl.uniform1f(loc.veil, .74); gl.drawArrays(gl.TRIANGLES, 0, 3); if (drops) drops.draw(frame, cv.width, cv.height, F.map(x => x * on)); }, stop() { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
