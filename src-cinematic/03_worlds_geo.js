// ======================== STATIC, WATER, BOKEH & INSTANCED FOLIAGE BUILDERS ========================
function makeStaticMesh(verts, indices) {
 const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
 const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
 gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
 const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
 gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
 gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
 gl.bindVertexArray(null);
 return { vao, count: indices.length };
}

function makeWaterMesh(x0, x1, z0, z1, nx, nz, waterY, hFn) {
 const v = new Float32Array(nx * nz * 4);
 const ix = new Uint32Array((nx - 1) * (nz - 1) * 6);
 let o = 0;
 for (let j = 0; j < nz; j++) {
  const z = mix(z0, z1, j / (nz - 1));
  for (let i = 0; i < nx; i++) {
   const x = mix(x0, x1, i / (nx - 1));
   const d = waterY - hFn(x, z);
   v[o++] = x; v[o++] = waterY; v[o++] = z; v[o++] = d;
  }
 }
 let k = 0;
 for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
  const a = j * nx + i;
  ix[k++] = a; ix[k++] = a + nx; ix[k++] = a + 1;
  ix[k++] = a + 1; ix[k++] = a + nx; ix[k++] = a + nx + 1;
 }
 const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
 const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
 const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0);
 gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
 gl.bindVertexArray(null);
 return { vao, count: ix.length, waterY };
}

function makeInstancedMesh(baseVerts, baseIdx, instData) {
 // instData: Float32Array of 8 floats per instance (iPos: vec4, iRot: vec4)
 const count = instData.length / 8;
 const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
 const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
 gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(baseVerts), gl.STATIC_DRAW);
 const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(baseIdx), gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
 gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
 gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
 const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
 gl.bufferData(gl.ARRAY_BUFFER, instData, gl.STATIC_DRAW);
 gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(3, 1);
 gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(4, 1);
 gl.bindVertexArray(null);
 return { vao, idxCount: baseIdx.length, instCount: count };
}

function makeBokehBuffer(data) {
 const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
 const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
 gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1);
 gl.bindVertexArray(null);
 return { vao, count: data.length / 4 };
}

function pushBox(Vout, Iout, cx, cy, cz, sx, sy, sz, col, mat, rotY = 0, tiltX = 0, tiltZ = 0) {
 const cyr = cos(rotY), syr = sin(rotY), cxr = cos(tiltX), sxr = sin(tiltX), czr = cos(tiltZ), szr = sin(tiltZ);
 const rot = p => {
  let x = p[0], y = p[1], z = p[2];
  let y1 = y * cxr - z * sxr, z1 = y * sxr + z * cxr; y = y1; z = z1;
  let x2 = x * czr - y * szr, y2 = x * szr + y * czr; x = x2; y = y2;
  return [x * cyr + z * syr, y, -x * syr + z * cyr];
 };
 const faces = [
  [[0,0,1], [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],
  [[0,0,-1], [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]],
  [[1,0,0], [[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]]],
  [[-1,0,0], [[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]]],
  [[0,1,0], [[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],
  [[0,-1,0], [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]
 ];
 for (const [n, pts] of faces) {
  const base = Vout.length / 10;
  const rn = rot(n);
  for (const p of pts) {
   const rp = rot([p[0]*sx, p[1]*sy, p[2]*sz]);
   Vout.push(cx + rp[0], cy + rp[1], cz + rp[2], rn[0], rn[1], rn[2], col[0], col[1], col[2], mat);
  }
  Iout.push(base, base+1, base+2, base, base+2, base+3);
 }
}

function pushCyl(Vout, Iout, cx, y0, cz, r0, r1, h, seg, col, mat) {
 const base = Vout.length / 10;
 for (let i = 0; i <= seg; i++) {
  const a = i / seg * TAU, ca = cos(a), sa = sin(a);
  const ny = (r0 - r1) / Math.hypot(h, r0 - r1), nr = h / Math.hypot(h, r0 - r1);
  Vout.push(cx + ca * r0, y0,     cz + sa * r0, ca * nr, ny, sa * nr, col[0], col[1], col[2], mat);
  Vout.push(cx + ca * r1, y0 + h, cz + sa * r1, ca * nr, ny, sa * nr, col[0], col[1], col[2], mat);
 }
 for (let i = 0; i < seg; i++) {
  const a = base + i * 2;
  Iout.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
 }
 // Top cap
 const tc = Vout.length / 10;
 Vout.push(cx, y0 + h, cz, 0, 1, 0, col[0], col[1], col[2], mat);
 for (let i = 0; i < seg; i++) Iout.push(tc, base + i * 2 + 1, base + (i + 1) * 2 + 1);
}

function pushDome(Vout, Iout, cx, cy, cz, rx, ry, rz, nu, nv, col, mat) {
 const base = Vout.length / 10;
 for (let j = 0; j <= nv; j++) {
  const phi = (j / nv) * PI, sp = sin(phi), cp = cos(phi);
  for (let i = 0; i <= nu; i++) {
   const th = (i / nu) * TAU, ct = cos(th), st = sin(th);
   Vout.push(cx + ct * sp * rx, cy + cp * ry, cz + st * sp * rz, ct * sp, cp, st * sp, col[0], col[1], col[2], mat);
  }
 }
 const st = nu + 1;
 for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
  const a = base + j * st + i;
  Iout.push(a, a + st, a + 1, a + 1, a + st, a + st + 1);
 }
}

function pushRope(Vout, Iout, p0, p1, sag, thick, segs, col, mat) {
 for (let i = 0; i < segs; i++) {
  const t0 = i / segs, t1 = (i + 1) / segs;
  const a = V.mix(p0, p1, t0), b = V.mix(p0, p1, t1);
  a[1] -= sin(t0 * PI) * sag; b[1] -= sin(t1 * PI) * sag;
  const mid = V.mix(a, b, 0.5), d = V.sub(b, a), len = V.len(d);
  const yaw = Math.atan2(d[0], d[2]);
  pushBox(Vout, Iout, mid[0], mid[1], mid[2], thick, thick, len + 0.08, col, mat, yaw);
 }
}

// ======================== BASE FOLIAGE PROTOTYPE MESHES (FOR GPU INSTANCING) ========================
function makeSunflowerProto() {
 const v = [], ix = [];
 // Leafy stem
 pushCyl(v, ix, 0, 0, 0, 0.08, 0.055, 2.35, 5, [0.18, 0.44, 0.14], 0);
 // Broad leaves along stem
 pushBox(v, ix, 0.28, 1.05, 0.05, 0.62, 0.06, 0.34, [0.20, 0.48, 0.15], 0, 0.2, 0.2, 0.38);
 pushBox(v, ix, -0.26, 1.48, -0.06, 0.56, 0.06, 0.30, [0.22, 0.52, 0.16], 0, -0.3, -0.15, -0.36);
 // Dark chocolate seed center facing forward/up (+z tilted toward sun)
 const hy = 2.42;
 pushDome(v, ix, 0, hy, 0.14, 0.30, 0.30, 0.14, 8, 5, [0.18, 0.10, 0.04], 0);
 // 12 Radiant Golden Sunflower Petals arranged around bloom disc!
 for (let i = 0; i < 12; i++) {
  const a = i / 12 * TAU, ca = cos(a), sa = sin(a);
  const b = v.length / 10;
  const rIn = 0.26, rOut = 0.68, pw = 0.12;
  const px = -sa * pw, py = ca * pw;
  const c0 = [0.96, 0.72, 0.08], c1 = [1.0, 0.86, 0.16];
  v.push(ca * rIn - px, hy + sa * rIn - py, 0.10, ca * 0.2, sa * 0.2, 0.96, c0[0], c0[1], c0[2], 0);
  v.push(ca * rIn + px, hy + sa * rIn + py, 0.10, ca * 0.2, sa * 0.2, 0.96, c0[0], c0[1], c0[2], 0);
  v.push(ca * rOut,     hy + sa * rOut,     0.02, ca * 0.3, sa * 0.3, 0.92, c1[0], c1[1], c1[2], 0);
  ix.push(b, b + 1, b + 2);
 }
 return { v, ix };
}

// Sculpted Layered Japanese Coastal Pine (painterly serrated canopy mat=1, bark mat=0)
function makeCoastalPineProto() {
 const v = [], ix = [];
 pushCyl(v, ix, 0, -0.3, 0, 0.30, 0.18, 3.6, 6, [0.22, 0.15, 0.10], 0);
 pushCyl(v, ix, 0.16, 2.8, 0.08, 0.18, 0.09, 2.2, 6, [0.20, 0.14, 0.09], 0);
 const pads = [
  [-0.95, 3.2,  0.45, 1.55, 0.68, 1.38, [0.08, 0.25, 0.10]],
  [ 1.05, 3.6, -0.35, 1.65, 0.72, 1.48, [0.10, 0.29, 0.11]],
  [-0.45, 4.3, -0.65, 1.50, 0.70, 1.40, [0.12, 0.33, 0.12]],
  [ 0.55, 4.7,  0.52, 1.38, 0.68, 1.28, [0.15, 0.38, 0.13]],
  [ 0.10, 5.4,  0.05, 1.28, 0.72, 1.22, [0.19, 0.43, 0.15]]
 ];
 for (const [x, y, z, rx, ry, rz, col] of pads) pushDome(v, ix, x, y, z, rx, ry, rz, 8, 5, col, 1);
 return { v, ix };
}

// Sculpted 3D Pink Cosmos Wildflower Clump + Emerald Grass Blades (for World C)
function makeCosmosProto() {
 const v = [], ix = [];
 for (let g = 0; g < 3; g++) {
  const ang = g * 2.1, ca = cos(ang), sa = sin(ang), b = v.length / 10;
  v.push(ca * 0.1 - sa * 0.12, 0, sa * 0.1 + ca * 0.12, 0, 1, 0, 0.16, 0.42, 0.14, 0);
  v.push(ca * 0.1 + sa * 0.12, 0, sa * 0.1 - ca * 0.12, 0, 1, 0, 0.16, 0.42, 0.14, 0);
  v.push(ca * 0.55, 1.35, sa * 0.55, ca * 0.3, 0.9, sa * 0.3, 0.30, 0.58, 0.20, 0);
  ix.push(b, b + 1, b + 2);
 }
 for (const [ox, oy, oz, sc] of [[0, 1.55, 0, 1.0], [0.45, 1.22, 0.32, 0.78]]) {
  pushDome(v, ix, ox, oy, oz, 0.14 * sc, 0.08 * sc, 0.14 * sc, 5, 3, [0.98, 0.82, 0.22], 0);
  for (let p = 0; p < 6; p++) {
   const a = p / 6 * TAU, ca = cos(a), sa = sin(a), b = v.length / 10;
   const r1 = 0.56 * sc, pw = 0.18 * sc;
   v.push(ox, oy, oz, 0, 1, 0, 0.94, 0.36, 0.58, 0);
   v.push(ox + ca * r1 - sa * pw, oy + 0.08 * sc, oz + sa * r1 + ca * pw, 0, 1, 0, 1.0, 0.70, 0.84, 0);
   v.push(ox + ca * r1 + sa * pw, oy + 0.08 * sc, oz + sa * r1 - ca * pw, 0, 1, 0, 1.0, 0.70, 0.84, 0);
   ix.push(b, b + 1, b + 2);
  }
 }
 return { v, ix };
}

// Multi-Tiered Layered Valley Cedar (painterly serrated canopy mat=1, bark mat=0)
function makeCedarProto() {
 const v = [], ix = [];
 pushCyl(v, ix, 0, -0.5, 0, 0.40, 0.15, 4.5, 6, [0.20, 0.14, 0.10], 0);
 const tiers = [
  [2.8, 3.2, 1.7, [0.06, 0.20, 0.09]],
  [5.2, 2.7, 1.6, [0.08, 0.25, 0.10]],
  [7.4, 2.1, 1.5, [0.11, 0.31, 0.12]],
  [9.4, 1.4, 1.4, [0.16, 0.37, 0.14]]
 ];
 for (const [y, r, h, col] of tiers) {
  for (let k = 0; k < 5; k++) {
   const a = k / 5 * TAU + y * 0.7;
   pushDome(v, ix, cos(a) * r * 0.42, y, sin(a) * r * 0.42, r * 0.68, h * 0.56, r * 0.68, 7, 4, col, 1);
  }
  pushDome(v, ix, 0, y + h * 0.35, 0, r * 0.55, h * 0.62, r * 0.55, 7, 4, col, 1);
 }
 return { v, ix };
}

// ======================== DYNAMIC LANDMARK MESHES (COASTAL FERRY, ROWBOAT, STEAM TRAIN) ========================
let FERRY_MESH = null, ROWBOAT_MESH = null, TRAIN_MESH = null;
function getFerryMesh() {
 if (FERRY_MESH) return FERRY_MESH;
 const v = [], ix = [];
 pushBox(v, ix, 0, 1.6, 0, 26.0, 3.2, 7.6, [0.95, 0.96, 0.98], 3);
 pushBox(v, ix, 0, 0.35, 0, 26.4, 1.1, 7.8, [0.10, 0.34, 0.68], 3);
 pushBox(v, ix, 13.8, 1.8, 0, 5.2, 3.0, 5.2, [0.95, 0.96, 0.98], 3, PI * 0.25);
 pushBox(v, ix, 1.0, 4.4, 0, 17.5, 2.6, 6.2, [0.96, 0.97, 0.99], 3);
 pushBox(v, ix, 1.2, 4.6, 3.16, 15.2, 1.05, 0.12, [0.08, 0.14, 0.24], 3);
 pushBox(v, ix, 1.2, 4.6,-3.16, 15.2, 1.05, 0.12, [0.08, 0.14, 0.24], 3);
 pushBox(v, ix, 5.4, 6.6, 0, 7.6, 2.0, 5.2, [0.96, 0.97, 0.99], 3);
 pushBox(v, ix, 9.28, 6.7, 0, 0.12, 0.95, 4.4, [0.08, 0.16, 0.28], 3);
 pushBox(v, ix, 0, 3.3, 3.85, 24.0, 0.38, 0.14, [0.14, 0.42, 0.78], 3);
 pushBox(v, ix, 0, 3.3,-3.85, 24.0, 0.38, 0.14, [0.14, 0.42, 0.78], 3);
 pushCyl(v, ix, -3.5, 5.6, 0, 0.95, 0.78, 3.2, 8, [0.14, 0.42, 0.76], 3);
 pushCyl(v, ix, -3.5, 8.2, 0, 0.82, 0.78, 0.6, 8, [0.88, 0.22, 0.18], 3);
 pushCyl(v, ix, 6.2, 7.6, 0, 0.12, 0.06, 4.0, 6, [0.92, 0.93, 0.95], 3);
 return FERRY_MESH = makeStaticMesh(v, ix);
}

function getRowboatMesh() {
 if (ROWBOAT_MESH) return ROWBOAT_MESH;
 const v = [], ix = [];
 pushBox(v, ix, 0, 0.25, 0, 2.4, 0.68, 6.2, [0.64, 0.44, 0.28], 2);
 pushBox(v, ix, 0, 0.58, 0, 2.1, 0.22, 5.5, [0.46, 0.30, 0.18], 2);
 pushBox(v, ix, 0, 0.72, 0.4, 2.2, 0.14, 0.52, [0.72, 0.52, 0.34], 2);
 pushBox(v, ix, 0, 0.72, -1.2, 2.0, 0.14, 0.48, [0.72, 0.52, 0.34], 2);
 pushBox(v, ix, 0, 0.32, 3.3, 1.5, 0.62, 1.5, [0.62, 0.42, 0.26], 2, PI * 0.25);
 return ROWBOAT_MESH = makeStaticMesh(v, ix);
}

function getTrainMesh() {
 if (TRAIN_MESH) return TRAIN_MESH;
 const v = [], ix = [];
 pushCyl(v, ix, 0, 1.4, -4.5, 1.45, 1.45, 0.1, 8, [0.12, 0.13, 0.15], 5);
 pushBox(v, ix, 0, 2.4, -4.5, 3.0, 2.8, 10.2, [0.11, 0.12, 0.14], 5);
 pushBox(v, ix, 0, 3.3,  2.2, 3.3, 4.1, 3.9,  [0.14, 0.14, 0.16], 5);
 pushCyl(v, ix, 0, 3.6, -7.8, 0.46, 0.58, 2.4, 8, [0.09, 0.09, 0.11], 5);
 pushBox(v, ix, 0, 3.2, -9.7, 1.1, 1.1, 0.4,  [1.0, 0.92, 0.65], 6);
 pushBox(v, ix, 0, 2.2,  7.5, 3.0, 2.6, 6.0,  [0.13, 0.13, 0.15], 5);
 for (let c = 0; c < 5; c++) {
  const cz = 18.6 + c * 15.8;
  pushBox(v, ix, 0, 2.6, cz, 3.1, 3.3, 14.0, [0.24, 0.14, 0.11], 5);
  pushBox(v, ix, 0, 4.4, cz, 3.3, 0.6, 14.4, [0.16, 0.16, 0.18], 5);
  pushBox(v, ix, 1.58, 2.8, cz, 0.08, 1.1, 11.4, [0.98, 0.78, 0.42], 6);
  pushBox(v, ix,-1.58, 2.8, cz, 0.08, 1.1, 11.4, [0.98, 0.78, 0.42], 6);
 }
 return TRAIN_MESH = makeStaticMesh(v, ix);
}

// ======================== WORLD STATIC GEOMETRY + WATER + FOLIAGE + 9,000 BOKEH ========================
const WORLD_DATA = {};
function getWorldData(id) {
 if (WORLD_DATA[id]) return WORLD_DATA[id];
 const v = [], ix = [], R = rng(id.charCodeAt(0) * 9973 + 17);
 const foliage = [];
 let water = null, bokeh = null;

 if (id === 'W') {
  // ==== WORLD W: 夏日鳥居海灣 (SUMMER TORII BAY — KANAWORKS MAKOTO SHINKAI EDITION) ====
  const nx = 124, nz = 124, x0 = -560, x1 = 560, z0 = -560, z1 = 300;
  const b0 = v.length / 10;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
   const x = mix(x0, x1, i / (nx - 1)), z = mix(z0, z1, j / (nz - 1)), y = bayH(x, z);
   const n = V.norm([bayH(x - 3.5, z) - bayH(x + 3.5, z), 7.0, bayH(x, z - 3.5) - bayH(x, z + 3.5)]);
   v.push(x, y, z, n[0], n[1], n[2], 0.36, 0.56, 0.28, 0);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
   const a = b0 + j * nx + i; ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
  }

  // Sunlit Coastal Promenade Seawall + Right-side Sunflower Breakwater Embankment (visible right beside pier!)
  pushBox(v, ix, 0, 1.9, 134, 180, 4.2, 16, [0.76, 0.74, 0.68], 4);
  pushBox(v, ix, 0, 4.15, 126.4, 180, 0.55, 0.9, [0.84, 0.82, 0.77], 4);
  pushBox(v, ix, 18.5, 1.8, 104, 16, 4.4, 46, [0.74, 0.72, 0.66], 4); // sunlit right-side seawall flowerbed!
  pushBox(v, ix, 18.5, 4.05, 104, 14.2, 0.65, 44, [0.22, 0.38, 0.16], 0); // lush soil bed for swaying sunflowers!
  for (let s = 0; s < 5; s++) pushBox(v, ix, -10.5, 3.3 - s * 0.65, 123.5 - s * 1.4, 5.2, 0.62, 1.5, [0.78, 0.76, 0.71], 4);

  // Coastal Timber Pergola Shelter (wood-grain cedar beams mat=2 framing top of view + delicate glass Fūrin wind chime!)
  const pergZ = 128;
  for (const px of [-9.5, 9.5]) for (const pz of [pergZ - 4.5, pergZ + 4.5]) {
   pushBox(v, ix, px, 8.7, pz, 0.78, 9.8, 0.78, [0.42, 0.29, 0.19], 2);
   pushBox(v, ix, px, 4.15, pz, 1.15, 0.55, 1.15, [0.58, 0.56, 0.52], 4); // stone post footing
  }
  pushBox(v, ix, 0, 13.7, pergZ - 4.5, 21.8, 0.72, 0.76, [0.44, 0.30, 0.19], 2);
  pushBox(v, ix, 0, 13.7, pergZ + 4.5, 21.8, 0.72, 0.76, [0.44, 0.30, 0.19], 2);
  for (let r = -9; r <= 9; r += 1.65) pushBox(v, ix, r, 14.15, pergZ, 0.36, 0.44, 12.2, [0.48, 0.34, 0.22], 2);
  pushBox(v, ix, 0, 14.55, pergZ, 22.4, 0.26, 12.6, [0.34, 0.24, 0.17], 2);
  // Delicate Glass Goldfish Wind Chime (Fūrin) hanging under left pergola beam (frames view cleanly!)
  pushBox(v, ix, -3.6, 12.65, pergZ - 4.5, 0.05, 1.4, 0.05, [0.82, 0.14, 0.12], 3);
  pushDome(v, ix, -3.6, 11.75, pergZ - 4.5, 0.32, 0.34, 0.32, 10, 6, [0.68, 0.88, 0.96], 3); // glossy translucent-feel glass
  pushDome(v, ix, -3.46, 11.72, pergZ - 4.76, 0.10, 0.08, 0.06, 6, 4, [0.92, 0.22, 0.14], 3); // tiny painted red goldfish!
  pushBox(v, ix, -3.6, 10.78, pergZ - 4.5, 0.20, 0.90, 0.04, [0.94, 0.92, 0.88], 3, 0.18);    // cream paper tanzaku
  pushBox(v, ix, -3.6, 10.56, pergZ - 4.52, 0.20, 0.26, 0.05, [0.16, 0.48, 0.84], 3, 0.18);   // blue wave motif on tanzaku!

  // ---- COZY KANAWORKS SUMMER PIER PROPS (ALL MATCHED BY GROUNDED CONTACT SHADOWS!) ----
  const deckY = 3.04;
  // 1) Weathered Wooden Bench (3.65, deckY, 117.5) + Woven Straw Hat with Crimson Ribbon!
  pushBox(v, ix, 3.65, deckY + 0.62, 117.5, 1.15, 0.14, 3.6, [0.58, 0.40, 0.25], 2); // seat plank
  pushBox(v, ix, 4.12, deckY + 1.18, 117.5, 0.14, 0.68, 3.6, [0.54, 0.37, 0.23], 2, 0, 0, -0.14); // backrest
  for (const bz of [116.1, 118.9]) {
   pushBox(v, ix, 3.25, deckY + 0.31, bz, 0.16, 0.62, 0.18, [0.42, 0.29, 0.19], 2);
   pushBox(v, ix, 4.05, deckY + 0.31, bz, 0.16, 0.62, 0.18, [0.42, 0.29, 0.19], 2);
  }
  // Woven Straw Sun Hat resting on bench
  pushCyl(v, ix, 3.55, deckY + 0.70, 116.9, 0.64, 0.60, 0.07, 12, [0.88, 0.76, 0.46], 3); // wide brim
  pushDome(v, ix, 3.55, deckY + 0.76, 116.9, 0.34, 0.28, 0.34, 10, 5, [0.86, 0.73, 0.42], 3); // crown
  pushCyl(v, ix, 3.55, deckY + 0.77, 116.9, 0.355, 0.355, 0.09, 10, [0.82, 0.16, 0.14], 3); // crimson ribbon!

  // 2) White Ceramic Mosquito-Coil Pig (Katori-buta 蚊取り豚) at (3.55, deckY, 114.4)
  pushDome(v, ix, 3.55, deckY + 0.28, 114.4, 0.32, 0.28, 0.38, 10, 6, [0.95, 0.94, 0.90], 3);
  pushCyl(v, ix, 3.55, deckY + 0.16, 114.08, 0.15, 0.15, 0.14, 8, [0.92, 0.90, 0.86], 3); // snout
  pushDome(v, ix, 3.38, deckY + 0.50, 114.24, 0.08, 0.10, 0.06, 6, 4, [0.94, 0.93, 0.88], 3); // ear L
  pushDome(v, ix, 3.72, deckY + 0.50, 114.24, 0.08, 0.10, 0.06, 6, 4, [0.94, 0.93, 0.88], 3); // ear R
  pushDome(v, ix, 3.55, deckY + 0.24, 114.18, 0.07, 0.07, 0.07, 6, 4, [1.0, 0.32, 0.08], 6); // glowing red incense ember!

  // 3) Colorful 4-Panel Summer Beach Ball resting on pier planks at (-2.3, deckY, 108.5)
  {
   const bx = -2.3, by = deckY + 0.52, bz = 108.5, br = 0.52;
   const bCols = [[0.92,0.22,0.18], [0.96,0.96,0.96], [0.14,0.48,0.88], [0.98,0.82,0.14]];
   const nu = 12, nv = 8, base = v.length / 10;
   for (let j = 0; j <= nv; j++) {
    const phi = j / nv * PI, sp = sin(phi), cp = cos(phi);
    for (let i = 0; i <= nu; i++) {
     const th = i / nu * TAU, ct = cos(th), st = sin(th);
     const c = bCols[floor((i % nu) / 3) % 4];
     v.push(bx + ct * sp * br, by + cp * br, bz + st * sp * br, ct * sp, cp, st * sp, c[0], c[1], c[2], 3);
    }
   }
   const strideB = nu + 1;
   for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = base + j * strideB + i; ix.push(a, a + strideB, a + 1, a + 1, a + strideB, a + strideB + 1);
   }
  }

  // 4) Coiled Hemp Mooring Rope at (3.0, deckY, 101.5)
  for (let ring = 0; ring < 3; ring++) {
   const rr = 0.38 + ring * 0.22, segs = 12;
   for (let s = 0; s < segs; s++) {
    const a0 = s / segs * TAU, a1 = (s + 1) / segs * TAU;
    pushRope(v, ix, [3.0 + cos(a0) * rr, deckY + 0.14 + (2 - ring) * 0.04, 101.5 + sin(a0) * rr],
                    [3.0 + cos(a1) * rr, deckY + 0.14 + (2 - ring) * 0.04, 101.5 + sin(a1) * rr], 0, 0.16, 1, [0.76, 0.65, 0.44], 2);
   }
  }

  // 5) Cast-Iron Mooring Bollard at (-3.7, deckY, 114.2)
  pushCyl(v, ix, -3.7, deckY, 114.2, 0.44, 0.38, 0.14, 10, [0.16, 0.18, 0.21], 5);
  pushCyl(v, ix, -3.7, deckY + 0.14, 114.2, 0.24, 0.22, 0.66, 10, [0.18, 0.20, 0.24], 5);
  pushDome(v, ix, -3.7, deckY + 0.80, 114.2, 0.30, 0.14, 0.30, 10, 5, [0.22, 0.24, 0.28], 5);

  // 6) Pair of Sky-Blue Flip-Flops resting beside the pier steps at (-3.9, deckY, 121.6)
  pushBox(v, ix, -3.72, deckY + 0.05, 121.55, 0.22, 0.08, 0.56, [0.24, 0.72, 0.94], 3, 0.16);
  pushBox(v, ix, -4.08, deckY + 0.05, 121.68, 0.22, 0.08, 0.56, [0.24, 0.72, 0.94], 3, -0.10);
  pushBox(v, ix, -3.72, deckY + 0.12, 121.45, 0.20, 0.06, 0.10, [0.96, 0.96, 0.98], 3, 0.16);
  pushBox(v, ix, -4.08, deckY + 0.12, 121.58, 0.20, 0.06, 0.10, [0.96, 0.96, 0.98], 3, -0.10);

  // Weathered Wooden Pier with 58 Individually Varied Planks + Cross-Plank Wetness + Drooping Rope Railings!
  pushBox(v, ix, -4.4, 2.2, 83, 0.65, 0.85, 86, [0.36, 0.26, 0.18], 2);
  pushBox(v, ix,  4.4, 2.2, 83, 0.65, 0.85, 86, [0.36, 0.26, 0.18], 2);
  const postsL = [], postsR = [];
  for (let pz = 122; pz >= 42; pz -= 10) {
   for (const sx of [-5.2, 5.2]) {
    pushCyl(v, ix, sx, -9.5, pz, 0.42, 0.38, 14.5, 7, [0.34, 0.25, 0.19], 2);
    pushCyl(v, ix, sx, 4.95, pz, 0.40, 0.36, 0.24, 7, [0.76, 0.72, 0.64], 2);
   }
   postsL.push([-5.2, 4.65, pz]); postsR.push([5.2, 4.65, pz]);
  }
  for (let i = 0; i < postsL.length - 1; i++) {
   pushRope(v, ix, postsL[i], postsL[i + 1], 0.65, 0.14, 6, [0.78, 0.68, 0.48], 2);
   pushRope(v, ix, postsR[i], postsR[i + 1], 0.65, 0.14, 6, [0.78, 0.68, 0.48], 2);
  }
  let curZ = 125.6;
  for (let p = 0; p < 58 && curZ > 39.5; p++) {
   const pw = 1.18 + R() * 0.46, gap = 0.08 + R() * 0.09, len = 10.6 + (R() - 0.5) * 0.65;
   const dy = (R() - 0.5) * 0.07, tone = 0.56 + R() * 0.22;
   pushBox(v, ix, (R() - 0.5) * 0.18, 2.86 + dy, curZ - pw * 0.5, len, 0.34, pw, [tone * 1.05, tone * 0.88, tone * 0.70], 2, (R() - 0.5) * 0.014, (R() - 0.5) * 0.012, (R() - 0.5) * 0.014);
   curZ -= pw + gap;
  }
  pushDome(v, ix, 5.2, 4.1, 42.6, 0.72, 0.72, 0.28, 10, 6, [0.92, 0.20, 0.16], 3);
  pushDome(v, ix, 5.2, 4.1, 42.6, 0.34, 0.34, 0.34, 8, 5, [0.96, 0.96, 0.96], 3);

  // ICONIC VERMILION TORII GATE (海上鳥居) on Sacred Pine Islet
  {
   const tx = -22, tz = -18, ty = max(0.4, bayH(tx, tz));
   const RED = [0.88, 0.15, 0.09], DARK = [0.14, 0.13, 0.15];
   for (const s of [-5.2, 5.2]) {
    pushCyl(v, ix, tx + s, ty - 2.0, tz, 1.35, 1.15, 3.2, 8, DARK, 4);
    pushCyl(v, ix, tx + s, ty + 1.0, tz, 0.96, 0.78, 14.5, 10, RED, 3);
   }
   pushBox(v, ix, tx, ty + 12.2, tz, 15.8, 1.05, 0.95, RED, 3);
   pushBox(v, ix, tx, ty + 14.0, tz, 1.5, 2.5, 0.75, DARK, 3);
   pushBox(v, ix, tx, ty + 14.0, tz + 0.38, 1.0, 1.9, 0.12, [0.92, 0.76, 0.28], 6);
   pushBox(v, ix, tx, ty + 15.6, tz, 18.8, 1.25, 1.55, RED, 3);
   pushBox(v, ix, tx, ty + 16.45, tz, 19.6, 0.55, 1.75, DARK, 3);
   pushBox(v, ix, tx - 9.4, ty + 16.1, tz, 3.8, 1.15, 1.65, RED, 3, 0, 0, -0.26);
   pushBox(v, ix, tx + 9.4, ty + 16.1, tz, 3.8, 1.15, 1.65, RED, 3, 0, 0,  0.26);
   for (const [lx, lz] of [[-13, -12], [-31, -12]]) {
    const ly = max(0.3, bayH(lx, lz));
    pushCyl(v, ix, lx, ly - 1, lz, 0.75, 0.55, 3.2, 6, [0.58, 0.58, 0.55], 4);
    pushBox(v, ix, lx, ly + 2.7, lz, 0.85, 0.95, 0.85, [1.0, 0.82, 0.44], 6);
    pushDome(v, ix, lx, ly + 3.5, lz, 1.25, 0.55, 1.25, 6, 4, [0.46, 0.47, 0.45], 4);
   }
  }

  // White Coastal Lighthouse & Keeper's Cottage on Eastern Cape
  {
   const lx = 156, lz = -34, ly = max(14, bayH(lx, lz));
   pushCyl(v, ix, lx, ly - 4, lz, 4.2, 2.8, 24.0, 10, [0.96, 0.97, 0.98], 3);
   pushCyl(v, ix, lx, ly + 13.5, lz, 3.4, 3.2, 2.4, 10, [0.88, 0.22, 0.16], 3);
   pushCyl(v, ix, lx, ly + 19.6, lz, 3.5, 3.5, 0.8, 10, [0.88, 0.22, 0.16], 3);
   pushCyl(v, ix, lx, ly + 20.4, lz, 2.2, 2.2, 3.2, 10, [1.0, 0.94, 0.70], 6);
   pushDome(v, ix, lx, ly + 23.6, lz, 2.5, 1.8, 2.5, 10, 6, [0.86, 0.20, 0.16], 3);
   pushBox(v, ix, lx - 9, ly + 1.5, lz + 6, 9.5, 5.2, 6.8, [0.94, 0.93, 0.90], 3);
   pushBox(v, ix, lx - 9, ly + 4.8, lz + 6, 10.6, 1.6, 7.6, [0.22, 0.36, 0.56], 3);
  }

  // GPU-Instanced Swaying Golden Sunflowers (2,400 instances — including lush showcase cluster right beside the wooden pier!)
  {
   const sf = makeSunflowerProto();
   const inst = new Float32Array(2400 * 8);
   let n = 0;
   for (let i = 0; i < 2400; i++) {
    let fx, fz, fy;
    if (i < 550) {
     // Hero foreground sunflower cluster on the sunlit right-hand seawall terrace beside the pier!
     fx = 12.0 + R() * 12.8;
     fz = 83.0 + R() * 42.0;
     fy = 4.25;
    } else if (i < 1600) {
     const side = (i < 1150) ? 1 : -1;
     fx = side * (8.5 + R() * 88);
     fz = 126 + R() * 38;
     fy = bayH(fx, fz);
     if (fy < 1.2) continue;
    } else {
     fx = (R() - 0.5) * 260;
     fz = 148 + R() * 82;
     fy = bayH(fx, fz);
     if (fy < 1.2) continue;
    }
    const sc = (i < 550) ? (1.15 + R() * 1.15) : (0.85 + R() * 0.95);
    inst[n++] = fx; inst[n++] = fy - 0.1; inst[n++] = fz; inst[n++] = sc;
    inst[n++] = (R() - 0.5) * 1.2;
    inst[n++] = R() * TAU;
    inst[n++] = (R() - 0.5) * 0.34;
    inst[n++] = R();
   }
   foliage.push(makeInstancedMesh(sf.v, sf.ix, inst.subarray(0, n)));
  }

  // GPU-Instanced Japanese Black Pine Trees (1,600 instances with painterly serrated foliage!)
  {
   const pn = makeCoastalPineProto();
   const inst = new Float32Array(1650 * 8);
   let n = 0;
   const placePine = (x, z, scMin, scMax) => {
    const y = bayH(x, z);
    if (y < 2.2) return;
    if (Math.hypot(x + 22, z + 18) < 12.0) return;
    if (abs(x) < 18 && z > 105 && z < 158) return;
    inst[n++] = x; inst[n++] = y - 0.4; inst[n++] = z; inst[n++] = scMin + R() * (scMax - scMin);
    inst[n++] = R() * TAU; inst[n++] = R() * TAU; inst[n++] = (R() - 0.5) * 0.16; inst[n++] = R();
   };
   for (let i = 0; i < 140; i++) placePine(-48 + (R() - 0.5) * 68, -22 + (R() - 0.5) * 52, 1.3, 2.7);
   for (let i = 0; i < 160; i++) placePine(-145 + (R() - 0.5) * 90, -95 + (R() - 0.5) * 76, 1.6, 3.4);
   for (let i = 0; i < 180; i++) placePine(162 + (R() - 0.5) * 115, -32 + (R() - 0.5) * 90, 1.5, 3.1);
   for (let i = 0; i < 320; i++) placePine((R() - 0.5) * 340, 148 + R() * 110, 1.6, 3.3);
   for (let i = 0; i < 820; i++) placePine((R() - 0.5) * 780, -210 - R() * 260, 2.6, 5.6);
   foliage.push(makeInstancedMesh(pn.v, pn.ix, inst.subarray(0, n)));
  }

  water = makeWaterMesh(-620, 620, -620, 320, 118, 118, 0.0, bayH);

  // 9,000 Sea-Surface Glitter & Bokeh Light Points
  {
   const b = new Float32Array(9000 * 4);
   let o = 0;
   for (let i = 0; i < 9000; i++) {
    const near = i < 5800;
    const bx = near ? (R() - 0.5) * 340 : (R() - 0.5) * 840;
    const bz = near ? -210 + R() * 345 : -460 + R() * 640;
    if (bayH(bx, bz) > -0.25) {
     b[o++] = (R() - 0.5) * 180; b[o++] = 0.1; b[o++] = -140 + R() * 220; b[o++] = R();
    } else {
     b[o++] = bx; b[o++] = 0.1; b[o++] = bz; b[o++] = R();
    }
   }
   bokeh = makeBokehBuffer(b);
  }

 } else if (id === 'E') {
  // ==== WORLD E: UPGRADED NIGHT HARBOUR CITY + SUSPENSION BRIDGE + REAL-TIME WATER REFLECTIONS ====
  const nx = 68, nz = 84, x0 = -520, x1 = 440, z0 = -520, z1 = 920;
  const b0 = v.length / 10;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
   const x = mix(x0, x1, i / (nx - 1)), z = mix(z0, z1, j / (nz - 1)), y = cityH(x, z);
   const n = V.norm([cityH(x - 4, z) - cityH(x + 4, z), 8, cityH(x, z - 4) - cityH(x, z + 4)]);
   v.push(x, y, z, n[0], n[1], n[2], 0.12, 0.12, 0.16, 0);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
   const a = b0 + j * nx + i; ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
  }
  for (let i = 0; i < 360; i++) {
   const bx = -420 + R() * 448, bz = -420 + R() * 1240;
   if (abs(bx - 18) < 12) continue;
   const gy = cityH(bx, bz); if (gy < 1.0) continue;
   const nearWater = sstep(-240, 10, bx);
   const w = 13 + R() * 20, d = 13 + R() * 22;
   const h = (26 + Math.pow(R(), 1.55) * 102) * (0.65 + 0.55 * nearWater);
   const shade = 0.14 + R() * 0.14;
   pushBox(v, ix, bx, gy + h * 0.5 - 2, bz, w, h + 4, d, [shade, shade * 1.05, shade * 1.24], 1, (R() - 0.5) * 0.10);
   if (h > 68 && R() < 0.72) {
    pushBox(v, ix, bx, gy + h + 6, bz, w * 0.62, 14, d * 0.62, [shade * 0.9, shade, shade * 1.28], 1);
    pushCyl(v, ix, bx, gy + h + 13, bz, 0.5, 0.15, 16, 6, [0.95, 0.35, 0.25], 6);
   }
  }
  // Illuminated Harbour Suspension Bridge
  {
   const bz = -140;
   pushBox(v, ix, 165, 28, bz, 260, 2.6, 11, [0.22, 0.24, 0.30], 5);
   for (let lx = 55; lx <= 275; lx += 16) pushBox(v, ix, lx, 30.8, bz, 0.8, 0.8, 10.6, [1.0, 0.76, 0.36], 6);
   for (const tx of [105, 225]) {
    pushBox(v, ix, tx, 44, bz - 5.2, 3.2, 92, 3.2, [0.76, 0.28, 0.22], 3);
    pushBox(v, ix, tx, 44, bz + 5.2, 3.2, 92, 3.2, [0.76, 0.28, 0.22], 3);
    pushBox(v, ix, tx, 66, bz, 3.2, 3.2, 12.6, [0.78, 0.30, 0.24], 3);
    pushBox(v, ix, tx, 86, bz, 3.2, 3.2, 12.6, [0.78, 0.30, 0.24], 3);
   }
   pushRope(v, ix, [105, 88, bz - 5.2], [225, 88, bz - 5.2], 42, 0.65, 12, [1.0, 0.78, 0.42], 6);
   pushRope(v, ix, [105, 88, bz + 5.2], [225, 88, bz + 5.2], 42, 0.65, 12, [1.0, 0.78, 0.42], 6);
  }
  // Refined Hilltop Stone Citadel Castle with warm window masonry & tapered slate spires
  pushBox(v, ix, 290, 56, 150, 52, 26, 38, [0.34, 0.30, 0.32], 1);
  for (const [tx, tz, th] of [[268,134,42],[312,134,42],[268,166,40],[312,166,40],[290,150,60]]) {
   pushCyl(v, ix, tx, 46, tz, 6.0, 5.2, th, 10, [0.38, 0.34, 0.36], 1);
   pushCyl(v, ix, tx, 46 + th, tz, 6.4, 0.4, 15, 10, [0.22, 0.24, 0.34], 3);
   pushDome(v, ix, tx, 46 + th + 15.2, tz, 1.1, 1.1, 1.1, 6, 4, [1.0, 0.80, 0.36], 6);
  }
  for (let p = 0; p < 7; p++) {
   const pz = 180 + p * 82;
   pushBox(v, ix, 125, 1.5, pz, 130, 2.2, 4.5, [0.28, 0.26, 0.28], 2);
   for (let k = 0; k < 5; k++) {
    const yx = 76 + k * 24 + (R() - 0.5) * 4;
    pushBox(v, ix, yx, 2.6, pz + 9, 5.2, 2.8, 13, [0.92, 0.88, 0.80], 3);
    pushBox(v, ix, yx, 4.3, pz + 9, 3.2, 1.2, 6.5, [1.0, 0.82, 0.44], 6);
    pushBox(v, ix, yx, 2.6, pz - 9, 5.2, 2.8, 13, [0.88, 0.84, 0.76], 3);
    pushBox(v, ix, yx, 4.3, pz - 9, 3.2, 1.2, 6.5, [1.0, 0.82, 0.44], 6);
   }
  }
  for (const [bx, by, bz, r, col] of [[220,165,240,14,[0.96,0.36,0.22]], [165,195,90,11,[0.98,0.72,0.26]], [-95,180,310,13,[0.32,0.68,0.96]], [260,150,480,12,[0.94,0.40,0.52]]]) {
   pushDome(v, ix, bx, by, bz, r, r * 1.22, r, 12, 8, col, 6);
   pushBox(v, ix, bx, by - r * 1.45, bz, r * 0.35, r * 0.32, r * 0.35, [0.55, 0.38, 0.22], 2);
  }
  water = makeWaterMesh(-80, 680, -680, 1080, 88, 96, 0.0, cityH);
  const b = new Float32Array(6500 * 4);
  for (let i = 0, o = 0; i < 6500; i++) {
   b[o++] = 55 + R() * 340; b[o++] = 0.1; b[o++] = -380 + R() * 1160; b[o++] = R();
  }
  bokeh = makeBokehBuffer(b);

 } else if (id === 'S') {
  for (const [sx, sy, sz, sc] of [[-78, 36, -320, 1.3], [92, 54, -560, 1.6], [-52, 48, -820, 1.4], [64, 66, -1040, 1.8]]) {
   pushDome(v, ix, sx, sy, sz, 24 * sc, 9 * sc, 22 * sc, 10, 6, [0.42, 0.34, 0.44], 3);
   pushCyl(v, ix, sx - 6 * sc, sy + 6 * sc, sz, 1.6 * sc, 1.3 * sc, 16 * sc, 8, [0.85, 0.45, 0.26], 3);
   pushCyl(v, ix, sx + 6 * sc, sy + 6 * sc, sz, 1.6 * sc, 1.3 * sc, 16 * sc, 8, [0.85, 0.45, 0.26], 3);
   pushBox(v, ix, sx, sy + 22 * sc, sz, 18 * sc, 2.2 * sc, 2.8 * sc, [0.95, 0.56, 0.30], 3);
   pushDome(v, ix, sx, sy + 14 * sc, sz, 2.2 * sc, 2.2 * sc, 2.2 * sc, 8, 6, [1.0, 0.84, 0.42], 6);
  }
  const b = new Float32Array(3500 * 4);
  for (let i = 0, o = 0; i < 3500; i++) {
   b[o++] = (R() - 0.5) * 440; b[o++] = 20 + R() * 90; b[o++] = -50 - R() * 1150; b[o++] = R();
  }
  bokeh = makeBokehBuffer(b);

 } else if (id === 'C') {
  const nx = 116, nz = 116, span = 1160;
  const b0 = v.length / 10;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
   const x = (i / (nx - 1) - 0.5) * span, z = (j / (nz - 1) - 0.5) * span, y = meadowH(x, z);
   const n = V.norm([meadowH(x - 4, z) - meadowH(x + 4, z), 8, meadowH(x, z - 4) - meadowH(x, z + 4)]);
   v.push(x, y, z, n[0], n[1], n[2], 0.6, 0.5, 0.5, 0);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
   const a = b0 + j * nx + i; ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
  }
  pushBox(v, ix, 0, -2.2, 60, 22, 0.8, 5.5, [0.58, 0.40, 0.26], 2);
  pushBox(v, ix, 0, -0.5, 57.5, 22, 0.45, 0.35, [0.52, 0.35, 0.22], 2);
  pushBox(v, ix, 0, -0.5, 62.5, 22, 0.45, 0.35, [0.52, 0.35, 0.22], 2);

  // 6,500 GPU-Instanced 3D Swaying Pink Cosmos Blossoms & Grass Tufts!
  {
   const cm = makeCosmosProto();
   const inst = new Float32Array(6500 * 8);
   let n = 0;
   for (let i = 0; i < 6500; i++) {
    const fx = (R() - 0.5) * 440, fz = (R() - 0.5) * 480;
    const fy = meadowH(fx, fz);
    if (fy < -5.8) continue;
    inst[n++] = fx; inst[n++] = fy - 0.1; inst[n++] = fz; inst[n++] = 0.90 + R() * 1.25;
    inst[n++] = R() * TAU; inst[n++] = R() * TAU; inst[n++] = (R() - 0.5) * 0.28; inst[n++] = R();
   }
   foliage.push(makeInstancedMesh(cm.v, cm.ix, inst.subarray(0, n)));
  }
  // 360 Sunlit Meadow Pines kept strictly on the outer perimeter ridges (never blocking central flower valley!)
  {
   const pn = makeCoastalPineProto();
   const inst = new Float32Array(360 * 8);
   let n = 0;
   for (let i = 0; i < 360; i++) {
    const ang = R() * TAU, rad = 165 + R() * 240;
    const tx = cos(ang) * rad, tz = sin(ang) * rad;
    const ty = meadowH(tx, tz);
    if (ty < 4.0) continue;
    inst[n++] = tx; inst[n++] = ty - 0.4; inst[n++] = tz; inst[n++] = 1.6 + R() * 2.4;
    inst[n++] = R() * TAU; inst[n++] = R() * TAU; inst[n++] = (R() - 0.5) * 0.14; inst[n++] = R();
   }
   foliage.push(makeInstancedMesh(pn.v, pn.ix, inst.subarray(0, n)));
  }
  water = makeWaterMesh(-340, 340, -380, 380, 82, 82, -6.5, meadowH);
  const b = new Float32Array(3200 * 4);
  for (let i = 0, o = 0; i < 3200; i++) {
   const bx = (R() - 0.5) * 440, bz = (R() - 0.5) * 440;
   b[o++] = bx; b[o++] = meadowH(bx, bz) + 3 + R() * 26; b[o++] = bz; b[o++] = R();
  }
  bokeh = makeBokehBuffer(b);

 } else if (id === 'I') {
  const nx = 104, nz = 112, sx = 580, sz = 820;
  const b0 = v.length / 10;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
   const x = (i / (nx - 1) - 0.5) * sx, z = (j / (nz - 1) - 0.5) * sz, y = trainH(x, z);
   const n = V.norm([trainH(x - 4, z) - trainH(x + 4, z), 8, trainH(x, z - 4) - trainH(x, z + 4)]);
   v.push(x, y, z, n[0], n[1], n[2], 0.14, 0.28, 0.15, 0);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
   const a = b0 + j * nx + i; ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
  }
  pushBox(v, ix, 0, -1.2, 0, 6.8, 2.5, 780, [0.24, 0.19, 0.16], 5);
  pushBox(v, ix, -3.2, 0.6, 0, 0.35, 1.2, 780, [0.20, 0.16, 0.14], 5);
  pushBox(v, ix,  3.2, 0.6, 0, 0.35, 1.2, 780, [0.20, 0.16, 0.14], 5);
  for (let z = -340; z <= 340; z += 36) {
   const h = 50;
   pushBox(v, ix, -2.7, -2 - h * 0.5, z, 1.8, h, 2.2, [0.30, 0.26, 0.23], 4);
   pushBox(v, ix,  2.7, -2 - h * 0.5, z, 1.8, h, 2.2, [0.30, 0.26, 0.23], 4);
   pushBox(v, ix,  0.0, -12, z, 6.2, 1.2, 1.8, [0.26, 0.22, 0.20], 4);
   pushBox(v, ix,  0.0, -26, z, 7.2, 1.2, 1.8, [0.26, 0.22, 0.20], 4);
  }
  {
   const cd = makeCedarProto();
   const inst = new Float32Array(2600 * 8);
   let n = 0;
   for (let i = 0; i < 2600; i++) {
    const tx = (R() < 0.5 ? -1 : 1) * (18 + R() * 245), tz = (R() - 0.5) * 740;
    const ty = trainH(tx, tz);
    if (ty < -29) continue;
    inst[n++] = tx; inst[n++] = ty - 0.8; inst[n++] = tz; inst[n++] = 0.95 + R() * 1.45;
    inst[n++] = R() * TAU; inst[n++] = R() * TAU; inst[n++] = (R() - 0.5) * 0.12; inst[n++] = R();
   }
   foliage.push(makeInstancedMesh(cd.v, cd.ix, inst.subarray(0, n)));
  }
  water = makeWaterMesh(-64, 64, -400, 400, 38, 96, -33.5, trainH);
  const b = new Float32Array(2400 * 4);
  for (let i = 0, o = 0; i < 2400; i++) {
   b[o++] = (R() - 0.5) * 180; b[o++] = -24 + R() * 64; b[o++] = (R() - 0.5) * 620; b[o++] = R();
  }
  bokeh = makeBokehBuffer(b);
 }

 return WORLD_DATA[id] = { mesh: makeStaticMesh(v, ix), foliage, water, bokeh };
}
