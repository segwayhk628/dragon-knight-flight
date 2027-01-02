// ======================== PROCEDURAL HERO DRAGON KNIGHT ========================
const STRIDE = 14; // P3 N3 C4 M4
class DynGeom {
 constructor(maxV = 14000, maxI = 38000) {
  this.v = new Float32Array(maxV * STRIDE);
  this.ix = new Uint32Array(maxI);
  this.nv = 0; this.ni = 0;
  this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.v.byteLength, gl.DYNAMIC_DRAW);
  this.eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.ix.byteLength, gl.DYNAMIC_DRAW);
  this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.eb);
  for (const [loc, cnt, off] of [[0,3,0],[1,3,3],[2,4,6],[3,4,10]]) {
   gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, cnt, gl.FLOAT, false, STRIDE * 4, off * 4);
  }
  gl.bindVertexArray(null);
 }
 begin() { this.nv = 0; this.ni = 0; }
 vert(p, n, col, ao, mat, u = 0, v = 0) {
  const i = this.nv++, o = i * STRIDE, D = this.v;
  D[o]=p[0]; D[o+1]=p[1]; D[o+2]=p[2]; D[o+3]=n[0]; D[o+4]=n[1]; D[o+5]=n[2];
  D[o+6]=col[0]; D[o+7]=col[1]; D[o+8]=col[2]; D[o+9]=ao;
  D[o+10]=mat; D[o+11]=u; D[o+12]=v; D[o+13]=0;
  return i;
 }
 tri(a, b, c) { const o = this.ni; this.ix[o]=a; this.ix[o+1]=b; this.ix[o+2]=c; this.ni += 3; }
 quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
 smoothNormals(v0, i0) {
  const D = this.v, I = this.ix;
  for (let i = v0; i < this.nv; i++) { const o = i * STRIDE; D[o+3]=D[o+4]=D[o+5]=0; }
  for (let t = i0; t < this.ni; t += 3) {
   const a = I[t]*STRIDE, b = I[t+1]*STRIDE, c = I[t+2]*STRIDE;
   const ux=D[b]-D[a], uy=D[b+1]-D[a+1], uz=D[b+2]-D[a+2];
   const vx=D[c]-D[a], vy=D[c+1]-D[a+1], vz=D[c+2]-D[a+2];
   const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
   D[a+3]+=nx; D[a+4]+=ny; D[a+5]+=nz; D[b+3]+=nx; D[b+4]+=ny; D[b+5]+=nz; D[c+3]+=nx; D[c+4]+=ny; D[c+5]+=nz;
  }
  for (let i = v0; i < this.nv; i++) {
   const o = i * STRIDE, l = 1 / (Math.hypot(D[o+3], D[o+4], D[o+5]) + 1e-8);
   D[o+3]*=l; D[o+4]*=l; D[o+5]*=l;
  }
 }
 upload() {
  gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.v.subarray(0, this.nv * STRIDE));
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.eb); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, this.ix.subarray(0, this.ni));
 }
}

function addLoft(G, rings, nSeg, colFn, matFn) {
 const v0 = G.nv, i0 = G.ni, nr = rings.length;
 for (let r = 0; r < nr; r++) {
  const R = rings[r], fwd = R.fwd, rt = V.norm(V.cross(fwd, R.up)), up2 = V.cross(rt, fwd), vc = r / max(1, nr - 1);
  for (let j = 0; j < nSeg; j++) {
   const ang = j / nSeg * TAU, ca = cos(ang), sa = sin(ang);
   let x = ca * R.rx, y = sa * R.ry;
   if (R.keel && sa > 0) x *= 1 - R.keel * sa * sa;
   if (R.flat && sa < 0) y *= 1 - R.flat * (-sa);
   const p = [R.c[0] + rt[0]*x + up2[0]*y, R.c[1] + rt[1]*x + up2[1]*y, R.c[2] + rt[2]*x + up2[2]*y];
   G.vert(p, up2, colFn(vc, ang, sa), 0.62 + 0.38 * clamp(sa * 0.5 + 0.65, 0, 1), matFn(vc, ang, sa), j / nSeg, vc);
  }
 }
 for (let r = 0; r < nr - 1; r++) {
  const a0 = v0 + r * nSeg, b0 = a0 + nSeg;
  for (let j = 0; j < nSeg; j++) { const jn = (j + 1) % nSeg; G.quad(a0 + j, b0 + j, b0 + jn, a0 + jn); }
 }
 const R0 = rings[0], c0 = G.vert(R0.c, V.mul(R0.fwd, -1), colFn(0,0,0), 0.7, matFn(0,0,0), 0.5, 0);
 for (let j = 0; j < nSeg; j++) G.tri(c0, v0 + (j + 1) % nSeg, v0 + j);
 const R1 = rings[nr - 1], b1 = v0 + (nr - 1) * nSeg, c1 = G.vert(R1.c, R1.fwd, colFn(1,0,0), 0.7, matFn(1,0,0), 0.5, 1);
 for (let j = 0; j < nSeg; j++) G.tri(c1, b1 + j, b1 + (j + 1) % nSeg);
 G.smoothNormals(v0, i0);
}
function addTube(G, pts, nSeg, col, mat) {
 const rings = [];
 for (let i = 0; i < pts.length; i++) {
  const p = pts[i][0], rad = pts[i][1];
  const a = pts[max(0, i - 1)][0], b = pts[min(pts.length - 1, i + 1)][0];
  const fwd = V.norm(V.sub(b, a)), ref = abs(fwd[1]) > 0.9 ? [1,0,0] : [0,1,0];
  rings.push({ c: p, fwd, up: V.norm(V.cross(V.cross(fwd, ref), fwd)), rx: rad, ry: rad });
 }
 addLoft(G, rings, nSeg, () => col, () => mat);
}
function addBlade(G, base, dir, side, w, h, col, mat) {
 const tip = V.mad(base, dir, h), f = V.norm(V.cross(side, dir));
 const v0 = G.nv, i0 = G.ni;
 const a = G.vert(V.mad(base, f, -w * 0.65), f, col, 0.72, mat, 0, 0);
 const b = G.vert(V.mad(base, f,  w * 0.55), f, col, 0.78, mat, 0.5, 0);
 const c = G.vert(V.mad(base, side,  w * 0.16), side, col, 0.9, mat, 0.25, 0.2);
 const d = G.vert(V.mad(base, side, -w * 0.16), V.mul(side, -1), col, 0.9, mat, 0.75, 0.2);
 const t = G.vert(tip, dir, col, 1.0, mat, 0.5, 1.0);
 G.tri(a, c, t); G.tri(c, b, t); G.tri(b, d, t); G.tri(d, a, t);
 G.smoothNormals(v0, i0);
}
function addSphere(G, m, c, r, nU, nV, col, mat) {
 const v0 = G.nv;
 for (let j = 0; j <= nV; j++) {
  const tv = j / nV, phi = tv * PI, sp = sin(phi), cp = cos(phi);
  for (let i = 0; i <= nU; i++) {
   const tu = i / nU, th = tu * TAU;
   const p = M.pt(m, [cos(th)*sp*r[0] + c[0], cp*r[1] + c[1], sin(th)*sp*r[2] + c[2]]);
   const n = V.norm(M.dir(m, [cos(th)*sp/r[0], cp/r[1], sin(th)*sp/r[2]]));
   G.vert(p, n, col, 0.65 + 0.35 * (cp * 0.5 + 0.5), mat, tu, tv);
  }
 }
 const st = nU + 1;
 for (let j = 0; j < nV; j++) for (let i = 0; i < nU; i++) { const a = v0 + j*st + i; G.quad(a, a+st, a+st+1, a+1); }
}

class CapeSim {
 constructor(nx = 10, ny = 14) {
  this.nx = nx; this.ny = ny; this.n = nx * ny;
  this.P = new Float32Array(this.n * 3); this.O = new Float32Array(this.n * 3);
  this.restX = 0.42 / (nx - 1); this.restY = 1.48 / (ny - 1); this.ready = false;
 }
 reset(shL, shR) {
  const mid = V.mix(shL, shR, 0.5), span = V.sub(shR, shL);
  for (let j = 0; j < this.ny; j++) {
   const v = j / (this.ny - 1), flare = 1 + 0.72 * v;
   for (let i = 0; i < this.nx; i++) {
    const u = i / (this.nx - 1), k = (j * this.nx + i) * 3;
    this.P[k] = this.O[k] = mid[0] + span[0] * (u - 0.5) * flare;
    this.P[k+1] = this.O[k+1] = mid[1] + span[1] * (u - 0.5) * flare + 0.05 * v;
    this.P[k+2] = this.O[k+2] = mid[2] + v * 1.45;
   }
  }
  this.ready = true;
 }
 step(shL, shR, st, t) {
  const { nx, ny, P, O } = this;
  if (!this.ready) this.reset(shL, shR);
  const spd = clamp(st.speed / 30, 0.5, 2.5), bank = st.bankSmooth, pitch = st.pitchSmooth, dt = 0.016;
  for (let i = 0; i < nx; i++) {
   const u = i / (nx - 1), k = i * 3, p = V.mix(shL, shR, u); p[1] += sin(u * PI) * 0.035;
   P[k] = O[k] = p[0]; P[k+1] = O[k+1] = p[1]; P[k+2] = O[k+2] = p[2];
  }
  for (let j = 1; j < ny; j++) {
   const v = j / (ny - 1);
   for (let i = 0; i < nx; i++) {
    const u = i / (nx - 1), k = (j * nx + i) * 3;
    const x = P[k], y = P[k+1], z = P[k+2];
    const vx = (x - O[k]) * 0.85, vy = (y - O[k+1]) * 0.85, vz = (z - O[k+2]) * 0.85;
    O[k] = x; O[k+1] = y; O[k+2] = z;
    const w1 = sin(t * (13 + spd * 4.5) - v * 7.5 + u * 2.1), w2 = cos(t * (21 + spd * 5) - v * 12 - u * 4.3);
    P[k]   = x + vx + (-bank * 14 + w1 * 3.0 * (0.3 + v) + (u - 0.5) * 4.2 * spd) * dt * dt;
    P[k+1] = y + vy + (-4.2 + pitch * 8 + (w1 * 4.8 + w2 * 2.5) * (0.35 + v * 0.9) + sin(st.flapPhase) * 2.2) * dt * dt;
    P[k+2] = z + vz + (26 + spd * 24) * dt * dt;
   }
  }
  const solve = (a, b, rest) => {
   const dx = P[b]-P[a], dy = P[b+1]-P[a+1], dz = P[b+2]-P[a+2];
   const d = Math.hypot(dx, dy, dz) + 1e-6, diff = (d - rest) / d;
   if (a < nx * 3) { P[b]-=dx*diff; P[b+1]-=dy*diff; P[b+2]-=dz*diff; }
   else { const h = diff * 0.5; P[a]+=dx*h; P[a+1]+=dy*h; P[a+2]+=dz*h; P[b]-=dx*h; P[b+1]-=dy*h; P[b+2]-=dz*h; }
  };
  for (let it = 0; it < 4; it++) {
   for (let j = 0; j < ny; j++) {
    const fl = 1 + 0.68 * (j / (ny - 1));
    for (let i = 0; i < nx; i++) {
     const k = (j * nx + i) * 3;
     if (i + 1 < nx) solve(k, k + 3, this.restX * fl);
     if (j + 1 < ny) solve(k, k + nx * 3, this.restY);
    }
   }
   for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = (j * nx + i) * 3, minY = 0.50 - max(0, P[k+2] - 0.35) * 0.14;
    if (P[k+1] < minY && abs(P[k]) < 0.45 && P[k+2] < 1.4) P[k+1] = minY;
   }
  }
 }
 emit(G) {
  const { nx, ny, P } = this, v0 = G.nv, i0 = G.ni, col = [0.48, 0.035, 0.055];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
   const k = (j * nx + i) * 3;
   G.vert([P[k], P[k+1], P[k+2]], [0, 1, 0], col, 0.78 + 0.22 * (j / (ny - 1)), 9, i / (nx - 1), j / (ny - 1));
  }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = v0 + j*nx + i; G.quad(a, a+nx, a+nx+1, a+1); }
  G.smoothNormals(v0, i0);
 }
}

const dGeom = new DynGeom(14000, 38000);
const cape = new CapeSim(10, 14);
let wingTipL = [-2.4, 0.4, 0.1], wingTipR = [2.4, 0.4, 0.1], mouthPos = [0, 0.55, -2.0], mouthDir = [0, 0, -1];

function buildDragonKnight(st, t) {
 dGeom.begin();
 const flap = st.flapPhase, amp = st.flapAmp, tuck = st.tuck, bank = st.bankSmooth, pitch = st.pitchSmooth, breath = st.breath, boost = st.boost;
 const bobY = -sin(flap) * 0.08 * amp * (1 - tuck * 0.7);
 const bodyPitch = -sin(flap - 0.5) * 0.055 * amp + pitch * 0.12;
 const C_SCALE=[0.11,0.19,0.25], C_BELLY=[0.66,0.48,0.28], C_HORN=[0.10,0.09,0.12], C_WING=[0.60,0.13,0.09],
       C_STEEL=[0.78,0.82,0.88], C_GOLD=[0.94,0.74,0.28], C_LEATH=[0.22,0.13,0.08], C_EYE=[1.0,0.68,0.14], C_RUNE=[0.42,0.88,1.0];

 const N_SP = 24, rings = [];
 for (let i = 0; i < N_SP; i++) {
  const s = i / (N_SP - 1);
  let z, y, x, rx, ry, keel = 0.28, flat = 0.22;
  if (s < 0.44) {
   const u = s / 0.44, wag = (1 - u) * (1 - u);
   z = mix(2.85, 0.55, u);
   x = -bank * 0.78 * wag + sin(t * 4.2 - (1 - u) * 3.8) * 0.14 * wag;
   y = bobY + 0.04 + sin(t * 3.4 - (1 - u) * 3.0) * 0.09 * wag - pitch * 0.42 * wag - 0.10 * (1 - u);
   rx = mix(0.025, 0.24, Math.pow(u, 1.35)); ry = mix(0.022, 0.26, Math.pow(u, 1.35));
  } else if (s < 0.74) {
   const u = (s - 0.44) / 0.30, chest = sin(u * PI);
   z = mix(0.55, -0.68, u); x = 0;
   y = bobY + 0.06 + 0.07 * chest - bodyPitch * (z + 0.1);
   rx = 0.24 + 0.17 * chest; ry = 0.26 + 0.19 * Math.pow(chest, 0.85); keel = 0.35; flat = 0.16;
  } else {
   const u = (s - 0.74) / 0.26;
   z = mix(-0.68, -1.66, u); x = bank * 0.38 * u * u;
   y = bobY + 0.12 + u * (0.34 - pitch * 0.22 - tuck * 0.16) + sin(u * PI) * (0.16 * (1 - breath * 0.55));
   rx = mix(0.24, 0.15, u); ry = mix(0.26, 0.17, u); keel = 0.38; flat = 0.15;
  }
  rings.push({ c: [x, y, z], rx, ry, keel, flat, s });
 }
 for (let i = 0; i < N_SP; i++) {
  const fwd = V.norm(V.sub(rings[min(N_SP-1,i+1)].c, rings[max(0,i-1)].c));
  const side = V.norm(V.cross(fwd, [0,1,0]));
  rings[i].fwd = fwd; rings[i].side = side; rings[i].up = V.cross(side, fwd);
 }
 addLoft(dGeom, rings, 14, (v,a,sa) => sa < -0.35 ? C_BELLY : C_SCALE, (v,a,sa) => sa < -0.35 ? 2 : 1);
 for (let i = 2; i < N_SP - 1; i++) {
  const R = rings[i]; if (R.s > 0.52 && R.s < 0.70) continue;
  const sz = R.s < 0.44 ? mix(0.06, 0.16, R.s / 0.44) : mix(0.18, 0.12, (R.s - 0.7) / 0.3);
  addBlade(dGeom, V.mad(R.c, R.up, R.ry * 0.88), V.norm(V.add(V.mul(R.up, 0.85), V.mul(R.fwd, -0.52))), R.side, sz * 0.55, sz * 1.15, C_HORN, 3);
 }
 {
  const T0 = rings[0], T1 = rings[2], td = V.norm(V.sub(T0.c, T1.c));
  for (const sg of [-1, 1]) {
   const v0 = dGeom.nv, i0 = dGeom.ni;
   const a = dGeom.vert(T1.c, T0.up, C_WING, 0.8, 4, 0.1, 0.1);
   const b = dGeom.vert(V.add(V.mad(T0.c, td, 0.04), V.mul(T0.side, sg * 0.24)), T0.up, C_WING, 0.95, 4, 0.5, 0.5);
   const c = dGeom.vert(V.mad(T0.c, td, 0.36), T0.up, C_HORN, 0.9, 3, 0.9, 0.9);
   const d = dGeom.vert(T0.c, T0.up, C_SCALE, 0.75, 1, 0.5, 0.2);
   if (sg > 0) { dGeom.tri(a,b,d); dGeom.tri(d,b,c); } else { dGeom.tri(a,d,b); dGeom.tri(d,c,b); }
   dGeom.smoothNormals(v0, i0);
  }
 }

 const HR = rings[N_SP - 1];
 const headFwd = V.norm(V.add(HR.fwd, [bank * 0.28, -pitch * 0.18 + breath * 0.08, -0.3]));
 const headRt = V.norm(V.cross(headFwd, [0, 1, 0])), headUp = V.cross(headRt, headFwd);
 const headM = M.basis(headRt, headUp, V.mul(headFwd, -1), HR.c);
 const skR = [[0,0.02,0.08,0.18,0.17],[0,0.05,-0.14,0.20,0.16],[0,0.03,-0.38,0.14,0.11],[0,0.02,-0.60,0.095,0.08],[0,0,-0.72,0.045,0.045]]
  .map(([x,y,z,rx,ry]) => ({ c: M.pt(headM,[x,y,z]), rx, ry, keel: 0.3, flat: 0.5, fwd: headFwd, up: headUp }));
 addLoft(dGeom, skR, 12, () => C_SCALE, () => 1);
 const jawM = M.mul(headM, M.mul(M.tr(0, -0.06, -0.05), M.rx(-(0.08 + breath * 0.58))));
 const jawFwd = V.norm(M.dir(jawM, [0,0,-1])), jawUp = V.norm(M.dir(jawM, [0,1,0]));
 const jawR = [[0,-0.02,0.06,0.13,0.065],[0,-0.02,-0.22,0.105,0.055],[0,-0.01,-0.48,0.075,0.042],[0,0,-0.62,0.035,0.025]]
  .map(([x,y,z,rx,ry]) => ({ c: M.pt(jawM,[x,y,z]), rx, ry, flat: 0.4, fwd: jawFwd, up: jawUp }));
 addLoft(dGeom, jawR, 10, (v,a,sa) => sa > 0.3 ? [1,0.45,0.12] : C_BELLY, (v,a,sa) => sa > 0.3 ? 8 : 2);
 if (breath > 0.05) addSphere(dGeom, headM, [0,-0.04,-0.30], [0.08,0.065,0.18], 8, 6, [1,0.55,0.15], 8);
 mouthPos = M.pt(headM, [0, -0.05, -0.62]); mouthDir = headFwd;
 for (const s of [-1, 1]) {
  addTube(dGeom, [[M.pt(headM,[s*.11,.14,-.02]),.055],[M.pt(headM,[s*.19,.22,.22]),.044],[M.pt(headM,[s*.26,.26,.50]),.028],[M.pt(headM,[s*.30,.24,.76]),.008]], 7, C_HORN, 3);
  addTube(dGeom, [[M.pt(headM,[s*.15,.01,0]),.036],[M.pt(headM,[s*.25,0,.20]),.022],[M.pt(headM,[s*.30,-.02,.36]),.007]], 6, C_HORN, 3);
  addSphere(dGeom, headM, [s*.135,.065,-.22], [.032,.028,.042], 8, 6, C_EYE, 7);
 }

 const torsoR = rings[14], torsoM = M.basis(torsoR.side, torsoR.up, V.mul(torsoR.fwd, -1), torsoR.c);
 for (const s of [-1, 1]) {
  const foot = M.pt(torsoM, [s*0.22,-0.36,1.12]);
  addTube(dGeom, [[M.pt(torsoM,[s*.24,-.10,.35]),.14],[M.pt(torsoM,[s*.31,-.26,.58]),.105],[M.pt(torsoM,[s*.25,-.32,.92]),.065],[foot,.048]], 7, C_SCALE, 1);
  for (const k of [-1,0,1]) addTube(dGeom, [[foot,.020],[V.add(foot,[s*.02+k*.035,-.04,.12]),.014],[V.add(foot,[s*.03+k*.045,-.08,.21]),.004]], 5, C_HORN, 3);
 }
 addSphere(dGeom, torsoM, [0,.24,.04], [.29,.14,.36], 10, 6, C_LEATH, 10);
 addSphere(dGeom, torsoM, [0,.30,-.26], [.16,.12,.09], 8, 6, C_GOLD, 6);

 const f1 = sin(flap), f2 = sin(flap - 0.72), f3 = sin(flap - 1.35);
 for (const s of [-1, 1]) {
  const upAngle = (f1 * 0.56 * amp + 0.14) * (1 - tuck * 0.72) + s * bank * 0.28;
  const elbowLag = f2 * 0.42 * amp * (1 - tuck * 0.75);
  const tipLag = f3 * 0.38 * amp * (1 - tuck * 0.8);
  const sweep = 0.22 + tuck * 0.88 + boost * 0.28;
  const sh = M.pt(torsoM, [s * 0.30, 0.16, -0.28]);
  const el = V.add(sh, [s * (0.76 * (1 - tuck * 0.30)), sin(upAngle) * 0.72 - 0.04, 0.26 + sweep * 0.42]);
  const wr = V.add(el, [s * (0.94 * (1 - tuck * 0.35)), sin(upAngle + elbowLag * 0.75) * 0.92 + 0.14, -0.46 + sweep * 0.88]);
  const F0 = V.add(wr, [s * (1.38 * (1 - tuck * 0.28)), sin(upAngle + tipLag) * 0.86 + 0.08, 0.22 + sweep * 0.95]);
  const F1 = V.add(wr, [s * (1.06 * (1 - tuck * 0.30)), sin(upAngle + tipLag * 1.1) * 0.52 - 0.08, 0.88 + sweep * 0.72]);
  const F2 = V.add(wr, [s * (0.56 * (1 - tuck * 0.25)), sin(upAngle + elbowLag) * 0.26 - 0.16, 1.18 + sweep * 0.42]);
  const F3 = V.add(wr, [s * 0.10, sin(upAngle * 0.6) * 0.08 - 0.20, 1.16 + sweep * 0.22]);
  const B_hip = M.pt(torsoM, [s * 0.22, -0.02, 0.52]);
  if (s < 0) wingTipL = F0; else wingTipR = F0;

  addTube(dGeom, [[sh,.092],[el,.074],[wr,.064]], 7, C_SCALE, 1);
  addTube(dGeom, [[wr,.052],[V.mix(wr,F0,.5),.036],[F0,.014]], 6, C_HORN, 3);
  addTube(dGeom, [[wr,.036],[F1,.010]], 5, C_HORN, 3);
  addTube(dGeom, [[wr,.032],[F2,.009]], 5, C_HORN, 3);
  addTube(dGeom, [[wr,.028],[F3,.008]], 5, C_HORN, 3);
  addTube(dGeom, [[wr,.026],[V.add(wr,[s*.06,.08,-.18]),.016],[V.add(wr,[s*.09,.05,-.32]),.005]], 5, C_HORN, 3);

  const billow = (0.14 + 0.18 * max(0, -cos(flap)) * amp) * (1 - tuck * 0.5);
  const emitBay = (A0, A1, B0, B1, scallop) => {
   const nu = 5, nv = 5, v0 = dGeom.nv, i0 = dGeom.ni;
   for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    for (let i = 0; i <= nu; i++) {
     const u = i / nu, p = V.mix(V.mix(A0, A1, v), V.mix(B0, B1, v), u), root = V.mix(A0, B0, u);
     const arch = sin(u * PI) * v * v * scallop;
     p[0] = mix(p[0], root[0], arch);
     p[1] = mix(p[1], root[1], arch) + sin(u * PI) * sin(v * PI) * billow;
     p[2] = mix(p[2], root[2], arch);
     dGeom.vert(p, [0, 1, 0], C_WING, 0.72 + 0.28 * sin(u * PI), 4, u, v);
    }
   }
   const stw = nu + 1;
   for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = v0 + j*stw + i, b = a + stw;
    if (s > 0) dGeom.quad(a, b, b+1, a+1); else dGeom.quad(a, a+1, b+1, b);
   }
   dGeom.smoothNormals(v0, i0);
  };
  emitBay(wr, F0, wr, F1, 0.26); emitBay(wr, F1, wr, F2, 0.28); emitBay(wr, F2, el, F3, 0.24);
  emitBay(el, F3, sh, B_hip, 0.18); emitBay(sh, el, sh, wr, 0.08);
 }

 const kLean = 0.34 + tuck * 0.32 + boost * 0.18 - pitch * 0.15;
 const knightM = M.mul(torsoM, M.mul(M.tr(0, 0.36, -0.02), M.mul(M.rz(-bank * 0.22), M.mul(M.rx(-kLean), M.ry(-bank * 0.16)))));
 addSphere(dGeom, knightM, [0,.26,0], [.19,.25,.15], 10, 8, C_STEEL, 5);
 addSphere(dGeom, knightM, [0,.30,-.09], [.13,.15,.08], 8, 6, C_GOLD, 6);
 addSphere(dGeom, knightM, [0,.04,.02], [.18,.12,.16], 10, 6, C_STEEL, 5);
 for (const s of [-1, 1]) {
  addSphere(dGeom, knightM, [s*.22,.42,.01], [.11,.095,.12], 8, 6, C_STEEL, 5);
  addSphere(dGeom, knightM, [s*.24,.45,.01], [.09,.04,.11], 8, 4, C_GOLD, 6);
  addTube(dGeom, [[M.pt(torsoM,[s*.16,.34,.04]),.085],[M.pt(torsoM,[s*.27,.24,-.20]),.072],[M.pt(torsoM,[s*.26,.06,-.04]),.055]], 7, C_STEEL, 5);
 }
 const kHeadM = M.mul(knightM, M.mul(M.tr(0, 0.58, -0.02), M.rx(kLean * 0.55)));
 addSphere(dGeom, kHeadM, [0,.04,0], [.125,.145,.145], 10, 8, C_STEEL, 5);
 addSphere(dGeom, kHeadM, [0,.02,-.10], [.085,.09,.085], 8, 6, C_STEEL, 5);
 addSphere(dGeom, kHeadM, [0,.055,-.145], [.068,.018,.025], 6, 4, C_RUNE, 7);
 addBlade(dGeom, M.pt(kHeadM,[0,.16,0]), M.dir(kHeadM,[0,.45,.90]), M.dir(kHeadM,[1,0,0]), .14, .24, C_GOLD, 6);
 for (const s of [-1, 1]) addBlade(dGeom, M.pt(kHeadM,[s*.11,.07,-.01]), M.dir(kHeadM,[s*.42,.52,.74]), M.dir(kHeadM,[0,1,0]), .09, .28, C_GOLD, 6);

 const haL = M.pt(torsoM, [-.11,.34,-.28]), haR = M.pt(knightM, [.30,.26,-.24]);
 addTube(dGeom, [[M.pt(knightM,[-.21,.42,.02]),.062],[M.pt(knightM,[-.24,.24,-.18]),.052],[haL,.044]], 6, C_STEEL, 5);
 addTube(dGeom, [[M.pt(knightM,[.21,.42,.02]),.062],[M.pt(knightM,[.29,.24,.05]),.052],[haR,.046]], 6, C_STEEL, 5);
 addTube(dGeom, [[haL,.012],[M.pt(torsoM,[-.14,.36,-.68]),.011],[M.pt(headM,[-.14,.02,-.06]),.010]], 5, C_LEATH, 10);
 addTube(dGeom, [[M.pt(torsoM,[.11,.34,-.28]),.012],[M.pt(torsoM,[.14,.36,-.68]),.011],[M.pt(headM,[.14,.02,-.06]),.010]], 5, C_LEATH, 10);

 const lDir = V.norm(M.dir(knightM, [0.04, 0.16 - boost * 0.16 + breath * 0.18, -1.0]));
 addTube(dGeom, [[V.mad(haR,lDir,-.68),.026],[haR,.024],[V.mad(haR,lDir,.22),.072],[V.mad(haR,lDir,.34),.038],[V.mad(haR,lDir,1.35),.022],[V.mad(haR,lDir,2.05),.005]], 7, C_STEEL, 5);
 addBlade(dGeom, V.mad(haR, lDir, 1.35), lDir, [0, 1, 0], 0.10, 0.72, boost > 0.2 ? C_RUNE : C_GOLD, boost > 0.2 ? 7 : 6);
 {
  const p0 = V.mad(haR, lDir, 1.18), p1 = V.mad(haR, lDir, 1.34);
  const fl = sin(t * 20) * 0.08, fl2 = cos(t * 27) * 0.11;
  const v0 = dGeom.nv, i0 = dGeom.ni;
  const a = dGeom.vert(p0, [1,0,0], [0.85,0.12,0.14], 0.9, 9, 0, 0);
  const b = dGeom.vert(p1, [1,0,0], [0.85,0.12,0.14], 0.9, 9, 1, 0);
  const c = dGeom.vert(V.add(p1,[fl-bank*.20,-.06+fl2*.4,.52]), [1,0,0], [0.95,0.72,0.24], 1, 9, 1, 0.95);
  const d = dGeom.vert(V.add(p0,[fl*.6-bank*.16,-.14+fl2*.5,.42]), [1,0,0], [0.95,0.72,0.24], 1, 9, 0, 0.95);
  dGeom.quad(a, b, c, d); dGeom.smoothNormals(v0, i0);
 }

 cape.step(M.pt(knightM, [-0.21, 0.45, 0.08]), M.pt(knightM, [0.21, 0.45, 0.08]), st, t);
 cape.emit(dGeom);
 dGeom.upload();
}

// ======================== WORLD VFX (WINGTIP RIBBONS, DRAGON FIRE, SKY RINGS, TRAIN STEAM) ========================
const fxBuf = new Float32Array(7000 * 9);
let fxNV = 0;
const fxVB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fxVB); gl.bufferData(gl.ARRAY_BUFFER, fxBuf.byteLength, gl.DYNAMIC_DRAW);
const fxVAO = gl.createVertexArray(); gl.bindVertexArray(fxVAO);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 12);
gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 28);
gl.bindVertexArray(null);

const trails = [[], []], skimRibbons = [[], []], fireParts = [], steamParts = [], sprayParts = [];
const skimRipples = Array.from({ length: 6 }, () => ({ x: 0, z: 0, age: 9, str: 0 }));
const skimRipBuf = new Float32Array(24);
let skimRipIdx = 0, skimRipTimer = 0;
const fireLight = { on: 0, p: [0,0,0], c: [0,0,0] };
function clearSkimFX() {
 skimRibbons[0].length = 0; skimRibbons[1].length = 0; sprayParts.length = 0;
 for (let i = 0; i < 6; i++) { skimRipples[i].age = 9; skimRipples[i].str = 0; }
 skimRipBuf.fill(0);
}
function fxPush(p, c, u) {
 if (fxNV >= 7000) return;
 const o = fxNV++ * 9;
 fxBuf[o]=p[0]; fxBuf[o+1]=p[1]; fxBuf[o+2]=p[2];
 fxBuf[o+3]=c[0]; fxBuf[o+4]=c[1]; fxBuf[o+5]=c[2]; fxBuf[o+6]=c[3];
 fxBuf[o+7]=u[0]; fxBuf[o+8]=u[1];
}
function fxQuad(p0,p1,p2,p3, c0,c1,c2,c3, u0,u1,u2,u3) {
 fxPush(p0,c0,u0); fxPush(p1,c1,u1); fxPush(p2,c2,u2);
 fxPush(p0,c0,u0); fxPush(p2,c2,u2); fxPush(p3,c3,u3);
}

// ======================== PROCEDURAL WEB AUDIO SFX ========================
let sfxOn = true, sfx = null;
function initSFX() {
 if (sfx) return;
 try {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = new AC(), len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const master = ctx.createGain(); master.gain.value = 0.34; master.connect(ctx.destination);
  const ws = ctx.createBufferSource(); ws.buffer = buf; ws.loop = true;
  const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 340; wf.Q.value = 1.4;
  const wg = ctx.createGain(); wg.gain.value = 0; ws.connect(wf); wf.connect(wg); wg.connect(master); ws.start();
  const fs = ctx.createBufferSource(); fs.buffer = buf; fs.loop = true;
  const ff = ctx.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.value = 600;
  const fg = ctx.createGain(); fg.gain.value = 0; fs.connect(ff); ff.connect(fg); fg.connect(master); fs.start();
  const ss = ctx.createBufferSource(); ss.buffer = buf; ss.loop = true;
  const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1850; sf.Q.value = 0.85;
  const sg = ctx.createGain(); sg.gain.value = 0; ss.connect(sf); sf.connect(sg); sg.connect(master); ss.start();
  sfx = { ctx, master, wf, wg, ff, fg, sf, sg };
 } catch {}
}
function chimeRing() {
 if (!sfxOn || !sfx || sfx.ctx.state !== 'running') return;
 const now = sfx.ctx.currentTime;
 [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
  const o = sfx.ctx.createOscillator(), g = sfx.ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(freq, now + i * 0.045);
  g.gain.setValueAtTime(0.001, now + i * 0.045);
  g.gain.exponentialRampToValueAtTime(0.15, now + i * 0.045 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.045 + 0.5);
  o.connect(g); g.connect(sfx.master); o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.55);
 });
}
function wingWhoosh() {
 if (!sfxOn || !sfx || sfx.ctx.state !== 'running') return;
 const now = sfx.ctx.currentTime, o = sfx.ctx.createOscillator(), g = sfx.ctx.createGain();
 o.type = 'sine'; o.frequency.setValueAtTime(115, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.24);
 g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.20, now + 0.04); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
 o.connect(g); g.connect(sfx.master); o.start(now); o.stop(now + 0.30);
}

// ======================== 5 WORLDS + KANAWORKS LIVE VISUAL STUDIO STATE ========================
const WORLDS = {
 W: { idx: 0, name: '夏日鳥居海灣 · Summer Torii Bay', baseSpd: 26, maxSpd: 72,
      sunAz: 0.42, sunElDeg: 34, sunC: [3.4, 3.05, 2.50], sky: [0.16, 0.50, 0.92], hor: [0.64, 0.84, 0.96], gnd: [0.12, 0.48, 0.54],
      l2: V.norm([-0.55, 0.42, 0.72]), l2C: [0.62, 0.86, 1.05], l3: [0, -1, 0], l3C: [0.28, 0.78, 0.84], fogC: [0.58, 0.80, 0.94], fogD: 0.00085, bloom: 0.19 },
 E: { idx: 1, name: '夜景海港城 · Night Harbour', baseSpd: 34, maxSpd: 86,
      sunAz: 0.52, sunElDeg: 20, sunC: [1.90, 2.10, 2.75], sky: [0.22, 0.30, 0.62], hor: [0.58, 0.38, 0.36], gnd: [0.68, 0.42, 0.20],
      l2: V.norm([-0.6, 0.45, 0.65]), l2C: [0.85, 1.05, 1.65], l3: [0.1, -0.95, 0.1], l3C: [1.45, 0.78, 0.32], fogC: [0.24, 0.16, 0.22], fogD: 0.00050, bloom: 0.24 },
 S: { idx: 2, name: '日落雲海 · Sunset Cloud Sea', baseSpd: 36, maxSpd: 92,
      sunAz: -0.22, sunElDeg: 10, sunC: [3.4, 1.75, 0.62], sky: [0.26, 0.24, 0.60], hor: [0.95, 0.48, 0.32], gnd: [0.36, 0.22, 0.36],
      l2: V.norm([0.6, 0.3, 0.6]), l2C: [0.40, 0.34, 0.72], l3: [0, -1, 0], l3C: [0.62, 0.34, 0.26], fogC: [0.82, 0.44, 0.32], fogD: 0.00040, bloom: 0.28 },
 C: { idx: 3, name: '粉色花海 · Wildflower Meadow', baseSpd: 28, maxSpd: 74,
      sunAz: 0.46, sunElDeg: 36, sunC: [3.5, 3.1, 2.5], sky: [0.34, 0.60, 0.96], hor: [0.78, 0.84, 0.94], gnd: [0.50, 0.34, 0.40],
      l2: V.norm([-0.5, 0.4, 0.7]), l2C: [0.75, 0.68, 0.66], l3: [0, -1, 0], l3C: [0.58, 0.38, 0.46], fogC: [0.70, 0.80, 0.92], fogD: 0.00095, bloom: 0.18 },
 I: { idx: 4, name: '蒸汽火車峽谷 · Steam Train Valley', baseSpd: 26, maxSpd: 68,
      sunAz: 0.56, sunElDeg: 48, sunC: [3.2, 2.9, 2.4], sky: [0.34, 0.58, 0.88], hor: [0.66, 0.80, 0.88], gnd: [0.22, 0.40, 0.34],
      l2: V.norm([-0.5, 0.4, 0.7]), l2C: [0.48, 0.58, 0.68], l3: [0.1, -0.9, 0.1], l3C: [0.42, 0.56, 0.48], fogC: [0.60, 0.76, 0.86], fogD: 0.00110, bloom: 0.18 }
};

const fx = {
 water: true,
 shadow: true,
 godrays: true,
 skim: true,
 bokeh: true,
 clouds: true,
 komorebi: true,
 post: true,
 sunEl: 34,
 raysStr: 1.0,
 haze: 1.0,
 clarity: 1.0,
 bokehStr: 1.0,
 dof: 0.32,
 isAfter: true
};

const keys = {};
const mouse = { down: false, lx: 0, ly: 0, steerX: 0, steerY: 0, breath: false, boost: false };
const st = {
 worldId: 'W', hud: true, studioOpen: false, t: 0, trainZ: 180, ferryX: 38,
 pos: [2, 13.8, 128], vel: [0, 0, -26], yaw: -0.06, pitch: -0.04, roll: 0,
 bankSmooth: 0, pitchSmooth: 0, speed: 26, boost: 0, breath: 0, tuck: 0,
 flapPhase: 0, flapAmp: 0.68, flapImpulse: 0, ringBoost: 0, score: 0, rings: [],
 fps: 60, gpuMs: 16.6, fence: null, frameStart: 0, resScale: 1.0, slowFrames: 0
};

function getSunVec(w) {
 const el = (st.worldId === 'W' ? fx.sunEl : w.sunElDeg) * PI / 180;
 const ce = cos(el), se = sin(el);
 return V.norm([sin(w.sunAz) * ce, se, -cos(w.sunAz) * ce]);
}

function makeRings(id) {
 const list = [];
 let pts;
 if (id === 'W') {
  pts = [
   [1, 14, 62], [-18, 20, 12], [-22, 23, -48], [28, 28, -94],
   [94, 34, -84], [142, 42, -32], [116, 26, 36], [56, 22, 74],
   [-46, 28, 52], [-108, 32, -30]
  ];
 } else if (id === 'E') {
  pts = [[38,68,520],[52,58,400],[76,46,280],[50,42,160],[18,52,40],[-32,68,-70],[110,56,-140],[170,50,-140],[98,42,40]];
 } else if (id === 'S') {
  pts = [[0,62,-120],[-38,68,-230],[-72,56,-350],[-28,44,-470],[35,54,-590],[82,70,-710],[40,78,-830],[-25,58,-950],[-65,48,-1070],[0,64,-1190]];
 } else if (id === 'C') {
  pts = [];
  for (let i = 0; i < 10; i++) {
   const rx = sin(i * 0.65) * 95, rz = 160 - i * 44;
   pts.push([rx, max(meadowH(rx, rz), -6) + 13, rz]);
  }
 } else {
  pts = [[-16,14,100],[-12,16,30],[16,18,-40],[18,14,-110],[-14,15,-180],[-22,12,-250],[12,20,-310],[0,16,-20]];
 }
 pts.forEach((p, i) => list.push({ id: i, p, r: 9.5, dir: V.norm(V.sub(pts[(i + 1) % pts.length], p)), hit: false, fade: 1 }));
 return list;
}

let bannerT = 0;
function showBanner(text) {
 const el = document.getElementById('banner');
 el.textContent = text; el.classList.add('show');
 clearTimeout(bannerT); bannerT = setTimeout(() => el.classList.remove('show'), 2000);
}

function syncStudioUI() {
 document.getElementById('fxWater').checked = fx.water;
 document.getElementById('fxShadow').checked = fx.shadow;
 document.getElementById('fxRays').checked = fx.godrays;
 document.getElementById('fxSkim').checked = fx.skim;
 document.getElementById('fxBokeh').checked = fx.bokeh;
 document.getElementById('fxClouds').checked = fx.clouds;
 document.getElementById('fxKomorebi').checked = fx.komorebi;
 document.getElementById('fxPost').checked = fx.post;
 document.getElementById('slSun').value = fx.sunEl; document.getElementById('valSun').textContent = fx.sunEl + '°';
 document.getElementById('slRays').value = fx.raysStr; document.getElementById('valRays').textContent = fx.raysStr.toFixed(2);
 document.getElementById('slHaze').value = fx.haze; document.getElementById('valHaze').textContent = fx.haze.toFixed(2);
 document.getElementById('slClarity').value = fx.clarity; document.getElementById('valClarity').textContent = fx.clarity.toFixed(2);
 document.getElementById('slBokeh').value = fx.bokehStr; document.getElementById('valBokeh').textContent = fx.bokehStr.toFixed(2);
 document.getElementById('slDof').value = fx.dof; document.getElementById('valDof').textContent = fx.dof.toFixed(2);
 const allOn = fx.water && fx.shadow && fx.godrays && fx.skim && fx.bokeh && fx.clouds && fx.komorebi && fx.post;
 fx.isAfter = allOn;
 const bComp = document.getElementById('bCompare');
 bComp.textContent = allOn ? '✨ After 電影畫質' : '⬜ Before 原版背景';
 bComp.className = 'btn ' + (allOn ? 'compare-after' : 'compare-before');
 document.getElementById('btnAfter').className = allOn ? 'active-after' : '';
 document.getElementById('btnBefore').className = !allOn ? 'active-before' : '';
}

function setCompareMode(after) {
 fx.water = after; fx.shadow = after; fx.godrays = after; fx.skim = after; fx.bokeh = after; fx.clouds = after; fx.komorebi = after; fx.post = after;
 if (!after) clearSkimFX();
 fx.isAfter = after;
 syncStudioUI();
 showBanner(after ? '✨ After：KanaWorks 電影級光影全開' : '⬜ Before：未調校原版「青い床」背景');
}

function spawnWorld(id) {
 st.worldId = id;
 const w = WORLDS[id];
 st.score = 0; st.boost = 0; st.breath = 0; st.ringBoost = 0; st.roll = 0;
 st.bankSmooth = 0; st.pitchSmooth = 0; st.speed = w.baseSpd;
 trails[0].length = 0; trails[1].length = 0; fireParts.length = 0; steamParts.length = 0; clearSkimFX();
 cape.ready = false;
 if (id === 'W') { st.pos = [2, 13.8, 128]; st.yaw = -0.06; st.pitch = -0.04; st.ferryX = 36; }
 else if (id === 'E') { st.pos = [44, 72, 640]; st.yaw = 0.04; st.pitch = -0.07; }
 else if (id === 'S') { st.pos = [0, 68, 20]; st.yaw = 0; st.pitch = -0.04; }
 else if (id === 'C') { const y = max(meadowH(0, 150), -5) + 18; st.pos = [0, y, 150]; st.yaw = 0; st.pitch = -0.08; }
 else { st.trainZ = 148; st.pos = [-15, 13, 158]; st.yaw = 0.16; st.pitch = -0.05; }
 st.rings = makeRings(id);
 document.querySelectorAll('#worlds button').forEach(b => b.classList.toggle('on', b.dataset.w === id));
 showBanner('🐉 ' + w.name);
}

// ======================== RENDER TARGETS (WITH PLANAR REFLECTION, HALF-RES GOD RAYS & READABLE DEPTH) ========================
let W = 1280, H = 720, rtScene, rtRefl, rtRays, rtB0, rtB1, rtU0;
function resize() {
 const dpr = min(window.devicePixelRatio || 1, 1.5) * st.resScale;
 W = max(320, Math.round(cv.clientWidth * dpr / 2) * 2);
 H = max(180, Math.round(cv.clientHeight * dpr / 2) * 2);
 cv.width = W; cv.height = H;
 const rw = max(240, W >> 1), rh = max(135, H >> 1);
 if (!rtScene) {
  rtScene = new RT(W, H, 2);
  rtRefl  = new RT(rw, rh, 1);
  rtRays  = new RT(rw, rh, 0);
  rtB0 = new RT(rw, rh, 0);
  rtB1 = new RT(max(120, W >> 2), max(68, H >> 2), 0);
  rtU0 = new RT(rw, rh, 0);
 } else {
  rtScene.alloc(W, H);
  rtRefl.alloc(rw, rh);
  rtRays.alloc(rw, rh);
  rtB0.alloc(rw, rh);
  rtB1.alloc(max(120, W >> 2), max(68, H >> 2));
  rtU0.alloc(rw, rh);
 }
}
try {
 const dbg = gl.getExtension('WEBGL_debug_renderer_info');
 const ren = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
 if (/swiftshader|llvmpipe|software/i.test(ren)) st.resScale = 0.65;
} catch {}
resize();
addEventListener('resize', resize);

// ======================== FLIGHT PHYSICS & ANIMATION ========================
function step(dt) {
 const w = WORLDS[st.worldId];
 st.t += dt;
 const turnIn = ((keys['a'] || keys['arrowleft']) ? -1 : 0) + ((keys['d'] || keys['arrowright']) ? 1 : 0) + clamp(mouse.steerX, -1, 1);
 const pitchIn = ((keys['w'] || keys['arrowup']) ? 1 : 0) + ((keys['s'] || keys['arrowdown']) ? -1 : 0) + clamp(mouse.steerY, -1, 1);
 const wantBoost = !!(keys['shift'] || mouse.boost);
 const wantBreath = !!(keys[' '] || mouse.breath);
 if (keys['e'] && st.flapImpulse < 0.2) { st.flapImpulse = 1.0; wingWhoosh(); }
 mouse.steerX *= Math.pow(0.05, dt); mouse.steerY *= Math.pow(0.05, dt);
 st.flapImpulse = max(0, st.flapImpulse - dt * 2.2);
 st.ringBoost = max(0, st.ringBoost - dt * 0.9);

 st.bankSmooth = mix(st.bankSmooth, clamp(turnIn, -1, 1), 1 - exp(-dt * 6.5));
 st.pitchSmooth = mix(st.pitchSmooth, clamp(pitchIn, -1, 1), 1 - exp(-dt * 6.5));
 st.boost = mix(st.boost, (wantBoost || st.ringBoost > 0.2) ? 1 : 0, 1 - exp(-dt * 5.5));
 st.breath = mix(st.breath, wantBreath ? 1 : 0, 1 - exp(-dt * 9.0));

 st.yaw += st.bankSmooth * 1.48 * dt;
 st.pitch = clamp(st.pitch + st.pitchSmooth * 1.18 * dt, -0.92, 0.88);
 if (abs(pitchIn) < 0.05) st.pitch *= Math.pow(0.72, dt);
 st.roll = mix(st.roll, st.bankSmooth * 0.78, 1 - exp(-dt * 7.0));

 const diveAccel = -sin(st.pitch) * 26.0;
 const targetSpd = clamp(w.baseSpd + st.boost * (w.maxSpd - w.baseSpd) * 0.88 + st.ringBoost * 16 + diveAccel * 0.5, w.baseSpd * 0.52, w.maxSpd);
 st.speed = mix(st.speed, targetSpd, 1 - exp(-dt * 2.6));

 const cp = cos(st.pitch), sp = sin(st.pitch), sy = sin(st.yaw), cy = cos(st.yaw);
 const fwd = [sy * cp, sp, -cy * cp];
 st.vel = [fwd[0] * st.speed, fwd[1] * st.speed + st.flapImpulse * 14, fwd[2] * st.speed];
 st.pos[0] += st.vel[0] * dt; st.pos[1] += st.vel[1] * dt; st.pos[2] += st.vel[2] * dt;

 if (st.worldId === 'W') {
  st.ferryX += 8.2 * dt; if (st.ferryX > 220) st.ferryX = -165;
  st.pos[0] = clamp(st.pos[0], -360, 360);
  st.pos[2] = clamp(st.pos[2], -360, 210);
  const g = max(bayH(st.pos[0], st.pos[2]) + 5.5, 4.8);
  if (st.pos[1] < g) { st.pos[1] = g; if (st.pitch < 0) st.pitch *= 0.5; }
  st.pos[1] = min(st.pos[1], 195);
 } else if (st.worldId === 'E') {
  const g = max(cityH(st.pos[0], st.pos[2]) + 9, 6);
  if (st.pos[1] < g) { st.pos[1] = g; if (st.pitch < 0) st.pitch *= 0.5; }
  st.pos[1] = min(st.pos[1], 320);
  st.pos[0] = clamp(st.pos[0], -460, 420);
  st.pos[2] = clamp(st.pos[2], -460, 860);
 } else if (st.worldId === 'S') {
  st.pos[1] = clamp(st.pos[1], -120, 220);
 } else if (st.worldId === 'C') {
  st.pos[0] = clamp(st.pos[0], -420, 420); st.pos[2] = clamp(st.pos[2], -420, 420);
  const g = max(meadowH(st.pos[0], st.pos[2]), -6.5) + 4.5;
  if (st.pos[1] < g) { st.pos[1] = g; if (st.pitch < 0) st.pitch *= 0.5; }
  st.pos[1] = min(st.pos[1], g + 165);
 } else if (st.worldId === 'I') {
  st.trainZ -= 24 * dt; if (st.trainZ < -320) st.trainZ = 300;
  st.pos[0] = clamp(st.pos[0], -220, 220); st.pos[2] = clamp(st.pos[2], -340, 340);
  const g = max(trainH(st.pos[0], st.pos[2]) + 5.5, -28);
  if (st.pos[1] < g) { st.pos[1] = g; if (st.pitch < 0) st.pitch *= 0.5; }
  st.pos[1] = min(st.pos[1], 145);
  if (steamParts.length < 90 && Math.random() < 0.75) {
   steamParts.push({ p: [(Math.random() - 0.5) * 0.8, 5.8, st.trainZ - 7.8], v: [(Math.random() - 0.5) * 2.5, 5.5 + Math.random() * 3.5, 8 + Math.random() * 4], age: 0, life: 2.2 + Math.random() * 1.4, size: 1.4 + Math.random() });
  }
 }

 const diving = clamp(-st.pitch * 1.15 + st.boost * 0.72, 0, 1);
 st.tuck = mix(st.tuck, diving, 1 - exp(-dt * 4.5));
 st.flapPhase += dt * (4.2 + clamp(st.pitch, 0, 1) * 3.4 + st.flapImpulse * 6.0 + st.boost * 1.4);
 st.flapAmp = mix(st.flapAmp, clamp(0.42 + clamp(st.pitch, 0, 1) * 0.45 + st.flapImpulse * 0.55 - diving * 0.35, 0.14, 1.1), 1 - exp(-dt * 5));

 for (const rg of st.rings) {
  if (rg.hit) { rg.fade = max(0, rg.fade - dt * 1.8); continue; }
  const d = V.len(V.sub(st.pos, rg.p));
  const aim = V.dot(V.norm(V.sub(rg.p, st.pos)), fwd);
  if (d < rg.r * 1.25 || (st.breath > 0.35 && d < rg.r * 4.8 && aim > 0.90)) {
   rg.hit = true; st.score++; st.ringBoost = 1.1; chimeRing();
   if (st.rings.every(r => r.hit)) setTimeout(() => { st.rings = makeRings(st.worldId); showBanner('✨ 符文環已全數點亮！'); }, 1200);
  }
 }

 if (sfx && sfx.ctx.state === 'running') {
  const sn = clamp(st.speed / w.maxSpd, 0, 1.2), on = sfxOn ? 1 : 0;
  sfx.wf.frequency.setTargetAtTime(220 + sn * 680 + st.boost * 240, sfx.ctx.currentTime, 0.08);
  sfx.wg.gain.setTargetAtTime(on * (0.06 + sn * 0.22 + st.boost * 0.14), sfx.ctx.currentTime, 0.08);
  sfx.ff.frequency.setTargetAtTime(420 + st.breath * 920, sfx.ctx.currentTime, 0.05);
  sfx.fg.gain.setTargetAtTime(on * st.breath * 0.42, sfx.ctx.currentTime, 0.05);
 }

 for (let i = steamParts.length - 1; i >= 0; i--) {
  const p = steamParts[i]; p.age += dt;
  if (p.age >= p.life) { steamParts.splice(i, 1); continue; }
  p.p[0] += p.v[0] * dt; p.p[1] += p.v[1] * dt; p.p[2] += p.v[2] * dt;
  p.v[1] *= 0.97;
 }
}

// ======================== MULTI-PASS SCENE RENDERER (PLANAR REFLECTION + CONTACT/DRAGON SHADOWS + BOKEH + DOF + BLOOM) ========================
function drawScenePass(vpPass, camPos, camW, F, asp, w, wd, sun, sunC, fogC, dragonM, dragShadU, isRefl, clipY, waterY) {
 const ferryPos = [st.ferryX, 0.0, -56.0];
 const haze = fx.clouds ? fx.haze : 0.35;

 gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
 fsq(pSky, {
  uCamM: camW, uEye: camPos, uSun: sun, uSunC: sunC, uF: F, uAsp: asp, uT: st.t,
  uReflY: isRefl ? waterY : -9999.0, uFxClouds: fx.clouds ? 1.0 : 0.0, uHaze: haze, uWorld: w.idx
 });

 gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
 const worldUni = {
  uVP: vpPass, uM: M.id(), uEye: camPos, uSun: sun, uSunC: sunC,
  uSky: w.sky, uHor: w.hor, uGnd: w.gnd, uFogC: fogC, uFogD: w.fogD, uT: st.t,
  uClipY: clipY, uIsRefl: isRefl ? 1.0 : 0.0, uFxKomorebi: fx.komorebi ? 1.0 : 0.0,
  uFxWater: fx.water ? 1.0 : 0.0, uFxShadow: fx.shadow ? 1.0 : 0.0, uHaze: haze, uWorld: w.idx,
  ...dragShadU
 };
 if (wd.mesh && wd.mesh.count > 0) {
  pWorld.use(worldUni);
  gl.bindVertexArray(wd.mesh.vao); gl.drawElements(gl.TRIANGLES, wd.mesh.count, gl.UNSIGNED_INT, 0);
 }
 if (st.worldId === 'W') {
  const fm = getFerryMesh();
  const ferryBob = sin(st.t * 1.4) * 0.14;
  pWorld.use({ ...worldUni, uM: M.mul(M.tr(ferryPos[0], ferryBob, ferryPos[2]), M.rx(sin(st.t * 1.1) * 0.02)) });
  gl.bindVertexArray(fm.vao); gl.drawElements(gl.TRIANGLES, fm.count, gl.UNSIGNED_INT, 0);
  const rm = getRowboatMesh();
  pWorld.use({ ...worldUni, uM: M.mul(M.tr(-11.5, 0.10 + sin(st.t * 1.8) * 0.12, 92.0), M.mul(M.ry(0.28 + sin(st.t * 0.7) * 0.05), M.rz(sin(st.t * 1.5) * 0.05))) });
  gl.bindVertexArray(rm.vao); gl.drawElements(gl.TRIANGLES, rm.count, gl.UNSIGNED_INT, 0);
 } else if (st.worldId === 'I') {
  const tm = getTrainMesh();
  pWorld.use({ ...worldUni, uM: M.tr(0, 0, st.trainZ) });
  gl.bindVertexArray(tm.vao); gl.drawElements(gl.TRIANGLES, tm.count, gl.UNSIGNED_INT, 0);
 }

 if (wd.foliage.length > 0) {
  pFoliage.use({
   uVP: vpPass, uEye: camPos, uSun: sun, uSunC: sunC, uSky: w.sky, uHor: w.hor, uGnd: w.gnd,
   uFogC: fogC, uFogD: w.fogD, uT: st.t, uClipY: clipY, uIsRefl: isRefl ? 1.0 : 0.0,
   uHaze: haze, uWindOn: fx.komorebi ? 1.0 : 0.0
  });
  for (const batch of wd.foliage) {
   if (batch.instCount <= 0) continue;
   gl.bindVertexArray(batch.vao);
   gl.drawElementsInstanced(gl.TRIANGLES, batch.idxCount, gl.UNSIGNED_INT, 0, batch.instCount);
  }
 }

 pDragon.use({
  uVP: vpPass, uM: dragonM, uEyeO: camPos, uSun: sun, uSunC: sunC, uSky: w.sky, uHor: w.hor, uGnd: w.gnd,
  uL2: w.l2, uL2C: w.l2C, uL3: w.l3, uL3C: w.l3C,
  uPt: fireLight.on > 0.02 ? [...fireLight.p, 3.0] : [0,0,0,0],
  uPtC: fireLight.on > 0.02 ? fireLight.c : [0,0,0],
  uT: st.t, uBreath: st.breath, uBoost: st.boost,
  uClipY: clipY, uIsRefl: isRefl ? 1.0 : 0.0
 });
 gl.bindVertexArray(dGeom.vao);
 gl.drawElements(gl.TRIANGLES, dGeom.ni, gl.UNSIGNED_INT, 0);
}

function render(dt) {
 const w = WORLDS[st.worldId];
 const wd = getWorldData(st.worldId);
 const asp = W / H;
 const R_drag = M.mul(M.ry(-st.yaw), M.mul(M.rx(st.pitch), M.rz(-st.roll)));
 const dragonM = M.mul(M.tr(...st.pos), R_drag);

 // Live world-space forward/right vectors + wingbeat state for dynamic sun-projected dragon shadow!
 const dFwd = V.norm([-dragonM[8], -dragonM[9], -dragonM[10]]);
 const dRt  = V.norm([ dragonM[0],  dragonM[1],  dragonM[2]]);
 const dragShadU = {
  uDragPos: st.pos,
  uDragFwd: dFwd,
  uDragRt: dRt,
  uDragAnim: [st.flapPhase, st.flapAmp, st.tuck, 1.0]
 };

 const backDist = 5.4 + st.boost * 1.15;
 const upOff = 1.65 - st.pitch * 0.35;
 const camR = M.mul(M.ry(-st.yaw), M.mul(M.rx(st.pitch * 0.86 - 0.08), M.rz(-st.roll * 0.42)));
 const camPos = V.add(st.pos, M.dir(camR, [0, upOff, backDist]));
 const F = mix(1.42, 1.10, clamp(st.boost * 0.75 + max(0, -st.pitch) * 0.45, 0, 1));
 const camW = [...camR.slice(0, 12), camPos[0], camPos[1], camPos[2], 1];
 const vp = M.mul(M.persp(F, asp, 0.15, 6000), M.invRigid(camW));

 const sun = getSunVec(w);
 const lowSun = st.worldId === 'W' ? sstep(0.45, 0.14, sun[1]) : 0;
 const sunC = st.worldId === 'W' ? V.mix(w.sunC, [4.2, 2.0, 0.95], lowSun) : w.sunC;
 const fogC = st.worldId === 'W' ? V.mix(w.fogC, [1.05, 0.64, 0.46], lowSun) : w.fogC;

 buildDragonKnight(st, st.t);
 const wL = M.pt(dragonM, wingTipL), wR = M.pt(dragonM, wingTipR);
 for (let s = 0; s < 2; s++) {
  const tr = trails[s], p = s ? wR : wL;
  if (tr.length && V.len(V.sub(p, tr[0].p)) > 25) tr.length = 0;
  tr.unshift({ p }); if (tr.length > 26) tr.pop();
 }

 // Step 3 (Jackmudr Workflow): Low-Altitude Dragon Water-Skim Ripples, Twin Rooster-Tail Spray Curtains & Droplets!
 let skimK = 0;
 for (let i = 0; i < 6; i++) {
  const rp = skimRipples[i];
  if (rp.str > 0.005) {
   rp.age += dt;
   if (rp.age > 2.6) rp.str = 0;
  }
  const o = i * 4;
  skimRipBuf[o] = rp.x; skimRipBuf[o + 1] = rp.z; skimRipBuf[o + 2] = rp.age; skimRipBuf[o + 3] = fx.skim ? rp.str : 0;
 }
 if (wd.water && fx.skim && fx.water) {
  const wy = wd.water.waterY;
  const altW = st.pos[1] - wy;
  const overWater = st.worldId !== 'W' || bayH(st.pos[0], st.pos[2]) < 1.2;
  if (altW < 14.5 && overWater) {
   skimK = sstep(14.5, 3.0, altW) * clamp(st.speed / 20.0, 0.55, 1.35);
   skimRipTimer -= dt;
   if (skimRipTimer <= 0 && skimK > 0.12) {
    skimRipTimer = 0.24;
    const rp = skimRipples[skimRipIdx];
    const mode = skimRipIdx % 3;
    skimRipIdx = (skimRipIdx + 1) % 6;
    if (mode === 0) {
     // Forward bow/downwash expanding concentric ripple ring right in front of the dragon!
     rp.x = st.pos[0] + dFwd[0] * 7.2; rp.z = st.pos[2] + dFwd[2] * 7.2; rp.str = skimK * 1.15;
    } else if (mode === 1) {
     rp.x = wL[0] + dFwd[0] * 4.5; rp.z = wL[2] + dFwd[2] * 4.5; rp.str = skimK * 0.96;
    } else {
     rp.x = wR[0] + dFwd[0] * 4.5; rp.z = wR[2] + dFwd[2] * 4.5; rp.str = skimK * 0.96;
    }
    rp.age = 0.02;
   }
   // Twin rising sea-spray rooster-tail ribbons anchored on water beneath left & right wingtips!
   for (let s = 0; s < 2; s++) {
    const rb = skimRibbons[s], tip = s ? wR : wL, dirS = s ? 1 : -1;
    const bot = [tip[0] + dRt[0] * dirS * 0.45, wy + 0.08, tip[2] + dRt[2] * dirS * 0.45];
    const top = [bot[0] + dRt[0] * dirS * (1.35 + skimK * 0.9), wy + 0.45 + skimK * 2.15, bot[2] + dRt[2] * dirS * (1.35 + skimK * 0.9)];
    if (rb.length && V.len(V.sub(bot, rb[0].bot)) > 24) rb.length = 0;
    rb.unshift({ bot, top, k: skimK });
    if (rb.length > 20) rb.pop();
   }
   // Billowing sunlit water-spray mist puffs & arcing sea droplets kicked up from both wingtips + downwash!
   const nEmit = skimK > 0.45 ? 3 : 2;
   for (let k = 0; k < nEmit; k++) {
    if (sprayParts.length > 130) sprayParts.shift();
    const side = k === 0 ? -1 : k === 1 ? 1 : (Math.random() < 0.5 ? -1 : 1);
    const baseTip = side < 0 ? wL : wR;
    const isDrop = k === 2;
    const px = baseTip[0] + dFwd[0] * (1.8 + Math.random() * 2.8) + dRt[0] * side * (0.4 + Math.random() * 0.8);
    const pz = baseTip[2] + dFwd[2] * (1.8 + Math.random() * 2.8) + dRt[2] * side * (0.4 + Math.random() * 0.8);
    const outSpd = (3.8 + Math.random() * 5.8) * skimK * side;
    const upSpd = (isDrop ? (5.2 + Math.random() * 4.8) : (2.6 + Math.random() * 3.4)) * skimK;
    sprayParts.push({
     p: [px, wy + 0.20, pz],
     v: [st.vel[0] * 0.36 + dRt[0] * outSpd, upSpd, st.vel[2] * 0.36 + dRt[2] * outSpd],
     age: 0, life: isDrop ? (0.45 + Math.random() * 0.32) : (0.58 + Math.random() * 0.38),
     size: isDrop ? (0.18 + Math.random() * 0.16) : (0.52 + Math.random() * 0.42),
     drop: isDrop
    });
   }
  } else {
   for (let s = 0; s < 2; s++) if (skimRibbons[s].length) skimRibbons[s].pop();
  }
 } else {
  if (sprayParts.length || skimRibbons[0].length || skimRibbons[1].length) clearSkimFX();
 }
 for (let i = sprayParts.length - 1; i >= 0; i--) {
  const sp = sprayParts[i]; sp.age += dt;
  if (sp.age >= sp.life) { sprayParts.splice(i, 1); continue; }
  sp.v[1] -= (sp.drop ? 14.5 : 6.8) * dt;
  sp.p[0] += sp.v[0] * dt; sp.p[1] += sp.v[1] * dt; sp.p[2] += sp.v[2] * dt;
  sp.v[0] *= 0.965; sp.v[2] *= 0.965;
 }
 if (sfx && sfx.sg) {
  const now = sfx.ctx.currentTime;
  sfx.sg.gain.setTargetAtTime(sfxOn ? skimK * 0.22 : 0, now, 0.08);
  sfx.sf.frequency.setTargetAtTime(1400 + skimK * 1100, now, 0.08);
 }

 const wMouth = M.pt(dragonM, mouthPos), wDir = V.norm(M.dir(dragonM, mouthDir));
 if (st.breath > 0.08) {
  for (let i = 0; i < 4; i++) {
   if (fireParts.length > 150) fireParts.shift();
   const dir = V.norm([wDir[0]+(Math.random()-.5)*.15, wDir[1]+(Math.random()-.5)*.15, wDir[2]+(Math.random()-.5)*.15]);
   fireParts.push({ p: V.mad(wMouth, wDir, 0.25 + Math.random() * 0.4), v: V.add(st.vel, V.mul(dir, 46 + Math.random() * 24)), age: 0, life: 0.42 + Math.random() * 0.34, size: 0.30 + Math.random() * 0.22 });
  }
  const fl = 0.85 + 0.3 * sin(st.t * 45);
  fireLight.on = 1; fireLight.p = V.mad(wMouth, wDir, 2.2); fireLight.c = [18 * st.breath * fl, 6.2 * st.breath * fl, 1.1 * st.breath * fl];
 } else fireLight.on *= 0.82;
 for (let i = fireParts.length - 1; i >= 0; i--) {
  const f = fireParts[i]; f.age += dt;
  if (f.age >= f.life) { fireParts.splice(i, 1); continue; }
  f.p[0] += f.v[0]*dt; f.p[1] += f.v[1]*dt + 2.8*dt*f.age; f.p[2] += f.v[2]*dt;
  f.v[0]*=0.96; f.v[1]*=0.96; f.v[2]*=0.96;
 }

 // ---- PASS 0: REAL-TIME PLANAR WATER REFLECTION PASS ----
 if (wd.water && fx.water) {
  const wy = wd.water.waterY;
  const vpRefl = M.mul(vp, M.reflY(wy));
  rtRefl.bind([0, 0, 0, 1]);
  drawScenePass(vpRefl, camPos, camW, F, asp, w, wd, sun, sunC, fogC, dragonM, dragShadU, true, wy - 0.35, wy);
 }

 // ---- PASS 1: MAIN HDR SCENE PASS ----
 rtScene.bind([0, 0, 0, 1]);
 drawScenePass(vp, camPos, camW, F, asp, w, wd, sun, sunC, fogC, dragonM, dragShadU, false, -9999.0, 0.0);

 // 1b. Optical Depth-Graded Water Mesh + Live Dragon Shadow, Pier Contact Shadow & Water-Skim Ripples!
 if (wd.water) {
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  pWater.use({
   uVP: vp, uRefl: rtRefl.tex, uEye: camPos, uSun: sun, uSunC: sunC,
   uSky: w.sky, uHor: w.hor, uFogC: fogC, uFerryPos: [st.ferryX, 0.0, -56.0],
   uRes: [W, H], uT: st.t, uFogD: w.fogD, uFxWater: fx.water ? 1.0 : 0.0, uFxShadow: fx.shadow ? 1.0 : 0.0,
   uFxSkim: fx.skim ? 1.0 : 0.0, uSkimRipples: skimRipBuf,
   uClarity: fx.clarity, uHaze: fx.clouds ? fx.haze : 0.35, uWaterY: wd.water.waterY, uWorld: w.idx,
   ...dragShadU
  });
  gl.bindVertexArray(wd.water.vao);
  gl.drawElements(gl.TRIANGLES, wd.water.count, gl.UNSIGNED_INT, 0);
 }

 // 1c. 9,000 GPU-Instanced Sea-Surface Bokeh Glints
 const camRt = [camW[0], camW[1], camW[2]], camUp = [camW[4], camW[5], camW[6]];
 if (wd.bokeh && fx.bokeh && fx.bokehStr > 0.01) {
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(false);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  pBokeh.use({
   uVP: vp, uEye: camPos, uCamRt: camRt, uCamUp: camUp, uSun: sun, uSunC: sunC,
   uT: st.t, uBokehStr: fx.bokehStr, uDof: fx.post ? fx.dof : 0.2,
   uWaterY: wd.water ? wd.water.waterY : 0.0, uWorld: w.idx
  });
  gl.bindVertexArray(wd.bokeh.vao);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, wd.bokeh.count);
  gl.depthMask(true); gl.disable(gl.BLEND);
 }

 // 1d. Additive World VFX (Wingtip Trails, Water-Skim Rooster-Tail Curtains & Spray, Fire, Steam, Sky Rings)
 fxNV = 0;
 const spdK = clamp((st.speed / w.baseSpd - 0.55) * 0.75 + st.boost * 0.9, 0.14, 1.3);
 for (let s = 0; s < 2; s++) {
  const tr = trails[s];
  for (let i = 0; i < tr.length - 1; i++) {
   const a = tr[i].p, b = tr[i+1].p, u0 = i/(tr.length-1), u1 = (i+1)/(tr.length-1);
   const side = V.norm(V.cross(V.norm(V.sub(b, a)), V.norm(V.sub(camPos, a))));
   const w0 = (0.045 + 0.16 * u0) * (1 + st.boost * 0.65), w1 = (0.045 + 0.16 * u1) * (1 + st.boost * 0.65);
   const a0 = (1-u0)*(1-u0) * 0.36 * spdK, a1 = (1-u1)*(1-u1) * 0.36 * spdK;
   const col = st.boost > 0.15 ? [1.6, 0.95, 0.45] : [0.85, 0.94, 1.15];
   fxQuad(V.mad(a,side,-w0), V.mad(a,side,w0), V.mad(b,side,w1), V.mad(b,side,-w1), [...col,a0],[...col,a0],[...col,a1],[...col,a1], [u0,0],[u0,1],[u1,1],[u1,0]);
  }
 }
 // Twin Wingtip Water-Skim Rooster-Tail Spray Curtains!
 const sprayTint = w.idx === 1 ? [0.55, 0.78, 1.15] : w.idx === 2 ? [1.35, 0.92, 0.68] : [0.88, 1.16, 1.24];
 for (let s = 0; s < 2; s++) {
  const rb = skimRibbons[s];
  for (let i = 0; i < rb.length - 1; i++) {
   const u0 = i / (rb.length - 1), u1 = (i + 1) / (rb.length - 1);
   const a0 = (1 - u0) * (1 - u0) * rb[i].k * 0.42;
   const a1 = (1 - u1) * (1 - u1) * rb[i + 1].k * 0.42;
   fxQuad(rb[i].bot, rb[i].top, rb[i + 1].top, rb[i + 1].bot, [...sprayTint, a0], [...sprayTint, a0 * 0.6], [...sprayTint, a1 * 0.6], [...sprayTint, a1], [u0, 0.1], [u0, 0.85], [u1, 0.85], [u1, 0.1]);
  }
 }
 // Sparkling Water-Spray Mist Plumes & Sunlit Sea Droplets!
 for (const sp of sprayParts) {
  const u = sp.age / sp.life;
  const r = sp.size * (sp.drop ? (0.85 + u * 0.9) : (0.75 + u * 2.5));
  const al = -(1 - u) * sin(u * PI) * (sp.drop ? 0.68 : 0.34);
  const col = sp.drop ? [sprayTint[0] * 1.45, sprayTint[1] * 1.42, sprayTint[2] * 1.38] : sprayTint;
  const rx = V.mul(camRt, r), ry = V.mul(camUp, r);
  fxQuad(V.sub(V.sub(sp.p,rx),ry), V.sub(V.add(sp.p,rx),ry), V.add(V.add(sp.p,rx),ry), V.add(V.sub(sp.p,rx),ry), [...col,al],[...col,al],[...col,al],[...col,al], [-1,-1],[1,-1],[1,1],[-1,1]);
 }
 for (const f of fireParts) {
  const u = f.age / f.life, r = f.size * (0.65 + u * 3.4);
  const col = u < 0.25 ? V.mix([7.5,5.4,2.2],[5.8,1.9,0.25],u/.25) : u < 0.65 ? V.mix([5.8,1.9,0.25],[2.6,0.35,0.05],(u-.25)/.4) : V.mix([2.6,0.35,0.05],[0.45,0.06,0.02],(u-.65)/.35);
  const al = -(1 - u*u) * (0.55 + 0.45 * sin(u * PI));
  const rx = V.mul(camRt, r), ry = V.mul(camUp, r);
  fxQuad(V.sub(V.sub(f.p,rx),ry), V.sub(V.add(f.p,rx),ry), V.add(V.add(f.p,rx),ry), V.add(V.sub(f.p,rx),ry), [...col,al],[...col,al],[...col,al],[...col,al], [-1,-1],[1,-1],[1,1],[-1,1]);
 }
 for (const s of steamParts) {
  const u = s.age / s.life, r = s.size * (0.9 + u * 3.6);
  const al = -(1 - u) * 0.34 * sin(u * PI);
  const rx = V.mul(camRt, r), ry = V.mul(camUp, r), col = [1.05, 1.08, 1.15];
  fxQuad(V.sub(V.sub(s.p,rx),ry), V.sub(V.add(s.p,rx),ry), V.add(V.add(s.p,rx),ry), V.add(V.sub(s.p,rx),ry), [...col,al],[...col,al],[...col,al],[...col,al], [-1,-1],[1,-1],[1,1],[-1,1]);
 }
 const segs = 26;
 for (const rg of st.rings) {
  if (rg.hit && rg.fade <= 0) continue;
  const sc = rg.hit ? 1 + (1 - rg.fade) * 0.85 : 1 + 0.04 * sin(st.t * 3.5 + rg.id);
  const R = rg.r * sc, rw = rg.r * (rg.hit ? 0.14 : 0.09), al = rg.hit ? rg.fade * 1.4 : 0.82;
  const col = rg.hit ? [1.2, 3.6, 4.5] : [3.2, 1.95, 0.55];
  const fw = rg.dir, rt = V.norm(V.cross(fw, [0,1,0])), up2 = V.cross(rt, fw);
  for (let i = 0; i < segs; i++) {
   const a0 = i/segs*TAU + st.t*0.8, a1 = (i+1)/segs*TAU + st.t*0.8;
   const d0 = V.add(V.mul(rt,cos(a0)), V.mul(up2,sin(a0))), d1 = V.add(V.mul(rt,cos(a1)), V.mul(up2,sin(a1)));
   const p = 0.72 + 0.28 * sin(a0 * 3 - st.t * 4), cA = [col[0]*p, col[1]*p, col[2]*p, al];
   fxQuad(V.mad(rg.p,d0,R-rw), V.mad(rg.p,d0,R+rw), V.mad(rg.p,d1,R+rw), V.mad(rg.p,d1,R-rw), cA,cA,cA,cA, [0,0],[0,1],[1,1],[1,0]);
  }
 }
 if (fxNV > 0) {
  gl.bindBuffer(gl.ARRAY_BUFFER, fxVB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fxBuf.subarray(0, fxNV * 9));
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  pFX.use({ uVP: vp, uT: st.t });
  gl.bindVertexArray(fxVAO); gl.drawArrays(gl.TRIANGLES, 0, fxNV);
  gl.depthMask(true); gl.disable(gl.BLEND);
 }

 // ---- PASS 2: HALF-RES VOLUMETRIC GOD RAYS + DUAL-KAWASE HDR BLOOM + LAYERED BAY MIST + ACES GRADING ----
 gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
 if (fx.godrays && fx.raysStr > 0.01) {
  const camFwd = [-camW[8], -camW[9], -camW[10]];
  const sx = V.dot(sun, camRt), sy = V.dot(sun, camUp), sz = V.dot(sun, camFwd);
  const sunVis = sstep(0.05, 0.45, sz);
  const denom = max(sz, 0.18);
  const sunUV = [0.5 + 0.5 * (sx * F / (asp * denom)), 0.5 + 0.5 * (sy * F / denom)];
  rtRays.bind();
  fsq(pGodRays, {
   uDepth: rtScene.depthTex, uCamM: camW, uSun: sun, uSunUV: sunUV, uSunVis: sunVis,
   uF: F, uAsp: asp, uT: st.t, uRaysStr: fx.raysStr, uWorld: w.idx
  });
 }
 if (fx.post) {
  rtB0.bind(); fsq(pBloomDown, { uC: rtScene.tex, uPx: [1 / W, 1 / H], uTh: 1.02 });
  rtB1.bind(); fsq(pBloomDown, { uC: rtB0.tex, uPx: [1 / rtB0.w, 1 / rtB0.h], uTh: 0.0 });
  rtU0.bind(); fsq(pBloomUp, { uC: rtB1.tex, uB: rtB0.tex, uPx: [1 / rtB1.w, 1 / rtB1.h] });
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
 fsq(pFinal, {
  uC: rtScene.tex, uB: rtU0.tex, uDepth: rtScene.depthTex, uRays: rtRays.tex,
  uCamM: camW, uEye: camPos, uSun: sun, uPx: [1 / W, 1 / H],
  uBloom: w.bloom, uBoost: st.boost, uVig: 0.20, uSat: 1.10,
  uDof: fx.dof, uFocusDist: backDist + 2.5, uPostOn: fx.post ? 1.0 : 0.0,
  uF: F, uAsp: asp, uT: st.t, uWaterY: wd.water ? wd.water.waterY : 0.0,
  uFxRays: fx.godrays ? 1.0 : 0.0, uRaysStr: fx.raysStr, uHaze: fx.clouds ? fx.haze : 0.45,
  uWorld: w.idx
 });
}

// ======================== MAIN LOOP + UI WIRING ========================
let lastTs = 0, hudTick = 0;
function loop(ts) {
 requestAnimationFrame(loop);
 if (gl.isContextLost()) return;
 if (st.fence) {
  if (gl.clientWaitSync(st.fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
  gl.deleteSync(st.fence); st.fence = null;
  const ms = max(1, performance.now() - st.frameStart);
  st.gpuMs = mix(st.gpuMs, ms, 0.15);
  st.fps = mix(st.fps, 1000 / max(ms, 16.6), 0.15);
  if (ms > 75 && st.resScale > 0.5 && ++st.slowFrames > 5) { st.slowFrames = 0; st.resScale = 0.5; resize(); }
 }
 const dt = clamp((ts - (lastTs || ts)) * 0.001, 0.008, 0.06);
 lastTs = ts;
 step(dt);
 st.frameStart = performance.now();
 render(dt);
 st.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
 gl.flush();

 if (++hudTick % 4 === 0 && st.hud) {
  const fpsR = max(1, Math.round(st.fps));
  document.getElementById('vSpd').textContent = Math.round(st.speed * 3.6) + ' km/h';
  document.getElementById('vAlt').textContent = max(0, Math.round(st.pos[1])) + ' m';
  document.getElementById('vRng').textContent = st.score + ' / ' + st.rings.length;
  document.getElementById('vFps').textContent = fpsR + ' FPS';
  document.getElementById('pFps').textContent = fpsR + ' FPS';
  document.getElementById('pMs').textContent = st.gpuMs.toFixed(1) + ' ms';
  const memMB = performance && performance.memory ? (performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1) + ' MB' : 'WebGL2';
  document.getElementById('pMem').textContent = memMB;
 }
}

function toggleStudio(force) {
 st.studioOpen = typeof force === 'boolean' ? force : !st.studioOpen;
 document.getElementById('studio').classList.toggle('hide', !st.studioOpen);
 document.getElementById('bStudio').classList.toggle('on', st.studioOpen);
}

addEventListener('keydown', e => {
 const k = e.key.toLowerCase(); keys[k] = true;
 if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','e'].includes(k)) e.preventDefault();
 initSFX(); if (sfx && sfx.ctx.state === 'suspended') sfx.ctx.resume().catch(() => {});
 if (k === '1') spawnWorld('W'); else if (k === '2') spawnWorld('E'); else if (k === '3') spawnWorld('S'); else if (k === '4') spawnWorld('C'); else if (k === '5') spawnWorld('I');
 else if (k === 'b') setCompareMode(!fx.isAfter);
 else if (k === 'g') toggleStudio();
 else if (k === 'r') spawnWorld(st.worldId);
 else if (k === 'h') { st.hud = !st.hud; document.getElementById('hud').style.opacity = st.hud ? 1 : 0; }
 else if (k === 'm') { sfxOn = !sfxOn; document.getElementById('bSfx').textContent = sfxOn ? '🔊' : '🔇'; }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

cv.addEventListener('pointerdown', e => {
 initSFX(); if (sfx && sfx.ctx.state === 'suspended') sfx.ctx.resume().catch(() => {});
 mouse.down = true; mouse.lx = e.clientX; mouse.ly = e.clientY;
 if (e.button === 2) { st.flapImpulse = 1.0; wingWhoosh(); }
});
cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointermove', e => {
 if (!mouse.down) return;
 const dx = e.clientX - mouse.lx, dy = e.clientY - mouse.ly;
 mouse.lx = e.clientX; mouse.ly = e.clientY;
 mouse.steerX = clamp(mouse.steerX + dx * 0.008, -1, 1);
 mouse.steerY = clamp(mouse.steerY - dy * 0.008, -1, 1);
});
addEventListener('pointerup', () => { mouse.down = false; });

document.querySelectorAll('#worlds button').forEach(b => b.addEventListener('click', () => { initSFX(); spawnWorld(b.dataset.w); }));
document.getElementById('bReset').addEventListener('click', () => spawnWorld(st.worldId));
document.getElementById('bSfx').addEventListener('click', () => { sfxOn = !sfxOn; document.getElementById('bSfx').textContent = sfxOn ? '🔊' : '🔇'; });
document.getElementById('bCompare').addEventListener('click', () => setCompareMode(!fx.isAfter));
document.getElementById('bStudio').addEventListener('click', () => toggleStudio());
document.getElementById('btnBefore').addEventListener('click', () => setCompareMode(false));
document.getElementById('btnAfter').addEventListener('click', () => setCompareMode(true));

for (const [id, key] of [['fxWater','water'],['fxShadow','shadow'],['fxRays','godrays'],['fxSkim','skim'],['fxBokeh','bokeh'],['fxClouds','clouds'],['fxKomorebi','komorebi'],['fxPost','post']]) {
 document.getElementById(id).addEventListener('change', e => { fx[key] = e.target.checked; if (key === 'skim' && !fx.skim) clearSkimFX(); syncStudioUI(); });
}
const bindSlider = (id, key, valId, fmt) => {
 document.getElementById(id).addEventListener('input', e => {
  fx[key] = parseFloat(e.target.value);
  document.getElementById(valId).textContent = fmt(fx[key]);
 });
};
bindSlider('slSun', 'sunEl', 'valSun', v => Math.round(v) + '°');
bindSlider('slRays', 'raysStr', 'valRays', v => v.toFixed(2));
bindSlider('slHaze', 'haze', 'valHaze', v => v.toFixed(2));
bindSlider('slClarity', 'clarity', 'valClarity', v => v.toFixed(2));
bindSlider('slBokeh', 'bokehStr', 'valBokeh', v => v.toFixed(2));
bindSlider('slDof', 'dof', 'valDof', v => v.toFixed(2));

const bindHold = (id, prop) => {
 const el = document.getElementById(id);
 el.addEventListener('pointerdown', e => { e.stopPropagation(); initSFX(); if (sfx && sfx.ctx.state === 'suspended') sfx.ctx.resume().catch(() => {}); mouse[prop] = true; });
 el.addEventListener('pointerup', () => { mouse[prop] = false; });
 el.addEventListener('pointerleave', () => { mouse[prop] = false; });
};
bindHold('fireBtn', 'breath'); bindHold('boostBtn', 'boost');

window.DK_API = {
 spawnWorld,
 setCompare: setCompareMode,
 setShadow: v => { fx.shadow = !!v; syncStudioUI(); },
 setGodRays: v => { fx.godrays = !!v; syncStudioUI(); },
 setSkim: v => { fx.skim = !!v; if (!fx.skim) clearSkimFX(); syncStudioUI(); },
 setStudio: toggleStudio,
 setBreath: v => { mouse.breath = !!v; },
 setPose: (pos, yaw, pitch) => { st.pos = pos.slice(); st.yaw = yaw; st.pitch = pitch; },
 setSunEl: v => { fx.sunEl = v; syncStudioUI(); },
 getState: () => ({ world: st.worldId, pos: st.pos, fps: st.fps, isAfter: fx.isAfter, shadow: fx.shadow, godrays: fx.godrays, skim: fx.skim, bokeh: WORLD_DATA[st.worldId]?.bokeh?.count || 0 })
};

syncStudioUI();
spawnWorld('W');
requestAnimationFrame(loop);
})();
