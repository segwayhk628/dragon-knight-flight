// ---------- Dragon Knight & Sky Drake procedural WebGL2 renderer ----------
// Implements the exact Magic-Girl rider hook (initRider / riderUpdate / riderDepth / drawRider)
// so the Dragon Knight automatically inherits lighting, IBL reflections, cast shadows, bloom & motion blur in every scene.
let DRAGON_MODE = true;

const VS_DRAGON = `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec3 aQ;
layout(location=3) in vec4 aC;   // rgb = base color (sRGB), a = AO / curvature
layout(location=4) in vec4 aM;   // x = matId, y = u, z = v, w = extra
uniform mat4 uM, uPM, uVPo, uPVPo;
out vec3 vP, vN, vL;
out vec4 vC, vM, vS, vV;
void main(){
 vec4 w = uM * vec4(aP, 1.);
 vP = w.xyz;
 vN = normalize(mat3(uM) * aN);
 vL = aP;
 vC = aC;
 vM = aM;
 vS = uVPo * w;
 vV = uPVPo * (uPM * vec4(aQ, 1.));
 gl_Position = vS;
}`;

const VS_DRAGON_DEP = `#version 300 es
layout(location=0) in vec3 aP;
uniform mat4 uMVP;
void main(){ gl_Position = uMVP * vec4(aP, 1.); }`;

const FS_DRAGON = G_NOISE + G_PANO + G_LIGHT + `
uniform vec3 uEyeO;
uniform float uVelK, uMaxC, uT, uBreath, uBoost;
uniform vec4 uPt[3];
uniform vec3 uPtC[3];
in vec3 vP, vN, vL;
in vec4 vC, vM, vS, vV;
layout(location=0) out vec4 oC;
layout(location=1) out vec4 oV;

vec3 bumpScale(vec3 N, vec3 p, float freq, float str){
 float e = 0.015;
 vec3 q = p * freq;
 // overlapping diamond reptilian scales
 vec2 g = vec2(q.x + q.y * 0.5, q.z * 1.15);
 vec2 c1 = abs(fract(g) - 0.5);
 vec2 c2 = abs(fract(g + 0.5) - 0.5);
 float s1 = 1.0 - max(c1.x * 1.7 + c1.y, c1.y * 2.0);
 float s2 = 1.0 - max(c2.x * 1.7 + c2.y, c2.y * 2.0);
 float h0 = max(s1, s2);
 float hx = n3(q + vec3(e,0.0,0.0)) - n3(q - vec3(e,0.0,0.0));
 float hy = n3(q + vec3(0.0,e,0.0)) - n3(q - vec3(0.0,e,0.0));
 float hz = n3(q + vec3(0.0,0.0,e)) - n3(q - vec3(0.0,0.0,e));
 vec3 grad = vec3(hx, hy, hz) * 0.6 + vec3(sin(g.x*6.283), 0., cos(g.y*6.283)) * (0.28 * (0.4 + h0));
 return normalize(N - str * (grad - N * dot(grad, N)));
}

void main(){
 vec3 V = normalize(uEyeO - vP);
 vec3 N = normalize(vN);
 if (!gl_FrontFacing) N = -N;
 int mat = int(vM.x + 0.5);
 vec2 uv = vM.yz;
 vec3 alb = pow(clamp(vC.rgb, 0.0, 1.0), vec3(2.2));
 float ao = clamp(vC.a, 0.15, 1.0);
 float ro = 0.45, me = 0.0, tr = 0.0, sheen = 0.0, sp = 0.04;
 vec3 emi = vec3(0.0);

 if (mat == 1){
  // Dragon dorsal & flank scales: iridescent obsidian-emerald with bronze shimmer
  N = bumpScale(N, vL, 9.5, 0.24);
  float sc = n3(vL * 14.0);
  vec3 irid = mix(vec3(0.04, 0.16, 0.18), vec3(0.18, 0.08, 0.05), pow(1.0 - sat(dot(N, V)), 2.2));
  alb = mix(alb, alb * 0.65 + irid, 0.55) * (0.82 + 0.36 * sc);
  ro = mix(0.24, 0.42, sc);
  me = 0.28;
  sp = 0.06;
  // subtle throat ember glow when breathing fire
  float throat = smoothstep(-0.3, -1.65, vL.z) * smoothstep(0.45, -0.15, vL.y);
  emi += vec3(3.8, 1.15, 0.18) * throat * uBreath * (0.55 + 0.45 * n3(vL * 12.0 + vec3(0., 0., uT * 8.0)));
 } else if (mat == 2){
  // Ventral belly plates: warm burnished bronze-gold scales
  float rib = 0.5 + 0.5 * sin(vL.z * 26.0);
  N = normalize(N + vec3(0., -0.14 * cos(vL.z * 26.0), 0.16 * sin(vL.z * 26.0)));
  alb *= 0.85 + 0.28 * rib;
  ro = 0.36;
  me = 0.35;
  float throat = smoothstep(-0.35, -1.65, vL.z);
  emi += vec3(4.5, 1.5, 0.22) * throat * uBreath * (0.4 + 0.6 * rib);
 } else if (mat == 3){
  // Horns, claws, dorsal ridge spines: dark polished obsidian with bone-gold root
  float rid = 0.5 + 0.5 * sin(uv.y * 28.0);
  ro = 0.22 + 0.12 * rid;
  me = 0.20;
  sp = 0.08;
 } else if (mat == 4){
  // Wing membrane (patagium): veined crimson-amber leather with rich backlit SSS!
  float vein = pow(1.0 - abs(sin(uv.x * 18.0 + n3(vL * 4.5) * 2.5)), 6.0);
  float thick = smoothstep(0.0, 0.18, uv.x) * smoothstep(1.0, 0.82, uv.x) * smoothstep(0.0, 0.15, uv.y);
  float grain = n3(vL * 11.0);
  alb = mix(alb * 0.52, alb * vec3(1.28, 0.92, 0.72), thick * (0.7 + 0.3 * grain));
  alb = mix(alb, alb * 0.55, vein * 0.45);
  N = bumpScale(N, vL, 5.0, 0.09);
  ro = mix(0.55, 0.38, thick);
  tr = mix(0.22, 0.95, thick) * (1.0 - 0.35 * vein);
  sheen = 0.25;
 } else if (mat == 5){
  // Knight brushed silver-titanium armor
  float scr = n3(vL * 38.0);
  ro = 0.18 + 0.12 * scr;
  me = 0.90;
  sp = 0.08;
  alb *= 0.92 + 0.16 * scr;
 } else if (mat == 6){
  // Knight royal gold filigree & lance trim
  ro = 0.19;
  me = 0.94;
  sp = 0.09;
 } else if (mat == 7){
  // Glowing dragon eyes & knight visor / runic lance tip
  emi = alb * (3.6 + 2.4 * max(uBreath, uBoost));
  ro = 0.15;
 } else if (mat == 8){
  // Molten dragon maw / fire core inside jaw
  emi = vec3(5.5, 1.9, 0.35) * (0.25 + 1.8 * uBreath);
  ro = 0.5;
 } else if (mat == 9){
  // Knight flowing deep royal crimson velvet cape with royal gold hem trim
  float border = smoothstep(0.86, 0.91, uv.y) * smoothstep(0.98, 0.94, uv.y)
               + smoothstep(0.92, 0.965, abs(uv.x * 2.0 - 1.0));
  border = clamp(border, 0.0, 1.0);
  float weave = n3(vL * 45.0);
  vec3 gold = pow(vec3(0.95, 0.74, 0.24), vec3(2.2));
  alb = mix(alb * (0.78 + 0.28 * weave), gold, border);
  ro = mix(0.82, 0.22, border);
  me = mix(0.0, 0.92, border);
  sheen = mix(0.28, 0.08, border);
  tr = mix(0.18, 0.0, border);
 } else if (mat == 10){
  // Dark saddle leather
  float gr = n3(vL * 24.0);
  alb *= 0.84 + 0.32 * gr;
  ro = 0.58 + 0.16 * gr;
  sheen = 0.15;
 }

 // Lighting (matches Magic-Girl G_RLIT energy & HDR range)
 vec3 E = ambient(N) * (0.72 + 0.55 * uEnvI);
 vec3 Bk = ambient(-N) * (0.65 + 0.45 * uEnvI);
 float sh = shadowAt(vP + N * 0.015, N);
 float nv = clamp(dot(N, V), 0.03, 1.0);
 vec3 F0 = mix(vec3(sp), alb, me);
 vec3 df = alb * (1.0 - me);
 vec3 c = df * E * ao + df * Bk * tr * 0.75 + emi;

 vec3 Ls[3] = vec3[3](uSun, uL2, uL3);
 vec3 Lc[3] = vec3[3](uSunC * sh, uL2C, uL3C);
 float a = max(ro * ro, 0.025);
 for (int i = 0; i < 3; i++){
  vec3 L = normalize(Ls[i] + vec3(1e-6));
  float nl = dot(N, L), d = sat(nl), bk = sat(-nl);
  vec3 H = normalize(L + V);
  float nh = sat(dot(N, H)), vh = sat(dot(V, H));
  // Backlit subsurface scattering (especially dramatic on crimson dragon wings!)
  vec3 sssTint = (mat == 4) ? vec3(1.55, 0.52, 0.16) : vec3(1.1, 0.32, 0.18);
  vec3 sss = df * sssTint * tr * (bk * (0.65 + 0.85 * pow(sat(dot(-L, V)), 3.0)) + 0.22 * pow(1.0 - nv, 2.0));
  c += Lc[i] * 0.318 * (df * d + sss);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - vh, 5.0);
  float k = (ro + 1.0) * (ro + 1.0) * 0.125;
  float g = 1.0 / ((nv * (1.0 - k) + k) * (max(d, 0.001) * (1.0 - k) + k));
  c += Lc[i] * F * ggx(nh, a) * g * d * 0.25 * mix(1.0, ao, 0.45);
  c += Lc[i] * alb * sheen * pow(1.0 - nv, 3.0) * sat(nl * 0.7 + 0.3) * 0.28;
 }

 // Panorama environment reflection (NaN-safe fallback for scenes with partial pano mips)
 vec3 R = reflect(-V, N);
 vec3 env = pano(R, 1.5 + ro * 4.5) * max(uEnvI, 0.38);
 if (!(dot(env, env) < 1e10)) env = ambient(R) * max(uEnvI, 0.45);
 vec3 fres = F0 + (max(vec3(1.0 - ro), F0) - F0) * pow(1.0 - nv, 5.0);
 c += env * fres * mix(ao, 1.0, 0.25) * mix(1.0, 1.75, me);
 // Crisp silhouette rim light so dragon stays dramatic against dark night skies
 vec3 rimCol = mix(uHor + uSky * 0.5, uSunC * 0.35 + uL2C * 0.6, 0.5);
 c += rimCol * pow(1.0 - nv, 3.2) * (0.32 + 0.35 * sheen + 0.25 * tr);

 // Dynamic point lights (e.g. dragon breath fire light!)
 for (int i = 0; i < 3; i++){
  if (uPt[i].w > 0.0){
   vec3 d = uPt[i].xyz - vP;
   float q = dot(d, d), l = sqrt(q) + 1e-4;
   d /= l;
   vec3 H = normalize(d + V);
   float nl = dot(N, d);
   float att = 1.0 / (q + uPt[i].w);
   c += uPtC[i] * att * (df * (sat(nl * 0.75 + 0.25) + tr * sat(-nl) * 0.9) * 0.318 + ggx(sat(dot(N, H)), max(a, 0.05)) * sat(nl) * 0.025 * (1.0 + 18.0 * me));
  }
 }

 vec2 vel = (vS.xy / vS.w - vV.xy / vV.w) * 0.5 * uVelK;
 oC = vec4(clamp(c, 0.0, uMaxC), 1.0);
 oV = vec4(vel, length(uEyeO - vP), 0.0);
}`;

// Additive world-space VFX shader for wingtip wind ribbons, dragon fire breath & sky rings
const VS_DFX = `#version 300 es
layout(location=0) in vec3 aP;
layout(location=1) in vec4 aC;
layout(location=2) in vec2 aU;
uniform mat4 uVP;
out vec4 vC;
out vec2 vU;
void main(){
 vC = aC;
 vU = aU;
 gl_Position = uVP * vec4(aP, 1.0);
}`;

const FS_DFX = G_NOISE + `
in vec4 vC;
in vec2 vU;
uniform float uT;
layout(location=0) out vec4 oC;
layout(location=1) out vec4 oV;
void main(){
 // vU.y < 0 signals radial fire/glow billboard; vU.y >= 0 signals ribbon/ring strip
 float m = 1.0;
 if (vU.y < -0.5){
  vec2 q = vU.x >= 0.0 ? vec2(vU.x, vU.y + 2.0) : vec2(0.0);
  // decoded via vU packed? Actually we pass [-1..1] in vU for fire when aC.a < 0
 }
 float alpha = abs(vC.a);
 if (vC.a < 0.0){
  // Fireball / ember sprite: vU in [-1, 1]
  float r = length(vU);
  float n = n3(vec3(vU * 2.8, uT * 5.0 + alpha * 7.0));
  float core = exp(-r * r * 4.5);
  float wisp = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.42);
  m = (core * 1.4 + wisp * 0.75) * alpha;
 } else {
  // Smooth ribbon or sky ring: vU.y in [0,1] across width, vU.x along length
  float edge = sin(clamp(vU.y, 0.0, 1.0) * 3.14159);
  m = edge * edge * alpha;
 }
 if (m < 0.002) discard;
 // Premultiplied additive HDR glow (alpha = 0 preserves opaque scene alpha behind it!)
 oC = vec4(vC.rgb * m, 0.0);
 oV = vec4(0.0);
}`;

const DRAGON = (() => {
 // Dynamic geometry builder: collects triangles into interleaved Float32Array (17 floats/vert: P3 N3 Q3 C4 M4)
 const STRIDE = 17;
 class DynGeom {
  constructor(maxV = 14000, maxI = 38000) {
   this.maxV = maxV; this.maxI = maxI;
   this.v = new Float32Array(maxV * STRIDE);
   this.ix = new Uint32Array(maxI);
   this.prev = new Float32Array(maxV * 3);
   this.hasPrev = false;
   this.nv = 0; this.ni = 0;
   this.vb = null; this.eb = null; this.vao = null; this.dvao = null;
  }
  initGL() {
   this.vb = gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
   gl.bufferData(gl.ARRAY_BUFFER, this.v.byteLength, gl.DYNAMIC_DRAW);
   this.eb = gl.createBuffer();
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.eb);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.ix.byteLength, gl.DYNAMIC_DRAW);

   this.vao = gl.createVertexArray();
   gl.bindVertexArray(this.vao);
   gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.eb);
   const attr = [[0,3,0],[1,3,3],[2,3,6],[3,4,9],[4,4,13]];
   for (const [loc, cnt, off] of attr) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, cnt, gl.FLOAT, false, STRIDE * 4, off * 4);
   }
   gl.bindVertexArray(null);

   this.dvao = gl.createVertexArray();
   gl.bindVertexArray(this.dvao);
   gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.eb);
   gl.enableVertexAttribArray(0);
   gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE * 4, 0);
   gl.bindVertexArray(null);
  }
  begin() { this.nv = 0; this.ni = 0; }
  vert(p, n, col, ao, mat, u = 0, v = 0, ex = 0) {
   const i = this.nv++;
   const o = i * STRIDE, D = this.v;
   D[o] = p[0]; D[o+1] = p[1]; D[o+2] = p[2];
   D[o+3] = n[0]; D[o+4] = n[1]; D[o+5] = n[2];
   // Previous local position Q (filled from prev buffer if vertex counts match)
   if (this.hasPrev) {
    D[o+6] = this.prev[i*3]; D[o+7] = this.prev[i*3+1]; D[o+8] = this.prev[i*3+2];
   } else {
    D[o+6] = p[0]; D[o+7] = p[1]; D[o+8] = p[2];
   }
   D[o+9] = col[0]; D[o+10] = col[1]; D[o+11] = col[2]; D[o+12] = ao;
   D[o+13] = mat; D[o+14] = u; D[o+15] = v; D[o+16] = ex;
   return i;
  }
  tri(a, b, c) {
   const o = this.ni;
   this.ix[o] = a; this.ix[o+1] = b; this.ix[o+2] = c;
   this.ni += 3;
  }
  quad(a, b, c, d) {
   this.tri(a, b, c);
   this.tri(a, c, d);
  }
  // Recompute smooth vertex normals over a vertex/index range [v0..nv) and [i0..ni)
  smoothNormals(v0, i0) {
   const D = this.v, I = this.ix;
   for (let i = v0; i < this.nv; i++) { const o = i * STRIDE; D[o+3] = D[o+4] = D[o+5] = 0; }
   for (let t = i0; t < this.ni; t += 3) {
    const a = I[t] * STRIDE, b = I[t+1] * STRIDE, c = I[t+2] * STRIDE;
    const ux = D[b] - D[a], uy = D[b+1] - D[a+1], uz = D[b+2] - D[a+2];
    const vx = D[c] - D[a], vy = D[c+1] - D[a+1], vz = D[c+2] - D[a+2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    D[a+3] += nx; D[a+4] += ny; D[a+5] += nz;
    D[b+3] += nx; D[b+4] += ny; D[b+5] += nz;
    D[c+3] += nx; D[c+4] += ny; D[c+5] += nz;
   }
   for (let i = v0; i < this.nv; i++) {
    const o = i * STRIDE;
    const l = 1 / (Math.hypot(D[o+3], D[o+4], D[o+5]) + 1e-8);
    D[o+3] *= l; D[o+4] *= l; D[o+5] *= l;
   }
  }
  upload() {
   // Store current positions into prev buffer for next frame's motion blur
   for (let i = 0; i < this.nv; i++) {
    const o = i * STRIDE;
    this.prev[i*3] = this.v[o];
    this.prev[i*3+1] = this.v[o+1];
    this.prev[i*3+2] = this.v[o+2];
   }
   this.hasPrev = true;
   gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
   gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.v.subarray(0, this.nv * STRIDE));
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.eb);
   gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, this.ix.subarray(0, this.ni));
  }
 }

 // Helpers to build lofted tubes, ellipsoids, fins, boxes into DynGeom
 function addLoft(G, rings, nSeg, colFn, matFn, capStart = true, capEnd = true) {
  const v0 = G.nv, i0 = G.ni;
  const nr = rings.length;
  for (let r = 0; r < nr; r++) {
   const R = rings[r];
   const fwd = R.fwd, up = R.up;
   const rt = V.norm(V.cross(fwd, up));
   const up2 = V.cross(rt, fwd);
   const vCoord = r / max(1, nr - 1);
   for (let j = 0; j < nSeg; j++) {
    const ang = j / nSeg * TAU;
    const ca = cos(ang), sa = sin(ang);
    // Optional dorsal ridge keel & belly flattening for dragon anatomy
    let rx = R.rx, ry = R.ry;
    let x = ca * rx, y = sa * ry;
    if (R.keel && sa > 0) x *= 1 - R.keel * sa * sa;
    if (R.flat && sa < 0) y *= 1 - R.flat * (-sa);
    const p = [
     R.c[0] + rt[0] * x + up2[0] * y,
     R.c[1] + rt[1] * x + up2[1] * y,
     R.c[2] + rt[2] * x + up2[2] * y
    ];
    const n = V.norm([rt[0] * ca / max(rx, 0.01) + up2[0] * sa / max(ry, 0.01),
                      rt[1] * ca / max(rx, 0.01) + up2[1] * sa / max(ry, 0.01),
                      rt[2] * ca / max(rx, 0.01) + up2[2] * sa / max(ry, 0.01)]);
    const col = colFn(vCoord, ang, sa);
    const mat = matFn(vCoord, ang, sa);
    const ao = 0.62 + 0.38 * clamp(sa * 0.5 + 0.65, 0, 1);
    G.vert(p, n, col, ao, mat, j / nSeg, vCoord);
   }
  }
  for (let r = 0; r < nr - 1; r++) {
   const a0 = v0 + r * nSeg, b0 = a0 + nSeg;
   for (let j = 0; j < nSeg; j++) {
    const jn = (j + 1) % nSeg;
    G.quad(a0 + j, b0 + j, b0 + jn, a0 + jn);
   }
  }
  if (capStart) {
   const R = rings[0], ci = G.vert(R.c, V.mul(R.fwd, -1), colFn(0, 0, 0), 0.7, matFn(0, 0, 0), 0.5, 0);
   for (let j = 0; j < nSeg; j++) G.tri(ci, v0 + (j + 1) % nSeg, v0 + j);
  }
  if (capEnd) {
   const R = rings[nr - 1], b0 = v0 + (nr - 1) * nSeg, ci = G.vert(R.c, R.fwd, colFn(1, 0, 0), 0.7, matFn(1, 0, 0), 0.5, 1);
   for (let j = 0; j < nSeg; j++) G.tri(ci, b0 + j, b0 + (j + 1) % nSeg);
  }
  G.smoothNormals(v0, i0);
 }

 // Swept bone / limb tube between a list of [point, radius]
 function addTube(G, pts, nSeg, col, mat, ao = 0.85) {
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
   const p = pts[i][0], rad = pts[i][1];
   const a = pts[max(0, i - 1)][0], b = pts[min(pts.length - 1, i + 1)][0];
   const fwd = V.norm(V.sub(b, a));
   const ref = abs(fwd[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
   const up = V.norm(V.cross(V.cross(fwd, ref), fwd));
   rings.push({ c: p, fwd, up, rx: rad, ry: rad });
  }
  addLoft(G, rings, nSeg, () => col, () => mat, true, true);
 }

 // Sculpted spike / fin blade at center c, base axis fwd, pointing along dir
 function addBlade(G, base, dir, side, w, h, col, mat) {
  const tip = V.mad(base, dir, h);
  const f = V.norm(V.cross(side, dir));
  const p0 = V.mad(base, f, -w * 0.65);
  const p1 = V.mad(base, f, w * 0.55);
  const p2 = V.mad(base, side, w * 0.16);
  const p3 = V.mad(base, side, -w * 0.16);
  const v0 = G.nv, i0 = G.ni;
  const a = G.vert(p0, f, col, 0.72, mat, 0, 0);
  const b = G.vert(p1, f, col, 0.78, mat, 0.5, 0);
  const c = G.vert(p2, side, col, 0.9, mat, 0.25, 0.2);
  const d = G.vert(p3, V.mul(side, -1), col, 0.9, mat, 0.75, 0.2);
  const t = G.vert(tip, dir, col, 1.0, mat, 0.5, 1.0);
  G.tri(a, c, t); G.tri(c, b, t); G.tri(b, d, t); G.tri(d, a, t);
  G.smoothNormals(v0, i0);
 }

 // Transformed ellipsoid / armor plate piece
 function addSphere(G, m, c, r, nU, nV, col, mat, aoBase = 0.85) {
  const v0 = G.nv, i0 = G.ni;
  for (let j = 0; j <= nV; j++) {
   const tv = j / nV, phi = tv * PI, sp = sin(phi), cp = cos(phi);
   for (let i = 0; i <= nU; i++) {
    const tu = i / nU, th = tu * TAU;
    const lx = cos(th) * sp * r[0] + c[0];
    const ly = cp * r[1] + c[1];
    const lz = sin(th) * sp * r[2] + c[2];
    const p = M.pt(m, [lx, ly, lz]);
    const n = V.norm(M.dir(m, [cos(th) * sp / r[0], cp / r[1], sin(th) * sp / r[2]]));
    G.vert(p, n, col, aoBase * (0.72 + 0.28 * (cp * 0.5 + 0.5)), mat, tu, tv);
   }
  }
  const stride = nU + 1;
  for (let j = 0; j < nV; j++) {
   for (let i = 0; i < nU; i++) {
    const a = v0 + j * stride + i, b = a + stride;
    G.quad(a, b, b + 1, a + 1);
   }
  }
 }

 // Real-time Verlet cloth cape pinned to the Knight's shoulders (in dragon local space)
 class CapeSim {
  constructor(nx = 10, ny = 14) {
   this.nx = nx; this.ny = ny;
   this.n = nx * ny;
   this.P = new Float32Array(this.n * 3);
   this.O = new Float32Array(this.n * 3);
   this.N = new Float32Array(this.n * 3);
   this.restX = 0.42 / (nx - 1);
   this.restY = 1.48 / (ny - 1);
   this.ready = false;
  }
  reset(shL, shR, backDir) {
   for (let j = 0; j < this.ny; j++) {
    const v = j / (this.ny - 1);
    const flare = 1.0 + 0.72 * v;
    for (let i = 0; i < this.nx; i++) {
     const u = i / (this.nx - 1);
     const mid = V.mix(shL, shR, 0.5);
     const span = V.sub(shR, shL);
     const p = [
      mid[0] + span[0] * (u - 0.5) * flare + backDir[0] * v * 1.18,
      mid[1] + span[1] * (u - 0.5) * flare + backDir[1] * v * 1.18 - 0.08 * v,
      mid[2] + span[2] * (u - 0.5) * flare + backDir[2] * v * 1.18
     ];
     const k = (j * this.nx + i) * 3;
     this.P[k] = this.O[k] = p[0];
     this.P[k+1] = this.O[k+1] = p[1];
     this.P[k+2] = this.O[k+2] = p[2];
    }
   }
   this.ready = true;
  }
  step(shL, shR, state, t) {
   const { nx, ny, P, O } = this;
   if (!this.ready) this.reset(shL, shR, [0, 0.08, 1]);
   const spd = clamp(state.speed || 1, 0.4, 2.5);
   const bank = state.bank || 0;
   const pitch = state.pitch || 0;
   const dt = 0.016;
   // Pin top row to shoulders
   for (let i = 0; i < nx; i++) {
    const u = i / (nx - 1);
    const k = i * 3;
    const p = V.mix(shL, shR, u);
    // Slight collar arch
    p[1] += sin(u * PI) * 0.035;
    P[k] = O[k] = p[0]; P[k+1] = O[k+1] = p[1]; P[k+2] = O[k+2] = p[2];
   }
   // Verlet integration with strong aerodynamic wind stream (+z) + flutter ripples
   for (let j = 1; j < ny; j++) {
    const v = j / (ny - 1);
    for (let i = 0; i < nx; i++) {
     const u = i / (nx - 1);
     const k = (j * nx + i) * 3;
     const x = P[k], y = P[k+1], z = P[k+2];
     const vx = (x - O[k]) * 0.86, vy = (y - O[k+1]) * 0.86, vz = (z - O[k+2]) * 0.86;
     O[k] = x; O[k+1] = y; O[k+2] = z;
     const wave1 = sin(t * (13.0 + spd * 4.5) - v * 7.5 + u * 2.1);
     const wave2 = cos(t * (21.0 + spd * 5.0) - v * 12.0 - u * 4.3);
     const fx = (-bank * 14.0 + wave1 * 2.8 * (0.3 + v) + (u - 0.5) * 4.5 * spd) * dt * dt;
     const fy = (-4.5 + pitch * 8.0 + (wave1 * 4.6 + wave2 * 2.4) * (0.35 + v * 0.9) + sin(state.flapPhase) * 2.2) * dt * dt;
     const fz = (26.0 + spd * 24.0) * dt * dt;
     P[k] = x + vx + fx;
     P[k+1] = y + vy + fy;
     P[k+2] = z + vz + fz;
    }
   }
   // Distance constraints (3 passes)
   const solve = (a, b, rest) => {
    const ax = P[a], ay = P[a+1], az = P[a+2];
    const dx = P[b] - ax, dy = P[b+1] - ay, dz = P[b+2] - az;
    const d = Math.hypot(dx, dy, dz) + 1e-6;
    const diff = (d - rest) / d;
    if (a < nx * 3) {
     P[b] -= dx * diff; P[b+1] -= dy * diff; P[b+2] -= dz * diff;
    } else {
     const h = diff * 0.5;
     P[a] += dx * h; P[a+1] += dy * h; P[a+2] += dz * h;
     P[b] -= dx * h; P[b+1] -= dy * h; P[b+2] -= dz * h;
    }
   };
   for (let iter = 0; iter < 4; iter++) {
    for (let j = 0; j < ny; j++) {
     const flare = 1.0 + 0.68 * (j / (ny - 1));
     for (let i = 0; i < nx; i++) {
      const idx = (j * nx + i) * 3;
      if (i + 1 < nx) solve(idx, idx + 3, this.restX * flare);
      if (j + 1 < ny) solve(idx, idx + nx * 3, this.restY);
     }
    }
    // Keep cape flowing cleanly above dragon's back & saddle
    for (let j = 1; j < ny; j++) {
     for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 3;
      const minY = 0.52 - max(0, P[k+2] - 0.35) * 0.14;
      if (P[k+1] < minY && abs(P[k]) < 0.45 && P[k+2] < 1.3) P[k+1] = minY;
     }
    }
   }
  }
  emit(G) {
   const { nx, ny, P } = this;
   const v0 = G.nv, i0 = G.ni;
   const col = [0.46, 0.035, 0.055];
   for (let j = 0; j < ny; j++) {
    const v = j / (ny - 1);
    for (let i = 0; i < nx; i++) {
     const u = i / (nx - 1);
     const k = (j * nx + i) * 3;
     G.vert([P[k], P[k+1], P[k+2]], [0, 1, 0], col, 0.78 + 0.22 * v, 9, u, v);
    }
   }
   for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
     const a = v0 + j * nx + i, b = a + nx;
     G.quad(a, b, b + 1, a + 1);
    }
   }
   G.smoothNormals(v0, i0);
  }
 }

 // World-space additive VFX: Wingtip trails + Dragon Fire Breath + Collectible Sky Rings
 class DragonFX {
  constructor() {
   this.maxV = 6000;
   this.v = new Float32Array(this.maxV * 9); // P3 C4 U2
   this.nv = 0;
   this.trails = [[], []]; // left/right wingtip history in world space
   this.fire = [];         // {p, v, age, life, size, seed}
   this.fireLight = { on: 0, p: [0,0,0], c: [0,0,0] };
   this.vb = null; this.vao = null; this.prog = null;
  }
  initGL() {
   this.prog = new Prog('dfx', FS_DFX, VS_DFX);
   this.vb = gl.createBuffer();
   gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
   gl.bufferData(gl.ARRAY_BUFFER, this.v.byteLength, gl.DYNAMIC_DRAW);
   this.vao = gl.createVertexArray();
   gl.bindVertexArray(this.vao);
   gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
   gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 12);
   gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 28);
   gl.bindVertexArray(null);
  }
  reset() { this.trails[0].length = 0; this.trails[1].length = 0; this.fire.length = 0; }
  pushV(p, c, u) {
   if (this.nv >= this.maxV) return;
   const o = this.nv++ * 9, D = this.v;
   D[o] = p[0]; D[o+1] = p[1]; D[o+2] = p[2];
   D[o+3] = c[0]; D[o+4] = c[1]; D[o+5] = c[2]; D[o+6] = c[3];
   D[o+7] = u[0]; D[o+8] = u[1];
  }
  quad(p0, p1, p2, p3, c0, c1, c2, c3, u0, u1, u2, u3) {
   this.pushV(p0, c0, u0); this.pushV(p1, c1, u1); this.pushV(p2, c2, u2);
   this.pushV(p0, c0, u0); this.pushV(p2, c2, u2); this.pushV(p3, c3, u3);
  }
  update(m, tipL, tipR, mouthPos, mouthDir, state, dt) {
   const wL = M.pt(m, tipL), wR = M.pt(m, tipR);
   for (let s = 0; s < 2; s++) {
    const tr = this.trails[s], p = s ? wR : wL;
    if (tr.length && V.len(V.sub(p, tr[0].p)) > 25) tr.length = 0; // teleport/scene switch reset
    tr.unshift({ p, b: state.boost || 0 });
    if (tr.length > 28) tr.pop();
   }
   // Emit dragon fire breath!
   const wMouth = M.pt(m, mouthPos);
   const wDir = V.norm(M.dir(m, mouthDir));
   const br = state.breath || 0;
   if (br > 0.08) {
    const emitCount = Math.round(3 + br * 4);
    for (let i = 0; i < emitCount; i++) {
     if (this.fire.length > 165) this.fire.shift();
     const spread = 0.14;
     const dir = V.norm([
      wDir[0] + (Math.random() - 0.5) * spread,
      wDir[1] + (Math.random() - 0.5) * spread,
      wDir[2] + (Math.random() - 0.5) * spread
     ]);
     const spd = (42 + Math.random() * 24) * (state.worldScale || 1);
     const dvel = state.worldVel || [0, 0, 0];
     this.fire.push({
      p: V.mad(wMouth, wDir, 0.2 + Math.random() * 0.4),
      v: V.add(dvel, V.mul(dir, spd)),
      age: 0,
      life: 0.42 + Math.random() * 0.36,
      size: (0.28 + Math.random() * 0.24) * (state.worldScale || 1),
      seed: Math.random()
     });
    }
    const flick = 0.85 + 0.3 * sin(performance.now() * 0.045);
    this.fireLight = {
     on: 1,
     p: V.mad(wMouth, wDir, 2.2),
     c: [18 * br * flick, 6.2 * br * flick, 1.1 * br * flick]
    };
   } else {
    this.fireLight.on *= 0.82;
   }
   // Advance fire particles
   for (let i = this.fire.length - 1; i >= 0; i--) {
    const f = this.fire[i];
    f.age += dt;
    if (f.age >= f.life) { this.fire.splice(i, 1); continue; }
    f.p[0] += f.v[0] * dt;
    f.p[1] += f.v[1] * dt + 2.8 * dt * f.age; // heat buoyancy
    f.p[2] += f.v[2] * dt;
    f.v[0] *= 0.96; f.v[1] *= 0.96; f.v[2] *= 0.96;
   }
  }
  draw(cam, t, rings, state) {
   this.nv = 0;
   const eye = cam.pos;
   const boost = state.boost || 0;
   const spdK = clamp(((state.speed || 1) - 0.55) * 0.75 + boost * 0.9, 0.12, 1.3);

   // 1. Wingtip Vortex Trails
   for (let s = 0; s < 2; s++) {
    const tr = this.trails[s];
    if (tr.length < 2) continue;
    for (let i = 0; i < tr.length - 1; i++) {
     const a = tr[i].p, b = tr[i+1].p;
     const u0 = i / (tr.length - 1), u1 = (i + 1) / (tr.length - 1);
     const dir = V.norm(V.sub(b, a));
     const toEye = V.norm(V.sub(eye, a));
     const side = V.norm(V.cross(dir, toEye));
     const w0 = (0.045 + 0.16 * u0) * (1 + boost * 0.65) * (state.worldScale || 1);
     const w1 = (0.045 + 0.16 * u1) * (1 + boost * 0.65) * (state.worldScale || 1);
     const a0 = (1 - u0) * (1 - u0) * 0.34 * spdK;
     const a1 = (1 - u1) * (1 - u1) * 0.34 * spdK;
     const col = boost > 0.15 ? [1.6, 0.95, 0.45] : [0.85, 0.94, 1.15];
     this.quad(
      V.mad(a, side, -w0), V.mad(a, side, w0), V.mad(b, side, w1), V.mad(b, side, -w1),
      [...col, a0], [...col, a0], [...col, a1], [...col, a1],
      [u0, 0], [u0, 1], [u1, 1], [u1, 0]
     );
    }
   }

   // 2. Dragon Breath Fire Sprites
   const right = [cam.w[0], cam.w[1], cam.w[2]];
   const up = [cam.w[4], cam.w[5], cam.w[6]];
   for (const f of this.fire) {
    const u = f.age / f.life;
    const r = f.size * (0.65 + u * 3.4);
    // White-gold -> blazing orange -> deep crimson
    let col;
    if (u < 0.25) col = V.mix([7.5, 5.4, 2.2], [5.8, 1.9, 0.25], u / 0.25);
    else if (u < 0.65) col = V.mix([5.8, 1.9, 0.25], [2.6, 0.35, 0.05], (u - 0.25) / 0.4);
    else col = V.mix([2.6, 0.35, 0.05], [0.45, 0.06, 0.02], (u - 0.65) / 0.35);
    const al = -(1.0 - u * u) * (0.55 + 0.45 * sin(u * PI)); // negative alpha flags radial fireball shader
    const rx = V.mul(right, r), ry = V.mul(up, r);
    const p0 = V.sub(V.sub(f.p, rx), ry);
    const p1 = V.sub(V.add(f.p, rx), ry);
    const p2 = V.add(V.add(f.p, rx), ry);
    const p3 = V.add(V.sub(f.p, rx), ry);
    this.quad(p0, p1, p2, p3, [...col, al], [...col, al], [...col, al], [...col, al], [-1,-1], [1,-1], [1,1], [-1,1]);
   }

   // 3. Collectible Sky Rings (in Game mode!)
   if (rings && rings.length) {
    const segs = 28;
    for (const rg of rings) {
     if (rg.hit && rg.fade <= 0) continue;
     const sc = rg.hit ? 1 + (1 - rg.fade) * 0.85 : 1 + 0.04 * sin(t * 3.5 + rg.id);
     const R = rg.r * sc, w = rg.r * (rg.hit ? 0.14 : 0.09);
     const al = rg.hit ? rg.fade * 1.4 : 0.82;
     const col = rg.hit ? [1.2, 3.6, 4.5] : [3.2, 1.95, 0.55];
     const fw = rg.dir || [0, 0, -1];
     const rt = V.norm(V.cross(fw, [0, 1, 0]));
     const up2 = V.cross(rt, fw);
     for (let i = 0; i < segs; i++) {
      const a0 = i / segs * TAU + t * 0.8, a1 = (i + 1) / segs * TAU + t * 0.8;
      const d0 = V.add(V.mul(rt, cos(a0)), V.mul(up2, sin(a0)));
      const d1 = V.add(V.mul(rt, cos(a1)), V.mul(up2, sin(a1)));
      const p0i = V.mad(rg.p, d0, R - w), p0o = V.mad(rg.p, d0, R + w);
      const p1o = V.mad(rg.p, d1, R + w), p1i = V.mad(rg.p, d1, R - w);
      const pulse = 0.72 + 0.28 * sin(a0 * 3 - t * 4);
      const cA = [col[0] * pulse, col[1] * pulse, col[2] * pulse, al];
      this.quad(p0i, p0o, p1o, p1i, cA, cA, cA, cA, [0, 0], [0, 1], [1, 1], [1, 0]);
     }
    }
   }

   if (!this.nv) return;
   gl.bindBuffer(gl.ARRAY_BUFFER, this.vb);
   gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.v.subarray(0, this.nv * 9));
   gl.enable(gl.BLEND);
   gl.blendFunc(gl.ONE, gl.ONE);
   gl.depthMask(false);
   gl.disable(gl.CULL_FACE);
   this.prog.use({ uVP: cam.vp, uT: t });
   gl.bindVertexArray(this.vao);
   gl.drawArrays(gl.TRIANGLES, 0, this.nv);
   gl.bindVertexArray(null);
   gl.depthMask(true);
   gl.disable(gl.BLEND);
  }
 }

 let G = null, cape = null, fx = null, prog = null, depProg = null;
 let lastFrameIt = null, lastTime = 0;
 let wingTipL = [-2.4, 0.4, 0.1], wingTipR = [2.4, 0.4, 0.1];
 let mouthPos = [0, 0.55, -2.0], mouthDir = [0, 0, -1];

 // Build full articulated Dragon + Armored Knight + Cape in local rider space
 function buildAll(state, t) {
  G.begin();
  const flap = state.flapPhase || 0;
  const amp = state.flapAmp ?? 0.72;
  const tuck = clamp(state.tuck || 0, 0, 1);
  const bank = clamp(state.bank || 0, -1, 1);
  const pitch = clamp(state.pitch || 0, -1, 1);
  const breath = clamp(state.breath || 0, 0, 1);
  const boost = clamp(state.boost || 0, 0, 1);

  // Subtle body bob opposite wing downstroke (realistic flight aerodynamics!)
  const bobY = -sin(flap) * 0.08 * amp * (1 - tuck * 0.7);
  const bodyPitch = -sin(flap - 0.5) * 0.055 * amp + pitch * 0.12;

  // Color palette (sRGB 0..1)
  const C_SCALE = [0.11, 0.19, 0.24];     // midnight emerald-slate dragon scales
  const C_BELLY = [0.64, 0.47, 0.27];     // burnished bronze-gold belly plates
  const C_HORN  = [0.10, 0.09, 0.12];     // obsidian horns & spines
  const C_WING  = [0.58, 0.13, 0.09];     // fiery crimson-amber wing membrane
  const C_STEEL = [0.76, 0.80, 0.85];     // silver-titanium knight armor
  const C_GOLD  = [0.92, 0.72, 0.28];     // royal gold filigree
  const C_LEATH = [0.22, 0.13, 0.08];     // saddle leather
  const C_EYE   = [1.0, 0.68, 0.14];      // glowing amber dragon eyes
  const C_RUNE  = [0.42, 0.86, 1.0];      // azure-gold visor & lance rune

  // ---- 1. DRAGON SPINE (Tail Tip -> Torso -> Neck -> Head Base) ----
  // Parametric stations s in [0..1]: 0 = tail tip (+2.9m), 0.48 = torso chest (-0.15m), 1.0 = head base (-1.62m)
  const N_SPINE = 26;
  const spineRings = [];
  let saddleC = [0, 0.36 + bobY, -0.18], headC = [0, 0.55 + bobY, -1.65], headFwd = [0, 0, -1], headUp = [0, 1, 0];

  for (let i = 0; i < N_SPINE; i++) {
   const s = i / (N_SPINE - 1);
   let z, y, x, rx, ry, keel = 0.28, flat = 0.22;
   if (s < 0.44) {
    // Articulated whip tail (+2.85 -> +0.55)
    const u = s / 0.44; // 0 = tip, 1 = tail base
    z = mix(2.85, 0.55, u);
    const wag = (1 - u) * (1 - u);
    x = -bank * 0.78 * wag + sin(t * 4.2 - (1 - u) * 3.8) * 0.14 * wag;
    y = bobY + 0.04 + sin(t * 3.4 - (1 - u) * 3.0) * 0.09 * wag - pitch * 0.42 * wag - 0.10 * (1 - u);
    rx = mix(0.025, 0.24, Math.pow(u, 1.35));
    ry = mix(0.022, 0.26, Math.pow(u, 1.35));
   } else if (s < 0.74) {
    // Muscular dragon torso (+0.55 -> -0.68)
    const u = (s - 0.44) / 0.30;
    z = mix(0.55, -0.68, u);
    x = 0;
    // Deep chest swell at u=0.65
    const chest = sin(u * PI);
    y = bobY + 0.06 + 0.07 * sin(u * PI) - bodyPitch * (z + 0.1);
    rx = 0.24 + 0.17 * chest;
    ry = 0.26 + 0.19 * Math.pow(chest, 0.85);
    keel = 0.35; flat = 0.16;
   } else {
    // S-curved dragon neck (-0.68 -> -1.66)
    const u = (s - 0.74) / 0.26;
    z = mix(-0.68, -1.66, u);
    // Neck extends straighter when breathing fire, curves gracefully otherwise
    const arch = sin(u * PI) * (0.16 * (1 - breath * 0.55));
    x = bank * 0.38 * u * u;
    y = bobY + 0.12 + u * (0.34 - pitch * 0.22 - tuck * 0.16) + arch;
    rx = mix(0.24, 0.15, u);
    ry = mix(0.26, 0.17, u);
    keel = 0.38; flat = 0.15;
   }
   spineRings.push({ c: [x, y, z], rx, ry, keel, flat, s });
  }
  // Compute tangent frames along spine
  for (let i = 0; i < N_SPINE; i++) {
   const a = spineRings[max(0, i - 1)].c, b = spineRings[min(N_SPINE - 1, i + 1)].c;
   const fwd = V.norm(V.sub(b, a));
   const side = V.norm(V.cross(fwd, [0, 1, 0]));
   const up = V.cross(side, fwd);
   spineRings[i].fwd = fwd;
   spineRings[i].up = up;
   spineRings[i].side = side;
  }
  addLoft(G, spineRings, 14,
   (v, ang, sa) => sa < -0.35 ? C_BELLY : C_SCALE,
   (v, ang, sa) => sa < -0.35 ? 2 : 1,
   true, true
  );

  // Dorsal spine ridges down the entire dragon back & neck + tail diamond fin!
  for (let i = 2; i < N_SPINE - 1; i++) {
   const R = spineRings[i];
   if (R.s > 0.52 && R.s < 0.70) continue; // clear space for saddle
   const sz = R.s < 0.44 ? mix(0.06, 0.16, R.s / 0.44) : mix(0.18, 0.12, (R.s - 0.7) / 0.3);
   const top = V.mad(R.c, R.up, R.ry * 0.88);
   const dir = V.norm(V.add(V.mul(R.up, 0.85), V.mul(R.fwd, -0.52)));
   addBlade(G, top, dir, R.side, sz * 0.55, sz * 1.15, C_HORN, 3);
  }
  // Tail spade / aerodynamic rudder fin at tail tip
  {
   const T0 = spineRings[0], T1 = spineRings[2];
   const tailDir = V.norm(V.sub(T0.c, T1.c));
   const side = T0.side;
   for (const sg of [-1, 1]) {
    const pBase = V.mad(T1.c, tailDir, 0.02);
    const pMid = V.add(V.mad(T0.c, tailDir, 0.04), V.mul(side, sg * 0.24));
    const pTip = V.mad(T0.c, tailDir, 0.36);
    const v0 = G.nv, i0 = G.ni;
    const a = G.vert(pBase, T0.up, C_WING, 0.8, 4, 0.1, 0.1);
    const b = G.vert(pMid, T0.up, C_WING, 0.95, 4, 0.5, 0.5);
    const c = G.vert(pTip, T0.up, C_HORN, 0.9, 3, 0.9, 0.9);
    const d = G.vert(T0.c, T0.up, C_SCALE, 0.75, 1, 0.5, 0.2);
    if (sg > 0) { G.tri(a, b, d); G.tri(d, b, c); } else { G.tri(a, d, b); G.tri(d, c, b); }
    G.smoothNormals(v0, i0);
   }
  }

  // ---- 2. SCULPTED DRAGON HEAD, HORNS & HINGED JAW ----
  const HR = spineRings[N_SPINE - 1];
  headC = HR.c;
  headFwd = V.norm(V.add(HR.fwd, [bank * 0.28, -pitch * 0.18 + breath * 0.08, -0.3]));
  const headRt = V.norm(V.cross(headFwd, [0, 1, 0]));
  headUp = V.cross(headRt, headFwd);
  const headM = M.basis(headRt, headUp, V.mul(headFwd, -1), headC);

  // Upper cranium & snout loft
  const skullRings = [
   { c: M.pt(headM, [0, 0.02, 0.08]),  rx: 0.18, ry: 0.17, keel: 0.2, flat: 0.3 },
   { c: M.pt(headM, [0, 0.05, -0.14]), rx: 0.20, ry: 0.16, keel: 0.25, flat: 0.45 },
   { c: M.pt(headM, [0, 0.03, -0.38]), rx: 0.14, ry: 0.11, keel: 0.35, flat: 0.55 },
   { c: M.pt(headM, [0, 0.02, -0.60]), rx: 0.095, ry: 0.08, keel: 0.3, flat: 0.55 },
   { c: M.pt(headM, [0, 0.00, -0.72]), rx: 0.045, ry: 0.045, keel: 0.1, flat: 0.4 }
  ];
  for (const r of skullRings) { r.fwd = headFwd; r.up = headUp; }
  addLoft(G, skullRings, 12, () => C_SCALE, () => 1, true, true);

  // Hinged Lower Jaw (opens up to 38 deg during Dragon Breath!)
  const jawAng = 0.08 + breath * 0.58;
  const jawM = M.mul(headM, M.mul(M.tr(0, -0.06, -0.05), M.rx(-jawAng)));
  const jawRings = [
   { c: M.pt(jawM, [0, -0.02, 0.06]),  rx: 0.13, ry: 0.065, flat: 0.3 },
   { c: M.pt(jawM, [0, -0.02, -0.22]), rx: 0.105, ry: 0.055, flat: 0.4 },
   { c: M.pt(jawM, [0, -0.01, -0.48]), rx: 0.075, ry: 0.042, flat: 0.4 },
   { c: M.pt(jawM, [0, 0.00, -0.62]),  rx: 0.035, ry: 0.025, flat: 0.3 }
  ];
  const jawFwd = V.norm(M.dir(jawM, [0, 0, -1])), jawUp = V.norm(M.dir(jawM, [0, 1, 0]));
  for (const r of jawRings) { r.fwd = jawFwd; r.up = jawUp; }
  addLoft(G, jawRings, 10, (v, a, sa) => sa > 0.3 ? [1.0, 0.45, 0.12] : C_BELLY, (v, a, sa) => sa > 0.3 ? 8 : 2, true, true);

  // Glowing molten maw core inside open mouth
  if (breath > 0.05) {
   addSphere(G, headM, [0, -0.04, -0.30], [0.08, 0.065, 0.18], 8, 6, [1.0, 0.55, 0.15], 8);
  }
  mouthPos = M.pt(headM, [0, -0.05, -0.62]);
  mouthDir = headFwd;

  // Twin grand swept-back Dragon Horns + cheek spikes + Glowing Amber Eyes
  for (const s of [-1, 1]) {
   // Primary swept horn
   addTube(G, [
    [M.pt(headM, [s * 0.11, 0.14, -0.02]), 0.055],
    [M.pt(headM, [s * 0.19, 0.22,  0.22]), 0.044],
    [M.pt(headM, [s * 0.26, 0.26,  0.50]), 0.028],
    [M.pt(headM, [s * 0.30, 0.24,  0.76]), 0.008]
   ], 7, C_HORN, 3);
   // Secondary cheek horn
   addTube(G, [
    [M.pt(headM, [s * 0.15, 0.01,  0.00]), 0.036],
    [M.pt(headM, [s * 0.25, 0.00,  0.20]), 0.022],
    [M.pt(headM, [s * 0.30, -0.02, 0.36]), 0.007]
   ], 6, C_HORN, 3);
   // Glowing amber dragon eye
   addSphere(G, headM, [s * 0.135, 0.065, -0.22], [0.032, 0.028, 0.042], 8, 6, C_EYE, 7);
  }

  // ---- 3. TUCKED HIND LEGS & WAR SADDLE ----
  const torsoR = spineRings[15];
  saddleC = V.mad(torsoR.c, torsoR.up, torsoR.ry * 0.72);
  const torsoM = M.basis(torsoR.side, torsoR.up, V.mul(torsoR.fwd, -1), torsoR.c);
  for (const s of [-1, 1]) {
   // Aerodynamic tucked hind legs + talons
   const hip = M.pt(torsoM, [s * 0.24, -0.10, 0.35]);
   const knee = M.pt(torsoM, [s * 0.31, -0.26, 0.58]);
   const ankle = M.pt(torsoM, [s * 0.25, -0.32, 0.92]);
   const foot = M.pt(torsoM, [s * 0.22, -0.36, 1.12]);
   addTube(G, [[hip, 0.14], [knee, 0.105], [ankle, 0.065], [foot, 0.048]], 8, C_SCALE, 1);
   // Curved obsidian talons
   for (const k of [-1, 0, 1]) {
    addTube(G, [
     [foot, 0.020],
     [V.add(foot, [s * 0.02 + k * 0.035, -0.04, 0.12]), 0.014],
     [V.add(foot, [s * 0.03 + k * 0.045, -0.08, 0.21]), 0.004]
    ], 5, C_HORN, 3);
   }
  }
  // Leather & gold saddle pad
  addSphere(G, torsoM, [0, 0.24, 0.04], [0.29, 0.14, 0.36], 10, 6, C_LEATH, 10);
  addSphere(G, torsoM, [0, 0.30, -0.26], [0.16, 0.12, 0.09], 8, 6, C_GOLD, 6); // saddle pommel

  // ---- 4. ARTICULATED DUAL-JOINTED DRAGON WINGS + BACKLIT MEMBRANES ----
  const f1 = sin(flap), f2 = sin(flap - 0.72), f3 = sin(flap - 1.35);
  for (const s of [-1, 1]) {
   // Asymmetric banking roll + dive tuck sweep
   const sideBank = s * bank * 0.28;
   const upAngle = (f1 * 0.56 * amp + 0.14) * (1 - tuck * 0.72) + sideBank;
   const elbowLag = (f2 * 0.42 * amp) * (1 - tuck * 0.75);
   const tipLag = (f3 * 0.38 * amp) * (1 - tuck * 0.8);
   const sweepBack = 0.22 + tuck * 0.88 + boost * 0.28;

   const sh = M.pt(torsoM, [s * 0.30, 0.16, -0.28]);
   const el = V.add(sh, [
    s * (0.76 * (1 - tuck * 0.30)),
    sin(upAngle) * 0.72 - 0.04,
    0.26 + sweepBack * 0.42
   ]);
   const wr = V.add(el, [
    s * (0.94 * (1 - tuck * 0.35)),
    sin(upAngle + elbowLag * 0.75) * 0.92 + 0.14,
    -0.46 + sweepBack * 0.88
   ]);

   // 4 radiating wing fingers (F0 = leading edge apex tip -> F3 = inner trailing finger)
   const F0 = V.add(wr, [
    s * (1.38 * (1 - tuck * 0.28)),
    sin(upAngle + tipLag) * 0.86 + 0.08,
    0.22 + sweepBack * 0.95
   ]);
   const F1 = V.add(wr, [
    s * (1.06 * (1 - tuck * 0.30)),
    sin(upAngle + tipLag * 1.1) * 0.52 - 0.08,
    0.88 + sweepBack * 0.72
   ]);
   const F2 = V.add(wr, [
    s * (0.56 * (1 - tuck * 0.25)),
    sin(upAngle + elbowLag) * 0.26 - 0.16,
    1.18 + sweepBack * 0.42
   ]);
   const F3 = V.add(wr, [
    s * (0.10),
    sin(upAngle * 0.6) * 0.08 - 0.20,
    1.16 + sweepBack * 0.22
   ]);
   // Body trailing anchor along flank/hip
   const B_hip = M.pt(torsoM, [s * 0.22, -0.02, 0.52]);
   const B_mid = M.pt(torsoM, [s * 0.27, 0.07, 0.12]);

   if (s < 0) wingTipL = F0; else wingTipR = F0;

   // Armored tubular wing bones
   addTube(G, [[sh, 0.092], [el, 0.074], [wr, 0.064]], 8, C_SCALE, 1);
   addTube(G, [[wr, 0.052], [V.mix(wr, F0, 0.5), 0.036], [F0, 0.014]], 6, C_HORN, 3);
   addTube(G, [[wr, 0.036], [F1, 0.010]], 5, C_HORN, 3);
   addTube(G, [[wr, 0.032], [F2, 0.009]], 5, C_HORN, 3);
   addTube(G, [[wr, 0.028], [F3, 0.008]], 5, C_HORN, 3);
   // Wrist thumb claw
   addTube(G, [
    [wr, 0.026],
    [V.add(wr, [s * 0.06, 0.08, -0.18]), 0.016],
    [V.add(wr, [s * 0.09, 0.05, -0.32]), 0.005]
   ], 5, C_HORN, 3);

   // Subdivided cambered wing membrane bays (4 bays with scalloped trailing arches & aerodynamic billow!)
   const billow = (0.14 + 0.18 * max(0, -cos(flap)) * amp) * (1 - tuck * 0.5);
   const emitBay = (A0, A1, B0, B1, scallop = 0.22) => {
    const nu = 5, nv = 5;
    const v0 = G.nv, i0 = G.ni;
    for (let j = 0; j <= nv; j++) {
     const v = j / nv; // 0 = bone/leading root, 1 = trailing edge
     for (let i = 0; i <= nu; i++) {
      const u = i / nu; // 0 = finger A, 1 = finger B
      const pA = V.mix(A0, A1, v), pB = V.mix(B0, B1, v);
      const p = V.mix(pA, pB, u);
      // Scalloped crescent arch along trailing edge (pulls inward toward wrist at mid-u)
      const arch = sin(u * PI) * v * v * scallop;
      const root = V.mix(A0, B0, u);
      p[0] = mix(p[0], root[0], arch);
      p[1] = mix(p[1], root[1], arch) + sin(u * PI) * sin(v * PI) * billow;
      p[2] = mix(p[2], root[2], arch);
      G.vert(p, [0, 1, 0], C_WING, 0.72 + 0.28 * sin(u * PI), 4, u, v);
     }
    }
    const st = nu + 1;
    for (let j = 0; j < nv; j++) {
     for (let i = 0; i < nu; i++) {
      const a = v0 + j * st + i, b = a + st;
      if (s > 0) G.quad(a, b, b + 1, a + 1);
      else G.quad(a, a + 1, b + 1, b);
     }
    }
    G.smoothNormals(v0, i0);
   };

   // 4 webbed membrane bays
   emitBay(wr, F0, wr, F1, 0.26);
   emitBay(wr, F1, wr, F2, 0.28);
   emitBay(wr, F2, el, F3, 0.24);
   emitBay(el, F3, sh, B_hip, 0.18);
   // Leading-edge patagium (shoulder -> elbow -> wrist webbing)
   emitBay(sh, el, sh, wr, 0.08);
  }

  // ---- 5. ARMORED DRAGON KNIGHT & DRAGON LANCE ----
  const kLean = 0.34 + tuck * 0.32 + boost * 0.18 - pitch * 0.15;
  const knightM = M.mul(
   torsoM,
   M.mul(M.tr(0, 0.36, -0.02),
    M.mul(M.rz(-bank * 0.22),
     M.mul(M.rx(-kLean), M.ry(-bank * 0.16))))
  );

  // Armored torso cuirass + gold breast crest
  addSphere(G, knightM, [0, 0.26, 0.00], [0.19, 0.25, 0.15], 10, 8, C_STEEL, 5);
  addSphere(G, knightM, [0, 0.30, -0.09], [0.13, 0.15, 0.08], 8, 6, C_GOLD, 6);
  // Armored waist / tassets
  addSphere(G, knightM, [0, 0.04, 0.02], [0.18, 0.12, 0.16], 10, 6, C_STEEL, 5);

  // Layered Dragoon Shoulder Pauldrons
  for (const s of [-1, 1]) {
   addSphere(G, knightM, [s * 0.22, 0.42, 0.01], [0.11, 0.095, 0.12], 8, 6, C_STEEL, 5);
   addSphere(G, knightM, [s * 0.24, 0.45, 0.01], [0.09, 0.04, 0.11], 8, 4, C_GOLD, 6);
  }

  // Dragoon Winged Helmet + Glowing Visor Slit
  const kHeadM = M.mul(knightM, M.mul(M.tr(0, 0.58, -0.02), M.rx(kLean * 0.55)));
  addSphere(G, kHeadM, [0, 0.04, 0.00], [0.125, 0.145, 0.145], 10, 8, C_STEEL, 5);
  // Pointed knight faceplate & glowing azure-gold visor slit
  addSphere(G, kHeadM, [0, 0.02, -0.10], [0.085, 0.09, 0.085], 8, 6, C_STEEL, 5);
  addSphere(G, kHeadM, [0, 0.055, -0.145], [0.068, 0.018, 0.025], 6, 4, C_RUNE, 7);
  // Iconic Dragoon swept helmet wings + golden crown crest
  addBlade(G, M.pt(kHeadM, [0, 0.16, 0.00]), M.dir(kHeadM, [0, 0.45, 0.90]), M.dir(kHeadM, [1, 0, 0]), 0.14, 0.24, C_GOLD, 6);
  for (const s of [-1, 1]) {
   addBlade(G, M.pt(kHeadM, [s * 0.11, 0.07, -0.01]), M.dir(kHeadM, [s * 0.42, 0.52, 0.74]), M.dir(kHeadM, [0, 1, 0]), 0.09, 0.28, C_GOLD, 6);
  }

  // Armored Legs gripping saddle
  for (const s of [-1, 1]) {
   const kHip = M.pt(torsoM, [s * 0.16, 0.34, 0.04]);
   const kKnee = M.pt(torsoM, [s * 0.27, 0.24, -0.20]);
   const kFoot = M.pt(torsoM, [s * 0.26, 0.06, -0.04]);
   addTube(G, [[kHip, 0.085], [kKnee, 0.072], [kFoot, 0.055]], 7, C_STEEL, 5);
   addSphere(G, torsoM, [s * 0.27, 0.24, -0.20], [0.072, 0.072, 0.075], 6, 5, C_GOLD, 6); // knee cop
  }

  // Left arm gripping saddle reins + leather reins to dragon neck
  const shL = M.pt(knightM, [-0.21, 0.42, 0.02]);
  const elL = M.pt(knightM, [-0.24, 0.24, -0.18]);
  const haL = M.pt(torsoM, [-0.11, 0.34, -0.28]);
  addTube(G, [[shL, 0.062], [elL, 0.052], [haL, 0.044]], 6, C_STEEL, 5);
  // Leather reins from hand to dragon neck/head
  addTube(G, [[haL, 0.012], [M.pt(torsoM, [-0.14, 0.36, -0.68]), 0.011], [M.pt(headM, [-0.14, 0.02, -0.06]), 0.010]], 5, C_LEATH, 10);
  addTube(G, [[M.pt(torsoM, [0.11, 0.34, -0.28]), 0.012], [M.pt(torsoM, [0.14, 0.36, -0.68]), 0.011], [M.pt(headM, [0.14, 0.02, -0.06]), 0.010]], 5, C_LEATH, 10);

  // Right arm holding gleaming Dragon Lance!
  const shR = M.pt(knightM, [0.21, 0.42, 0.02]);
  const elR = M.pt(knightM, [0.29, 0.24, 0.05]);
  const haR = M.pt(knightM, [0.30, 0.26, -0.24]);
  addTube(G, [[shR, 0.062], [elR, 0.052], [haR, 0.046]], 6, C_STEEL, 5);

  // Dragon Lance (couched forward during boost/dive, raised heroically during breath/cruise)
  const lanceDir = V.norm(M.dir(knightM, [0.04, 0.16 - boost * 0.16 + breath * 0.18, -1.0]));
  const lanceBack = V.mad(haR, lanceDir, -0.68);
  const lanceGuard = V.mad(haR, lanceDir, 0.22);
  const lanceMid = V.mad(haR, lanceDir, 1.35);
  const lanceTip = V.mad(haR, lanceDir, 2.05);
  addTube(G, [[lanceBack, 0.026], [haR, 0.024], [lanceGuard, 0.072], [V.mad(haR, lanceDir, 0.34), 0.038], [lanceMid, 0.022], [lanceTip, 0.005]], 8, C_STEEL, 5);
  // Gold lance spiral guard ring + glowing runic spearhead
  addTube(G, [[V.mad(haR, lanceDir, 0.18), 0.076], [V.mad(haR, lanceDir, 0.26), 0.068]], 8, C_GOLD, 6);
  addBlade(G, lanceMid, lanceDir, [0, 1, 0], 0.10, 0.72, boost > 0.2 ? C_RUNE : C_GOLD, boost > 0.2 ? 7 : 6);
  // Fluttering crimson lance pennant near spearhead
  {
   const p0 = V.mad(haR, lanceDir, 1.18), p1 = V.mad(haR, lanceDir, 1.34);
   const fl = sin(t * 20) * 0.08, fl2 = cos(t * 27) * 0.11;
   const p2 = V.add(p0, [fl * 0.6 - bank * 0.16, -0.14 + fl2 * 0.5, 0.42]);
   const p3 = V.add(p1, [fl - bank * 0.20, -0.06 + fl2 * 0.4, 0.52]);
   const v0 = G.nv, i0 = G.ni;
   const a = G.vert(p0, [1, 0, 0], [0.85, 0.12, 0.14], 0.9, 9, 0, 0);
   const b = G.vert(p1, [1, 0, 0], [0.85, 0.12, 0.14], 0.9, 9, 1, 0);
   const c = G.vert(p3, [1, 0, 0], [0.95, 0.72, 0.24], 1.0, 9, 1, 0.95);
   const d = G.vert(p2, [1, 0, 0], [0.95, 0.72, 0.24], 1.0, 9, 0, 0.95);
   G.quad(a, b, c, d);
   G.smoothNormals(v0, i0);
  }

  // ---- 6. REAL-TIME VERLET CRIMSON CAPE ----
  const capeL = M.pt(knightM, [-0.21, 0.45, 0.08]);
  const capeR = M.pt(knightM, [ 0.21, 0.45, 0.08]);
  cape.step(capeL, capeR, state, t);
  cape.emit(G);

  G.upload();
 }

 function init() {
  if (G) return;
  G = new DynGeom(14000, 38000);
  G.initGL();
  cape = new CapeSim(10, 14);
  fx = new DragonFX();
  fx.initGL();
  prog = new Prog('dragon', FS_DRAGON, VS_DRAGON);
  depProg = new Prog('dragondep', 'void main(){}', VS_DRAGON_DEP);
 }

 // Derive sensible flight animation state even in Film mode (when FLIGHT_GAME isn't active)
 function stateOf(it) {
  if (it.dragon) return it.dragon;
  const t = it.t || 0;
  return {
   flapPhase: t * 4.8,
   flapAmp: 0.62,
   tuck: 0.15,
   bank: clamp((it.q && it.q.ypr ? it.q.ypr[2] : 0) * 1.4, -1, 1),
   pitch: clamp((it.q && it.q.ypr ? it.q.ypr[1] : 0) * 1.2, -1, 1),
   speed: 1.0,
   breath: 0,
   boost: 0,
   worldScale: 0.42, // scaled down nicely to fit original witch film camera framing!
   worldVel: [0, 0, 0]
  };
 }

 function update(it) {
  init();
  if (lastFrameIt === it) return;
  lastFrameIt = it;
  const t = it.t || performance.now() * 0.001;
  const dt = clamp(t - lastTime, 0.004, 0.05);
  lastTime = t;
  const st = stateOf(it);
  // Apply uniform scale if riding inside original film shots so the dragon fits nicely in frame
  const sc = st.worldScale ?? 1.0;
  if (sc !== 1.0 && !it._scaled) {
   const S = M.sc(sc, sc, sc);
   it.m = M.mul(it.m, S);
   it.pm = M.mul(it.pm || it.m, S);
   it._scaled = 1;
  }
  buildAll(st, t);
  fx.update(it.m, wingTipL, wingTipR, mouthPos, mouthDir, st, dt);
 }

 function depth(it, mvp) {
  if (!G || !G.ni) return;
  depProg.use({ uMVP: mvp });
  gl.bindVertexArray(G.dvao);
  gl.drawElements(gl.TRIANGLES, G.ni, gl.UNSIGNED_INT, 0);
  gl.bindVertexArray(null);
 }

 function draw(it, cam, pcam, L, t, velK = 1) {
  init();
  update(it);
  const st = stateOf(it);
  const LL = { ...LIGHT0, ...L };
  // Inject live flickering Dragon Breath firelight into scene lighting!
  if (fx.fireLight.on > 0.02) {
   LL.uPt = [...fx.fireLight.p, 3.2, 0, 0, 0, 0, 0, 0, 0, 0];
   LL.uPtC = [...fx.fireLight.c, 0, 0, 0, 0, 0, 0];
  }
  gl.disable(gl.BLEND);
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.disable(gl.CULL_FACE);

  prog.use({
   ...LL,
   uVPo: cam.vp,
   uPVPo: pcam.vp,
   uM: it.m,
   uPM: it.pm || it.m,
   uEyeO: cam.pos,
   uShadow: SHADOW.tex,
   uShOn: LL.uSM ? 1 : 0,
   uVelK: velK,
   uMaxC: 60.0,
   uT: t || 0,
   uBreath: st.breath || 0,
   uBoost: st.boost || 0
  });
  gl.bindVertexArray(G.vao);
  gl.drawElements(gl.TRIANGLES, G.ni, gl.UNSIGNED_INT, 0);
  gl.bindVertexArray(null);

  // Draw world-space additive VFX (wingtip vortex ribbons + fire breath + game sky rings)
  fx.draw(cam, t || 0, it.rings || null, st);
 }

 return { init, update, depth, draw, resetFX: () => fx && fx.reset(), resetCape: () => cape && (cape.ready = false) };
})();

// Hook cleanly into Magic-Girl's global rider pipeline (preserving 100% compatibility with Witch mode!)
(() => {
 const _initRider = initRider;
 const _riderUpdate = riderUpdate;
 const _riderDepth = riderDepth;
 const _drawRider = drawRider;
 const _renderShadow = renderShadow;

 initRider = function() {
  if (DRAGON_MODE) { DRAGON.init(); return null; }
  return _initRider();
 };
 riderUpdate = function(it) {
  if (DRAGON_MODE) { DRAGON.update(it); return null; }
  return _riderUpdate(it);
 };
 riderDepth = function(it, mvp, tiles) {
  if (DRAGON_MODE) { if (!tiles && mvp) DRAGON.depth(it, mvp); return; }
  return _riderDepth(it, mvp, tiles);
 };
 drawRider = function(it, cam, pcam, L, t, velK) {
  if (DRAGON_MODE) { DRAGON.draw(it, cam, pcam, L, t, velK); return; }
  return _drawRider(it, cam, pcam, L, t, velK);
 };
 // Expand shadow frustum radius automatically when drawing the full-wingspan Dragon Knight!
 renderShadow = function(items, center, radius, L) {
  if (DRAGON_MODE && items.some(it => it.kind === 'rider2')) {
   const r = max(radius, 4.8);
   return _renderShadow(items, center, r, L);
  }
  return _renderShadow(items, center, radius, L);
 };
})();
