// ---------- Dragon Knight Free-Flight Game Engine (4 Playable Worlds + Film Mode Bridge) ----------
const FLIGHT_GAME = (() => {
 const WORLD_LIST = [
  { id: 'E', key: '1', name: '夜景海港城', en: 'Night Harbour City', scale: 1.0, baseSpd: 32, maxSpd: 82 },
  { id: 'S', key: '2', name: '日落雲海',   en: 'Sunset Cloud Sea',   scale: 0.55, baseSpd: 26, maxSpd: 68 },
  { id: 'C', key: '3', name: '粉色花海',   en: 'Wildflower Meadow',  scale: 0.85, baseSpd: 24, maxSpd: 58 },
  { id: 'I', key: '4', name: '蒸汽火車峽谷', en: 'Steam Train Valley', scale: 0.90, baseSpd: 18, maxSpd: 48 }
 ];

 const keys = {};
 const mouse = { down: false, btn: 0, dx: 0, dy: 0, lx: 0, ly: 0, steerX: 0, steerY: 0, locked: false, breath: false };

 const st = {
  active: false,
  booted: false,
  worldId: 'E',
  hud: true,
  music: true,
  pos: [95, 78, 770],
  prevPos: [95, 78, 770],
  vel: [0, 0, -32],
  yaw: 0.08,
  pitch: -0.08,
  roll: 0,
  bankSmooth: 0,
  pitchSmooth: 0,
  speed: 32,
  boost: 0,
  breath: 0,
  tuck: 0,
  flapPhase: 0,
  flapAmp: 0.72,
  flapImpulse: 0,
  t: 0,
  trainF: 2235,
  score: 0,
  rings: [],
  ringBoost: 0,
  prevCam: null,
  prevDragonM: null,
  abProg: null,
  abCopy: null,
  abHalf: null,
  raf: 0,
  lastTs: 0,
  fpsSmooth: 30,
  fence: null,
  frameStart: 0,
  gpuMs: 16,
  resH: 720,
  slowFrames: 0,
  fastFrames: 0,
  audioCtx: null,
  sfx: null
 };

 // Subtle procedural Web Audio SFX (wind rush, wingbeat whoosh, dragon fire roar, ring chime)
 function initSFX() {
  if (st.sfx) return;
  try {
   const AC = window.AudioContext || window.webkitAudioContext;
   if (!AC) return;
   const ctx = st.audioCtx || (st.audioCtx = new AC());
   const len = ctx.sampleRate * 2;
   const buf = ctx.createBuffer(1, len, ctx.sampleRate);
   const d = buf.getChannelData(0);
   for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

   const master = ctx.createGain();
   master.gain.value = 0.35;
   master.connect(ctx.destination);

   // Continuous aerodynamic wind
   const windSrc = ctx.createBufferSource();
   windSrc.buffer = buf; windSrc.loop = true;
   const windFilt = ctx.createBiquadFilter();
   windFilt.type = 'bandpass'; windFilt.frequency.value = 340; windFilt.Q.value = 1.4;
   const windGain = ctx.createGain();
   windGain.gain.value = 0.0;
   windSrc.connect(windFilt); windFilt.connect(windGain); windGain.connect(master);
   windSrc.start();

   // Continuous dragon breath roar
   const fireSrc = ctx.createBufferSource();
   fireSrc.buffer = buf; fireSrc.loop = true;
   const fireFilt = ctx.createBiquadFilter();
   fireFilt.type = 'lowpass'; fireFilt.frequency.value = 620;
   const fireGain = ctx.createGain();
   fireGain.gain.value = 0.0;
   fireSrc.connect(fireFilt); fireFilt.connect(fireGain); fireGain.connect(master);
   fireSrc.start();

   st.sfx = { ctx, master, windFilt, windGain, fireFilt, fireGain };
  } catch (e) {}
 }

 function chimeRing() {
  if (!st.sfx) return;
  try {
   const { ctx, master } = st.sfx;
   if (ctx.state !== 'running') return;
   const now = ctx.currentTime;
   [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, now + i * 0.045);
    g.gain.setValueAtTime(0.001, now + i * 0.045);
    g.gain.exponentialRampToValueAtTime(0.16, now + i * 0.045 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.045 + 0.55);
    o.connect(g); g.connect(master);
    o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.6);
   });
  } catch (e) {}
 }

 function wingWhoosh() {
  if (!st.sfx) return;
  try {
   const { ctx, master } = st.sfx;
   if (ctx.state !== 'running') return;
   const now = ctx.currentTime;
   const o = ctx.createOscillator(), g = ctx.createGain();
   o.type = 'sine';
   o.frequency.setValueAtTime(115, now);
   o.frequency.exponentialRampToValueAtTime(42, now + 0.24);
   g.gain.setValueAtTime(0.001, now);
   g.gain.linearRampToValueAtTime(0.22, now + 0.04);
   g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
   o.connect(g); g.connect(master);
   o.start(now); o.stop(now + 0.30);
  } catch (e) {}
 }

 function worldInfo(id = st.worldId) {
  return WORLD_LIST.find(w => w.id === id) || WORLD_LIST[0];
 }

 function makeRings(id) {
  const list = [];
  if (id === 'E') {
   // Night Harbour City: sweep down the harbour past towers, avenues & palace bay
   const pts = [
    [90, 74, 680], [115, 62, 570], [148, 44, 460], [118, 36, 365],
    [60, 48, 285], [-15, 66, 225], [-75, 78, 155], [-85, 74, 55],
    [-40, 56, -55], [20, 42, -165]
   ];
   pts.forEach((p, i) => {
    const nxt = pts[(i + 1) % pts.length];
    list.push({ id: i, p, r: 9.5, dir: V.norm(V.sub(nxt, p)), hit: false, fade: 1 });
   });
  } else if (id === 'S') {
   // Sunset Cloud Sea (ABOVE units: 1 unit = 2m)
   const pts = [
    [0, 56, -240], [-36, 62, -330], [-72, 50, -430], [-40, 38, -530],
    [25, 48, -620], [78, 66, -720], [45, 74, -830], [-18, 54, -930],
    [-62, 42, -1040], [0, 58, -1150]
   ];
   pts.forEach((p, i) => {
    const nxt = pts[(i + 1) % pts.length];
    list.push({ id: i, p, r: 7.5, dir: V.norm(V.sub(nxt, p)), hit: false, fade: 1 });
   });
  } else if (id === 'C') {
   // Pink Wildflower Meadow along the sunlit flower valley
   const T = TRACKS.land.C;
   const fd = SCENES.C.fd;
   for (let i = 0; i < 8; i++) {
    const f = 232 + i * 22;
    const p = spline(T.pos, f).slice();
    const p2 = spline(T.pos, f + 8);
    if (fd) p[1] = max(p[1] + 2.5, fd.at(p[0], p[2]) + 7.5);
    list.push({ id: i, p, r: 7.5, dir: V.norm(V.sub(p2, p)), hit: false, fade: 1 });
   }
  } else if (id === 'I') {
   // Steam Train Viaduct: weave alongside & over the moving steam locomotive
   const pts = [
    [-16, 10, -8], [-12, 14, -42], [14, 15, -72], [16, 11, -24],
    [12, 16, 22], [-15, 13, 36], [-22, 9, -18], [0, 18, -55]
   ];
   pts.forEach((p, i) => {
    const nxt = pts[(i + 1) % pts.length];
    list.push({ id: i, p, r: 6.8, dir: V.norm(V.sub(nxt, p)), hit: false, fade: 1 });
   });
  }
  return list;
 }

 function ensureScene(id) {
  const S = SCENES[id];
  if (!S) throw new Error('Unknown world ' + id);
  if (!S.ready) {
   S.init(QUAL);
   S.ready = true;
  }
  if (id === 'S' && !st.abProg) {
   st.abProg = new Prog('dk_abcloud', FS_ABCLOUD);
   st.abCopy = new Prog('dk_abcopy', FS_ABCOPY);
  }
 }

 function spawnWorld(id) {
  st.worldId = id;
  ensureScene(id);
  const info = worldInfo(id);
  st.score = 0;
  st.boost = 0;
  st.breath = 0;
  st.ringBoost = 0;
  st.roll = 0;
  st.bankSmooth = 0;
  st.pitchSmooth = 0;
  st.speed = info.baseSpd;
  st.prevCam = null;
  st.prevDragonM = null;
  DRAGON.resetFX();
  DRAGON.resetCape();

  if (id === 'E') {
   st.pos = [86, 82, 765];
   st.yaw = -0.08;
   st.pitch = -0.09;
  } else if (id === 'S') {
   st.pos = [0, 62, -160];
   st.yaw = 0.0;
   st.pitch = -0.04;
  } else if (id === 'C') {
   const p0 = spline(TRACKS.land.C.pos, 214);
   const p1 = spline(TRACKS.land.C.pos, 224);
   const d = V.norm(V.sub(p1, p0));
   const y0 = SCENES.C.fd ? max(p0[1] + 6, SCENES.C.fd.at(p0[0], p0[2]) + 10) : p0[1] + 6;
   st.pos = [p0[0], y0, p0[2]];
   st.yaw = Math.atan2(d[0], -d[2]);
   st.pitch = clamp(Math.asin(d[1]), -0.25, 0.25);
  } else if (id === 'I') {
   st.trainF = 2235;
   st.pos = [-18, 12, 22];
   st.yaw = 0.22;
   st.pitch = -0.05;
  }
  st.prevPos = st.pos.slice();
  st.rings = makeRings(id);
  updateHudUI();
 }

 // Advance 6-DOF arcade-cinematic Dragon Knight physics
 function stepPhysics(dt) {
  const info = worldInfo();
  st.t += dt;
  st.prevPos = st.pos.slice();

  // Keyboard + Mouse inputs
  const turnIn = ((keys['a'] || keys['arrowleft']) ? -1 : 0) + ((keys['d'] || keys['arrowright']) ? 1 : 0)
               + clamp(mouse.steerX, -1, 1);
  const pitchIn = ((keys['w'] || keys['arrowup']) ? 1 : 0) + ((keys['s'] || keys['arrowdown']) ? -1 : 0)
                + clamp(mouse.steerY, -1, 1);
  const wantBoost = !!(keys['shift']);
  const wantBreath = !!(keys[' '] || mouse.breath);
  const wantFlap = !!(keys['e']);

  mouse.steerX *= Math.pow(0.05, dt);
  mouse.steerY *= Math.pow(0.05, dt);

  if (wantFlap && st.flapImpulse < 0.2) {
   st.flapImpulse = 1.0;
   wingWhoosh();
  }
  st.flapImpulse = max(0, st.flapImpulse - dt * 2.2);
  st.ringBoost = max(0, st.ringBoost - dt * 0.9);

  // Smooth bank & pitch rates
  st.bankSmooth = mix(st.bankSmooth, clamp(turnIn, -1, 1), 1 - exp(-dt * 6.5));
  st.pitchSmooth = mix(st.pitchSmooth, clamp(pitchIn, -1, 1), 1 - exp(-dt * 6.5));
  st.boost = mix(st.boost, (wantBoost || st.ringBoost > 0.2) ? 1 : 0, 1 - exp(-dt * 5.5));
  st.breath = mix(st.breath, wantBreath ? 1 : 0, 1 - exp(-dt * 9.0));

  st.yaw += st.bankSmooth * 1.45 * dt;
  st.pitch = clamp(st.pitch + st.pitchSmooth * 1.15 * dt, -0.92, 0.88);
  // Subtle auto-level when no pitch input is pressed
  if (abs(pitchIn) < 0.05) st.pitch *= Math.pow(0.72, dt);
  st.roll = mix(st.roll, st.bankSmooth * 0.76, 1 - exp(-dt * 7.0));

  // Aerodynamic speed model: diving accelerates, climbing trades speed, Shift/Ring boosts!
  const diveAccel = -sin(st.pitch) * 28.0;
  const targetSpd = clamp(
   info.baseSpd + st.boost * (info.maxSpd - info.baseSpd) * 0.88 + st.ringBoost * 16.0 + diveAccel * 0.5,
   info.baseSpd * 0.52,
   info.maxSpd
  );
  st.speed = mix(st.speed, targetSpd, 1 - exp(-dt * 2.6));

  // Forward direction vector in right-handed (-z forward) world
  const cp = cos(st.pitch), sp = sin(st.pitch);
  const sy = sin(st.yaw), cy = cos(st.yaw);
  const fwd = [sy * cp, sp, -cy * cp];

  // Move dragon
  const liftY = st.flapImpulse * 14.0 * info.scale;
  st.vel = [fwd[0] * st.speed, fwd[1] * st.speed + liftY, fwd[2] * st.speed];
  st.pos[0] += st.vel[0] * dt;
  st.pos[1] += st.vel[1] * dt;
  st.pos[2] += st.vel[2] * dt;

  // World-specific terrain collision & soft scenic boundaries
  if (st.worldId === 'E') {
   const g = max(CITY.H(st.pos[0], st.pos[2]) + 7.5, 5.5);
   if (st.pos[1] < g) { st.pos[1] = g; if (st.pitch < 0) st.pitch *= 0.6; }
   if (st.pos[1] > 420) st.pos[1] = 420;
   // Soft wrap/push inside city harbour zone
   if (st.pos[0] < -880) st.pos[0] = -880;
   if (st.pos[0] > 440) st.pos[0] = 440;
   if (st.pos[2] < -1180) st.pos[2] = -1180;
   if (st.pos[2] > 1420) st.pos[2] = 1420;
  } else if (st.worldId === 'S') {
   st.pos[1] = clamp(st.pos[1], -180, 220);
   // Keep inside the 8192-unit cloud deck with gentle wrap
   if (abs(st.pos[0]) > 3000) st.pos[0] = -Math.sign(st.pos[0]) * 2900;
   if (st.pos[2] < -3200 || st.pos[2] > 2800) st.pos[2] = -160;
  } else if (st.worldId === 'C') {
   const fd = SCENES.C.fd;
   if (fd) {
    const xMin = fd.x0 + 22, xMax = fd.x0 + (fd.nx - 1) * fd.s - 22;
    const zMin = fd.z0 + 22, zMax = fd.z0 + (fd.nz - 1) * fd.s - 22;
    st.pos[0] = clamp(st.pos[0], xMin, xMax);
    st.pos[2] = clamp(st.pos[2], zMin, zMax);
    const g = fd.at(st.pos[0], st.pos[2]) + 3.2;
    if (st.pos[1] < g) { st.pos[1] = g; if (st.pitch < 0) st.pitch *= 0.5; }
    if (st.pos[1] > g + 160) st.pos[1] = g + 160;
   }
  } else if (st.worldId === 'I') {
   // Steam train valley slides smoothly past in train-relative coordinates
   st.trainF += dt * 24;
   if (st.trainF > 2395) st.trainF = 2212;
   const sh = iShift(st.trainF);
   const g = SCENES.I.H ? max(SCENES.I.H(st.pos[0], st.pos[2] - sh) + 5.0, -32) : -20;
   if (st.pos[1] < g) { st.pos[1] = g; if (st.pitch < 0) st.pitch *= 0.5; }
   st.pos[0] = clamp(st.pos[0], -140, 140);
   st.pos[1] = clamp(st.pos[1], g, 120);
   st.pos[2] = clamp(st.pos[2], -180, 110);
  }

  // Wingbeat kinematics: fast deep beats on climb/flap, swept falcon tuck on steep dive/boost
  const diving = clamp(-st.pitch * 1.15 + st.boost * 0.72, 0, 1);
  st.tuck = mix(st.tuck, diving, 1 - exp(-dt * 4.5));
  const flapRate = 4.2 + clamp(st.pitch, 0, 1) * 3.4 + st.flapImpulse * 6.0 + st.boost * 1.4;
  st.flapPhase += dt * flapRate;
  st.flapAmp = mix(st.flapAmp, clamp(0.42 + clamp(st.pitch, 0, 1) * 0.45 + st.flapImpulse * 0.55 - diving * 0.35, 0.14, 1.1), 1 - exp(-dt * 5));

  // Sky Ring collision + Dragon Breath ignition!
  for (const rg of st.rings) {
   if (rg.hit) { rg.fade = max(0, rg.fade - dt * 1.8); continue; }
   const d = V.len(V.sub(st.pos, rg.p));
   // Also allow igniting a ring ahead with Dragon Breath!
   const toRing = V.sub(rg.p, st.pos);
   const aim = V.dot(V.norm(toRing), fwd);
   if (d < rg.r * 1.25 || (st.breath > 0.35 && d < rg.r * 4.8 && aim > 0.90)) {
    rg.hit = true;
    st.score++;
    st.ringBoost = 1.1;
    chimeRing();
    if (st.rings.every(r => r.hit)) {
     // Respawn rings for endless flight!
     setTimeout(() => { if (st.active) st.rings = makeRings(st.worldId); }, 1400);
    }
   }
  }

  // Update dynamic SFX gains
  if (st.sfx && st.sfx.ctx.state === 'running') {
   const spdNorm = clamp(st.speed / info.maxSpd, 0, 1.2);
   st.sfx.windFilt.frequency.setTargetAtTime(220 + spdNorm * 680 + st.boost * 240, st.sfx.ctx.currentTime, 0.08);
   st.sfx.windGain.gain.setTargetAtTime(0.06 + spdNorm * 0.22 + st.boost * 0.14, st.sfx.ctx.currentTime, 0.08);
   st.sfx.fireFilt.frequency.setTargetAtTime(420 + st.breath * 920, st.sfx.ctx.currentTime, 0.05);
   st.sfx.fireGain.gain.setTargetAtTime(st.breath * 0.42, st.sfx.ctx.currentTime, 0.05);
  }
 }

 // Build chase camera + Dragon Knight world transform for the current frame
 function buildRig() {
  const info = worldInfo();
  const sc = info.scale;
  const R_drag = M.mul(M.ry(-st.yaw), M.mul(M.rx(st.pitch), M.rz(-st.roll)));
  const dragonM = M.mul(M.tr(...st.pos), R_drag);

  // Smooth third-person cinematic chase camera slightly behind & above the Dragon Knight
  const backDist = (5.4 + st.boost * 1.15) * sc;
  const upOff = (1.65 - st.pitch * 0.35) * sc;
  const camR = M.mul(M.ry(-st.yaw), M.mul(M.rx(st.pitch * 0.86 - 0.08), M.rz(-st.roll * 0.42)));
  const camPos = V.add(st.pos, M.dir(camR, [0, upOff, backDist]));
  // Dynamic speed FOV widening (smaller focal F = wider angle!)
  const F = mix(1.42, 1.10, clamp(st.boost * 0.75 + max(0, -st.pitch) * 0.45, 0, 1));
  const near = 0.12 * sc, far = st.worldId === 'S' ? 60000 : 12000;
  const cam = mkCam(camR, camPos, F, near, far);
  const pc = st.prevCam || cam;
  const pm = st.prevDragonM || dragonM;

  const it = {
   kind: 'rider2',
   f: 4320,
   f0: 4319.5,
   t: st.t,
   cam,
   pcam: pc,
   cw: cam.w,
   m: dragonM,
   pm,
   rings: st.rings,
   dragon: {
    flapPhase: st.flapPhase,
    flapAmp: st.flapAmp,
    tuck: st.tuck,
    bank: st.bankSmooth,
    pitch: st.pitchSmooth,
    speed: st.speed / info.baseSpd,
    breath: st.breath,
    boost: st.boost,
    worldScale: sc,
    worldVel: st.vel
   },
   u: {}
  };

  st.prevCam = cam;
  st.prevDragonM = dragonM;
  return { cam, pc, it };
 }

 // Render one frame of the active playable world with full Magic-Girl lighting, reflections, bloom & motion blur!
 function renderFrame() {
  const { cam, pc, it } = buildRig();
  const P = POST;
  const t = st.t;
  const id = st.worldId;

  // Guard: ensure standard film globals don't leak into free-flight
  JOURNEY = 0; JX = null; CAMX = null; CAMO = null; SWING = null; NORIDER = 0; JONLY = 0;

  if (id === 'E') {
   // ---- NIGHT HARBOUR CITY (39_city.js) ----
   const S = SCENES.E;
   const f = 4320;
   S.targets();
   const rawL = S.light(f);
   const ok3 = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
   const L = {
    uPano: S.pano.tex,
    uPanoR: S.pano.range,
    uSun: ok3(rawL.uSun) ? rawL.uSun : V.norm([0.55, 0.62, -0.56]),
    uSunC: ok3(rawL.uSunC) ? rawL.uSunC : [1.85, 2.05, 2.65],
    uSky: ok3(rawL.uSky) ? rawL.uSky : [0.24, 0.34, 0.68],
    uHor: ok3(rawL.uHor) ? rawL.uHor : [0.62, 0.44, 0.38],
    uGnd: ok3(rawL.uGnd) ? rawL.uGnd : [0.72, 0.44, 0.20],
    uL2: V.norm([-0.6, 0.45, 0.65]),
    uL2C: [0.85, 1.05, 1.65],   // cool full-moon rim light
    uL3: V.norm([0.1, -0.95, 0.1]),
    uL3C: [1.45, 0.78, 0.32],   // warm golden harbour & avenue underglow
    uEnvI: Number.isFinite(rawL.uEnvI) ? rawL.uEnvI : 0.65
   };
   L.uSM = renderShadow([it], st.pos, 5.2, L);
   // Dynamic live water reflection pass (skipped only at 360p low-power mode)
   if (cam.pos[1] > 1.5 && st.resH > 360) {
    S.mr.bind([0, 0, 0, 1]);
    S.world(f, S.mirror(cam), S.mirror(pc), 'mirror');
   } else {
    S.mr.bind([0.04, 0.05, 0.08, 1]);
   }
   S.rt.bind([0, 0, 0, 1]);
   S.world(f, cam, pc, 'main', S.mr.tex[0]);
   S.rt.resolve();
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.rt.fb);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.env.fb);
   for (const i of [0, 1]) {
    gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
    gl.drawBuffers(P.env.at.map((a, j) => j === i ? a : gl.NONE));
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
   }
   gl.drawBuffers(P.env.at);
   P.fg.bind([0, 0, 0, 0]);
   gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
   drawObjects([it], cam, pc, L, t, 0.85);
   const out = composite(P.env, P.fg, { k: 0.55, seed: floor(t * 30), n: 24, fuzz: 0 });
   finishFrame(out, { bloom: 0.10, th: 1.0, vig: 0.20, con: 0.04, sat: 1.04, sharp: 0.35 }, floor(t * 30) % 997);

  } else if (id === 'S') {
   // ---- SUNSET CLOUD SEA (38_above_scene.js + 38_above_cloud.js) ----
   const S = SCENES.S;
   const f = 5285;
   const hw = max(320, W >> 1), hh = max(180, H >> 1);
   if (!st.abHalf || st.abHalf.w !== hw || st.abHalf.h !== hh) {
    st.abHalf = new RT(hw, hh, 2, {});
   }
   const sk = S.sky(f);
   const abU = {
    ...camU(cam, pc, t),
    ...sk,
    ...ABCLOUD.uni(sk.uSun),
    uNoise: NOISE3,
    uThin: 0,
    uEve: EVENING(f),
    uLife: t * 1.4
   };
   gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
   st.abHalf.bind([0, 0, 0, 1]);
   fsq(st.abProg, abU);
   P.env.bind([0, 0, 0, 1]);
   fsq(st.abCopy, {
    ...camU(cam, pc, t),
    ...sk,
    uC: st.abHalf.tex[0],
    uV: st.abHalf.tex[1],
    uVPc: cam.vp,
    uCrisp: 0.35
   });
   const L = { ...ABOVE.light(f), uPano: S.pano.tex, uPanoR: S.pano.range };
   L.uSM = renderShadow([it], st.pos, 3.8, L);
   P.fg.bind([0, 0, 0, 0]);
   gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
   drawObjects([it], cam, pc, L, t, 0.85);
   const out = composite(P.env, P.fg, { k: 0.65, seed: floor(t * 30), n: 24, fuzz: 0 });
   finishFrame(out, { bloom: 0.11, th: 1.0, vig: 0.18, con: 0.04, sat: 1.05, sharp: 0.25 }, floor(t * 30) % 997);

  } else if (id === 'C') {
   // ---- PINK WILDFLOWER MEADOW (33_meadow.js) ----
   const S = SCENES.C;
   const L = S.L;
   const sm = Land.shadow([it], st.pos, 4.5, L, 0.10);
   const U = {
    ...camU(cam, pc, t),
    uL: L, uSM: sm, uShM: Land.sm.tex[0], uShA: 0,
    uSunC: [0.95, 0.90, 0.82], uAmb: [0.42, 0.43, 0.45],
    uHz: D(198, 212, 224), uHzK: [0.10, 0.006, 0, 0],
    uPx: cam.F * H * 0.5, uSc: H / 720, uNz: S.nzt,
    ...LIVESKY.shade('C', LIVESKY.n()),
    uJy: [0, 0], uFz: [0, 0, 1, 0], uFy: [0, 0, 1], uGf: 0
   };
   const vis = frustum(cam.vp);
   Land.rt.bind([0, 0, 0, 0]);
   gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
   gl.depthMask(false);
   fsq(S.sky, { ...U, ...farLand(LIVESKY.uni('C', cam, LIVESKY.n())), uSky: S.skt, uJs: 0.65, uSink: [0, 0, 0, 0] });
   gl.depthMask(true);
   S.gnd.use({ ...U, uTile: S.tile, uNz: S.nzt, uFar: 1e4 });
   S.fd.draw(vis);
   S.pgr.use({ ...U, uRng: [7, 26, 0.30, 1.7] });
   S.gr.draw(vis, cam.pos, 0, 26, d => clamp(1 - (d - 7) / 19 * 0.7, 0.3, 1));
   S.ppt.use({ ...U, uRng: [15, 300, 44, 0] });
   S.pt.draw(vis, cam.pos, 15, 300, d => min(1, 44 / max(d, 1)));
   Land.p.flw.use({ ...U, uRng: [7.6, 25, 1, 0.6 / (cam.F * H * 0.5)] });
   S.fl.draw(vis, cam.pos, 7, 25, () => 1);
   const env = S.blur({ k: 0.85, n: 24, across: 0.04 });

   const Lr = {
    uPano: S.pano.tex, uPanoR: S.pano.range,
    uSun: V.norm([0.35, 0.62, -0.70]), uSunC: [3.8, 3.3, 2.6],
    uSky: [0.55, 0.68, 0.88], uHor: [0.64, 0.62, 0.60], uGnd: [0.36, 0.28, 0.19],
    uL2: V.norm([0.5, 0.45, 0.75]), uL2C: [0.95, 0.85, 0.70], uEnvI: 0.45
   };
   Lr.uSM = renderShadow([it], st.pos, 4.5, Lr);
   P.fg.bind([0, 0, 0, 0]);
   gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
   drawObjects([it], cam, pc, Lr, t, 0.85);
   const out = composite(env, P.fg, { k: 0, seed: floor(t * 30), fuzz: 0 });
   finishFrame(out, { bloom: 0.08, th: 1.15, vig: 0.18, con: 0.04, sat: 1.05, sharp: 0.3 }, floor(t * 30) % 997);

  } else if (id === 'I') {
   // ---- STEAM TRAIN VIADUCT & MISTY VALLEY (36_train.js) ----
   const S = SCENES.I;
   const f = st.trainF, fp = f - 0.5;
   const sh = iShift(f), shp = iShift(fp);
   const cr = q => { const a = IV * q / 30 / 0.86; return [sin(a), cos(a)]; };
   const base = {
    uLow: iLow, uVP: cam.vp, uPVP: pc.vp, uSh: sh, uShP: shp, uEye: cam.pos,
    uHz: D(52, 136, 198), uMs: D(224, 232, 245), uMv: D(116, 172, 186),
    uSunD: ISUN, uSunC: [0.88, 0.82, 0.72],
    ...LIVESKY.shade('A', LIVESKY.n(), 0.72),
    uTS: S.shTex, uTM: S.sm, uT: t, uNr: 0
   };
   P.fg.bind([0, 0, 0, 0]);
   gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
   fsq(S.sky, { ...camU(cam, pc, t), ...LIVESKY.uni('A', cam, LIVESKY.n()), uFar: 0 });
   gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
   S.tn.use({ ...base, uTx: S.plate, uAl: S.al, uPr: S.pr, uCr: [...cr(f), ...cr(fp)], uTr: iTr, uTq: iTr, uTon: ITON });
   S.train.draw();
   S.br.use(base); S.bay.draw();
   S.tr.use({ ...base, uWm: IMT.wm, uAt: S.atlas, uTc: TCOL });
   S.trees.draw();
   gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
   S.gr.use({ ...base, uCut: [0, 0, 0, 0] });
   S.ground.draw();
   P.fg.resolve();
   P.env.bind([0, 0, 0, 0]);
   gl.disable(gl.DEPTH_TEST);
   fsq(S.cp, { uC: P.fg.tex[0], uV: P.fg.tex[1] });
   // Billowing locomotive steam!
   S.steam.draw(f, cam, pc, S.fog, sh, shp, P.fg.tex[1]);
   S.steam.mask(P.fg.tex[1]);
   P.env.bind();
   S.steam.over(P.fg.tex[1]);

   const L = {
    uPano: S.pano, uPanoR: [PI, -PI / 2, PI / 2],
    uSun: ISUN, uSunC: [3.4, 3.1, 2.6],
    uSky: D(150, 196, 226), uHor: D(170, 200, 206), uGnd: D(80, 116, 108),
    uL2: V.norm([-0.5, 0.4, 0.7]), uL2C: [0.42, 0.48, 0.56], uEnvI: 0.4
   };
   L.uSM = renderShadow([it], st.pos, 4.5, L);
   P.fg.bind([0, 0, 0, 0]);
   gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
   drawObjects([it], cam, pc, L, t, 0.85);
   const out = composite(P.env, P.fg, { k: 0.55, seed: floor(t * 30), n: 24, fuzz: 0 });
   finishFrame(out, { bloom: 0.06, th: 1.1, vig: 0.18, con: 0.10, sat: 1.08, ...IGRADE }, floor(t * 30) % 997);
  }
 }

 function setGameRes(h) {
  h = clamp(Math.round(h), 360, 720);
  const w = Math.round(h * 16 / 9 / 2) * 2;
  if (W === w && H === h && FGK === 1) return;
  st.resH = h;
  POST.fg.ms = h <= 450 ? 2 : 4;
  resizeAll(w, h, 1);
  if (st.abHalf) { st.abHalf.alloc(max(240, w >> 1), max(135, h >> 1)); }
 }

 function loop(ts) {
  if (!st.active) { st.raf = 0; return; }
  st.raf = requestAnimationFrame(loop);
  if (!gl || gl.isContextLost()) { exitGame(); return; }

  // GPU backpressure: wait until the previous GPU frame finishes before queuing another!
  if (st.fence) {
   const res = gl.clientWaitSync(st.fence, 0, 0);
   if (res === gl.TIMEOUT_EXPIRED) return;
   gl.deleteSync(st.fence);
   st.fence = null;
   st.gpuMs = max(1, performance.now() - st.frameStart);
   st.fpsSmooth = mix(st.fpsSmooth, 1000 / max(st.gpuMs, 16.6), 0.18);
   // Adaptive resolution scaling: step down smoothly on slower GPUs, step up on fast GPUs
   if (st.gpuMs > 95 && st.resH > 360) {
    if (++st.slowFrames >= 2) {
     st.slowFrames = 0; st.fastFrames = 0;
     setGameRes(st.resH > 540 ? 540 : 360);
    }
   } else if (st.gpuMs < 24 && st.resH < 720) {
    if (++st.fastFrames >= 20) {
     st.fastFrames = 0; st.slowFrames = 0;
     setGameRes(st.resH < 540 ? 540 : 720);
    }
   } else {
    st.slowFrames = 0;
   }
  }

  const dt = clamp((ts - (st.lastTs || ts)) * 0.001, 0.008, 0.08);
  st.lastTs = ts;
  stepPhysics(dt);
  try {
   st.frameStart = performance.now();
   renderFrame();
   st.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
   gl.flush();
  } catch (e) {
   console.error('Dragon Flight render error:', e);
  }
  updateHudMetrics();
 }

 function updateHudUI() {
  const hud = document.getElementById('dk-hud');
  if (!hud) return;
  hud.hidden = !st.active || !st.hud;
  document.querySelectorAll('#dk-worlds button').forEach(b => {
   b.classList.toggle('on', b.dataset.world === st.worldId);
  });
  const mBtn = document.getElementById('dk-mode');
  if (mBtn) mBtn.textContent = st.active ? '🎬 切換原作電影' : '🐉 龍騎士自由飛行';
  const rBtn = document.getElementById('dk-rider');
  if (rBtn) rBtn.textContent = DRAGON_MODE ? '角色：🐉 龍騎士' : '角色：🧹 魔女';
 }

 let hudTick = 0;
 function updateHudMetrics() {
  if (++hudTick % 2 !== 0 || !st.hud) return;
  const spdEl = document.getElementById('dk-spd');
  const altEl = document.getElementById('dk-alt');
  const rngEl = document.getElementById('dk-rings');
  const fpsEl = document.getElementById('dk-fps');
  const info = worldInfo();
  if (spdEl) spdEl.textContent = Math.round(st.speed * 3.6 / info.scale) + ' km/h';
  if (altEl) altEl.textContent = Math.max(0, Math.round(st.pos[1] / info.scale)) + ' m';
  if (rngEl) rngEl.textContent = st.score + ' / ' + st.rings.length;
  if (fpsEl) fpsEl.textContent = Math.max(1, Math.round(st.fpsSmooth)) + ' FPS · ' + st.resH + 'p';
 }

 async function enterGame(worldId = st.worldId) {
  const box = document.getElementById('film');
  const cover = document.getElementById('cover');
  const poster = document.getElementById('poster');
  const statusP = document.getElementById('status');
  const cv = document.getElementById('c');
  DRAGON_MODE = true;
  if (film && film.st && film.st.playing) film.pause();

  if (!st.booted) {
   st.active = true; // signal film warmup loop to yield immediately
   if (statusP) statusP.textContent = '正在載入世界資產與龍騎士著色器...';
   if (window.ASSETS_READY) await window.ASSETS_READY;
   if (!gl) {
    cv.width = 1280; cv.height = 720;
    boot(cv, { q: 1, keep: false });
   }
   if (!Object.keys(ASSET).length && typeof ASSETS !== 'undefined') {
    await loadAssets();
   }
   if (typeof initShared === 'function' && (typeof NOISE3 === 'undefined' || !NOISE3)) initShared();
   DRAGON.init();
   st.booted = true;
  }

  if (statusP) statusP.textContent = '正在載入場景：' + worldInfo(worldId).name + '...';
  await new Promise(r => setTimeout(r, 16));
  // Pick a safe initial resolution based on GPU renderer & measured FPS
  let softGpu = false;
  try {
   const dbg = gl.getExtension('WEBGL_debug_renderer_info');
   const ren = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.RENDERER) || '');
   softGpu = /swiftshader|llvmpipe|software|angle.*basic/i.test(ren);
  } catch (e) {}
  const measuredFps = film && film.st && film.st.fps;
  const startH = (softGpu || (measuredFps && measuredFps < 12)) ? 360 : (measuredFps && measuredFps < 28) ? 540 : 720;
  setGameRes(startH);
  if (st.fence) { gl.deleteSync(st.fence); st.fence = null; }

  spawnWorld(worldId);
  initSFX();
  if (st.sfx && st.sfx.ctx.state === 'suspended') st.sfx.ctx.resume().catch(() => {});

  st.active = true;
  box.classList.remove('idle', 'calm');
  box.classList.add('dk-game');
  if (cover) { cover.style.opacity = 0; cover.hidden = true; }
  if (poster) { poster.style.opacity = 0; poster.hidden = true; }
  updateHudUI();

  if (!st.raf) {
   st.lastTs = performance.now();
   st.raf = requestAnimationFrame(loop);
  }
 }

 function exitGame() {
  st.active = false;
  if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
  if (st.fence && gl && !gl.isContextLost()) { gl.deleteSync(st.fence); st.fence = null; }
  if (st.sfx && st.sfx.ctx.state === 'running') {
   st.sfx.windGain.gain.setTargetAtTime(0, st.sfx.ctx.currentTime, 0.05);
   st.sfx.fireGain.gain.setTargetAtTime(0, st.sfx.ctx.currentTime, 0.05);
  }
  const box = document.getElementById('film');
  if (box) box.classList.remove('dk-game');
  updateHudUI();
 }

 function bindInput() {
  addEventListener('keydown', e => {
   const k = e.key.toLowerCase();
   keys[k] = true;
   if (!st.active) return;
   if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','e'].includes(k)) {
    e.preventDefault();
    e.stopImmediatePropagation();
   }
   if (k === '1') spawnWorld('E');
   else if (k === '2') spawnWorld('S');
   else if (k === '3') spawnWorld('C');
   else if (k === '4') spawnWorld('I');
   else if (k === 'r') spawnWorld(st.worldId);
   else if (k === 'h') { st.hud = !st.hud; updateHudUI(); }
   else if (k === 'tab') { e.preventDefault(); e.stopImmediatePropagation(); exitGame(); }
  }, true);

  addEventListener('keyup', e => {
   keys[e.key.toLowerCase()] = false;
  }, true);

  const cv = document.getElementById('c');
  if (cv) {
   cv.addEventListener('pointerdown', e => {
    if (!st.active) return;
    initSFX();
    if (st.sfx && st.sfx.ctx.state === 'suspended') st.sfx.ctx.resume().catch(() => {});
    mouse.down = true;
    mouse.btn = e.button;
    mouse.lx = e.clientX; mouse.ly = e.clientY;
    if (e.button === 0) mouse.breath = true;
    if (e.button === 2) { st.flapImpulse = 1.0; wingWhoosh(); }
    e.stopImmediatePropagation();
   }, true);
   cv.addEventListener('contextmenu', e => { if (st.active) e.preventDefault(); });
   addEventListener('pointermove', e => {
    if (!st.active) return;
    if (document.pointerLockElement === cv) {
     mouse.steerX = clamp(mouse.steerX + e.movementX * 0.0045, -1, 1);
     mouse.steerY = clamp(mouse.steerY - e.movementY * 0.0045, -1, 1);
    } else if (mouse.down) {
     const dx = e.clientX - mouse.lx, dy = e.clientY - mouse.ly;
     mouse.lx = e.clientX; mouse.ly = e.clientY;
     if (Math.hypot(dx, dy) > 2) mouse.breath = false; // dragging steers instead of holding fire
     mouse.steerX = clamp(mouse.steerX + dx * 0.007, -1, 1);
     mouse.steerY = clamp(mouse.steerY - dy * 0.007, -1, 1);
    }
   });
   addEventListener('pointerup', () => { mouse.down = false; mouse.breath = false; });
   cv.addEventListener('click', e => { if (st.active) e.stopImmediatePropagation(); }, true);
  }
 }

 function wireUI() {
  bindInput();
  const playBtn = document.getElementById('dk-start');
  if (playBtn) playBtn.addEventListener('click', () => enterGame(st.worldId));
  const modeBtn = document.getElementById('dk-mode');
  if (modeBtn) modeBtn.addEventListener('click', () => st.active ? exitGame() : enterGame(st.worldId));
  const riderBtn = document.getElementById('dk-rider');
  if (riderBtn) riderBtn.addEventListener('click', () => {
   DRAGON_MODE = !DRAGON_MODE;
   updateHudUI();
   if (!st.active && film && film.st && film.st.phase === 'run') film.seek(film.st.n);
  });
  document.querySelectorAll('#dk-worlds button').forEach(b => {
   b.addEventListener('click', () => enterGame(b.dataset.world));
  });
  const resetBtn = document.getElementById('dk-reset');
  if (resetBtn) resetBtn.addEventListener('click', () => spawnWorld(st.worldId));
  const breathBtn = document.getElementById('dk-fire-btn');
  if (breathBtn) {
   breathBtn.addEventListener('pointerdown', e => { e.stopPropagation(); mouse.breath = true; });
   breathBtn.addEventListener('pointerup', () => { mouse.breath = false; });
   breathBtn.addEventListener('pointerleave', () => { mouse.breath = false; });
  }
  updateHudUI();
 }

 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireUI);
 else setTimeout(wireUI, 0);

 return { st, enterGame, exitGame, spawnWorld, WORLD_LIST, updateHudUI };
})();
