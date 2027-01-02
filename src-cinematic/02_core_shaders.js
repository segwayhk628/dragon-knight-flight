(() => {
'use strict';

// ======================== MATH & DETERMINISTIC NOISE ========================
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max, exp = Math.exp, floor = Math.floor;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V = {
 add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
 sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
 mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
 mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
 dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
 cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
 len: a => Math.hypot(a[0], a[1], a[2]),
 norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
 mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
};
const M = {
 id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
 mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
   o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
  return o;
 },
 basis: (x, y, z, t = [0,0,0]) => [x[0],x[1],x[2],0, y[0],y[1],y[2],0, z[0],z[1],z[2],0, t[0],t[1],t[2],1],
 tr: (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
 sc: (x, y, z) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1],
 rx(a) { const c = cos(a), s = sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; },
 ry(a) { const c = cos(a), s = sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; },
 rz(a) { const c = cos(a), s = sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; },
 pt: (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]],
 dir: (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2], m[1]*p[0]+m[5]*p[1]+m[9]*p[2], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]],
 invRigid(m) {
  const t = [m[12], m[13], m[14]], q = 1 / (m[0]*m[0] + m[1]*m[1] + m[2]*m[2]);
  const x = [m[0]*q, m[1]*q, m[2]*q], y = [m[4]*q, m[5]*q, m[6]*q], z = [m[8]*q, m[9]*q, m[10]*q];
  return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -V.dot(x,t),-V.dot(y,t),-V.dot(z,t),1];
 },
 persp: (F, asp, n, f) => [F/asp,0,0,0, 0,F,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0],
 reflY: h => [1,0,0,0, 0,-1,0,0, 0,0,1,0, 0,2*h,0,1]
};
function rng(seed) { let s = seed >>> 0 || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, z) { const s = sin(x * 127.1 + z * 311.7) * 43758.5453; return s - floor(s); }
function noise2(x, z) {
 const i = floor(x), j = floor(z), fx = x - i, fz = z - j;
 const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
 return mix(mix(hash2(i, j), hash2(i + 1, j), u), mix(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}
function fbm2JS(x, z) {
 return noise2(x, z) * 0.52 + noise2(x * 2.03 + 11.3, z * 2.03 + 5.7) * 0.28 + noise2(x * 4.1 + 3.1, z * 4.1 + 19.2) * 0.13 + noise2(x * 8.2 + 7.4, z * 8.2 + 2.9) * 0.07;
}
function ridge2JS(x, z) {
 const n = 1 - abs(2 * noise2(x, z) - 1);
 const n2 = 1 - abs(2 * noise2(x * 2.1 + 5.3, z * 2.1 + 1.9) - 1);
 return n * n * 0.65 + n2 * n2 * 0.35;
}

// ======================== SHARED ANALYTIC HEIGHTFIELDS (CPU + GPU MATCH) ========================
// World W (Summer Torii Bay): coastal promenade in south (+z), sacred Torii islet in center-left,
// lush forested mountain archipelago across the bay (-z), lighthouse headland on east (+x)
function bayH(x, z) {
 let h = -18.0;
 // 1. Foreground sunlit coastal promenade & flower embankment (z > 125)
 const shoreZ = 132 + sin(x * 0.015) * 18 + cos(x * 0.032) * 7;
 if (z > shoreZ - 55) {
  const t = sstep(shoreZ - 55, shoreZ + 12, z);
  const shelf = mix(-14.0, 3.6, t);
  const hillBack = sstep(shoreZ + 22, shoreZ + 185, z) * (48 + 38 * fbm2JS(x * 0.008 + 2.1, z * 0.008));
  const roadDip = 1.0 - 0.85 * exp(-((x * x) / (28 * 28)));
  h = max(h, shelf + hillBack * roadDip);
 }
 // 2. Sacred Pine & Torii Islet (centered near [-48, -22])
 {
  const dx = (x + 48) / 42, dz = (z + 22) / 34, r2 = dx * dx + dz * dz;
  if (r2 < 3.4) {
   const bump = (fbm2JS(x * 0.045 + 1.3, z * 0.045) - 0.45) * 8.5;
   const isl = mix(-15.0, 14.5 + bump, exp(-r2 * 1.45));
   // Flat ceremonial terrace on east side of islet for the Torii Gate!
   const tx = (x + 22) / 14, tz = (z + 18) / 14;
   const toriiShelf = mix(-12.0, 1.8, exp(-(tx * tx + tz * tz) * 1.3));
   h = max(h, max(isl, toriiShelf));
  }
 }
 // 3. Secondary rocky pine sea-stack on far-left ([-145, -95])
 {
  const dx = (x + 145) / 56, dz = (z + 95) / 46, r2 = dx * dx + dz * dz;
  if (r2 < 3.2) {
   const stack = mix(-16.0, 36.0 + 18 * ridge2JS(x * 0.02, z * 0.02), exp(-r2 * 1.3));
   h = max(h, stack);
  }
 }
 // 4. Eastern White Lighthouse Headland ([155, -35])
 {
  const dx = (x - 162) / 68, dz = (z + 32) / 54, r2 = dx * dx + dz * dz;
  if (r2 < 3.5) {
   const cape = mix(-15.0, 26.0 + 14 * fbm2JS(x * 0.022, z * 0.022), exp(-r2 * 1.15));
   h = max(h, cape);
  }
 }
 // 5. Grand Forested Mountain Ridge across the bay (z < -165) — inspired by KanaWorks' iconic green bay mountain!
 {
  const ridgeCurve = -245 + sin(x * 0.0042) * 58 + cos(x * 0.009) * 24;
  if (z < ridgeCurve + 130) {
   const rise = sstep(ridgeCurve + 115, ridgeCurve - 110, z);
   const m1 = ridge2JS(x * 0.0038 + 1.4, z * 0.0038 + 2.7);
   const m2 = fbm2JS(x * 0.011 + 4.1, z * 0.011 + 8.3);
   const peak = (82 + 108 * m1 + 36 * m2) * rise;
   const centerBay = 1.0 + 0.28 * exp(-((x - 12) * (x - 12)) / (210 * 210));
   h = max(h, -16.0 + peak * centerBay);
  }
 }
 // Subtle undulating seabed shoals near pier
 const shoal = (fbm2JS(x * 0.032, z * 0.032) - 0.5) * 2.8;
 return h + shoal * sstep(4.0, -4.0, h);
}

function cityH(x, z) {
 if (x > 52 && z > -320 && z < 880) return -12.0;
 const shore = sstep(62, 34, x);
 const d = max(0, 38 - x);
 const hill = 3.2 + d * 0.14 + (d > 240 ? (d - 240) * 0.36 : 0) + fbm2JS(x * 0.008, z * 0.008) * 14 * sstep(40, 260, d);
 // Eastern rocky citadel headland across harbour
 const cdx = (x - 290) / 115, cdz = (z - 150) / 105, cr2 = cdx * cdx + cdz * cdz;
 const cit = cr2 < 2.8 ? mix(-12.0, 48.0 + 12 * ridge2JS(x * 0.02, z * 0.02), exp(-cr2 * 1.4)) : -12.0;
 return max(mix(-12.0, hill, shore), cit);
}

function meadowH(x, z) {
 const creekX = sin(z * 0.0085) * 58 + cos(z * 0.019) * 16;
 const dCreek = abs(x - creekX);
 const creekCarve = exp(-(dCreek * dCreek) / (24 * 24)) * 18.0;
 const rolls = sin(x * 0.0065) * 16 + cos(z * 0.0058) * 19 + fbm2JS(x * 0.0055, z * 0.0055) * 38;
 const rim = sstep(260, 560, Math.hypot(x, z)) * (85 + 75 * ridge2JS(x * 0.0045 + 3.2, z * 0.0045));
 return rolls - 12.0 - creekCarve + rim;
}

function trainH(x, z) {
 const riverX = sin(z * 0.007) * 14;
 const ax = abs(x - riverX);
 const gorge = sstep(16, 165, ax) * 96 + sstep(120, 280, ax) * 68;
 const crag = ridge2JS(x * 0.009 + 2.3, z * 0.009 + 1.1) * 34 * sstep(18, 90, ax);
 const riverBed = -38.0 - 4.5 * exp(-(ax * ax) / (20 * 20));
 return riverBed + gorge + crag + (fbm2JS(x * 0.014, z * 0.014) - 0.5) * 12;
}

// ======================== WEBGL2 CORE ========================
const cv = document.getElementById('c');
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) {
 document.getElementById('err').style.display = 'grid';
 document.getElementById('errMsg').textContent = '目前瀏覽器未啟用 WebGL 2，請開啟硬體加速或使用 Chrome / Safari / Edge。';
 throw new Error('No WebGL2');
}
const hasFloat = !!gl.getExtension('EXT_color_buffer_float');
gl.getExtension('OES_texture_float_linear');
const HDR_FMT = hasFloat ? gl.RGBA16F : gl.RGBA8;

const FSQ = gl.createVertexArray();
const VS_FSQ = `#version 300 es
out vec2 uv;
void main(){ vec2 p = vec2(gl_VertexID==1?3.0:-1.0, gl_VertexID==2?3.0:-1.0); uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS_HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

function compileShader(type, src, name) {
 const s = gl.createShader(type);
 gl.shaderSource(s, src);
 gl.compileShader(s);
 if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
  const log = gl.getShaderInfoLog(s);
  console.error(name, log, src);
  throw new Error(name + ': ' + log);
 }
 return s;
}
class Prog {
 constructor(name, fs, vs = VS_FSQ) {
  this.p = gl.createProgram();
  gl.attachShader(this.p, compileShader(gl.VERTEX_SHADER, vs, name + '.vs'));
  gl.attachShader(this.p, compileShader(gl.FRAGMENT_SHADER, FS_HEAD + fs, name + '.fs'));
  gl.linkProgram(this.p);
  if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(this.p));
  this.u = {};
  let unit = 0;
  const n = gl.getProgramParameter(this.p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
   const q = gl.getActiveUniform(this.p, i), nm = q.name.replace(/\[0\]$/, '');
   const e = { l: gl.getUniformLocation(this.p, q.name), t: q.type, s: q.size };
   if (q.type === gl.SAMPLER_2D) e.unit = unit++;
   this.u[nm] = e;
  }
 }
 use(vals) {
  gl.useProgram(this.p);
  for (const k in vals) this.set(k, vals[k]);
  return this;
 }
 set(k, v) {
  const e = this.u[k]; if (!e || v == null) return;
  const l = e.l;
  switch (e.t) {
   case gl.FLOAT: e.s > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v); break;
   case gl.FLOAT_VEC2: gl.uniform2fv(l, v); break;
   case gl.FLOAT_VEC3: gl.uniform3fv(l, v); break;
   case gl.FLOAT_VEC4: gl.uniform4fv(l, v); break;
   case gl.FLOAT_MAT4: gl.uniformMatrix4fv(l, false, v); break;
   case gl.INT: case gl.BOOL: gl.uniform1i(l, v); break;
   default: gl.activeTexture(gl.TEXTURE0 + e.unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, e.unit);
  }
 }
}
function fsq(prog, vals) { prog.use(vals); gl.bindVertexArray(FSQ); gl.drawArrays(gl.TRIANGLES, 0, 3); }

// Render Target with optional readable DEPTH_COMPONENT24 texture for Cinematic DoF!
class RT {
 constructor(w, h, depthMode = 0) {
  // depthMode: 0 = none, 1 = renderbuffer, 2 = readable depth texture
  this.depthMode = depthMode;
  this.fb = null; this.tex = null; this.db = null; this.depthTex = null;
  this.alloc(w, h);
 }
 alloc(w, h) {
  if (this.tex) gl.deleteTexture(this.tex);
  if (this.db) gl.deleteRenderbuffer(this.db);
  if (this.depthTex) gl.deleteTexture(this.depthTex);
  if (this.fb) gl.deleteFramebuffer(this.fb);
  this.w = w; this.h = h;
  this.tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, this.tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, HDR_FMT, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  this.fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
  if (this.depthMode === 1) {
   this.db = gl.createRenderbuffer();
   gl.bindRenderbuffer(gl.RENDERBUFFER, this.db);
   gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.db);
  } else if (this.depthMode === 2) {
   this.depthTex = gl.createTexture();
   gl.bindTexture(gl.TEXTURE_2D, this.depthTex);
   gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depthTex, 0);
  }
 }
 bind(clear) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
  gl.viewport(0, 0, this.w, this.h);
  if (clear) {
   gl.clearColor(...clear);
   gl.depthMask(true);
   gl.clear(gl.COLOR_BUFFER_BIT | (this.depthMode ? gl.DEPTH_BUFFER_BIT : 0));
  }
 }
}

// ======================== SHARED GLSL NOISE + KOMOREBI + CAUSTICS ========================
const GLSL_NOISE = `
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float h13(vec3 p3){ p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
float n2(vec2 x){ vec2 i=floor(x), f=x-i; f=f*f*(3.0-2.0*f); return mix(mix(h12(i),h12(i+vec2(1.,0.)),f.x),mix(h12(i+vec2(0.,1.)),h12(i+vec2(1.,1.)),f.x),f.y); }
float n3(vec3 x){ vec3 i=floor(x), f=x-i; f=f*f*(3.0-2.0*f);
 return mix(mix(mix(h13(i),h13(i+vec3(1.,0.,0.)),f.x),mix(h13(i+vec3(0.,1.,0.)),h13(i+vec3(1.,1.,0.)),f.x),f.y),
            mix(mix(h13(i+vec3(0.,0.,1.)),h13(i+vec3(1.,0.,1.)),f.x),mix(h13(i+vec3(0.,1.,1.)),h13(i+vec3(1.,1.,1.)),f.x),f.y),f.z); }
float fbm2(vec2 p){ float s=0.0, a=0.5; mat2 R=mat2(0.8,0.6,-0.6,0.8); for(int i=0;i<5;i++){ s+=a*n2(p); p=R*p*2.03+17.1; a*=0.5; } return s; }
float fbm3(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*n3(p); p=p.yzx*2.03+vec3(3.1,7.7,1.3); a*=0.5; } return s; }
float sat(float x){ return clamp(x, 0.0, 1.0); }
float ggx(float nh, float a){ float d = nh*nh*(a*a - 1.0) + 1.0; return a*a / (3.14159*d*d + 1e-5); }

// KanaWorks Secret #1: Off-screen 3,060-leaf Swaying Canopy Dappled Shadow (Komorebi)
float komorebi(vec3 p, vec3 sun, float t){
 vec2 proj = p.xz - sun.xz / max(sun.y, 0.18) * p.y;
 vec2 wind1 = vec2(sin(t * 1.15 + proj.y * 0.08), cos(t * 0.92 + proj.x * 0.07)) * 0.48;
 vec2 wind2 = vec2(cos(t * 1.75 - proj.x * 0.15), sin(t * 1.45 + proj.y * 0.14)) * 0.22;
 float bough = n2(proj * 0.14 + wind1 * 0.35);
 float leaf1 = n2(proj * 0.58 + wind1);
 float leaf2 = n2(proj * 1.45 + wind2 + 11.7);
 float dapple = smoothstep(0.32, 0.68, bough * 0.45 + leaf1 * 0.38 + leaf2 * 0.28);
 return dapple;
}

// Underwater refractive caustics interference pattern
float caustics(vec2 p, float t){
 vec2 p1 = p * 0.55 + vec2(t * 0.28, -t * 0.19);
 vec2 p2 = mat2(0.76, 0.65, -0.65, 0.76) * p * 0.78 + vec2(-t * 0.22, t * 0.31);
 float a = abs(sin(p1.x + n2(p1 * 1.4) * 2.6) * cos(p1.y + n2(p1 * 1.4 + 4.2) * 2.6));
 float b = abs(sin(p2.x + n2(p2 * 1.5 + 9.1) * 2.4) * cos(p2.y + n2(p2 * 1.5 + 2.7) * 2.4));
 float c = pow(1.0 - min(a, b), 4.5);
 return clamp(c, 0.0, 1.8);
}

// Live Sun-Projected Animated Dragon Knight Shadow (casts flapping wings + torso + tail onto water, pier & terrain!)
float dragonShadow(vec3 p, vec3 sun, vec3 dPos, vec3 dFwd, vec3 dRt, vec4 anim){
 float sy = max(sun.y, 0.14);
 float t = (dPos.y - p.y) / sy;
 if (t < 0.25 || t > 95.0) return 0.0;
 vec3 hit = p + sun * t;
 vec3 rel = hit - dPos;
 float lx = dot(rel, dRt);
 float lz = dot(rel, dFwd); // +lz = toward head, -lz = toward tail
 if (abs(lx) > 7.5 || lz > 5.5 || lz < -6.5) return 0.0;

 float flap = anim.x, amp = anim.y, tuck = anim.z;
 // Dynamic wingspan foreshortening as dragon flaps or tucks into a dive!
 float wingSpan = (3.45 - tuck * 1.15) * (0.76 + 0.24 * cos(flap));
 float sweep = 0.25 + tuck * 0.95;

 // 1. Torso + neck + head silhouette
 float bodyW = mix(0.46, 0.18, smoothstep(-0.4, 2.3, lz)) * smoothstep(-0.9, -0.2, lz) * smoothstep(2.55, 1.9, lz);
 float dBody = abs(lx) - bodyW;

 // 2. Sweeping tail + spade tip
 float tailWag = sin(flap * 0.7 - lz * 1.1) * 0.14 * smoothstep(-0.6, -3.1, lz);
 float tailW = mix(0.24, 0.05, smoothstep(-0.6, -2.9, lz)) + 0.22 * exp(-pow((lz + 3.05) * 3.2, 2.0));
 float dTail = max(abs(lx - tailWag) - tailW, max(lz + 0.55, -3.35 - lz));

 // 3. Dual-jointed swept dragon wings with scalloped trailing bay!
 float ax = abs(lx);
 float u = clamp(ax / max(wingSpan, 0.6), 0.0, 1.25);
 float leadZ = 0.42 - u * (0.55 + sweep * 0.95) + sin(u * 3.14159) * 0.36;
 float trailZ = -0.82 - u * (0.65 + sweep * 0.72) + sin(u * 9.42) * 0.16 * smoothstep(0.15, 0.95, u);
 float dWing = max(max(ax - wingSpan, lz - leadZ), trailZ - lz);

 float sdf = min(min(dBody, dTail), dWing);
 // Physically-inspired altitude penumbra softening!
 float penumbra = 0.24 + t * 0.046;
 float cov = 1.0 - smoothstep(-penumbra * 0.35, penumbra, sdf);
 float fade = exp(-t * 0.015) * smoothstep(0.25, 1.1, t);
 return cov * fade * 0.86;
}

// Analytical Grounded Contact Shadows beneath Summer Pier Props, Pergola Posts, Pilings & Torii Plinths!
float pierContactAO(vec3 p){
 float ao = 1.0;
 // Pier deck level (~y = 3.03) and coastal seawall (~y = 4.0)
 if (p.y > 2.4 && p.y < 4.7 && p.z > 38.0 && p.z < 142.0 && abs(p.x) < 26.0) {
  // Pier railing posts along x = +-5.2, z = 42..122 (every 10m)
  float pz = clamp(floor((p.z - 42.0) / 10.0 + 0.5) * 10.0 + 42.0, 42.0, 122.0);
  float dPost = min(length(p.xz - vec2(-5.2, pz)), length(p.xz - vec2(5.2, pz)));
  ao *= mix(0.32, 1.0, smoothstep(0.32, 1.45, dPost));

  // Cozy Pier Props contact shadows:
  // 1) Beach ball at (-2.3, 108.5), 2) Coiled rope at (3.0, 101.5), 3) Iron bollard at (-3.7, 114.2)
  ao *= mix(0.28, 1.0, smoothstep(0.25, 1.35, length(p.xz - vec2(-2.3, 108.5))));
  ao *= mix(0.34, 1.0, smoothstep(0.30, 1.35, length(p.xz - vec2( 3.0, 101.5))));
  ao *= mix(0.30, 1.0, smoothstep(0.22, 1.15, length(p.xz - vec2(-3.7, 114.2))));

  // 4) Wooden Bench + Straw Hat + Katori-buta Pig along right pier promenade (x = 4.1, z = 117.5)
  vec2 dBench = abs(p.xz - vec2(3.65, 117.5)) - vec2(0.85, 2.05);
  ao *= mix(0.26, 1.0, smoothstep(0.0, 1.25, length(max(dBench, 0.0))));
  ao *= mix(0.35, 1.0, smoothstep(0.18, 0.95, length(p.xz - vec2(3.55, 114.4)))); // katori-buta pig

  // 5) Pair of Sky-Blue Flip-Flops beside stone steps (-3.9, 121.6)
  ao *= mix(0.45, 1.0, smoothstep(0.15, 0.85, length(p.xz - vec2(-3.9, 121.6))));

  // 6) Timber Pergola Roof Soft Shade + 4 Corner Posts (+-9.5, 123.5 / 132.5)
  float dP1 = min(length(p.xz - vec2(-9.5, 123.5)), length(p.xz - vec2(9.5, 123.5)));
  float dP2 = min(length(p.xz - vec2(-9.5, 132.5)), length(p.xz - vec2(9.5, 132.5)));
  ao *= mix(0.28, 1.0, smoothstep(0.35, 1.85, min(dP1, dP2)));
  vec2 dRoof = abs(p.xz - vec2(0.0, 128.0)) - vec2(10.6, 5.8);
  ao *= mix(0.62, 1.0, smoothstep(0.0, 2.4, length(max(dRoof, 0.0))));
 }
 // Torii Gate granite plinth contact shadows at (-27.2, -18) and (-16.8, -18)
 float dTorii = min(length(p.xz - vec2(-27.2, -18.0)), length(p.xz - vec2(-16.8, -18.0)));
 ao *= mix(0.34, 1.0, smoothstep(1.1, 3.8, dTorii));
 return ao;
}
`;

// ======================== POST-PROCESSING (DUAL-KAWASE BLOOM + CINEMATIC DOF + ACES) ========================
const pBloomDown = new Prog('bdown', `
in vec2 uv; uniform sampler2D uC; uniform vec2 uPx; uniform float uTh; out vec4 o;
void main(){
 vec3 s = vec3(0.0); float w = 0.0;
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
  float k = (i==0?2.0:1.0)*(j==0?2.0:1.0);
  vec3 c = texture(uC, uv + vec2(i,j)*uPx).rgb;
  if(uTh > 0.0){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uTh*0.62, uTh*1.55, l); }
  s += c * k; w += k;
 }
 o = vec4(s / w, 1.0);
}`);
const pBloomUp = new Prog('bup', `
in vec2 uv; uniform sampler2D uC, uB; uniform vec2 uPx; out vec4 o;
void main(){
 vec3 s = vec3(0.0);
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
  s += texture(uC, uv + vec2(i,j)*uPx).rgb * ((i==0?2.0:1.0)*(j==0?2.0:1.0));
 }
 o = vec4(texture(uB, uv).rgb + s / 16.0 * 0.90, 1.0);
}`);

// Half-Resolution Depth-Occluded Volumetric Tyndall God Rays Pass (18 IGN-jittered radial occlusion taps)
const pGodRays = new Prog('godrays', `
in vec2 uv;
uniform sampler2D uDepth;
uniform mat4 uCamM;
uniform vec3 uSun;
uniform vec2 uSunUV;
uniform float uSunVis, uF, uAsp, uT, uRaysStr;
uniform int uWorld;
out vec4 o;

float linDepth(float z){ float n = 0.15, f = 6000.0; return (2.0 * n * f) / (f + n - (z * 2.0 - 1.0) * (f - n)); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main(){
 if (uSunVis <= 0.001 || uRaysStr <= 0.001) { o = vec4(0.0); return; }
 vec2 q = uv * 2.0 - 1.0;
 vec3 rd = normalize(mat3(uCamM) * vec3(q.x * uAsp / uF, q.y / uF, -1.0));
 float mu = max(dot(rd, normalize(uSun)), 0.0);

 // Vector from fragment toward projected screen-space sun (handles sun slightly off-screen smoothly!)
 vec2 toSun = uSunUV - uv;
 float aspectDist = length(vec2(toSun.x * uAsp, toSun.y));
 float rayLen = min(length(toSun), 0.72);
 vec2 dirUV = toSun / max(length(toSun), 1e-4);

 const int STEPS = 18;
 float stepLen = rayLen / float(STEPS);
 float jitter = ign(gl_FragCoord.xy + fract(uT * 7.13) * 19.0);

 float illum = 0.0;
 float weight = 1.0;
 for (int i = 0; i < STEPS; i++) {
  float fi = (float(i) + jitter) * stepLen;
  vec2 sUV = uv + dirUV * fi;
  float openSky = 1.0;
  if (sUV.x >= 0.0 && sUV.x <= 1.0 && sUV.y >= 0.0 && sUV.y <= 1.0) {
   float ds = linDepth(texture(uDepth, sUV).r);
   // Foreground Torii Gate, pine canopies, pergola beams & dragon strongly carve light shafts;
   // mountain saddles partially transmit grazing shafts; pure sky transmits 100%!
   float midOpen = smoothstep(52.0, 210.0, ds);
   float farOpen = smoothstep(580.0, 2800.0, ds);
   openSky = midOpen * (0.48 + 0.52 * farOpen);
  }
  illum += openSky * weight;
  weight *= 0.915;
 }
 illum /= 9.8;

 // Organic volumetric shaft curtains radiating from sun center (Makoto Shinkai / Tyndall filaments)
 float ang = atan(uv.y - uSunUV.y, (uv.x - uSunUV.x) * uAsp);
 float shafts = 0.52
  + 0.24 * sin(ang * 11.0 + uT * 0.16)
  + 0.15 * sin(ang * 23.0 - uT * 0.11 + 1.4)
  + 0.09 * sin(ang * 39.0 + uT * 0.08 + 2.8);
 shafts = clamp(shafts, 0.22, 1.0);

 // Physical Mie forward-scatter envelope + smooth radial falloff
 float radial = exp(-aspectDist * 1.15) * (0.32 + 0.68 * pow(mu, 3.0));
 // Gentle depth gate: keep dragon's closest silhouette clean while letting shafts wash over Torii, bay & mountains
 float dSelf = linDepth(texture(uDepth, uv).r);
 float selfAtten = mix(0.28, 1.0, smoothstep(4.0, 38.0, dSelf));

 float intensity = illum * shafts * radial * uSunVis * uRaysStr * selfAtten;

 // World-adaptive Makoto Shinkai Tyndall palette
 vec3 coreCol, edgeCol;
 if (uWorld == 1) {
  coreCol = vec3(0.56, 0.72, 1.18); edgeCol = vec3(0.22, 0.34, 0.68); // Moonlight silver-indigo shafts
 } else if (uWorld == 2) {
  coreCol = vec3(1.52, 0.78, 0.34); edgeCol = vec3(1.05, 0.44, 0.36); // Sunset blazing amber shafts
 } else if (uWorld == 3) {
  coreCol = vec3(1.26, 1.02, 0.78); edgeCol = vec3(0.95, 0.72, 0.86); // Warm blossom rose-gold shafts
 } else {
  coreCol = vec3(1.28, 1.08, 0.72); edgeCol = vec3(0.46, 0.84, 1.02); // Summer Torii Bay gold-to-cyan Tyndall rays!
 }
 vec3 col = mix(edgeCol, coreCol, pow(mu, 2.2) * 0.75 + 0.25) * intensity * 0.68;
 o = vec4(col, intensity);
}`);

// Final compositing with DoF Bokeh Gather + Layered Coastal Morning Mist + Volumetric God Rays + Bloom + ACES Grading
const pFinal = new Prog('final', `
in vec2 uv;
uniform sampler2D uC, uB, uDepth, uRays;
uniform mat4 uCamM;
uniform vec3 uEye, uSun;
uniform vec2 uPx;
uniform float uBloom, uBoost, uVig, uSat, uDof, uFocusDist, uPostOn, uF, uAsp, uT, uWaterY, uFxRays, uRaysStr, uHaze;
uniform int uWorld;
out vec4 o;

vec3 aces(vec3 x){ x = max(x, 0.0); return (x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14); }
float linDepth(float z){ float n = 0.15, f = 6000.0; return (2.0 * n * f) / (f + n - (z * 2.0 - 1.0) * (f - n)); }

void main(){
 vec2 q = uv - 0.5; float r2 = dot(q, q);
 float d0 = linDepth(texture(uDepth, uv).r);
 vec3 c;
 if (uPostOn > 0.5 && uDof > 0.02) {
  float cocNear = smoothstep(uFocusDist * 0.48, 1.0, d0);
  float cocFar  = smoothstep(uFocusDist * 16.0, uFocusDist * 95.0, d0);
  float coc = max(cocNear * 0.85, cocFar * 0.55) * uDof;
  if (coc > 0.04) {
   vec3 acc = texture(uC, uv).rgb;
   float wSum = 1.0;
   const float GA = 2.3999632;
   float rad = coc * 4.2;
   for (int i = 1; i <= 10; i++) {
    float fi = float(i);
    float r = sqrt(fi / 10.0) * rad;
    vec2 off = vec2(cos(fi * GA), sin(fi * GA)) * uPx * r;
    vec3 s = texture(uC, uv + off).rgb;
    float ds = linDepth(texture(uDepth, uv + off).r);
    float w = smoothstep(uFocusDist * 1.6, uFocusDist * 3.2, ds) + cocNear;
    float lum = max(s.r, max(s.g, s.b));
    w = max(w, 0.18) * (1.0 + smoothstep(1.3, 3.6, lum) * 1.2);
    acc += s * w;
    wSum += w;
   }
   c = acc / wSum;
  } else {
   c = texture(uC, uv).rgb;
  }
 } else {
  c = texture(uC, uv).rgb;
 }

 // Step 2 (Jackmudr Workflow): Layered Bay Morning Mist Scattering + Smooth 4-Tap Volumetric Tyndall God Rays!
 if (uFxRays > 0.5 && uRaysStr > 0.01) {
  vec2 ndc = uv * 2.0 - 1.0;
  vec3 rd = normalize(mat3(uCamM) * vec3(ndc.x * uAsp / uF, ndc.y / uF, -1.0));
  vec3 sunDir = normalize(uSun);
  float mu = max(dot(rd, sunDir), 0.0);

  // A. Full-Res Analytical 2-Layer Height-Stratified Bay Morning Mist (zero edge seams around dragon/pier!)
  if (d0 < 4200.0) {
   vec3 hitP = uEye + rd * d0;
   float h0 = max(uEye.y - uWaterY, 0.0);
   float h1 = max(hitP.y - uWaterY, 0.0);
   float avgH = 0.5 * (h0 + h1);

   // Stratum 1: Low-altitude coastal sea-surface morning mist ribbon hugging shoreline & Torii islet (y = 0..18m)
   float drift = 0.80 + 0.20 * sin(hitP.x * 0.016 + uT * 0.24) * cos(hitP.z * 0.014 - uT * 0.17);
   float seaMist = exp(-avgH / 12.5) * exp(-max(h1 - 2.5, 0.0) / 22.0) * smoothstep(32.0, 165.0, d0) * drift;

   // Stratum 2: Mid-altitude mountain valley atmospheric veil separating mid-ground islets from distant mountain ridge
   float valleyBand = exp(-pow((h1 - 28.0) / 48.0, 2.0)) * smoothstep(110.0, 390.0, d0);

   float mistAmt = clamp((seaMist * 0.36 + valleyBand * 0.26) * uRaysStr * (0.45 + 0.55 * uHaze), 0.0, 0.54);
   vec3 mistCool, mistWarm;
   if (uWorld == 1) {
    mistCool = vec3(0.08, 0.13, 0.25); mistWarm = vec3(0.36, 0.44, 0.68);
   } else if (uWorld == 2) {
    mistCool = vec3(0.56, 0.34, 0.44); mistWarm = vec3(1.32, 0.68, 0.34);
   } else if (uWorld == 3) {
    mistCool = vec3(0.68, 0.78, 0.92); mistWarm = vec3(1.18, 0.92, 0.88);
   } else {
    mistCool = vec3(0.46, 0.80, 0.92); mistWarm = vec3(1.24, 1.06, 0.80); // Shinkai turquoise-gold coastal morning mist!
   }
   vec3 mistCol = mix(mistCool, mistWarm, pow(mu, 2.8) * 0.74 + 0.12);
   c = mix(c, mistCol, mistAmt);
  }

  // B. Velvety 4-Tap Tent-Filtered Half-Res Volumetric Tyndall God Rays!
  vec2 rp = uPx * 2.4;
  vec3 rays = (
   texture(uRays, uv + vec2(-rp.x, -rp.y)).rgb +
   texture(uRays, uv + vec2( rp.x, -rp.y)).rgb +
   texture(uRays, uv + vec2(-rp.x,  rp.y)).rgb +
   texture(uRays, uv + vec2( rp.x,  rp.y)).rgb
  ) * 0.25;
  c += rays;
 }

 if (uPostOn > 0.5) {
  float ca = 0.0014 + uBoost * 0.0085;
  if (ca > 0.0022) {
   c.r = mix(c.r, texture(uC, uv + q * ca * r2).r, 0.65);
   c.b = mix(c.b, texture(uC, uv - q * ca * r2).b, 0.65);
  }
  c += texture(uB, uv).rgb * uBloom;
  c *= 1.0 - uVig * smoothstep(0.18, 0.80, r2 * 1.45);
 }

 c = aces(c);
 if (uPostOn > 0.5 && (uWorld == 0 || uWorld == 3 || uWorld == 4)) {
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += mix(vec3(-0.010, 0.004, 0.022), vec3(0.024, 0.014, -0.008), smoothstep(0.28, 0.85, luma)) * 0.72;
 }
 c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
 float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
 c = mix(vec3(l), c, uPostOn > 0.5 ? uSat : 0.96);
 o = vec4(c, 1.0);
}`);

// ======================== VOLUMETRIC SKY & CUMULUS CLOUD SHADER ========================
const pSky = new Prog('sky', GLSL_NOISE + `
in vec2 uv;
uniform mat4 uCamM;
uniform vec3 uEye, uSun, uSunC;
uniform float uF, uAsp, uT, uReflY, uFxClouds, uHaze;
uniform int uWorld;
out vec4 o;

vec3 ray(vec2 p){ vec2 q = p * 2.0 - 1.0; return normalize(mat3(uCamM) * vec3(q.x * uAsp / uF, q.y / uF, -1.0)); }

float summerCloud(vec3 p, float t){
 vec2 q = p.xz * 0.00145 + vec2(t * 0.0035, -t * 0.0018);
 float base = fbm2(q) * 0.60 + n2(q * 2.5 + 5.1) * 0.40;
 float ring = smoothstep(240.0, 760.0, length(p.xz));
 float cov = smoothstep(0.45, 0.74, base + ring * 0.16);
 float hNorm = clamp((p.y - 95.0) / 300.0, 0.0, 1.0);
 float profile = smoothstep(0.0, 0.15, hNorm) * smoothstep(1.0, 0.30, hNorm);
 float billow = fbm3(p * 0.0072 + vec3(t * 0.018, -t * 0.012, 0.0));
 return cov * profile * 1.55 - (0.34 + 0.34 * (1.0 - billow));
}

float cloudMap(vec2 p){
 float h = -18.0 + 66.0 * (fbm2(p * 0.0025 + vec2(1.7, 3.1)) - 0.42);
 float ridge = 1.0 - abs(2.0 * n2(p * 0.0044 + vec2(5.2, 1.1)) - 1.0);
 h += 54.0 * ridge * ridge;
 float canyon = smoothstep(24.0, 150.0, abs(p.x - sin(p.y * 0.006) * 58.0));
 h = mix(h - 34.0, h + 30.0, canyon);
 return h;
}
float cloudDens(vec3 p, float t){
 float h = cloudMap(p.xz);
 float d = h - p.y;
 if (d < -38.0 || p.y < -65.0) return -25.0;
 float n = fbm3(p * 0.022 + vec3(0.0, -t * 0.12, t * 0.04));
 float n2v = n3(p * 0.068 + vec3(t * 0.08, 0.0, 0.0));
 float dome = d + (n - 0.46) * 46.0 + (n2v - 0.5) * 16.0;
 return min(dome, (p.y + 52.0) * 0.8);
}

void main(){
 vec3 d = ray(uv);
 vec3 eye = uEye;
 bool isRefl = uReflY > -9000.0;
 if (isRefl) {
  d.y = -d.y;
  eye.y = 2.0 * uReflY - eye.y;
 }
 float y = d.y;
 vec3 sun = normalize(uSun);
 float mu = max(dot(d, sun), 0.0);

 if (uWorld == 0 || uWorld == 3 || uWorld == 4) {
  float lowSun = smoothstep(0.42, 0.14, sun.y);
  vec3 zen = (uWorld == 0) ? mix(vec3(0.032, 0.21, 0.74), vec3(0.06, 0.14, 0.46), lowSun)
           : (uWorld == 3) ? vec3(0.045, 0.26, 0.76) : vec3(0.045, 0.24, 0.64);
  vec3 mid = (uWorld == 0) ? mix(vec3(0.14, 0.49, 0.92), vec3(0.44, 0.36, 0.64), lowSun)
           : (uWorld == 3) ? vec3(0.24, 0.56, 0.94) : vec3(0.24, 0.54, 0.82);
  vec3 hor = (uWorld == 0) ? mix(vec3(0.62, 0.84, 0.98), vec3(1.18, 0.62, 0.38), lowSun)
           : (uWorld == 3) ? vec3(0.76, 0.86, 0.96) : vec3(0.64, 0.80, 0.88);

  if (uFxClouds < 0.5) {
   vec3 flatSky = mix(hor * 0.85, zen * 0.85, smoothstep(0.0, 0.6, max(y, 0.0)));
   o = vec4(flatSky, 1.0);
   return;
  }

  vec3 sky = mix(mid, zen, smoothstep(0.06, 0.62, max(y, 0.0)));
  sky = mix(hor, sky, smoothstep(-0.02, 0.22, max(y, 0.0)));
  vec3 sunWarm = mix(vec3(1.22, 1.08, 0.84), vec3(1.90, 0.78, 0.34), lowSun);
  sky += sunWarm * (pow(mu, 8.0) * 0.18 + pow(mu, 48.0) * 0.48) * exp(-abs(y - sun.y) * 2.6);

  if (y > 0.005) {
   float t0 = max(140.0, (100.0 - eye.y) / max(y, 0.04));
   float t1 = min(2200.0, (410.0 - eye.y) / max(y, 0.04));
   int steps = isRefl ? 14 : 26;
   if (t1 > t0 && t0 < 2000.0) {
    float dt = (t1 - t0) / float(steps);
    float t = t0 + h12(uv * 731.0 + uT * 0.1) * dt;
    vec3 acc = vec3(0.0); float T = 1.0;
    vec3 cLit = mix(vec3(1.42, 1.40, 1.35), vec3(1.92, 1.12, 0.68), lowSun);
    vec3 cShade = mix(vec3(0.24, 0.42, 0.72), vec3(0.26, 0.24, 0.50), lowSun);
    for (int i = 0; i < 26; i++) {
     if (i >= steps || T < 0.04) break;
     vec3 p = eye + d * t;
     float ds = summerCloud(p, uT);
     if (ds > 0.0) {
      float sSun = summerCloud(p + sun * 50.0, uT);
      float sTop = clamp((p.y - 105.0) / 250.0, 0.0, 1.0);
      float li = exp(-max(sSun, 0.0) * 3.8);
      vec3 col = mix(cShade, cLit, sat(li * 0.76 + sTop * 0.36));
      col += sunWarm * pow(mu, 10.0) * exp(-ds * 2.4) * 0.72;
      float cfog = 1.0 - exp(-t * 0.00032 * uHaze);
      col = mix(col, hor * 0.96, cfog * 0.52);
      float al = 1.0 - exp(-ds * dt * 0.025);
      acc += T * al * col;
      T *= 1.0 - al;
     }
     t += dt;
    }
    sky = acc + T * sky;
   }
   vec2 cir = d.xz / (y + 0.16);
   float cw = smoothstep(0.58, 0.85, fbm2(cir * 0.75 + vec2(uT * 0.003, 0.0))) * smoothstep(0.08, 0.35, y);
   sky = mix(sky, mix(vec3(1.08, 1.14, 1.24), sunWarm, lowSun * 0.5), cw * 0.24);
  }
  float sa = acos(clamp(mu, -1.0, 1.0));
  vec3 sx = normalize(cross(sun, vec3(0.0, 1.0, 0.0))), sy = cross(sx, sun);
  float ang = atan(dot(d, sy), dot(d, sx));
  float rays = pow(0.5 + 0.5 * sin(ang * 10.0 + 0.7), 3.0) * 0.5 + pow(0.5 + 0.5 * sin(ang * 17.0 + 2.1), 4.0) * 0.5;
  sky += sunWarm * (exp(-sa * sa * 150.0) * 1.65 + rays * exp(-sa * 5.6) * 0.18);
  sky += vec3(3.2, 2.9, 2.2) * smoothstep(0.024, 0.016, sa);
  o = vec4(sky, 1.0);

 } else if (uWorld == 1) {
  vec3 zen = vec3(0.024, 0.038, 0.125), mid = vec3(0.085, 0.082, 0.21), hor = vec3(0.32, 0.19, 0.22);
  vec3 sky = mix(mid, zen, smoothstep(0.08, 0.65, max(y, 0.0)));
  sky = mix(hor, sky, smoothstep(-0.02, 0.24, max(y, 0.0)));
  if (y > -0.04) {
   vec2 cp = d.xz / max(y + 0.18, 0.12);
   if (uFxClouds > 0.5) {
    float mw = exp(-pow(d.x * 1.4 - d.z * 0.35 + 0.12, 2.0) * 6.0) * smoothstep(0.02, 0.35, y);
    sky += vec3(0.18, 0.24, 0.42) * mw * (0.4 + 0.7 * fbm2(cp * 0.9));
    float cl = fbm2(cp * 0.55 + vec2(uT * 0.004, 0.0));
    sky = mix(sky, vec3(0.16, 0.15, 0.28) + vec3(0.16, 0.12, 0.20) * smoothstep(0.5, 0.8, cl), smoothstep(0.45, 0.78, cl) * smoothstep(0.0, 0.25, y) * 0.65);
   }
   vec2 sg = floor(d.xz / max(y + 0.2, 0.1) * 105.0);
   float stv = h12(sg);
   if (stv > 0.985) sky += vec3(0.95, 0.98, 1.25) * (stv - 0.985) * 95.0 * smoothstep(0.04, 0.32, y);
   vec3 mDir = sun;
   float ma = acos(clamp(dot(d, mDir), -1.0, 1.0));
   sky += vec3(0.76, 0.85, 1.12) * (exp(-ma * 6.5) * 0.42 + exp(-ma * ma * 32.0) * 0.56);
   if (ma < 0.102) {
    vec3 mx = normalize(cross(mDir, vec3(0.0, 1.0, 0.0))), my = cross(mx, mDir);
    vec2 muv = vec2(dot(d - mDir, mx), dot(d - mDir, my)) / 0.102;
    float crater = fbm2(muv * 3.8 + 2.1);
    float limb = smoothstep(1.0, 0.86, length(muv));
    vec3 mcol = mix(vec3(0.86, 0.88, 0.84), vec3(1.55, 1.52, 1.44), smoothstep(0.32, 0.68, crater));
    sky = mix(sky, mcol, limb);
   }
  }
  o = vec4(sky, 1.0);

 } else {
  vec3 zen = vec3(0.04, 0.06, 0.26), mid = vec3(0.24, 0.14, 0.44), hor = vec3(1.08, 0.48, 0.26), glow = vec3(1.65, 0.76, 0.28);
  vec3 bg = mix(mid, zen, smoothstep(0.10, 0.72, y));
  bg = mix(hor, bg, smoothstep(-0.04, 0.24, y));
  bg = mix(bg, glow, exp(-abs(y - 0.02) * 8.0) * pow(mu, 3.0) * 0.88);
  bg += glow * (pow(mu, 28.0) * 0.68 + pow(mu, 6.0) * 0.18);
  if (y < -0.02) {
   float ts = (-220.0 - eye.y) / y;
   vec2 sp = eye.xz + d.xz * ts;
   float wv = fbm2(sp * 0.008 + uT * 0.04);
   vec3 sea = mix(vec3(0.03, 0.07, 0.18), vec3(0.09, 0.17, 0.28), wv) + glow * pow(mu, 18.0) * 0.72;
   bg = mix(sea, hor * 0.78, 1.0 - exp(-ts * 0.0005));
  }
  if (uFxClouds < 0.5) { o = vec4(bg, 1.0); return; }
  vec3 acc = vec3(0.0); float T = 1.0;
  float t = 6.0 + h12(uv * 819.0 + uT) * 4.0;
  vec3 shadeC = vec3(0.12, 0.10, 0.32), ambC = vec3(0.48, 0.35, 0.58), litC = vec3(2.55, 1.42, 0.68);
  for (int i = 0; i < 64; i++) {
   if (T < 0.03 || t > 1150.0) break;
   vec3 p = eye + d * t;
   float ds = cloudDens(p, uT);
   if (ds > 0.0) {
    float a = sat(ds / 18.0);
    float s1 = cloudDens(p + sun * 16.0, uT);
    float s2 = cloudDens(p + sun * 42.0, uT);
    float od = sat(s1 / 22.0) * 1.15 + sat(s2 / 26.0) * 1.45;
    float li = exp(-od * 1.35);
    float crown = sat((p.y + 35.0) / 85.0);
    vec3 col = mix(shadeC, ambC, crown * 0.85) + litC * li * (0.45 + 0.55 * pow(mu, 4.0));
    col += glow * exp(-od * 0.55) * pow(mu, 7.0) * 0.92;
    col = mix(col, mix(hor, glow, pow(mu, 4.0) * 0.5), 1.0 - exp(-t * 0.00095 * uHaze));
    float al = 1.0 - exp(-a * (0.28 + 0.002 * t) * 5.2);
    acc += T * al * col;
    T *= 1.0 - al;
    t += 5.5 + t * 0.022;
   } else {
    t += max(6.0, min(-ds * 0.55, 24.0)) + t * 0.015;
   }
  }
  vec3 c = acc + T * bg;
  float sa = acos(clamp(mu, -1.0, 1.0));
  vec3 sx = normalize(cross(sun, vec3(0.0, 1.0, 0.0))), sy = cross(sx, sun);
  float ang = atan(dot(d, sy), dot(d, sx));
  float rays = pow(0.5 + 0.5 * sin(ang * 9.0 + 1.2), 3.0) * 0.6 + pow(0.5 + 0.5 * sin(ang * 15.0 + 3.0), 4.0) * 0.4;
  c += glow * (exp(-sa * sa * 120.0) * 2.2 + rays * exp(-sa * 4.5) * 0.45 * (0.3 + 0.7 * T));
  if (T > 0.25) c += vec3(3.3, 2.4, 1.5) * smoothstep(0.032, 0.022, sa) * T;
  o = vec4(c, 1.0);
 }
}`);

// ======================== OPTICAL DEPTH-GRADED WATER + PLANAR REFLECTION + LIVE DRAGON SHADOW & WATER-SKIM WAKE ========================
const pWater = new Prog('water', GLSL_NOISE + `
uniform sampler2D uRefl;
uniform vec3 uEye, uSun, uSunC, uSky, uHor, uFogC, uFerryPos, uDragPos, uDragFwd, uDragRt;
uniform vec4 uDragAnim, uSkimRipples[6];
uniform vec2 uRes;
uniform float uT, uFogD, uFxWater, uFxShadow, uFxSkim, uClarity, uHaze, uWaterY;
uniform int uWorld;
in vec3 vP;
in float vDepth;
out vec4 o;

vec3 waveNormal(vec2 p, float t, float dist, float amp){
 float df = exp(-dist * 0.0014);
 vec2 g = vec2(0.0);
 vec2 d1 = vec2(0.86, 0.51), d2 = vec2(-0.62, 0.78), d3 = vec2(0.28, -0.96);
 g += d1 * cos(dot(p, d1) * 0.26 + t * 1.65) * 0.060;
 g += d2 * cos(dot(p, d2) * 0.44 - t * 2.05) * 0.045;
 g += d3 * cos(dot(p, d3) * 0.76 + t * 2.60) * 0.030 * df;
 float e = 0.26;
 float n0 = fbm2(p * 0.17 + vec2(t * 0.34, t * 0.22));
 float nx = fbm2((p + vec2(e, 0.0)) * 0.17 + vec2(t * 0.34, t * 0.22));
 float nz = fbm2((p + vec2(0.0, e)) * 0.17 + vec2(t * 0.34, t * 0.22));
 g += vec2(nx - n0, nz - n0) / e * 0.26 * (0.35 + 0.65 * df);
 float m0 = n2(p * 1.45 - vec2(t * 0.95, -t * 0.72));
 float mx = n2((p + vec2(0.11, 0.0)) * 1.45 - vec2(t * 0.95, -t * 0.72));
 float mz = n2((p + vec2(0.0, 0.11)) * 1.45 - vec2(t * 0.95, -t * 0.72));
 g += vec2(mx - m0, mz - m0) * 0.38 * df;
 g *= amp;
 return normalize(vec3(-g.x, 1.0, -g.y));
}

void main(){
 vec3 V = normalize(uEye - vP);
 float dist = length(uEye - vP);
 vec3 sun = normalize(uSun);

 if (uFxWater < 0.5) {
  vec3 flatBlue = (uWorld == 1) ? vec3(0.04, 0.09, 0.18) : vec3(0.07, 0.44, 0.64);
  float fog0 = 1.0 - exp(-dist * uFogD * 0.45);
  o = vec4(mix(flatBlue, uFogC * 0.85, fog0), 1.0);
  return;
 }

 float depth = max(0.05, vDepth);
 float amp = (uWorld == 4) ? 1.35 : (uWorld == 1 ? 0.85 : 1.05);
 vec3 N = waveNormal(vP.xz, uT, dist, amp);

 // Step 3 (Jackmudr Workflow): Low-Altitude Dragon Water-Skim Interaction (Expanding Ripple Rings + Kelvin V-Wake + Wingtip Furrows!)
 float skimFoam = 0.0;
 float skimTurq = 0.0;
 if (uFxSkim > 0.5 && dist < 240.0) {
  vec2 skimGrad = vec2(0.0);
  // 1) 6 Live Expanding Concentric Wingbeat & Skim Ripple Rings (physically bends reflection normals + crisp crest foam!)
  for (int i = 0; i < 6; i++) {
   vec4 rp = uSkimRipples[i];
   if (rp.w > 0.01) {
    vec2 dv = vP.xz - rp.xy;
    float d2 = dot(dv, dv);
    if (d2 < 1200.0) {
     float d = sqrt(d2) + 1e-4;
     float age = rp.z;
     float rad = 1.6 + age * 14.5;
     float fade = exp(-age * 1.08) * rp.w;
     float diff1 = d - rad;
     float env1 = exp(-diff1 * diff1 * 0.28);
     float w1 = sin(diff1 * 2.65);
     float diff2 = d - rad * 0.66;
     float env2 = exp(-diff2 * diff2 * 0.42) * 0.62;
     float w2 = sin(diff2 * 3.25);
     float slope = (cos(diff1 * 2.65) * env1 + cos(diff2 * 3.25) * env2) * fade;
     skimGrad += (dv / d) * slope * 0.52;
     float crest = (max(0.0, w1) * env1 + max(0.0, w2) * env2 * 0.8) * fade;
     skimFoam = max(skimFoam, crest * 0.82);
     skimTurq = max(skimTurq, (env1 + env2) * fade * 0.55);
    }
   }
  }
  // 2) Continuous Dragon Low-Altitude V-Wake & Twin Wingtip Vortex Furrows!
  float dragH = uDragPos.y - uWaterY;
  float skimProx = smoothstep(16.0, 2.5, dragH);
  if (skimProx > 0.01) {
   vec2 fXZ = normalize(vec2(uDragFwd.x, uDragFwd.z) + vec2(1e-5, 0.0));
   vec2 rXZ = vec2(-fXZ.y, fXZ.x);
   vec2 rel = vP.xz - uDragPos.xz;
   float fwdD = dot(rel, fXZ);
   float side = dot(rel, rXZ);
   float back = 8.2 - fwdD; // Starts slightly ahead of bow downwash so twin V-arms visibly slice past both wingtips!
   if (back > -2.0 && back < 58.0 && abs(side) < 30.0) {
    float spread = 1.65 + max(0.0, back) * 0.42;
    float edgeDist = abs(abs(side) - spread);
    float vArm = smoothstep(2.6, 0.25, edgeDist) * smoothstep(56.0, 3.0, back) * smoothstep(-1.5, 4.5, back);
    // Twin wingtip vortex furrows right beneath left & right wingspan
    float wSpan = 3.6 + max(0.0, back) * 0.14;
    float tipDist = abs(abs(side) - wSpan);
    float tipFurrow = smoothstep(1.65, 0.18, tipDist) * smoothstep(32.0, 1.5, back) * smoothstep(-1.0, 3.5, back);
    float churn = smoothstep(3.8, 0.3, abs(side)) * smoothstep(34.0, 1.5, back) * smoothstep(0.0, 5.5, back);
    float wTex = 0.55 + 0.45 * n2(vP.xz * 0.85 - fXZ * uT * 4.5);
    float wakeVal = max(vArm * 0.88, max(tipFurrow * 0.82, churn * 0.52)) * wTex * skimProx;
    skimFoam = max(skimFoam, wakeVal);
    skimTurq = max(skimTurq, (vArm * 0.65 + tipFurrow * 0.60 + churn * 0.45) * skimProx);
    float sgn = side >= 0.0 ? 1.0 : -1.0;
    skimGrad += rXZ * sgn * (vArm * 0.48 + tipFurrow * 0.36) * skimProx;
   }
  }
  N = normalize(vec3(N.x - skimGrad.x, N.y, N.z - skimGrad.y));
 }

 float nv = max(dot(N, V), 0.02);

 vec2 scrUV = gl_FragCoord.xy / uRes;
 float distort = (0.045 + 0.025 * (1.0 - nv)) / (1.0 + dist * 0.0024);
 vec2 ruv = clamp(scrUV + vec2(N.x, N.z * 0.62) * distort, vec2(0.002), vec2(0.998));
 vec3 reflCol = texture(uRefl, ruv).rgb;

 float fresnel = clamp(0.028 + 0.972 * pow(1.0 - nv, 4.4), 0.03, 0.94);

 // Live dynamic Dragon Knight shadow (directional sun shadow + low-altitude overhead sky-occlusion under-shadow!) + pier contact shadow!
 float dShad = 0.0;
 float pierShad = 1.0;
 if (uFxShadow > 0.5) {
  vec3 refrP = vec3(vP.x + N.x * 0.9, vP.y, vP.z + N.z * 0.9);
  float dSun = dragonShadow(refrP, sun, uDragPos, uDragFwd, uDragRt, uDragAnim);
  // True vertical overhead sky-occlusion wingspan shadow directly beneath low-flying dragon
  float dSky = dragonShadow(refrP, vec3(0.0, 1.0, 0.0), uDragPos, uDragFwd, uDragRt, uDragAnim) * 0.72;
  dShad = max(dSun, dSky);
  if (uWorld == 0) {
   vec2 dPier = abs(vP.xz - vec2(0.0, 83.0)) - vec2(5.4, 43.0);
   pierShad *= mix(0.42, 1.0, smoothstep(0.0, 2.8, length(max(dPier, 0.0))));
   vec2 dBoat = abs(vP.xz - vec2(-11.5, 92.0)) - vec2(1.4, 3.3);
   pierShad *= mix(0.44, 1.0, smoothstep(0.0, 1.8, length(max(dBoat, 0.0))));
  }
 }

 vec3 waterCol;
 if (uWorld == 1) {
  vec3 deep = vec3(0.012, 0.030, 0.072);
  waterCol = mix(deep, reflCol * 1.15, clamp(fresnel * 1.35 + 0.16, 0.0, 0.92));
  float shore = smoothstep(260.0, 20.0, vP.x) * smoothstep(820.0, -340.0, abs(vP.z - 160.0));
  float shim = 0.45 + 0.55 * sin(vP.z * 0.24 + N.x * 16.0);
  waterCol += vec3(1.15, 0.56, 0.20) * shore * shim * 0.24;
  vec3 H = normalize(sun + V);
  float spec = pow(sat(dot(N, H)), 220.0) * 3.8 + pow(sat(dot(N, H)), 26.0) * 0.22;
  waterCol += uSunC * spec * (1.0 - dShad * 0.88);
  waterCol *= (1.0 - dShad * 0.62);
  waterCol = mix(waterCol, vec3(0.55, 0.72, 0.96), clamp(skimFoam * 0.75, 0.0, 0.82));
 } else {
  vec2 refractP = vP.xz + N.xz * min(depth * 0.45, 3.2);
  float sandN = fbm2(refractP * 0.18);
  float rockMask = smoothstep(0.60, 0.78, fbm2(refractP * 0.11 + 6.3));
  vec3 seabed = mix(vec3(0.64, 0.60, 0.44), vec3(0.38, 0.44, 0.38), sandN);
  seabed = mix(seabed, vec3(0.12, 0.17, 0.16), rockMask * 0.85);
  float caust = caustics(refractP, uT) * exp(-depth * 0.13) * sat(sun.y * 2.2) * (1.0 - dShad * 0.92) * pierShad;
  seabed *= (0.42 + 0.55 * sat(sun.y * 1.6)) * uSunC * 0.40 * (1.0 - dShad * 0.78) * pierShad;
  seabed += vec3(0.75, 1.25, 1.15) * caust * 0.56;

  float clarity = max(0.25, uClarity);
  vec3 absorb = exp(-depth * vec3(0.42, 0.13, 0.065) / clarity);
  vec3 shallowTint = vec3(0.04, 0.54, 0.58);
  vec3 deepTint    = (uWorld == 4) ? vec3(0.014, 0.14, 0.20) : vec3(0.010, 0.10, 0.28);
  float sss = pow(sat(dot(V, -sun + N * 0.55)), 4.0) * (0.28 + 0.72 * exp(-depth * 0.08)) * (1.0 - dShad * 0.82);
  vec3 bodyCol = mix(deepTint, shallowTint, exp(-depth * 0.10 / clarity)) * (1.0 - dShad * 0.74) * mix(0.62, 1.0, pierShad);
  bodyCol += vec3(0.04, 0.44, 0.50) * sss * 0.62 + vec3(0.08, 0.56, 0.62) * skimTurq * 0.48;
  vec3 refracted = mix(bodyCol, seabed, absorb);

  waterCol = mix(refracted, reflCol * 0.94 * (1.0 - dShad * 0.58), clamp(fresnel * 0.86 + 0.04, 0.0, 0.90));

  vec3 H = normalize(sun + V);
  float nh = sat(dot(N, H));
  waterCol += uSunC * (pow(nh, 420.0) * 4.5 + pow(nh, 36.0) * 0.20) * (1.0 - dShad * 0.92) * pierShad;

  float foamNoise = fbm2(vP.xz * 0.42 + vec2(uT * 0.35, -uT * 0.24));
  float shoreBand = smoothstep(2.4, 0.08, depth);
  float waveLap = sin(depth * 4.5 - uT * 2.8 + foamNoise * 4.0) * 0.5 + 0.5;
  float foam = sat(shoreBand * (0.55 + 0.55 * foamNoise) * (0.45 + 0.55 * waveLap));
  foam = max(foam, smoothstep(0.62, 0.04, depth) * 0.85);
  foam = max(foam, skimFoam);

  if (uWorld == 0) {
   vec2 rel = vP.xz - uFerryPos.xz;
   float back = -rel.x;
   if (back > -8.0 && back < 130.0) {
    float spread = 4.2 + max(0.0, back) * 0.22;
    float edgeDist = abs(abs(rel.y) - spread);
    float vEdge = smoothstep(4.2, 0.4, edgeDist) * smoothstep(130.0, 6.0, back) * smoothstep(-6.0, 4.0, back);
    float centerChurn = smoothstep(4.5, 0.5, abs(rel.y)) * smoothstep(72.0, 2.0, back) * smoothstep(-4.0, 3.0, back);
    float wTex = 0.55 + 0.45 * n2(vP.xz * 0.65 - vec2(uT * 2.4, 0.0));
    foam = max(foam, (vEdge * 0.85 + centerChurn * 0.74) * wTex);
   }
  }
  if (uWorld == 4) {
   float rapid = smoothstep(0.58, 0.82, fbm2(vP.xz * 0.32 + vec2(0.0, uT * 1.8)));
   foam = max(foam, rapid * 0.42);
  }
  vec3 foamCol = mix(vec3(0.76, 0.88, 0.94), vec3(1.18, 1.16, 1.12), sat(sun.y * 1.8)) * (1.0 - dShad * 0.45) * mix(0.68, 1.0, pierShad);
  waterCol = mix(waterCol, foamCol, clamp(foam, 0.0, 0.94));
 }

 float fog = 1.0 - exp(-dist * uFogD * uHaze * 0.72);
 waterCol = mix(waterCol, uFogC, clamp(fog, 0.0, 0.94));
 o = vec4(waterCol, 1.0);
}`, `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in float aDepth;
uniform mat4 uVP;
out vec3 vP;
out float vDepth;
void main(){
 vP = aP;
 vDepth = aDepth;
 gl_Position = uVP * vec4(aP, 1.0);
}`);

// ======================== 9,000 GPU-INSTANCED SEA-SURFACE BOKEH GLINTS (FULL CIRCULAR TAMABOKE!) ========================
const pBokeh = new Prog('bokeh', `
in vec2 vU;
in vec3 vCol;
in float vAlpha;
in float vSoft;
out vec4 o;
void main(){
 float r = length(vU);
 if (r > 1.0) discard;
 float diamond = exp(-r * r * 14.0) * 1.35 + exp(-(abs(vU.x) * 8.0 + abs(vU.y) * 2.2)) * 0.25 + exp(-(abs(vU.y) * 8.0 + abs(vU.x) * 2.2)) * 0.25;
 float disc = smoothstep(1.0, 0.74, r) * 0.42 + smoothstep(0.58, 0.86, r) * smoothstep(1.0, 0.82, r) * 0.32 + exp(-r * r * 5.0) * 0.48;
 float m = mix(diamond, disc, vSoft) * vAlpha;
 if (m < 0.005) discard;
 o = vec4(vCol * m, 0.0);
}`, `#version 300 es
layout(location=0) in vec4 aInst;
uniform mat4 uVP;
uniform vec3 uEye, uCamRt, uCamUp, uSun, uSunC;
uniform float uT, uBokehStr, uDof, uWaterY;
uniform int uWorld;
out vec2 vU;
out vec3 vCol;
out float vAlpha;
out float vSoft;

void main(){
 const vec2 CORNERS[6] = vec2[6](vec2(-1.,-1.), vec2(1.,-1.), vec2(1.,1.), vec2(-1.,-1.), vec2(1.,1.), vec2(-1.,1.));
 vec2 q = CORNERS[gl_VertexID];
 vU = q;

 vec3 pos = aInst.xyz;
 float seed = aInst.w;
 float r1 = fract(seed * 17.31), r2 = fract(seed * 43.17);

 if (uWorld == 3) {
  pos.x += sin(uT * 0.65 + seed * 62.8) * 6.5;
  pos.y += mod(seed * 38.0 - uT * (1.2 + r1 * 1.4), 34.0);
  pos.z += cos(uT * 0.55 + seed * 41.3) * 6.5;
 } else if (uWorld == 4) {
  pos.y += sin(uT * 0.7 + seed * 31.4) * 2.5;
  pos.z += sin(uT * 0.35 + seed * 19.1) * 5.0;
 } else {
  pos.y = uWaterY + 0.16 + sin(pos.x * 0.22 + pos.z * 0.18 + uT * 1.9 + seed * 6.28) * 0.10;
 }

 vec3 toEye = uEye - pos;
 float dist = length(toEye);
 vec3 V = toEye / max(dist, 0.001);
 vec3 sun = normalize(uSun);

 float twinkle = 0.0;
 vec3 col = uSunC;
 float sz = 0.22;
 float isBigBokeh = step(0.82, r2);
 vSoft = isBigBokeh;

 if (uWorld == 0) {
  vec3 wN = normalize(vec3(
   sin(pos.x * 0.38 + uT * 2.5 + seed * 40.0) * 0.36,
   1.0,
   cos(pos.z * 0.33 - uT * 2.1 + seed * 27.0) * 0.36
  ));
  vec3 H = normalize(sun + V);
  float glint = pow(max(dot(wN, H), 0.0), 18.0);
  float pulse = pow(0.5 + 0.5 * sin(uT * (3.4 + r1 * 4.8) + seed * 91.0), 4.2);
  float sunPath = smoothstep(-0.05, 0.88, dot(-V, vec3(sun.x, -0.05, sun.z)));
  twinkle = (glint * 1.55 + 0.16 * sunPath) * pulse * smoothstep(680.0, 18.0, dist);
  float baseSz = mix(0.16 + dist * 0.0020, 0.34 + dist * 0.0048 * (0.45 + uDof * 1.1), isBigBokeh);
  sz = baseSz * (0.62 + 0.55 * uBokehStr);
  twinkle *= mix(1.05, 0.42, isBigBokeh);
  col = mix(vec3(1.15, 1.65, 1.75), vec3(2.55, 2.25, 1.50), r1 * 0.72 + 0.28);
 } else if (uWorld == 1) {
  float pulse = pow(0.5 + 0.5 * sin(uT * (2.6 + r1 * 3.8) + seed * 73.0), 4.0);
  twinkle = pulse * (0.30 + 0.70 * smoothstep(320.0, 10.0, abs(pos.x - 95.0))) * smoothstep(760.0, 28.0, dist);
  sz = mix(0.22 + dist * 0.0024, 0.44 + dist * 0.0046 * (0.4 + uDof), isBigBokeh) * (0.62 + 0.55 * uBokehStr);
  twinkle *= mix(0.95, 0.40, isBigBokeh);
  col = r1 < 0.62 ? vec3(2.35, 1.38, 0.52) : vec3(1.15, 1.62, 2.35);
 } else if (uWorld == 3) {
  twinkle = pow(0.5 + 0.5 * sin(uT * 2.5 + seed * 50.0), 2.5) * smoothstep(260.0, 16.0, dist) * 0.55;
  sz = (0.14 + r1 * 0.16) * (0.65 + 0.5 * uBokehStr);
  vSoft = 0.65;
  col = r1 < 0.72 ? vec3(2.0, 1.05, 1.38) : vec3(2.1, 1.85, 1.05);
 } else {
  twinkle = pow(0.5 + 0.5 * sin(uT * 1.8 + seed * 44.0), 4.5) * smoothstep(240.0, 20.0, dist) * 0.42;
  sz = (0.14 + r1 * 0.18) * (0.6 + 0.5 * uBokehStr);
  vSoft = 0.7;
  col = vec3(1.75, 1.65, 1.25);
 }

 vAlpha = twinkle * uBokehStr;
 vCol = col;
 if (vAlpha < 0.018) {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  return;
 }
 vec3 wp = pos + V * (sz * 1.35) + (uCamRt * q.x + uCamUp * q.y) * sz;
 gl_Position = uVP * vec4(wp, 1.0);
}`);

// ======================== UPGRADED WORLD ARCHITECTURE & TERRAIN SHADER (WITH CONTACT + DRAGON SHADOWS) ========================
const pWorld = new Prog('world', GLSL_NOISE + `
uniform vec3 uEye, uSun, uSunC, uSky, uHor, uGnd, uFogC, uDragPos, uDragFwd, uDragRt;
uniform vec4 uDragAnim;
uniform float uFogD, uT, uClipY, uIsRefl, uFxKomorebi, uFxWater, uFxShadow, uHaze;
uniform int uWorld;
in vec3 vP, vN, vL;
in vec4 vC;
out vec4 o;

void main(){
 if (uClipY > -900.0 && vP.y < uClipY) discard;
 vec3 N = normalize(vN);
 if ((uIsRefl < 0.5 && !gl_FrontFacing) || (uIsRefl > 0.5 && gl_FrontFacing)) N = -N;
 vec3 V = normalize(uEye - vP);
 float dist = length(uEye - vP);
 vec3 sun = normalize(uSun);
 vec3 alb = pow(clamp(vC.rgb, 0.0, 1.0), vec3(2.2));
 int m = int(vC.a + 0.5);
 vec3 emi = vec3(0.0);
 float specPow = 24.0, specStr = 0.08, wet = 0.0;

 if (m == 0) {
  float g1 = fbm2(vP.xz * 0.038);
  float g2 = n2(vP.xz * 0.24);
  float slope = sat(N.y);
  if (uWorld == 0) {
   vec3 sand = mix(vec3(0.54, 0.48, 0.34), vec3(0.40, 0.37, 0.28), g2);
   vec3 rock = mix(vec3(0.11, 0.12, 0.12), vec3(0.24, 0.22, 0.19), fbm2(vP.xy * 0.18 + vP.z * 0.09));
   float canopy = fbm2(vP.xz * 0.15 + vec2(3.1, 7.4));
   float crown = n2(vP.xz * 0.48);
   vec3 pineDeep = vec3(0.022, 0.092, 0.042);
   vec3 pineMid  = vec3(0.058, 0.205, 0.068);
   vec3 pineSun  = vec3(0.165, 0.345, 0.092);
   vec3 forest = mix(pineDeep, pineMid, smoothstep(0.25, 0.65, canopy));
   forest = mix(forest, pineSun, smoothstep(0.48, 0.86, canopy * 0.6 + crown * 0.5));
   alb = mix(rock, forest, smoothstep(0.46, 0.78, slope));
   alb = mix(sand, alb, smoothstep(0.6, 4.0, vP.y));
   wet = smoothstep(1.8, 0.0, vP.y) * uFxWater;
   alb *= mix(1.0, 0.50, wet);
   specStr = mix(0.04, 0.45, wet); specPow = mix(16.0, 88.0, wet);
  } else if (uWorld == 3) {
   float pink = smoothstep(0.24, 0.68, fbm2(vP.xz * 0.024 + 4.1));
   float fine = n2(vP.xz * 0.68);
   vec3 grass = mix(vec3(0.09, 0.24, 0.07), vec3(0.22, 0.40, 0.11), g1);
   vec3 blossom = mix(vec3(0.78, 0.28, 0.46), vec3(0.98, 0.66, 0.78), fine);
   vec3 rock = vec3(0.16, 0.20, 0.26);
   alb = mix(grass, blossom, pink * (0.50 + 0.48 * fine) * smoothstep(32.0, 6.0, vP.y));
   alb = mix(rock, alb, smoothstep(0.55, 0.82, slope));
  } else if (uWorld == 4) {
   float strata = 0.5 + 0.5 * sin(vP.y * 0.65 + g1 * 5.0);
   vec3 granite = mix(vec3(0.09, 0.11, 0.13), vec3(0.20, 0.19, 0.17), strata * 0.6 + g2 * 0.4);
   vec3 moss = mix(vec3(0.030, 0.115, 0.058), vec3(0.10, 0.24, 0.095), g1);
   alb = mix(granite, moss, smoothstep(0.50, 0.80, slope));
  } else {
   float road = smoothstep(0.84, 0.94, abs(sin(vP.x * 0.09)) * abs(sin(vP.z * 0.09)));
   alb = mix(vec3(0.035, 0.04, 0.055), vec3(0.09, 0.085, 0.08), g1);
   emi += vec3(1.3, 0.72, 0.28) * smoothstep(28.0, 4.0, abs(vP.x - 18.0)) * (0.45 + 0.55 * sin(vP.z * 0.32)) * 0.62;
   emi += vec3(0.52, 0.36, 0.18) * road * 0.38;
  }
 } else if (m == 1) {
  float side = 1.0 - step(0.85, abs(N.y));
  if (side > 0.5) {
   vec2 wuv = vec2(abs(N.x) > 0.5 ? vP.z : vP.x, vP.y);
   vec2 cell = floor(wuv * vec2(0.42, 0.30));
   vec2 f = fract(wuv * vec2(0.42, 0.30));
   float pane = step(0.18, f.x) * step(f.x, 0.82) * step(0.22, f.y) * step(f.y, 0.78);
   float rnd = h12(cell + floor(vL.xz * 0.13));
   float lit = step(0.42, rnd) * pane;
   vec3 wCol = mix(vec3(1.95, 1.15, 0.45), vec3(0.68, 1.18, 1.95), step(0.78, rnd));
   float street = smoothstep(16.0, 2.0, vL.y);
   wCol = mix(wCol, vec3(2.4, 1.35, 0.55), street * 0.72);
   emi += wCol * lit * (0.55 + 0.85 * fract(rnd * 17.3));
   specStr = 0.28; specPow = 48.0;
  } else {
   alb *= 0.55;
  }
 } else if (m == 2) {
  // Weathered Pier Planks & Timber Pergola Rafters + Continuous World-Space Cross-Plank Wetness!
  float grain = fbm2(vec2(vP.x * 2.4, vP.z * 0.48 + vP.y * 1.4));
  float fine = n2(vec2(vP.x * 18.0, vP.z * 2.8 + vP.y * 6.0));
  alb *= (0.72 + 0.40 * grain + 0.16 * (fine - 0.5));
  if (vP.y < 5.2) {
   float splash = smoothstep(0.40, 0.68, fbm2(vP.xz * 0.14 + vec2(4.2, 1.9))) * smoothstep(138.0, 56.0, vP.z);
   float waterLine = smoothstep(2.6, 0.1, vP.y);
   wet = clamp(max(splash * 0.88, waterLine) * uFxWater, 0.0, 1.0);
   alb *= mix(1.0, 0.44, wet);
   specStr = mix(0.08, 0.72, wet);
   specPow = mix(20.0, 128.0, wet);
  } else {
   // Overhead pergola cedar beams: subtle warm wood sheen
   specStr = 0.14; specPow = 32.0;
  }
 } else if (m == 3) {
  // Vermilion Torii, Coastal Ferry, Lighthouse, Glass Wind Chime, Beach Ball, Straw Hat, Katori-buta
  float tex = fbm2(vP.xz * 0.42 + vP.y * 0.42);
  alb *= 0.88 + 0.22 * tex;
  specStr = 0.36; specPow = 58.0;
 } else if (m == 4) {
  float tex = fbm2(vP.xz * 0.28 + vP.y * 0.22);
  alb *= 0.84 + 0.30 * tex;
  specStr = 0.10; specPow = 22.0;
 } else if (m == 5) {
  specStr = 0.32; specPow = 54.0;
 } else if (m == 6) {
  emi += alb * (1.25 + 0.40 * n2(vP.xz * 0.25));
 }

 float nl = dot(N, sun);
 float sunMask = sat(nl);
 float contactAO = 1.0;

 if (uFxKomorebi > 0.5 && (uWorld == 0 || uWorld == 3 || uWorld == 4)) {
  float kMask = 1.0;
  if (uWorld == 0) {
   float zone = smoothstep(42.0, 118.0, vP.z) * smoothstep(210.0, 130.0, vP.z)
              + exp(-dot(vP.xz - vec2(-48.0, -22.0), vP.xz - vec2(-48.0, -22.0)) / (52.0 * 52.0));
   kMask = mix(1.0, 0.22 + 0.78 * komorebi(vP, sun, uT), clamp(zone, 0.0, 0.92));
  } else {
   kMask = 0.46 + 0.54 * komorebi(vP * 0.22, sun, uT * 0.45);
  }
  sunMask *= kMask;
 }

 // Grounded Contact Shadows + Live Sun & Sky-Occlusion Dragon Knight Shadow!
 if (uFxShadow > 0.5) {
  if (uWorld == 0 && N.y > 0.35) {
   contactAO = pierContactAO(vP);
  }
  float dSun = dragonShadow(vP, sun, uDragPos, uDragFwd, uDragRt, uDragAnim);
  float dSky = dragonShadow(vP, vec3(0.0, 1.0, 0.0), uDragPos, uDragFwd, uDragRt, uDragAnim) * 0.65;
  float dShad = max(dSun, dSky);
  sunMask *= (1.0 - dShad * 0.90);
  contactAO *= (1.0 - dShad * 0.48);
 }

 // Warm turquoise sea-bounce under wooden pergola rafters & sunlit coastal props!
 vec3 bounce = (uWorld == 0 && vP.y < 16.0) ? mix(uGnd, vec3(0.24, 0.54, 0.58), 0.58) : uGnd;
 if (uWorld == 0 && vP.y > 11.5 && N.y < -0.2) bounce = vec3(0.46, 0.42, 0.34); // warm golden deck bounce on pergola rafters!
 vec3 amb = mix(mix(bounce, uHor, smoothstep(-0.55, 0.18, N.y)), uSky, smoothstep(0.12, 0.92, N.y));
 vec3 H = normalize(sun + V);
 float spec = pow(sat(dot(N, H)), specPow) * specStr * sunMask;
 vec3 c = alb * (amb * 0.85 * contactAO + uSunC * sunMask * 0.72 * mix(0.55, 1.0, contactAO)) + uSunC * spec + emi;

 float fog = 1.0 - exp(-dist * uFogD * uHaze);
 if (uWorld == 4) {
  float valMist = smoothstep(14.0, -34.0, vP.y) * (0.52 + 0.42 * fbm2(vP.xz * 0.015 + uT * 0.04));
  fog = clamp(fog + valMist * 0.62 * uHaze, 0.0, 0.90);
 }
 vec3 fogCol = uFogC;
 if (uWorld == 0 && uHaze > 0.1) {
  float sunAmt = pow(sat(dot(-V, sun)), 4.0);
  fogCol = mix(uFogC, mix(uFogC, vec3(1.05, 0.92, 0.78), 0.36), sunAmt);
 }
 c = mix(c, fogCol, clamp(fog, 0.0, 0.92));
 o = vec4(c, 1.0);
}`, `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec4 aC;
uniform mat4 uVP, uM;
out vec3 vP, vN, vL;
out vec4 vC;
void main(){
 vec4 w = uM * vec4(aP, 1.0);
 vP = w.xyz;
 vN = mat3(uM) * aN;
 vL = aP;
 vC = aC;
 gl_Position = uVP * w;
}`);

// ======================== GPU-INSTANCED PAINTERLY SWAYING FOLIAGE SHADER ========================
// Uses high-frequency 3D leaf-cluster normal breakup + serrated alpha cutout on tree crowns (vC.a > 0.5)
// so pines & cedars look like lush Makoto Shinkai / Ghibli foliage instead of smooth low-poly domes!
const pFoliage = new Prog('foliage', GLSL_NOISE + `
uniform vec3 uEye, uSun, uSunC, uSky, uHor, uGnd, uFogC;
uniform float uFogD, uT, uClipY, uIsRefl, uHaze;
in vec3 vP, vN, vLP;
in vec4 vC;
out vec4 o;
void main(){
 if (uClipY > -900.0 && vP.y < uClipY) discard;
 vec3 N = normalize(vN);
 if ((uIsRefl < 0.5 && !gl_FrontFacing) || (uIsRefl > 0.5 && gl_FrontFacing)) N = -N;
 vec3 V = normalize(uEye - vP);
 vec3 sun = normalize(uSun);
 float dist = length(uEye - vP);
 vec3 alb = pow(clamp(vC.rgb, 0.0, 1.0), vec3(2.2));

 // Tree canopy foliage (vC.a > 0.5): serrated leaf silhouette cutout + 3D painterly leaf-cluster micro-normals!
 float ao = 1.0;
 if (vC.a > 0.5) {
  float lf1 = n3(vP * 1.45);
  float lf2 = n3(vP * 3.8 + vec3(4.2, 1.7, 8.3));
  float rim = 1.0 - abs(dot(N, V));
  // Erode smooth silhouette edges into natural organic pine-needle / leaf tufts!
  if (rim > 0.58 && (lf1 * 0.6 + lf2 * 0.4) < (rim - 0.52) * 1.25) discard;
  // Perturb normal with high-frequency leaf clusters so sunlit & shadowed needle tufts pop!
  vec3 lGrad = vec3(n3(vP * 2.2 + vec3(0.3,0,0)) - lf1, n3(vP * 2.2 + vec3(0,0.3,0)) - lf1, n3(vP * 2.2 + vec3(0,0,0.3)) - lf1);
  N = normalize(N + lGrad * 1.65);
  alb *= mix(vec3(0.52, 0.64, 0.58), vec3(1.42, 1.32, 0.92), lf1 * 0.65 + lf2 * 0.35);
  ao = smoothstep(-0.3, 0.85, vLP.y * 0.16 + lf1 * 0.45);
 }

 float nl = dot(N, sun);
 float sss = sat(-nl) * 0.48 + pow(sat(dot(V, -sun)), 3.0) * 0.28;
 vec3 amb = mix(mix(uGnd, uHor, smoothstep(-0.4, 0.2, N.y)), uSky, smoothstep(0.1, 0.9, N.y));
 vec3 c = alb * (amb * 0.82 * ao + uSunC * (sat(nl) * 0.78 + sss * 0.42));
 float fog = 1.0 - exp(-dist * uFogD * uHaze);
 c = mix(c, uFogC, clamp(fog, 0.0, 0.92));
 o = vec4(c, 1.0);
}`, `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec4 aC;
layout(location=3) in vec4 iPos;
layout(location=4) in vec4 iRot;
uniform mat4 uVP;
uniform float uT, uWindOn;
out vec3 vP, vN, vLP;
out vec4 vC;
void main(){
 float cy = cos(iRot.x), sy = sin(iRot.x);
 vec3 lp = aP * iPos.w;
 float hFrac = clamp(aP.y * 0.45, 0.0, 1.6);
 float sway = uWindOn > 0.5 ? (sin(uT * 2.1 + iRot.y + iPos.x * 0.09) * 0.24 + sin(uT * 3.7 + iRot.y * 1.7 + iPos.z * 0.11) * 0.09) * hFrac * iPos.w : 0.0;
 float tilt = iRot.z * hFrac * iPos.w;
 vec3 pRot = vec3(lp.x * cy + lp.z * sy, lp.y, -lp.x * sy + lp.z * cy);
 pRot.x += sway + tilt;
 pRot.z += sway * 0.65;
 vec3 wp = iPos.xyz + pRot;
 vP = wp;
 vLP = aP;
 vN = vec3(aN.x * cy + aN.z * sy, aN.y, -aN.x * sy + aN.z * cy);
 float t = iRot.w;
 vC = vec4(aC.rgb * mix(vec3(0.84, 0.88, 0.86), vec3(1.18, 1.10, 0.94), t), aC.a);
 gl_Position = uVP * vec4(wp, 1.0);
}`);

// ======================== HERO DRAGON KNIGHT SHADER (WITH REFLECTION CLIP SUPPORT) ========================
const pDragon = new Prog('dragon', GLSL_NOISE + `
uniform vec3 uEyeO, uSun, uSunC, uSky, uHor, uGnd, uL2, uL2C, uL3, uL3C;
uniform vec4 uPt; uniform vec3 uPtC;
uniform float uT, uBreath, uBoost, uClipY, uIsRefl;
in vec3 vP, vN, vL;
in vec4 vC, vM;
out vec4 o;

vec3 bumpScale(vec3 N, vec3 p, float freq, float str){
 float e = 0.015;
 vec3 q = p * freq;
 vec2 g = vec2(q.x + q.y * 0.5, q.z * 1.15);
 vec2 c1 = abs(fract(g) - 0.5), c2 = abs(fract(g + 0.5) - 0.5);
 float h0 = max(1.0 - max(c1.x * 1.7 + c1.y, c1.y * 2.0), 1.0 - max(c2.x * 1.7 + c2.y, c2.y * 2.0));
 float hx = n3(q + vec3(e,0.0,0.0)) - n3(q - vec3(e,0.0,0.0));
 float hy = n3(q + vec3(0.0,e,0.0)) - n3(q - vec3(0.0,e,0.0));
 float hz = n3(q + vec3(0.0,0.0,e)) - n3(q - vec3(0.0,0.0,e));
 vec3 grad = vec3(hx, hy, hz) * 0.6 + vec3(sin(g.x*6.283), 0.0, cos(g.y*6.283)) * (0.28 * (0.4 + h0));
 return normalize(N - str * (grad - N * dot(grad, N)));
}

void main(){
 if (uClipY > -900.0 && vP.y < uClipY) discard;
 vec3 V = normalize(uEyeO - vP);
 vec3 N = normalize(vN);
 if ((uIsRefl < 0.5 && !gl_FrontFacing) || (uIsRefl > 0.5 && gl_FrontFacing)) N = -N;
 int mat = int(vM.x + 0.5);
 vec2 uv = vM.yz;
 vec3 alb = pow(clamp(vC.rgb, 0.0, 1.0), vec3(2.2));
 float ao = clamp(vC.a, 0.2, 1.0);
 float ro = 0.45, me = 0.0, tr = 0.0, sheen = 0.0, sp = 0.05;
 vec3 emi = vec3(0.0);

 if (mat == 1) {
  N = bumpScale(N, vL, 9.5, 0.24);
  float sc = n3(vL * 14.0);
  vec3 irid = mix(vec3(0.04, 0.17, 0.20), vec3(0.18, 0.08, 0.05), pow(1.0 - sat(dot(N, V)), 2.2));
  alb = mix(alb, alb * 0.65 + irid, 0.55) * (0.82 + 0.36 * sc);
  ro = mix(0.24, 0.42, sc); me = 0.28; sp = 0.06;
  float throat = smoothstep(-0.3, -1.65, vL.z) * smoothstep(0.45, -0.15, vL.y);
  emi += vec3(3.8, 1.15, 0.18) * throat * uBreath * (0.55 + 0.45 * n3(vL * 12.0 + vec3(0.0, 0.0, uT * 8.0)));
 } else if (mat == 2) {
  float rib = 0.5 + 0.5 * sin(vL.z * 26.0);
  alb *= 0.85 + 0.28 * rib; ro = 0.36; me = 0.35;
  emi += vec3(4.5, 1.5, 0.22) * smoothstep(-0.35, -1.65, vL.z) * uBreath * (0.4 + 0.6 * rib);
 } else if (mat == 3) {
  ro = 0.24; me = 0.22; sp = 0.08;
 } else if (mat == 4) {
  float vein = pow(1.0 - abs(sin(uv.x * 18.0 + n3(vL * 4.5) * 2.5)), 6.0);
  float thick = smoothstep(0.0, 0.18, uv.x) * smoothstep(1.0, 0.82, uv.x) * smoothstep(0.0, 0.15, uv.y);
  alb = mix(alb * 0.52, alb * vec3(1.28, 0.92, 0.72), thick * (0.7 + 0.3 * n3(vL * 11.0)));
  alb = mix(alb, alb * 0.55, vein * 0.45);
  N = bumpScale(N, vL, 5.0, 0.09);
  ro = mix(0.55, 0.38, thick);
  tr = mix(0.24, 0.96, thick) * (1.0 - 0.35 * vein);
  sheen = 0.25;
 } else if (mat == 5) {
  float scr = n3(vL * 38.0); ro = 0.18 + 0.12 * scr; me = 0.90; sp = 0.08; alb *= 0.92 + 0.16 * scr;
 } else if (mat == 6) {
  ro = 0.19; me = 0.94; sp = 0.09;
 } else if (mat == 7) {
  emi = alb * (3.8 + 2.4 * max(uBreath, uBoost)); ro = 0.15;
 } else if (mat == 8) {
  emi = vec3(5.5, 1.9, 0.35) * (0.25 + 1.8 * uBreath); ro = 0.5;
 } else if (mat == 9) {
  float border = clamp(smoothstep(0.86, 0.91, uv.y) * smoothstep(0.98, 0.94, uv.y) + smoothstep(0.92, 0.965, abs(uv.x * 2.0 - 1.0)), 0.0, 1.0);
  vec3 gold = pow(vec3(0.95, 0.74, 0.24), vec3(2.2));
  alb = mix(alb * (0.80 + 0.24 * n3(vL * 45.0)), gold, border);
  ro = mix(0.82, 0.22, border); me = mix(0.0, 0.92, border); sheen = mix(0.28, 0.08, border); tr = mix(0.18, 0.0, border);
 } else if (mat == 10) {
  alb *= 0.84 + 0.32 * n3(vL * 24.0); ro = 0.62; sheen = 0.15;
 }

 vec3 E = mix(mix(uGnd, uHor, smoothstep(-0.5, 0.2, N.y)), uSky, smoothstep(0.1, 0.9, N.y));
 vec3 Bk = mix(mix(uGnd, uHor, smoothstep(-0.5, 0.2, -N.y)), uSky, smoothstep(0.1, 0.9, -N.y));
 float nv = clamp(dot(N, V), 0.03, 1.0);
 vec3 F0 = mix(vec3(sp), alb, me), df = alb * (1.0 - me);
 vec3 c = df * E * ao + df * Bk * tr * 0.80 + emi;

 vec3 Ls[3] = vec3[3](uSun, uL2, uL3);
 vec3 Lc[3] = vec3[3](uSunC, uL2C, uL3C);
 float a = max(ro * ro, 0.025);
 for (int i = 0; i < 3; i++){
  vec3 L = normalize(Ls[i] + vec3(1e-6));
  float nl = dot(N, L), d = sat(nl), bk = sat(-nl);
  vec3 H = normalize(L + V);
  float nh = sat(dot(N, H)), vh = sat(dot(V, H));
  vec3 sssTint = (mat == 4) ? vec3(1.60, 0.52, 0.16) : vec3(1.1, 0.32, 0.18);
  vec3 sss = df * sssTint * tr * (bk * (0.68 + 0.88 * pow(sat(dot(-L, V)), 3.0)) + 0.24 * pow(1.0 - nv, 2.0));
  c += Lc[i] * 0.32 * (df * d + sss);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - vh, 5.0);
  float k = (ro + 1.0) * (ro + 1.0) * 0.125;
  float g = 1.0 / ((nv * (1.0 - k) + k) * (max(d, 0.001) * (1.0 - k) + k));
  c += Lc[i] * F * ggx(nh, a) * g * d * 0.26 * mix(1.0, ao, 0.4);
  c += Lc[i] * alb * sheen * pow(1.0 - nv, 3.0) * sat(nl * 0.7 + 0.3) * 0.28;
 }
 vec3 R = reflect(-V, N);
 vec3 env = mix(mix(uGnd, uHor, smoothstep(-0.4, 0.15, R.y)), uSky, smoothstep(0.1, 0.85, R.y)) + uSunC * pow(sat(dot(R, uSun)), 16.0) * 0.35;
 vec3 fres = F0 + (max(vec3(1.0 - ro), F0) - F0) * pow(1.0 - nv, 5.0);
 c += env * fres * mix(ao, 1.0, 0.25) * mix(1.0, 1.8, me);
 vec3 rimCol = mix(uHor + uSky * 0.5, uSunC * 0.35 + uL2C * 0.65, 0.5);
 c += rimCol * pow(1.0 - nv, 3.0) * (0.34 + 0.35 * sheen + 0.28 * tr);

 if (uPt.w > 0.0) {
  vec3 d = uPt.xyz - vP; float q = dot(d, d); d /= sqrt(q) + 1e-4;
  float nl = dot(N, d); vec3 H = normalize(d + V);
  c += uPtC / (q + uPt.w) * (df * (sat(nl * 0.75 + 0.25) + tr * sat(-nl) * 0.9) * 0.35 + ggx(sat(dot(N, H)), max(a, 0.05)) * sat(nl) * 0.03 * (1.0 + 18.0 * me));
 }
 o = vec4(clamp(c, 0.0, 40.0), 1.0);
}`, `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec4 aC;
layout(location=3) in vec4 aM;
uniform mat4 uVP, uM;
out vec3 vP, vN, vL;
out vec4 vC, vM;
void main(){
 vec4 w = uM * vec4(aP, 1.0);
 vP = w.xyz; vN = normalize(mat3(uM) * aN); vL = aP; vC = aC; vM = aM;
 gl_Position = uVP * w;
}`);

// Additive world-space VFX (wingtip trails, Dragon Fire Breath, Sky Rings, Train Steam)
const pFX = new Prog('fx', GLSL_NOISE + `
in vec4 vC; in vec2 vU; uniform float uT; out vec4 o;
void main(){
 float alpha = abs(vC.a), m = 1.0;
 if (vC.a < 0.0) {
  float r = length(vU);
  float n = n3(vec3(vU * 2.6, uT * 4.5 + alpha * 6.0));
  float core = exp(-r * r * 4.2);
  float wisp = smoothstep(1.0, 0.14, r + (n - 0.5) * 0.42);
  m = (core * 1.45 + wisp * 0.75) * alpha;
 } else {
  float edge = sin(clamp(vU.y, 0.0, 1.0) * 3.14159);
  m = edge * edge * alpha;
 }
 if (m < 0.002) discard;
 o = vec4(vC.rgb * m, m);
}`, `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec4 aC;
layout(location=2) in vec2 aU;
uniform mat4 uVP;
out vec4 vC; out vec2 vU;
void main(){ vC = aC; vU = aU; gl_Position = uVP * vec4(aP, 1.0); }`);
