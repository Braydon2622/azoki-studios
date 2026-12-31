// The room: a path traced desk (tools/desk-render) relit live by whatever is on the monitor.
//
// The room was rendered once per light. Each third of the screen, top row and bottom row, plus the lamp.
// Those pictures are added up here with the colours the monitor is showing, so the light on the desk is
// worked out and not painted. A depth picture lets the camera move: every pixel looks for the first thing
// its ray meets. The monitor is a flat box, so its edges are worked out exactly and stay sharp all the way in.
const here = import.meta.url;

/* sizes are metres, taken from tools/desk-render/desk.py */
export const LAYOUT = {
  wide: { eye: .56, V: .66, top: .085, cx: -.088, asp: 16 / 9, sw: .75, sh: .422, zc: .356, light: 13, k: 15.5897,
    obj: { lamp: [-.612, .098, 1.12, .20, .215], fig: [-.405, .115, 1.225, .13, .235], paper: [-.33, 0, .97, .22, .12], keys: [0, .012, 1.015, .33, .10], poster: [.553, .378, 1.62, .33, .43], bowl: [.437, .072, 1.17, .16, .15] } },
  tall: { eye: .80, V: .95, top: .245, cx: 0, asp: .75, sw: .46, sh: .5175, zc: .38875, light: 12, k: 19.0901,
    obj: { lamp: [-.205, .098, 1.165, .19, .21], fig: [-.04, .105, 1.235, .13, .22], bowl: [.142, .072, 1.19, .16, .15], poster: [.50, .60, 1.62, .33, .43], keys: [0, .012, 1.0, .33, .10] } },
};
export const SCREEN_Z = 1.35; // how far the monitor stands from the chair
const PARTS = ['top', 'low', 'lamp', 'ink', 'mask', 'deep'];

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uTop,uLow,uLamp,uInk,uMask,uDeep;
uniform vec2 uPx,uVC,uEye; uniform vec3 uT,uC[6],uHot; uniform vec4 uLay,uMon; uniform float uK,uRatio,uLampK,uMove,uTime,uKS; uniform vec2 uFade; uniform int uSteps;
const float N=.85, F=1.75, M=1.3505, KL=1.9;
vec2 uvOf(vec2 u){ return vec2((u.x-uLay.x)/(uLay.z*uLay.w)+.5, (uLay.y-u.y)/uLay.z); }
float deep(vec2 u){ return 1./mix(1./F,1./N,textureLod(uDeep,uvOf(u),0.).r); }
float crisp(vec2 u){                                                    // depth without the slope that smoothing puts between a thing and the wall behind it
  vec2 n = vec2(textureSize(uDeep,0)), p = uvOf(u)*n-.5, f = fract(p); ivec2 i = ivec2(floor(p)), m = ivec2(n)-1;
  vec4 d = vec4(texelFetch(uDeep,clamp(i,ivec2(0),m),0).r, texelFetch(uDeep,clamp(i+ivec2(1,0),ivec2(0),m),0).r, texelFetch(uDeep,clamp(i+ivec2(0,1),ivec2(0),m),0).r, texelFetch(uDeep,clamp(i+1,ivec2(0),m),0).r);
  vec4 w = vec4((1.-f.x)*(1.-f.y), f.x*(1.-f.y), (1.-f.x)*f.y, f.x*f.y); float lo = min(min(d.x,d.y),min(d.z,d.w)), hi = max(max(d.x,d.y),max(d.z,d.w));
  if(hi-lo > .035){ float mid = (lo+hi)*.5; vec4 near = step(vec4(mid),d); w *= dot(d,w) > mid ? near : 1.-near; w /= max(dot(w,vec4(1.)),1e-4); }   // the edge runs where the smoothed depth crosses the middle: a curve, not steps
  return 1./mix(1./F,1./N,dot(d,w)); }
float soft(vec2 u){ return 1./mix(1./F,1./N,textureLod(uDeep,uvOf(u),4.5).r); }
vec2 at(vec2 u, float z){ return (u*(z-uT.z)+uT.xy)/z; }              // where the picture from the chair shows the point this ray reaches at z
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
const float BZ=.009, CH=.014;                                          // bezel, and the deeper chin
float frame(vec2 q){ return box(q*M-vec2(0.,uMon.x-CH*.5+.001), vec2(uMon.y*.5+BZ, uMon.z*.5+BZ+CH*.5), .005); }
float glass(vec2 q){ return box(q*M-vec2(0.,uMon.x), uMon.yz*.5, .0015); }
float past(vec2 q){ return frame(q) < .004 ? 9. : deep(q); }
float past2(vec2 q){ return frame(q) < .004 ? 9. : crisp(q); }            // the same depth with the monitor taken away
vec3 un(vec3 v, float kk){ return -log(1.-min(pow(v,vec3(2.2)),vec3(.985)))/kk; }
float h(vec2 q){ return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453); }
vec3 lit(vec2 u){
  vec2 uv = uvOf(u);
  vec3 t = un(texture(uTop,uv).rgb,uKS), l = un(texture(uLow,uv).rgb,uKS), ink = texture(uInk,uv).rgb*3.;
  vec3 c = uC[0]*t.r+uC[1]*t.g+uC[2]*t.b+uC[3]*l.r+uC[4]*l.g+uC[5]*l.b;
  c = c*ink + un(texture(uLamp,uv).rgb,KL)*uLampK;
  float r = length((uv-uHot.xy)*vec2(uLay.w,1.)); c *= 1.+uHot.z*1.5*exp(-r*r*46.);
  c = pow(1.-exp(-c), vec3(1./2.2));
  return mix(c, vec3(.055,.039,.035), smoothstep(.78,.96,uv.y)*clamp(uT.z*5.,0.,1.));   // leaning in, the picture ends before the page does: it runs into the dark of the controls, and never past its own edge
}
// walk along the ray from za to zb. Finds a front face, or the last clear spot before something was in the way
bool walk(vec2 u1, float za, float zb, int n, bool nomon, inout bool behind, inout vec2 side, out vec2 q0){
  float free = za; q0 = side; float ia = 1./za, ib = 1./zb;
  for(int i=0;i<n;i++){
    float z = 1./mix(ia,ib,float(i)/float(n-1)); if(z-uT.z < .02){ free = z; continue; }
    vec2 q = at(u1,z); float d = nomon ? past(q) : deep(q);
    if(d > z+.004 || (nomon ? past2(q) : crisp(q)) > z+.004){ free = z; behind = false; continue; }
    if(!behind){
      float a = free, b = z; for(int j=0;j<6;j++){ float m = (a+b)*.5; vec2 e = at(u1,m); if((nomon ? past2(e) : crisp(e)) <= m+.001) b = m; else a = m; }
      vec2 e = at(u1,b); float dd = nomon ? past2(e) : crisp(e);
      vec2 g = at(u1,a); float da = nomon ? past2(g) : crisp(g);
      if(da-dd < .04 && b-dd < .04){ q0 = e; return true; }             // the surface runs on from the last spot, so we met its front
      side = g+normalize(at(u1,za)-at(u1,zb)+1e-7)*.0042; if((nomon ? past(side) : deep(side)) < b+.01) side = g; behind = true; // a little further out, clear of the soft edge                                  // we are looking past the edge of a thing: keep the wall next to it
    } else if(z-d < .02){ q0 = side; return true; }
  }
  q0 = behind ? side : at(u1,zb); return behind;
}
vec4 view(vec2 px, out vec2 q){                                        // colour, and how much of the monitor's own picture shows through
  vec2 u1 = uVC + vec2(px.x-uPx.x*.5, uPx.y*.5-px.y)*uK, u0 = u1, mq = at(u1,M);
  float fw = max(uK*(M-uT.z)/uRatio, 1e-5), on = clamp(.5-frame(mq)/fw,0.,1.), hole = clamp(.5-glass(mq)/fw,0.,1.);
  vec3 c = vec3(0.); float a = 0.; bool near = false, behind = false; vec2 side = at(u1,F);
  if(uMove > .5){
    near = walk(u1,N,1.335,uSteps/2,false,behind,side,q) && crisp(q) < 1.33;
    if(!near && on < 1.){ walk(u1,1.336,F,uSteps/2,true,behind,side,q); }
  } else { q = u1; if(uMove > 0.){ float z = M; for(int i=0;i<5;i++){ q = at(u1,z); z = soft(q); } } }
  if(near){ c = lit(q); a = hole*texture(uMask,uvOf(q)).r; }           // something stands in front of the monitor
  else {
    if(on < 1.){ // the wall and the desk. Where the camera now sees behind the monitor, the wall beside it carries on
      if(frame(q) < .003){ vec2 e = q*M-vec2(0.,uMon.x-CH*.5+.001), b = vec2(uMon.y*.5+BZ, uMon.z*.5+BZ+CH*.5)+.004; vec2 s = b-abs(e); if(s.x < s.y) e.x = sign(e.x)*b.x; else e.y = sign(e.y)*b.y; q = (e+vec2(0.,uMon.x-CH*.5+.001))/M; }
      c = lit(q);
    }
    if(on > 0.){
      vec2 e = mq*M-vec2(0.,uMon.x), b = uMon.yz*.5+.0022; if(abs(e.x) < b.x && abs(e.y) < b.y){ vec2 s = b-abs(e); if(s.x < s.y) e.x = sign(e.x)*b.x; else e.y = sign(e.y)*b.y; } // read the frame, never the glass
      float m = texture(uMask,uvOf(mq)).r, g = glass(mq); if(g < -.004 && uMove < .5) hole *= smoothstep(.3,.7,m); // from the chair, the figure can stand in front of a small screen
      vec3 f = g < -.004 ? lit(mq) : lit((e+vec2(0.,uMon.x))/M); c = mix(c,f,on); a = hole*on;
    }
  }
  return vec4(c,a);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uPx.y*uRatio-gl_FragCoord.y)/uRatio, q, w; vec4 v = view(px,q);
  if(uMove > .5 && uSteps > 40 && abs(textureLod(uDeep,uvOf(q),2.2).r-textureLod(uDeep,uvOf(q),0.).r) > .03)   // beside the outline of a thing: take four looks and mix them, so the outline is not made of steps
    v = (v + view(px+vec2(.95,.35),w) + view(px+vec2(-.35,.95),w) + view(px+vec2(-.95,-.35),w) + view(px+vec2(.35,-.95),w))/5.;
  vec3 c = v.rgb; float a = v.a;
  vec2 e = px/uPx-.5; c *= 1.-dot(e,e)*.34; c += (h(gl_FragCoord.xy+uTime)-.5)*.016;
  float f = uFade.y > 0. ? 1.-smoothstep(uFade.x,uFade.y,px.y) : 1.;                    // on project pages the desk runs out into the page
  o = vec4(clamp(c,0.,1.)*(1.-a), 1.-a)*f;
}`;

export class Room {
  constructor(canvas) { this.cv = canvas; this.tex = {}; this.name = ''; this.ready = false; this.start(); }
  /* a new or a returned context */
  start() {
    const gl = this.cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('no WebGL2');
    this.gl = gl; this.ext = gl.getExtension('WEBGL_lose_context');
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'shader'); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const f = gl.getActiveUniform(pr, i).name.replace('[0]', ''); this.u[f] = gl.getUniformLocation(pr, f); }
    ['uTop', 'uLow', 'uLamp', 'uInk', 'uMask', 'uDeep'].forEach((n, i) => gl.uniform1i(this.u[n], i));
    this.ready = false; if (this.name) this.use(this.name, true);
  }
  /* 'wide' or 'tall': fetch the six pictures once, keep them, hand them to the graphics card */
  async use(name, again) {
    if (name === this.name && !again) return; this.name = name; this.ready = false;
    this.tex[name] ||= Promise.all(PARTS.map(async (p) => { const i = new Image(); i.src = new URL(`../../assets/desk/${name}-${p}.webp`, here).href; await i.decode(); return i; }));
    const pics = await this.tex[name], gl = this.gl; if (this.name !== name || gl.isContextLost()) return;
    pics.forEach((im, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.deleteTexture(gl.getParameter(gl.TEXTURE_BINDING_2D)); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      if (PARTS[i] === 'deep') { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    });
    this.ready = true; this.onready && this.onready();
  }
  size(w, h, ratio) { this.w = w; this.h = h; this.ratio = ratio; const W = Math.round(w * ratio), H = Math.round(h * ratio); if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } }
  /* give the context back to the browser while nobody can see the room, and take it again */
  sleep() { if (!this.gone && this.ext && !this.gl.isContextLost()) { this.gone = true; this.ready = false; this.ext.loseContext(); } }
  wake() { if (!this.gone) return; this.gone = false; const back = () => { try { this.start(); } catch (e) { this.onfail && this.onfail(e); } }; this.cv.addEventListener('webglcontextrestored', back, { once: true }); setTimeout(() => { try { this.ext.restoreContext(); } catch (e) { /* still going */ } }, 0); }
  draw(v) { // v: the camera (x, y, z, vx, vy, k), the layout, six colours, the lamp, a spotlight
    const { gl, u } = this, C = v.lay; if (!this.ready || gl.isContextLost()) return false;
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.uniform2f(u.uPx, this.w, this.h); gl.uniform1f(u.uRatio, this.ratio); gl.uniform1f(u.uK, v.k); gl.uniform2f(u.uVC, v.vx, v.vy); gl.uniform3f(u.uT, v.x, v.y, v.z);
    gl.uniform4f(u.uLay, C.cx, C.top, C.V, C.asp); gl.uniform4f(u.uMon, C.zc - C.eye, C.sw, C.sh, 0); gl.uniform1f(u.uKS, C.k);
    gl.uniform3fv(u.uC, v.light.flat().map((c) => c * C.light)); gl.uniform1f(u.uLampK, v.lamp * 1.5); gl.uniform3f(u.uHot, ...v.hot);
    gl.uniform1f(u.uMove, v.z > .001 || v.z < -.001 ? 1 : Math.abs(v.x) + Math.abs(v.y) > 1e-5 ? .25 : 0); gl.uniform1i(u.uSteps, v.steps || 56); gl.uniform2f(u.uFade, ...(v.fade || [0, 0])); gl.uniform1f(u.uTime, (performance.now() % 997) * .001);
    gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  }
}
