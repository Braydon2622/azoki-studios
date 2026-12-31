/* Working figure for Desktop Reef: late light, in strips.
   The sea floor is one the reef itself built, saved as pictures: colour, height and glow. Everything after that is
   worked out here: the shade and sun shadows use the shader that ships in live/reef.js (14 looks around, then 26 steps
   toward the sun), and only the part of the picture inside the scissor is redone. The water is a shorter version of the reef's own.
   The frame times in the chart are computed from the number of pixels lit, never measured. The numbers are in COST. */

const ART = '/assets/figures/light-strips/';
const W = 1280, H = 720, U = 1.15, SCALE = 1280 / 1024;       // the size and unit the floor was built at
const LO = -55, SPAN = 135.5625, FINE = 40;                   // how the height picture is packed
const STRIPS = 10, FRAME = 1000 / 30, SLOW = 8;               // the reef aims for 30 frames a second
const COST = { px: 2560 * 1440, looks: 45, perMs: 1e6, base: 5 };   // a full screen, 45 lookups a pixel, a pretend chip that does a billion a second, 5 ms for everything else
const DAWN = 5.5, DUSK = 20.5, RISE = 6.5, SET = 18.5;
const { sin, cos, PI, max, min, abs, hypot, floor } = Math;
const clamp = (x, a, b) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/* the sky for an hour of the day: the reef's own rules, clear weather */
function sky(h) {
  const night = h < 12 ? 1 - smooth(RISE - .9, RISE + .3, h) : smooth(SET - .2, SET + .9, h);
  const warm = clamp(max(1 - abs(h - RISE - .2) / .9, 1 - abs(h - SET + .5) / 1.3), 0, 1) * (1 - night * .7);
  const dawn = clamp(1 - abs(h - RISE - .45) / 1.2, 0, 1) * (1 - night), y = smooth(.12, .9, night);
  const n = clamp((h - RISE) / (SET - RISE), 0, 1), v = mix(-.12, PI + .12, smooth(0, 1, n) * .5 + n * .5), u = max(.16, sin(n * PI) * .92);
  let d = mix3([cos(v) * .95, -max(.35, sin(v)) * .85, .26 + u * .92], [-.55, -.62, .95], smooth(.15, .85, night));
  const l = hypot(...d); d = d.map((x) => x / l);
  const sun = mix3(mix3(mix3([1.52, 1.36, 1.1], [2.1, .98, .34], warm), [1.75, 1.08, .8], dawn * .55), [.055, .092, .175], y);
  const air = mix3(mix3(mix3([.25, .36, .5], [.34, .29, .46], warm * .9), [.6, .52, .66], dawn * .5), [.014, .029, .08], y);
  const shal = mix3(mix3(mix3([.015, .5, .5], [.12, .4, .4], warm * .8), [.26, .56, .6], dawn * .5), [.001, .016, .052], y);
  const deep = mix3(mix3(mix3([.002, .22, .4], [.09, .17, .33], warm * .8), [.13, .34, .48], dawn * .5), [0, .005, .028], y);
  return { d, sun, air, shal, deep, night };
}

/* ---------- shaders ---------- */
const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n';
const FULL = 'out vec2 uv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }';
const NOISE = `
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 cells(vec2 p){ vec2 i=floor(p),f=fract(p); vec3 r=vec3(9.,9.,0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=h22(i+g)*.9+.05; float d=length(g+o-f); if(d<r.x){ r.y=r.x; r.x=d; r.z=h21(i+g+7.7);} else if(d<r.y) r.y=d; } return r; }
vec3 tone(vec3 c){ c=max(c,0.); c=c*(1.+c*.14)/(1.+c*.72); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.32); float l=dot(c,vec3(.299,.587,.114)); return mix(vec3(l),c,1.22); }`;
const UNPACK = `in vec2 uv; out vec4 o; uniform sampler2D uFine,uLand;
void main(){ float v=(texture(uFine,uv).g*255.-128.)/127.; o=vec4(sign(v)*v*v*${FINE}.+texture(uLand,uv).r*${SPAN}+${LO}.,0.,0.,1.); }`;
/* this one is the reef's, letter for letter */
const SHADE = `in vec2 uv; out vec4 o; uniform sampler2D uH; uniform vec2 uPx; uniform vec3 uSun; uniform float uU; ${NOISE}
float H(vec2 p){ return texture(uH,p).r; }
void main(){ float h=H(uv); vec2 e=uPx; float x=H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)), y=H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)); vec2 n=vec2(-x,-y)*.5; float l=inversesqrt(1.+dot(n,n)); n*=l;
 float ao=0., rot=h21(gl_FragCoord.xy)*6.283; for(int i=0;i<14;i++){ float f=(float(i)+.5)/14., a=rot+float(i)*2.39996; float r=(1.5+26.*f*f)*uU; float dh=H(uv+vec2(cos(a),sin(a))*r*uPx)-h; ao+=clamp((dh-r*.10)/r,0.,1.1); } ao=exp(-ao/14.*2.4);
 float s=1., tanE=uSun.z/max(length(uSun.xy),.001); vec2 dir=normalize(uSun.xy); float jit=h21(gl_FragCoord.yx+3.); for(int i=0;i<26;i++){ float f=(float(i)+.35+.65*jit)/26., r=(1.+64.*f*f)*uU; float dh=H(uv+dir*r*uPx)-(h+.5*uU+r*tanE); s=min(s,1.-clamp(dh/(r*.16+.9*uU),0.,1.)); }
 o=vec4(n*.5+.5,ao,s); }`;
/* waves and the net of light they throw, drawn once into a tile that repeats */
const WAVE = `const vec3 K[11]=vec3[11](vec3(1.,2.,1.),vec3(2.,-1.,.9),vec3(-2.,3.,.62),vec3(3.,2.,.55),vec3(-1.,4.,.45),vec3(5.,1.,.36),vec3(4.,-4.,.30),vec3(-5.,4.,.26),vec3(7.,3.,.20),vec3(-3.,8.,.17),vec3(9.,-6.,.12));
vec3 wave(vec2 p){ vec3 r=vec3(0.); for(int i=0;i<11;i++){ vec2 k=K[i].xy*6.2831853; float l=length(K[i].xy), ph=dot(k,p)+float(i)*1.7, a=K[i].z/l*(i>5?.7:1.); r.xy+=K[i].xy*cos(ph)*a; r.z+=sin(ph)*a; } return r; }`;
const SWELL = `in vec2 uv; out vec4 o; ${WAVE} void main(){ o=vec4(0.,wave(uv).xy,1.); }`;
const NETV = `out vec2 a; out vec2 b; ${WAVE}
void main(){ int c=gl_VertexID/6,v=gl_VertexID%6; ivec2 g=ivec2(c%150,c/150), o=v==0?ivec2(0,0):v==1||v==3?ivec2(1,0):v==2||v==5?ivec2(0,1):ivec2(1,1); vec2 p=vec2(g+o)/150.*1.24-.12; vec3 w=wave(p); a=p; b=p-w.xy*.027; gl_Position=vec4(b*2.-1.,0.,1.); }`;
const NETF = 'in vec2 a; in vec2 b; out vec4 o; void main(){ vec2 ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b); o=vec4(min(abs(ax.x*ay.y-ax.y*ay.x)/max(abs(bx.x*by.y-bx.y*by.x),1e-9),7.)*.25,0.,0.,1.); }';
const SEAV = 'uniform vec4 uCrop; out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); uv=uCrop.xy+vec2(p.x,1.-p.y)*uCrop.zw; gl_Position=vec4(p*2.-1.,0.,1.); }';
const SEA = `in vec2 uv; out vec4 o; ${NOISE}
uniform sampler2D uCol,uShade,uLand,uH,uGlow,uNet; uniform float uT,uNight; uniform vec3 uSun,uSunC,uSkyC,uDeep,uShal; uniform vec4 uMark;
void main(){ vec2 px=uv*vec2(${W}.,${H}.), p=px/${U}; float el=texture(uLand,uv).g; vec2 m=vec2(1.,.7)*uT;
 vec2 w1=textureLod(uNet,p/430.+m*.012,1.).yz, w2=textureLod(uNet,mat2(.8,.6,-.6,.8)*p/171.+.3-m*.021,1.).yz, w3=textureLod(uNet,mat2(.28,-.96,.96,.28)*p/61.+m.yx*.05,1.).yz, wn=w1*.55+w2*.34+w3*.12;
 float lap=sin(uT*.62+(vn(p/38.)+.5*vn(p/13.))*5.)*.5+.5, shore=.492+lap*.034, dry=smoothstep(shore-.004,shore+.010,el);
 float dep=clamp(-texture(uH,uv).r/${U}/58.,0.,1.), bend=smoothstep(0.,.35,dep)*.75+.25; vec2 suv=uv+wn*1.5*${U}*bend*(1.-dry)/vec2(${W}.,${H}.);
 vec3 a=texture(uCol,suv).rgb; a*=a; vec4 S=texture(uShade,suv); float dp=clamp(-texture(uH,suv).r/${U}/58.,0.,1.);
 vec3 n=vec3(S.rg*2.-1.,0.); n.z=sqrt(max(1.-dot(n.xy,n.xy),.02)); float ndl=min(mix(max(dot(n,uSun),0.)/max(uSun.z,.35),1.,.12),1.9);
 vec2 cp=p+wn*3.*bend; vec2 q2=mat2(.788,-.616,.616,.788)*cp/347.+.37-m*.013; float c1=texture(uNet,cp/262.+m*.016).r, c2=texture(uNet,q2).r, c3=texture(uNet,(cp+vec2(1.1,-.8))/262.+m*.016).r;
 float ca=min(c1,c2)*2.1+c1*c2*1.1, cb=min(c3,c2)*2.1+c3*c2*1.1; vec3 cl=mix(vec3(1.),.46+vec3(ca,mix(ca,cb,.5),cb)*1.25,(1.-dry)*smoothstep(0.,.1,dp+.02)*(1.-.35*dp));
 vec3 col=a*(uSunC*ndl*S.a*cl+uSkyC*S.b);
 if(uNight>.02){ vec3 g0=texture(uGlow,suv).rgb,g1=textureLod(uGlow,suv,3.4).rgb,g2=textureLod(uGlow,uv,5.).rgb; float br=.74+.26*sin(uT*.8+vn(p/90.)*12.); col+=((g0*1.9+g1*.75+g2*.5)*.75*br+a*(g1+g2*1.6)*.8)*uNight*(1.-dry); }
 float dd=dp*.92+smoothstep(0.,.32,shore-el)*.075; vec3 sea=mix(uShal,uDeep,smoothstep(.1,.8,dd))*(1.-exp(-dd*dd*5.-dd*.9)), wat=col*exp(-dd*vec3(3.5,.30,.26))+sea;
 vec3 sn=normalize(vec3(-wn*.115,1.)), hv=normalize(uSun+vec3(0.,0.,1.)); float sp=max(dot(sn,hv),0.); wat+=uSkyC*(.018+.35*pow(1.-sn.z,1.6))+uSunC*(pow(sp,420.)*2.2+pow(sp,70.)*.05);
 float d0=(shore-el)*62.; vec3 ce=cells((p+wn*5.)/8.5+vec2(uT*.04,0.)); float lace=1.-smoothstep(.03,.20,ce.y-ce.x), l2=vn(p/5.+uT*.12), l3=vn(p/17.-uT*.05);
 float foam=clamp(smoothstep(4.2,.6,d0+l2*1.6)*step(-.3,d0)*(.55+.45*l2)+smoothstep(6.+22.*(.3+.7*(1.-lap)),0.,d0)*(lace*.85+.22)*smoothstep(.16,.56,l2*.45+l3*.7)*.78,0.,1.); wat=mix(wat,(uSunC*.92+uSkyC*.95)*vec3(1.,1.02,1.04),foam);
 float s0=(el-shore)*62., wt=1.-smoothstep(1.,9.+5.*vn(p/20.),s0); vec3 snd=col*mix(vec3(1.),vec3(.62,.56,.50),wt*.85)+uSkyC*wt*.075; snd*=1.-.22*smoothstep(1.6,0.,s0);
 col=tone(mix(wat,snd,dry));
 if(uMark.w>0.){ float y=uv.y; float inb=step(uMark.x,y)*step(y,uMark.y); col*=1.+.16*inb*uMark.w; float e=min(abs(y-uMark.x),abs(y-uMark.y))/uMark.z; col=mix(col,vec3(1.,.86,.64),smoothstep(1.6,.6,e)*uMark.w*.95); }
 o=vec4(col,1.); }`;
/* fish and the things on the island: the reef's bending strip, cut from its own drawings */
const FISHV = `uniform vec4 uAt,uCut,uBox,uBend,uCrop; uniform vec2 uOff; uniform float uSy; out vec2 vT; out vec2 vD;
void main(){ float i=float(gl_VertexID>>1)/10., j=float(gl_VertexID&1); vec2 l=vec2((i-.5)*uBox.x+uBox.z,((j-.5)*uBox.y+uBox.w)*uSy), p=l; float th=0.;
 if(uBend.y!=0.||uBend.w!=0.){ float s=clamp(.5-l.x,-.2,1.3),k=uBend.z,am=uBend.y; p.y=am*(.12+.88*s*s)*sin(uBend.x-s*k)+uBend.w*s*s*.5; th=-atan(am*(1.76*s*sin(uBend.x-s*k)-(.12+.88*s*s)*k*cos(uBend.x-s*k))+uBend.w*s); p+=vec2(-sin(th),cos(th))*l.y; }
 float c=cos(uAt.z),s=sin(uAt.z); vec2 w=uAt.xy+vec2(p.x*c-p.y*s,p.x*s+p.y*c)*uAt.w+uOff; vD=vec2(cos(uAt.z+th),sin(uAt.z+th)); vT=vec2(mix(uCut.x,uCut.z,i),mix(uCut.y,uCut.w,j));
 vec2 q=(w/vec2(${W}.,${H}.)-uCrop.xy)/uCrop.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`;
const FISH = `in vec2 vT; in vec2 vD; out vec4 o; uniform sampler2D uSkin,uForm; uniform vec3 uSun,uSunC,uSkyC,uTint,uShal; uniform float uPass,uSy,uDeepness,uNight; ${NOISE}
void main(){ if(uPass>.5){ float a=texture(uSkin,vT,2.6).a; o=vec4(0.,.01,.03,1.)*a*mix(.46,.2,uNight); return; }
 vec4 c=texture(uSkin,vT,-.35); if(c.a<.01) discard; vec3 f=texture(uForm,vT).rgb, a=pow(c.rgb,vec3(2.2))*mix(vec3(1.),uTint,f.b);
 vec2 n=(f.rg*2.-1.)*vec2(1.,sign(uSy)); n=vec2(n.x*vD.x-n.y*vD.y,n.x*vD.y+n.y*vD.x); vec3 N=vec3(n,sqrt(max(1.-dot(n,n),.03))); float d=max(dot(N,uSun),0.)/max(uSun.z,.35);
 vec3 r=a*(uSunC*min(d,1.7)*.97+uSkyC*(.72+.35*N.z)+uNight*.05); r=r*exp(-uDeepness*vec3(1.1,.12,.1))+uShal*uDeepness*.16; o=vec4(tone(r),1.)*c.a; }`;

/* cut from the reef's sheet: x, y, w, h, then width and height for a length of 1, then where the middle is */
const CUT = { manta: [4, 4, 307, 225, 1.5, 1.1, -.22, 0], turtle: [319, 4, 173, 107, 1, .62, .06, 0], i_folder: [500, 4, 123, 123, 1.12, 1.12, 0, 0], i_image: [631, 4, 123, 123, 1.12, 1.12, 0, 0], i_doc: [762, 4, 123, 123, 1.12, 1.12, 0, 0], i_app: [893, 4, 123, 123, 1.12, 1.12, 0, 0], umbrella: [4, 237, 123, 123, 2.2, 2.2, 0, 0], rowboat: [135, 237, 179, 86, 1.08, .52, 0, 0], blacktip: [322, 237, 154, 73, 1.3, .62, -.05, 0], parrot: [484, 237, 157, 69, 1.42, .62, -.12, 0], angel: [649, 237, 146, 64, 1.42, .62, -.12, 0], towel: [803, 237, 101, 57, 1.1, .62, 0, 0], clown: [4, 368, 123, 54, 1.42, .62, -.12, 0], bluetang: [135, 368, 123, 54, 1.42, .62, -.12, 0], yellowtang: [266, 368, 123, 54, 1.42, .62, -.12, 0], idol: [397, 368, 123, 54, 1.42, .62, -.12, 0], sergeant: [528, 368, 123, 54, 1.42, .62, -.12, 0], flipper: [790, 368, 112, 49, 1.14, .5, .5, 0], fusilier: [910, 368, 90, 39, 1.42, .62, -.12, 0] };
const SHEET = [1024, 428];
const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

/* swimmers follow closed loops, so where they are depends only on the clock */
const LOOPS = {
  ring: (t) => { const a = t * PI * 2; return [378 + cos(a) * (212 + 14 * sin(a * 3)), 362 + sin(a) * (232 + 12 * cos(a * 2))]; },
  sand: (t) => { const a = t * PI * 2; return [1040 + cos(a) * (120 + 30 * sin(a * 2 + 1)), 560 + sin(a) * (92 + 16 * cos(a * 3))]; },
  wide: (t) => { const a = t * PI * 2; return [690 + cos(a) * 700, 420 + sin(a * 2) * 210 + 60 * sin(a)]; },
  reef: (t) => { const a = t * PI * 2; return [830 + cos(a) * (210 + 30 * cos(a * 3)), 330 + sin(a) * (150 + 26 * sin(a * 2))]; },
};
const SWIM = [];
const school = (kind, n, L, loop, secs, at, spread, z, dir = 1) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt(i / n) * spread; SWIM.push({ kind, L: L * U, loop, secs, at: at + (i % 3) * .004, dx: cos(a) * r * 1.5, dy: sin(a) * r * 1.2, z, dir, ph: i * 1.9 }); } };
school('manta', 1, 176, 'wide', 74, .30, 0, 34);
school('blacktip', 1, 122, 'sand', 34, .10, 0, 18);
school('yellowtang', 7, 33, 'ring', 38, .02, 42, 11);
school('bluetang', 5, 38, 'ring', 38, .54, 40, 11);
school('fusilier', 11, 25, 'sand', 25, .55, 42, 12);
school('parrot', 2, 60, 'reef', 52, .2, 44, 13, -1);
school('idol', 3, 37, 'reef', 44, .72, 44, 12);
school('clown', 3, 27, 'ring', 60, .27, 18, 9, -1);
school('sergeant', 5, 28, 'reef', 40, .43, 40, 12);
school('turtle', 1, 74, 'ring', 82, .8, 0, 16, -1);
const STILL = [['i_folder', 330, 300, 0, 64 * U, 6], ['i_image', 420, 300, 0, 64 * U, 6, '#e8668a'], ['i_doc', 330, 400, 0, 60 * U, 6], ['i_app', 420, 400, 0, 55 * U, 7, '#2f9fd8'], ['umbrella', 478, 246, .3, 25 * U, 16, '#e8483a'], ['towel', 470, 288, 1.9, 40 * U, 2, '#ffd36a'], ['rowboat', 215, 268, -1.25, 92 * U, 8, '#ff9a4d']];

const pic = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = ART + src; });
const node = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const nice = (h) => { const m = Math.round(h * 60 / 5) * 5, H12 = floor(m / 60); return `${(H12 + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${H12 < 12 ? 'am' : 'pm'}`; };

const able = () => { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const ok = g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float'), end = g.getExtension('WEBGL_lose_context'); if (end) end.loseContext(); return !!ok; };

export default function mount(el, { reduced } = {}) {
  if (!able()) { // the still picture stays, and the words under it stop asking for things that are not there
    const words = el.querySelector('figcaption'); if (words) words.textContent = 'This figure needs WebGL 2, and this browser does not have it. The picture shows the finished light at ten to five.'; return {};
  }
  const stage = el.querySelector('.fig-stage') || el, still = stage.querySelector('img');
  let gl = null, dead = false, seen = false, raf = 0, P = {}, T = {}, shadeFb = null, ready = false;
  let hour = 16.9, shown = 16.9, touched = false, slow = !reduced, once = false, crop = [0, 0, 1, 1], cw = 0, ch = 0;

  const cv = node('<canvas class="ls-sea" aria-hidden="true"></canvas>');
  const sun = node('<div class="ls-sun" aria-hidden="true"><i></i><b>Drag the sun</b></div>');
  const gauge = node(`<div class="ls-gauge" aria-hidden="true">${'<i></i>'.repeat(STRIPS)}</div>`);
  const panel = node(`<div class="fx">
    <label class="ls-hour"><span>Time of day <output>4:50 pm</output></span><input type="range" min="${DAWN}" max="${DUSK}" step="0.05" value="${hour}" aria-label="Time of day. This moves the sun."></label>
    <div class="fx-row">
      <div class="fx-seg" role="group" aria-label="How the light is redone"><button type="button" aria-pressed="true" data-once="0">In ten strips</button><button type="button" aria-pressed="false" data-once="1">All in one go</button></div>
      <button type="button" class="fx-switch" aria-pressed="${slow}" data-slow>Slow motion</button>
    </div>
    <div class="ls-chart"><p class="ls-read"><b></b><span></span></p><div class="ls-plot" role="img"><canvas></canvas></div><p class="ls-key"><span class="cut">33 ms: any longer and a frame is missed</span><span class="ghost"></span></p></div>
    <p class="fx-note">Each bar is one frame. The times are worked out, not timed: the pixels lit in that frame, with ${COST.looks} lookups each, for a 2560 by 1440 screen and a pretend graphics chip that does a billion lookups a second. The freezing is acted out at that speed. The app itself changes to three bigger strips while you hold its clock.</p>
  </div>`);
  stage.append(cv, gauge, sun); stage.after(panel);
  if (reduced) panel.querySelector('[data-slow]').hidden = true;   // nothing moves, so there is nothing to slow down
  const range = panel.querySelector('input'), out = panel.querySelector('output'), read = panel.querySelector('.ls-read'), plot = panel.querySelector('.ls-plot'), pc = plot.firstChild, key = panel.querySelector('.ghost'), segs = [...panel.querySelectorAll('[data-once]')], slowB = panel.querySelector('[data-slow]'), ticks = [...gauge.children];

  /* ---------- the frame clock ---------- */
  const lit = (part) => COST.px * part, cost = (part) => COST.base + lit(part) * COST.looks / COST.perMs;
  let target = null, done = null, strip = 0, world = 11, from = 11, frameEnd = 0, frameLen = FRAME, frameFrom = 0, mark = null, bars = [], hover = -1, chartDirty = true;
  const far = (a, b) => (a ? hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : 9);
  function engineFrame(now) {   // one frame of the wallpaper: is there new light to work out, and how much of it?
    const d = sky(hour).d; let part = 0; mark = null;
    if (!target && far(done, d) > .012) { target = d; strip = 0; }
    if (target) {
      const n = once ? 1 : STRIPS; light(target, strip / n, (strip + 1) / n); part = 1 / n; mark = [strip / n, (strip + 1) / n, strip, n];
      if (++strip >= n) { done = target; target = null; }
    }
    const ms = cost(part); bars.push([ms, part]); if (bars.length > 90) bars.shift(); chartDirty = true;
    frameLen = max(FRAME, Math.ceil(ms / FRAME - .001) * FRAME); frameFrom = now; frameEnd = now + frameLen * (slow ? SLOW : 1); from = world; frameMs = ms;
  }
  let frameMs = 5;

  /* ---------- drawing ---------- */
  const cam = () => ({ uCrop: crop });
  function use(name, u = {}) {
    const p = P[name]; gl.useProgram(p.p); let unit = 0;
    for (const k in u) { const a = p.u[k], v = u[k]; if (!a) continue; if (a.t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(a.l, unit++); } else if (a.t === gl.FLOAT) gl.uniform1f(a.l, v); else gl[a.t === gl.FLOAT_VEC2 ? 'uniform2fv' : a.t === gl.FLOAT_VEC3 ? 'uniform3fv' : 'uniform4fv'](a.l, v); }
  }
  function light(dir, a, b) {
    const y0 = floor(a * H), y1 = Math.ceil(b * H); gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, W, y1 - y0); use('shade', { uH: T.h, uPx: [1 / W, 1 / H], uSun: dir, uU: U }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  }
  const boxOf = (k) => { const c = CUT[k]; return [[c[0] / SHEET[0], c[1] / SHEET[1], (c[0] + c[2]) / SHEET[0], (c[1] + c[3]) / SHEET[1]], c.slice(4)]; };
  function sprite(kind, x, y, a, L, z, S, pass, o = {}) {
    const [cut, box] = boxOf(kind), k = z * U / max(S.d[2], .3) * .8;
    use('fish', { uSkin: T.skin, uForm: T.form, uAt: [x, y, a, L], uCut: cut, uBox: box, uBend: [o.ph || 0, o.amp || 0, o.k || 0, o.bend || 0], uSy: o.sy || 1, uOff: pass ? [-S.d[0] * k, -S.d[1] * k] : [0, 0], uPass: pass, uSun: S.d, uSunC: S.sun, uSkyC: S.air, uShal: S.shal, uTint: o.tint || [1, 1, 1], uDeepness: o.deep || 0, uNight: S.night, ...cam() });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 22);
  }
  function swimmers(t, S, pass) {
    for (const f of SWIM) {
      const u = f.at + f.dir * t / f.secs, g = LOOPS[f.loop], p = g(u), q = g(u + f.dir * .002), a = Math.atan2(q[1] - p[1], q[0] - p[0]), r = g(u + f.dir * .02), a2 = Math.atan2(r[1] - q[1], r[0] - q[0]);
      const wob = sin(t * .7 + f.ph) * 6, x = p[0] + f.dx + wob, y = p[1] + f.dy + cos(t * .6 + f.ph * 2) * 5, ang = a + sin(t * .9 + f.ph) * .08, bend = clamp(sin(a2 - a) * 1.4, -.5, .5), big = f.kind === 'manta' || f.kind === 'blacktip', ph = t * (f.kind === 'manta' ? 1.6 : big ? 5 : 11) + f.ph;
      const o = { ph, amp: f.kind === 'manta' ? .022 : f.kind === 'turtle' ? 0 : big ? .06 : .085, k: f.kind === 'manta' ? 2.4 : 5, bend: f.kind === 'turtle' || f.kind === 'manta' ? 0 : bend, deep: big ? .5 : .75 };
      if (f.kind === 'turtle') { const s = sin(t * 1.5), at = (l, d) => [x + cos(ang) * l - sin(ang) * d, y + sin(ang) * l + cos(ang) * d]; for (const c of [-1, 1]) { const A = at(f.L * .21, c * f.L * .18), B = at(-f.L * .24, c * f.L * .13); sprite('flipper', A[0], A[1], ang + c * (1.2 + .6 * s), f.L * .46, f.z, S, pass, { sy: c, deep: .5 }); sprite('flipper', B[0], B[1], ang + c * (2.55 + .15 * s), f.L * .21, f.z, S, pass, { sy: c * 1.25, deep: .5 }); } o.deep = .5; }
      sprite(f.kind, x, y, ang, f.L, f.z, S, pass, o);
    }
  }
  function draw(t) {
    const S = sky(shown); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.BLEND);
    use('sea', { uCol: T.col, uShade: T.shade, uLand: T.land, uH: T.h, uGlow: T.glow, uNet: T.net, uT: t, uNight: S.night, uSun: S.d, uSunC: S.sun, uSkyC: S.air, uDeep: S.deep, uShal: S.shal, uMark: mark && slow ? [mark[0], mark[1], crop[3] / ch * 1.2, 1] : [0, 0, 1, 0], ...cam() }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); swimmers(t, S, 1); swimmers(t, S, 0);
    for (const s of STILL) sprite(s[0], s[1], s[2], s[3], s[4], s[5], S, 1);
    for (const s of STILL) sprite(s[0], s[1], s[2], s[3], s[4], s[5], S, 0, { tint: s[6] ? lin(s[6]) : 0 });
    gl.disable(gl.BLEND);
  }

  /* ---------- the chart ---------- */
  function chart() {
    chartDirty = false; const w = plot.clientWidth, h = plot.clientHeight, d = min(devicePixelRatio || 1, 2); if (!w) return;
    if (pc.width !== Math.round(w * d) || pc.height !== Math.round(h * d)) { pc.width = w * d; pc.height = h * d; }
    const g = pc.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const top = 200, y = (ms) => h - 1 - ms / top * (h - 4), n = floor((w - 34) / 9), b = bars.slice(-n), x0 = w - b.length * 9;
    g.fillStyle = 'rgba(255,226,196,.16)'; g.fillRect(0, h - 1, w, 1);
    b.forEach(([ms], i) => { const over = ms > FRAME, x = x0 + i * 9 + 1; g.fillStyle = over ? '#ff6b4a' : ms > COST.base ? '#ffb46b' : 'rgba(255,214,166,.45)'; g.globalAlpha = hover < 0 || hover === i ? 1 : .5; g.beginPath(); g.roundRect(x, y(ms), 7, h - 1 - y(ms), [3, 3, 0, 0]); g.fill(); g.globalAlpha = 1; });
    const other = cost(once ? 1 / STRIPS : 1), oy = y(other), name = `${once ? 'One of ten strips' : 'All in one go'}: ${Math.round(other)} ms`; if (key.textContent !== name) key.textContent = name;   // the other way of doing it, always there to compare with
    g.fillStyle = '#0b0808'; g.fillRect(0, 0, 30, h - 1); g.strokeStyle = 'rgba(255,214,166,.8)'; g.setLineDash([3, 3]); g.beginPath(); g.roundRect(4.5, oy + .5, 11, h - 1 - oy, [3, 3, 0, 0]); g.stroke(); g.setLineDash([]);
    const ly = Math.round(y(FRAME)) + .5; g.strokeStyle = 'rgba(255,243,230,.75)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, ly); g.lineTo(w, ly); g.stroke(); g.setLineDash([]);
    const k = hover >= 0 && b[hover] ? b[hover] : b.slice(-9).reverse().find((x) => x[1]) || b[b.length - 1], missed = Math.round(max(1, Math.ceil(k[0] / FRAME - .001)) - 1);
    read.classList.toggle('missed', k[0] > FRAME); read.firstChild.textContent = `${Math.round(k[0])} ms`;
    read.lastChild.textContent = k[1] ? `${Math.round(lit(k[1])).toLocaleString('en-US')} pixels lit in this frame.${missed ? ` The next ${missed} frames never happen.` : ' In time.'}` : 'No new light needed. Only the water and the fish.';
  }
  function gaugeSet() { ticks.forEach((t, i) => { const c = !mark ? '' : mark[3] === 1 ? 'now' : i === mark[2] ? 'now' : i < mark[2] ? 'done' : ''; if (t.className !== c) t.className = c; }); }

  /* ---------- sun ---------- */
  function placeSun() {
    const u = (hour - DAWN) / (DUSK - DAWN), w = stage.clientWidth, h = stage.clientHeight, x = 40 + u * (w - 80), y = 40 + (1 - sin(clamp(u, 0, 1) * PI)) * min(h * .2, 90);
    sun.style.transform = `translate(${x}px,${y}px)`; sun.classList.toggle('moon', hour < RISE - .4 || hour > SET + .4); sun.classList.toggle('flip', x > w - 170); out.textContent = nice(hour); range.value = hour; range.setAttribute('aria-valuetext', nice(hour)); range.style.setProperty('--at', u * 100 + '%');
  }
  const hand = () => { touched = true; el.classList.add('ls-touched'); };
  function setHour(h) { hour = clamp(h, DAWN, DUSK); placeSun(); if (reduced) settle(); }
  let grab = null;
  const down = (e) => { if (e.button) return; grab = { x: e.clientX, h: hour }; stage.setPointerCapture(e.pointerId); stage.classList.add('held'); hand(); };
  const move = (e) => { if (grab) setHour(grab.h + (e.clientX - grab.x) / (stage.clientWidth - 80) * (DUSK - DAWN)); };
  const up = () => { grab = null; stage.classList.remove('held'); };
  stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  range.addEventListener('input', () => { hand(); setHour(+range.value); });
  segs.forEach((b) => b.addEventListener('click', () => { once = b.dataset.once === '1'; segs.forEach((s) => s.setAttribute('aria-pressed', s === b)); target = null; done = null; touched = false; rest = 400; chosen(); }));
  slowB.addEventListener('click', () => { slow = !slow; stayed = true; touched = false; rest = 400; slowB.setAttribute('aria-pressed', slow); frameEnd = 0; if (reduced) settle(); });
  plot.addEventListener('pointermove', (e) => { const r = plot.getBoundingClientRect(), n = floor((r.width - 34) / 9), c = min(n, bars.length); hover = clamp(floor((e.clientX - r.left - (r.width - c * 9)) / 9), -1, c - 1); chartDirty = true; if (reduced) chart(); });
  plot.addEventListener('pointerleave', () => { hover = -1; chartDirty = true; if (reduced) chart(); });
  const chosen = () => { plot.setAttribute('aria-label', once ? `Frame times. Lighting all at once takes ${Math.round(cost(1))} milliseconds, far over the 33 that a frame has.` : `Frame times. One strip takes ${Math.round(cost(1 / STRIPS))} milliseconds, under the 33 that a frame has.`); if (reduced) settle(); };
  chosen();

  /* ---------- running ---------- */
  let last = 0, stayed = false, drawn = false, way = 1, rest = 0, sweeps = 0;
  /* left alone the sun moves by itself. At real speed it rolls along; in slow motion it jumps to a new hour and waits for the light to catch up */
  function auto(dt) {
    if (!slow) { hour += way * dt * .0006; if (hour > 19.2) way = -1; if (hour < 6.8) way = 1; placeSun(); return; }
    if (target || (rest += dt) < 700) return; rest = 0;
    if (++sweeps > 3 && !stayed) { slow = false; slowB.setAttribute('aria-pressed', 'false'); frameEnd = 0; return; }
    if (hour + way * 3.3 > 18.4) way = -1; else if (hour + way * 3.3 < 7) way = 1; hour += way * 3.3; placeSun();
  }
  function loop(now) {
    raf = requestAnimationFrame(loop); if (!ready || !drawn && !cw) return; const dt = min(now - last, 100); last = now;
    if (!touched) auto(dt); shown = abs(hour - shown) < .01 ? hour : mix(shown, hour, 1 - Math.exp(-dt / (touched ? 40 : 160)));
    if (now >= frameEnd) { if (frameEnd) world = from + frameLen / 1000; if (frameEnd && now - frameEnd > 400) frameEnd = 0; engineFrame(now); gaugeSet(); drawn = false; }
    // on time: the water and fish glide through the frame. Too long: the picture is stuck until it is finished
    if (frameMs <= FRAME && slow) { world = from + clamp((now - frameFrom) / (frameEnd - frameFrom), 0, 1) * frameLen / 1000; draw(world); } else if (!drawn) draw(world);
    drawn = true; if (chartDirty) chart();
  }
  function settle() { // reduced motion: no loop, a finished picture after every change
    if (!ready) return; shown = hour; const d = sky(hour).d, n = once ? 1 : STRIPS; bars = []; for (let r = 0; r < 4; r++) { for (let i = 0; i < 3; i++) bars.push([cost(0), 0]); for (let i = 0; i < n; i++) bars.push([cost(1 / n), 1 / n]); }
    light(d, 0, 1); done = d; mark = null; draw(world); chart();
  }
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !gl) return; cw = w; ch = h; const d = min(devicePixelRatio || 1, 2, 1600 / w); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    const a = w / h, A = W / H; if (a < A) { const f = a / A; crop = [clamp(.33 - f / 2, 0, 1 - f), 0, f, 1]; } else { const f = A / a; crop = [0, (1 - f) / 2, 1, f]; }
    placeSun(); chartDirty = true; if (ready) { draw(world); chart(); }
  }
  function start() {
    gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('no WebGL2');
    const make = (name, v, f) => { const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, x]) => { const c = gl.createShader(t); gl.shaderSource(c, HEAD + x); gl.compileShader(c); gl.attachShader(p, c); return c; }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + s.map((c) => gl.getShaderInfoLog(c)).join() + gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name] = { l: gl.getUniformLocation(p, a.name), t: a.type }; } P[name] = { p, u }; };
    make('unpack', FULL, UNPACK); make('shade', FULL, SHADE); make('swell', FULL, SWELL); make('net', NETV, NETF); make('sea', SEAV, SEA); make('fish', FISHV, FISH);
    gl.bindVertexArray(gl.createVertexArray());
  }
  const tex = (o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const s = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, s); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, s); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t; };
  const img = (i, o = {}) => { const t = tex(o); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); if (o.mips) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  const target2 = (w, h, f, o) => { const t = tex(o); gl.texImage2D(gl.TEXTURE_2D, 0, f[0], w, h, 0, f[1], f[2], null); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [t, fb]; };
  function build([col, fine, land, glow, skin, form]) {
    start(); T.col = img(col); T.land = img(land); T.glow = img(glow, { mips: true }); T.skin = img(skin, { mips: true }); T.form = img(form, { mips: true }); const f = img(fine);
    let fb; [T.h, fb] = target2(W, H, [gl.R16F, gl.RED, gl.HALF_FLOAT]); gl.viewport(0, 0, W, H); use('unpack', { uFine: f, uLand: T.land }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(fb); gl.deleteTexture(f);
    [T.net, fb] = target2(512, 512, [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], { repeat: true, mips: true }); gl.viewport(0, 0, 512, 512); use('swell'); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use('net'); gl.drawArrays(gl.TRIANGLES, 0, 135000); gl.disable(gl.BLEND); gl.deleteFramebuffer(fb); gl.bindTexture(gl.TEXTURE_2D, T.net); gl.generateMipmap(gl.TEXTURE_2D);
    [T.shade, shadeFb] = target2(W, H, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]);
    done = sky(hour).d; light(done, 0, 1); bars = [[cost(0), 0]]; ready = true; size(); if (reduced) settle(); el.classList.add('ls-on'); placeSun();
  }
  let got = null, gpu = false, spare = null;   // the pictures, whether we may draw now, and the handle that gives the graphics context back
  const fail = (e) => { if (!dead) { console.warn('light-strips: ' + e.message); dead = true; cancelAnimationFrame(raf); panel.remove(); cv.remove(); sun.remove(); gauge.remove(); } };
  Promise.all(['colour.webp', 'height.webp', 'land.webp', 'glow.webp', 'fish.webp', 'fish-form.webp'].map(pic)).then((p) => { got = p; if (!dead && gpu) build(p); }).catch(fail);
  cv.addEventListener('webglcontextrestored', () => { if (!dead && gpu && got) try { build(got); wake(); } catch (e) { fail(e); } });
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; cancelAnimationFrame(raf); el.classList.remove('ls-on'); });
  const ro = new ResizeObserver(() => size()); ro.observe(stage);
  const wake = () => { cancelAnimationFrame(raf); if (seen && !document.hidden && !reduced && !dead) { last = performance.now(); frameEnd = 0; raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', wake); placeSun();
  return {
    see(v) { seen = v; wake(); },
    gpu(v) {                                    // the page allows two graphics contexts at a time, so this one is lent out
      if (v === gpu || dead) return; gpu = v;
      if (!v) { if (ready) { spare = gl.getExtension('WEBGL_lose_context'); if (spare) spare.loseContext(); } return; }
      if (gl && gl.isContextLost()) { if (spare) spare.restoreContext(); } else if (got && !ready) try { build(got); wake(); } catch (e) { fail(e); }
    },
    destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', wake); const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); for (const n of [cv, sun, gauge, panel]) n.remove(); el.classList.remove('ls-on', 'ls-touched'); },
  };
}
