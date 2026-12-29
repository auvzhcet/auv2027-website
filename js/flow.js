// The water of the opening. It is a real flow simulation: the shallow water equations on a grid over the sand, the bottom plate and the hull.
// Waves enter at the sea side. Everything else follows from the ground they meet: they climb the beach, strike the panels, pile up, part, wash over the arms and drain back.
export const A0 = -11.5, S0 = -11.5, EX = 20, SWL = -1.2, G = 18;   // where the grid lies (units of 10 cm), the level of the sea, and gravity, slowed to half speed
export const LAG = '(.17*sin(g.x*.83+1.4*sin(g.y*.61))+.17*sin(g.y*1.07-1.2*sin(g.x*.47)))';   // how far each spot's clock is ahead (see turn() in water.js)
const VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;`;
const DECODE = HEAD + `uniform sampler2D src;uniform float N;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/N;ivec2 s=textureSize(src,0);vec2 q=u*vec2(s)-.5;ivec2 i=ivec2(floor(q));vec2 f=q-floor(q);float b=0.,w=0.;
for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 c=texelFetch(src,clamp(i+ivec2(x,y),ivec2(0),s-1),0).rgb;float k=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y);b+=k*((c.r*65280.+c.g*255.)/65535.*2.-2.);w=max(w,k>.2?step(.8,c.b):0.);}o=vec4(b,w,0,1);}`;
const STEP = HEAD + `uniform sampler2D q,bd;uniform float dt,dx,t,N;uniform vec4 wv[4];out vec4 o;const float g=${G}.;
struct C{float w,h;vec2 v;};
C at(ivec2 i){ivec2 n=ivec2(N)-1;i.x=i.x<0?-i.x-1:i.x>n.x?2*n.x+1-i.x:i.x;i.y=clamp(i.y,0,n.y);vec4 c=texelFetch(q,i,0);vec2 b=texelFetch(bd,i,0).rg;float z=b.r+b.g*1.4;C r;r.h=c.r;r.w=z+c.r;r.v=c.r>.0012?c.gb*2.*c.r/(c.r*c.r+max(c.r*c.r,1e-5)):vec2(0);return r;}
float mm(float a,float b){return a*b<=0.?0.:abs(a)<abs(b)?a:b;}vec2 mm(vec2 a,vec2 b){return vec2(mm(a.x,b.x),mm(a.y,b.y));}
C edge(C l,C c,C r,float s){C e;float k=min(l.h,min(c.h,r.h))>.004?.5:0.;e.w=c.w+s*k*mm(c.w-l.w,r.w-c.w);e.h=max(0.,c.h+s*k*mm(c.h-l.h,r.h-c.h));e.v=c.v+s*k*mm(c.v-l.v,r.v-c.v);return e;}
// flow through one side of a cell. n: 0 along the shore, 1 up the beach
vec3 flux(C L,C R,int n,out vec2 hs){float bL=L.w-L.h,bR=R.w-R.h,b=max(bL,bR),hl=max(0.,L.w-b),hr=max(0.,R.w-b),ul=n==0?L.v.x:L.v.y,ur=n==0?R.v.x:R.v.y,vl=n==0?L.v.y:L.v.x,vr=n==0?R.v.y:R.v.x;hs=vec2(hl,hr);if(hl+hr<1e-6)return vec3(0);
 float cl=sqrt(g*hl),cr=sqrt(g*hr),a=min(min(ul-cl,ur-cr),0.),z=max(max(ul+cl,ur+cr),0.);vec3 ql=vec3(hl,hl*ul,hl*vl),qr=vec3(hr,hr*ur,hr*vr),fl=vec3(ql.y,ql.y*ul+.5*g*hl*hl,ql.y*vl),fr=vec3(qr.y,qr.y*ur+.5*g*hr*hr,qr.y*vr);return z-a<1e-6?.5*(fl+fr):(z*fl-a*fr+a*z*(qr-ql))/(z-a);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec2 bb=texelFetch(bd,i,0).rg;if(bb.g>.5){o=vec4(0);return;}vec4 c0=texelFetch(q,i,0);C c=at(i),l=at(i-ivec2(1,0)),r=at(i+ivec2(1,0)),d=at(i-ivec2(0,1)),u=at(i+ivec2(0,1));
 if(c.h+l.h+r.h+d.h+u.h<1e-6){o=vec4(0);return;}
 C ll=at(i-ivec2(2,0)),rr=at(i+ivec2(2,0)),dd=at(i-ivec2(0,2)),uu=at(i+ivec2(0,2));vec2 h;C cl=edge(l,c,r,-1.),cr=edge(l,c,r,1.),cd=edge(d,c,u,-1.),cu=edge(d,c,u,1.);
 vec3 f,s=vec3(0);
 f=flux(cr,edge(c,r,rr,-1.),0,h);s-=vec3(f.x,f.y+.5*g*(cr.h*cr.h-h.x*h.x),f.z);
 f=flux(edge(ll,l,c,1.),cl,0,h);s+=vec3(f.x,f.y+.5*g*(cl.h*cl.h-h.y*h.y),f.z);
 f=flux(cu,edge(c,u,uu,-1.),1,h);s-=vec3(f.x,f.z,f.y+.5*g*(cu.h*cu.h-h.x*h.x));
 f=flux(edge(dd,d,c,1.),cd,1,h);s+=vec3(f.x,f.z,f.y+.5*g*(cd.h*cd.h-h.y*h.y));
 s.y-=.5*g*(cl.h+cr.h)*((cr.w-cr.h)-(cl.w-cl.h));s.z-=.5*g*(cd.h+cu.h)*((cu.w-cu.h)-(cd.w-cd.h));
 vec3 n=vec3(c0.r,c0.gb)+dt/dx*s;n.x=max(n.x,0.);float m=length(n.yz);if(n.x<.0007)n.yz=vec2(0);else{float sp=m/n.x;n.yz/=1.+dt*(.0045*sp/n.x+.05);float cap=6.5*n.x;m=length(n.yz);if(m>cap)n.yz*=cap/m;}
 // the sand drinks the last thin film
 n.x=max(0.,n.x-dt*.0022*smoothstep(.012,.0,n.x)*smoothstep(-1.15,-1.0,bb.r));
 // the open sea: let waves in, let old ones out
 float y=float(i.y)*dx,a=float(i.x)*dx;if(y<1.6){float k=pow(1.-y/1.6,2.),e=0.;for(int j=0;j<4;j++){float ph=wv[j].x+wv[j].z*sin(a*.31+wv[j].w)+.12*sin(a*.83+wv[j].w*2.3),tt=(t-ph-y/3.2)/.36;e+=wv[j].y*(1.+.30*sin(a*.42+wv[j].w*1.7)+.14*sin(a*1.1+wv[j].w*3.1))*exp(-tt*tt)*(1.-.25*tanh(tt));}
  float H0=max(${SWL}-bb.r,.05),H=H0+e;vec3 tg=vec3(H,0.,H*2.*(sqrt(g*H)-sqrt(g*H0)));n=mix(n,tg,k*min(1.,dt*60.));}
 o=vec4(n,1);}`;
// once per frame: foam born where water is torn, carried along, thinning out; how wet the sand is; how far each bit of foam has travelled
const DRIFT = HEAD + `uniform sampler2D q,bd,pf,pd;uniform float dt,dx,N,t;uniform vec2 rs;layout(location=0) out vec4 oF;layout(location=1) out vec4 oD;
vec4 bil(sampler2D s,vec2 p){p=clamp(p,vec2(.5),vec2(N-.5))-.5;ivec2 i=ivec2(floor(p)),m=ivec2(N)-1;vec2 f=p-floor(p);return mix(mix(texelFetch(s,i,0),texelFetch(s,min(i+ivec2(1,0),m),0),f.x),mix(texelFetch(s,min(i+ivec2(0,1),m),0),texelFetch(s,min(i+1,m),0),f.x),f.y);}
vec2 vel(ivec2 i){vec4 c=texelFetch(q,clamp(i,ivec2(0),ivec2(N)-1),0);return c.r>.002?c.gb/c.r:vec2(0);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(N)-1;vec4 c=texelFetch(q,i,0);vec2 b=texelFetch(bd,i,0).rg,v=vel(i),x=gl_FragCoord.xy-v*dt/dx;vec4 F=bil(pf,x),D=bil(pd,x);D.xy+=v*dt;D.zw+=v*dt;{vec2 g=gl_FragCoord.xy*dx;float l=${LAG},c0=rs.x+l,c1=rs.y+l;if(floor(c0)!=floor(c1))D.xy=vec2(0);if(floor(c0+.5)!=floor(c1+.5))D.zw=vec2(0);}
 float hl=texelFetch(q,max(i-ivec2(1,0),ivec2(0)),0).r,hr=texelFetch(q,min(i+ivec2(1,0),m),0).r,hd=texelFetch(q,max(i-ivec2(0,1),ivec2(0)),0).r,hu=texelFetch(q,min(i+ivec2(0,1),m),0).r;
 float dv=(vel(i+ivec2(1,0)).x-vel(i-ivec2(1,0)).x+vel(i+ivec2(0,1)).y-vel(i-ivec2(0,1)).y)/(2.*dx),rot=(vel(i+ivec2(1,0)).y-vel(i-ivec2(1,0)).y-vel(i+ivec2(0,1)).x+vel(i-ivec2(0,1)).x)/(2.*dx),sp=length(v);
 // hits: water running at something solid
 float W=0.,lead=0.;for(int y=-2;y<=2;y++)for(int a=-2;a<=2;a++){if(a==0&&y==0)continue;vec2 bw=texelFetch(bd,clamp(i+ivec2(a,y),ivec2(0),m),0).rg;float st=max(bw.g,smoothstep(.03,.07,bw.r-b.r-c.r));float to=max(0.,dot(v,normalize(vec2(a,y))));W+=st*to*.16;if(bw.g<.5&&texelFetch(q,clamp(i+ivec2(a,y),ivec2(0),m),0).r<.003)lead+=to*.11;}
 float wet=c.r>.002?1.:0.,src=smoothstep(1.8,8.,-dv)*smoothstep(.015,.05,c.r)+.30*smoothstep(.5,2.6,lead)*smoothstep(.004,.02,c.r)+.30*smoothstep(6.,16.,abs(rot))*smoothstep(.5,2.,sp)+.60*smoothstep(.3,1.8,W);
 {float strain=length(vel(i+ivec2(1,0))-vel(i-ivec2(1,0)))+length(vel(i+ivec2(0,1))-vel(i-ivec2(0,1)));D*=exp(-dt*min(strain/(2.*dx),14.)*.22);} // torn water gives up its old pattern sooner
 float f=F.r*exp(-dt*mix(.55,.46,wet))+src*dt*6.;f=min(f,1.15)*(1.-b.g);
 float hit=max(F.b*exp(-dt*5.),W*wet);oF=vec4(f,max(wet,F.g*exp(-dt*.115)),hit,src);oD=D;}`;
// The foam itself, on a finer grid. It is born where water tears and is carried by the flow. Small upwellings, which travel with the water too, push it apart into cells and gather it into threads,
// the way foam behind a real wave opens into lace. It only ever moves and thins, so nothing pops in or out.
const FOAM = HEAD + `uniform sampler2D q,pf,sr,tl,dr;uniform float dt,N,M,cyc;out vec4 o;
vec2 vel(vec2 g){vec2 p=clamp(g/${EX}.*N,vec2(.5),vec2(N-.5))-.5;ivec2 i=ivec2(floor(p)),m=ivec2(N)-1;vec2 f=p-floor(p),v=vec2(0);float s=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec4 c=texelFetch(q,min(i+ivec2(x,y),m),0);float k=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y);if(c.r>.0015){v+=k*c.gb/c.r;s+=k;}}return s>0.?v/s*smoothstep(0.,.35,s):vec2(0);}
float cub(vec2 u){vec2 p=u*M-.5,f=fract(p),c=floor(p)+.5;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o12=(c+w2/w12)/M,a=(c-1.)/M,b=(c+2.)/M;
 float s=texture(pf,vec2(o12.x,a.y)).r*w12.x*w0.y+texture(pf,vec2(a.x,o12.y)).r*w0.x*w12.y+texture(pf,o12).r*w12.x*w12.y+texture(pf,vec2(b.x,o12.y)).r*w3.x*w12.y+texture(pf,vec2(o12.x,b.y)).r*w12.x*w3.y,k=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;s/=k;
 float lo=min(min(texture(pf,c/M).r,texture(pf,(c+1.)/M).r),min(texture(pf,(c+vec2(1,0))/M).r,texture(pf,(c+vec2(0,1))/M).r)),hi=max(max(texture(pf,c/M).r,texture(pf,(c+1.)/M).r),max(texture(pf,(c+vec2(1,0))/M).r,texture(pf,(c+vec2(0,1))/M).r));return clamp(s,lo,hi);}
vec3 push(vec2 p){float e=.030,l=2.;p*=.157;vec2 d=vec2(e*.157,0);float c=textureLod(tl,p,l).r,a=textureLod(tl,p-d.xy,l).r,b=textureLod(tl,p+d.xy,l).r,s=textureLod(tl,p-d.yx,l).r,n=textureLod(tl,p+d.yx,l).r;return vec3(b-a,n-s,2.*(a+b+s+n-4.*c)/e)/(2.*e);}
void main(){vec2 u=gl_FragCoord.xy/M,g=u*${EX}.;vec2 v=vel(g);v=vel(g-.5*dt*v);vec4 S=texture(sr,u),D=texture(dr,u);float k=abs(fract(cyc+${LAG})*2.-1.);
 vec3 w=mix(push(g-D.xy),push(g-D.zw+vec2(3.1,1.7)),k)*.055;w/=1.+length(w.xy)/.45;
 float a=cub((g-dt*(v+w.xy))/${EX}.);a*=1.-dt*clamp(w.z,-7.,4.);
 a+=S.a*dt*5.*max(0.,1.-a/1.1);
 float wet=texture(q,u).r>.002?1.:0.;a*=exp(-dt*mix(.8,.38,wet));a-=dt*.036;o=vec4(clamp(a,0.,1.8),0,0,1);}`;
// what the picture needs: the level of the surface, carried a little into dry and solid cells so its edge is smooth
const VIEW = HEAD + `uniform sampler2D q,bd;uniform float N;out vec4 o;void main(){ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(N)-1;vec4 c=texelFetch(q,i,0);vec2 b=texelFetch(bd,i,0).rg;if(c.r>.0022&&b.g<.5){o=vec4(b.r+c.r,b.r,length(c.gb)/c.r,c.r);return;}
 float w=0.,s=0.;vec2 v=vec2(0);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 j=clamp(i+ivec2(x,y),ivec2(0),m);vec4 d=texelFetch(q,j,0);vec2 e=texelFetch(bd,j,0).rg;if(d.r>.0022&&e.g<.5){float k=1./float(x*x+y*y);w+=k*(e.r+d.r);v+=k*d.gb/d.r;s+=k;}}
 o=s>0.?vec4(b.g>.5?w/s:min(w/s,b.r-.0012),b.r,length(v)/s*.6,0):vec4(b.r-.03,b.r,0,0);}`;
export function flow(gl, N, pattern) {
  if (!gl.getExtension('EXT_color_buffer_float')) return null; gl.getExtension('OES_texture_float_linear');
  const make = (fs) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); } gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; const u = {}; return { pr, u: n => u[n] ??= gl.getUniformLocation(pr, n) }; };
  const P = { decode: make(DECODE), step: make(STEP), drift: make(DRIFT), foam: make(FOAM), view: make(VIEW) }, NF = N > 400 ? 1024 : N > 300 ? 768 : 448; if (Object.values(P).some(x => !x)) return null;
  const tex = (f, lin, N0 = N) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lin === 2 ? 6 : 1, f, N0, N0); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, lin === 2 ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const target = (...ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE ? f : null; };
  const bed = tex(gl.RGBA16F, 1), Q = [tex(gl.RGBA32F), tex(gl.RGBA32F)], F = [tex(gl.RGBA16F, 1), tex(gl.RGBA16F, 1)], D = [tex(gl.RGBA16F, 1), tex(gl.RGBA16F, 1)], V = tex(gl.RGBA16F, 1), H = [tex(gl.RGBA16F, 2, NF), tex(gl.RGBA16F, 2, NF)], fH = H.map(t => target(t)), fB = target(bed), fQ = Q.map(t => target(t)), fF = [target(F[0], D[0]), target(F[1], D[1])], fV = target(V); if (!fB || !fQ[0] || !fF[0] || !fV || !fH[0]) return null;
  let q = 0, f = 0, hh = 0, time = 2.7, phase = 0; const dx = EX / N, dt = Math.min(.0021 * 512 / N, .0036); const use = (p, fb, bind) => { gl.useProgram(p.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N, N); Object.entries(bind).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE12 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), 12 + i); }); gl.uniform1f(p.u('N'), N); };
  // the waves to come: when, how high, how bent
  const rnd = (k, s) => { const x = Math.sin(k * 91.7 + s * 37.3) * 43758.5; return x - Math.floor(x); }, when = k => k * 4.7 + (rnd(k, 1) - .5) * 1.1 - 1.2, waves = () => { const k = Math.floor(time / 4.7), a = new Float32Array(16); for (let j = 0; j < 4; j++) { const n = k - 1 + j; a.set([when(n), .20 + .17 * rnd(n, 2) + (n % 4 === 1 ? .07 : 0), .07 + .16 * rnd(n, 3), rnd(n, 4) * 6.28], j * 4); } return a; };
  const api = {
    N, dt, get time() { return time; }, get view() { return V; }, get wet() { return F[f]; }, get foam() { return H[hh]; }, get drift() { return D[f]; }, bed, get cycle() { return phase; }, waves,
    start(src) { use(P.decode, fB, { src }); gl.drawArrays(gl.TRIANGLES, 0, 3); // still sea to begin with
      const p = make(HEAD + `uniform sampler2D bd;out vec4 o;void main(){vec2 b=texelFetch(bd,ivec2(gl_FragCoord.xy),0).rg;o=vec4(b.g>.5?0.:max(0.,${SWL}-b.r),0,0,1);}`); use(p, fQ[0], { bd: bed }); gl.drawArrays(gl.TRIANGLES, 0, 3); for (const x of [...fF, ...fH]) { gl.bindFramebuffer(gl.FRAMEBUFFER, x); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } },
    run(sec) { const n = Math.max(1, Math.min(16, Math.round(sec / dt))), w = waves(); use(P.step, null, { q: Q[q], bd: bed }); gl.uniform1f(P.step.u('dt'), dt); gl.uniform1f(P.step.u('dx'), dx); gl.uniform4fv(P.step.u('wv'), w);
      for (let i = 0; i < n; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, fQ[1 - q]); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, Q[q]); gl.uniform1f(P.step.u('t'), time); gl.drawArrays(gl.TRIANGLES, 0, 3); q = 1 - q; time += dt; }
      const h = n * dt, T = 1.2, c1 = (time / T) % 64, c0 = c1 - h / T; phase = c1;
      use(P.drift, fF[1 - f], { q: Q[q], bd: bed, pf: F[f], pd: D[f] }); gl.uniform1f(P.drift.u('dt'), h); gl.uniform1f(P.drift.u('dx'), dx); gl.uniform2f(P.drift.u('rs'), c0, c1); gl.drawArrays(gl.TRIANGLES, 0, 3); f = 1 - f;
      use(P.foam, fH[1 - hh], { q: Q[q], pf: H[hh], sr: F[f], tl: pattern(), dr: D[f] }); gl.viewport(0, 0, NF, NF); gl.uniform1f(P.foam.u('dt'), h); gl.uniform1f(P.foam.u('M'), NF); gl.uniform1f(P.foam.u('cyc'), phase); gl.drawArrays(gl.TRIANGLES, 0, 3); hh = 1 - hh; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, H[hh]); gl.generateMipmap(gl.TEXTURE_2D); },
    show() { use(P.view, fV, { q: Q[q], bd: bed }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); },
  }; return api;
}
