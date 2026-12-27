/* Light indoors, for the walk-through and its renders.
   Once a room's ceiling is complete nothing lights it but the fixtures placed in it, daylight through its glass, and what
   those bounce off its own walls, floor and ceiling. Rooms still being designed keep a plain work light.
   Every downlight and every window gets a tile in one shadow atlas, so walls and furniture stop the light and doorways let it through. */
{
  /* 2: every light casts shadows. 1: same lights, no shadows, much lighter on the device. 0: plain light, when nothing else runs */
  B.phone = Math.min(screen.width, screen.height) < 600 || matchMedia('(pointer:coarse)').matches; const small = B.phone, get = () => { try { return JSON.parse(localStorage.getItem('barn.gfx')) || {}; } catch { return {}; } }, put = () => { try { localStorage.setItem('barn.gfx', JSON.stringify(B.gfx)); } catch {} };
  B.gfx = Object.assign({ tier: small ? 1 : 2 }, get()); B.setTier = t => { B.gfx.tier = Math.max(0, Math.min(B.maxTier, t)); put(); };
  if (B.gfx.busy) { B.gfx.tier = Math.max(0, B.gfx.busy - 1); delete B.gfx.busy; put(); } // the page died last time it tried
  B.startTier = r => { B.maxTier = r.capabilities.isWebGL2 ? 2 : 0; B.gfx.tier = Math.min(B.gfx.tier, B.maxTier); };
  B.trying = () => { B.gfx.busy = B.gfx.tier; put(); clearTimeout(B.trying.t); B.trying.t = setTimeout(calm, 5000); }; const calm = () => { clearTimeout(B.trying.t); if (B.gfx.busy) { delete B.gfx.busy; put(); } }; addEventListener('pagehide', calm); document.addEventListener('visibilitychange', () => document.hidden && calm());
  B.demote = mode => { clearTimeout(B.trying.t); delete B.gfx.busy; if (mode === 'walk') B.gfx.tier = Math.max(0, B.gfx.tier - 1); put(); };
  const NL = small ? 8 : 16, NEAR = .1, FAR = 90, TAN = Math.tan(75 * Math.PI / 180), PI = Math.PI;
  const vec = () => Array.from({ length: NL }, () => new THREE.Vector4()), U = B.LU = { lOn: { value: 0 }, lDay: { value: 1 }, lK: { value: null }, lN: { value: 0 }, lDome: { value: 0 }, lP: { value: vec() }, lD: { value: vec() }, lC: { value: vec() }, lA: { value: null }, lR: { value: null }, lB: { value: new THREE.Vector4(0, 0, 1, 1) }, lT: { value: 512 } };
  B.OUTSIDE = new Set(['roof', 'fascia', 'siding', 'skirt', 'exttrim', 'slab', 'porchfloor', 'porchpost']);

  /* added to every material. lP: place, room. lD: aim, shadow tile (-1 for a bare bulb). lC: colour, softness */
  B.lit = s => {
    const sh = B.tier > 1; Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float outd; varying float vOut; varying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vOut = outd;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vOut; varying vec3 vWP;
uniform float lOn, lDome, lT, lDay; uniform highp sampler2D lK; uniform int lN; uniform vec4 lP[${NL}], lD[${NL}], lC[${NL}], lB; ${sh ? 'uniform highp sampler2DShadow lA;' : ''} uniform highp sampler2D lR;
${sh ? `float lShade(vec3 v, vec3 D, float z, float tile, float rad) {
  vec3 R = abs(D.y) > .9 ? vec3(1., 0., 0.) : normalize(vec3(-D.z, 0., D.x)), Q = cross(R, D);
  vec2 q = vec2(dot(v, R), dot(v, Q)) / (z * ${TAN.toFixed(5)}) * .5 + .5; float m = (rad + 1.) / lT, zz = z * .996 - .05;
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || zz < ${NEAR.toFixed(2)}) return 1.;
  q = clamp(q, m, 1. - m); vec2 o = vec2(mod(tile, 4.), floor(tile / 4.)); float d = ${(FAR / (FAR - NEAR)).toFixed(6)} - ${(FAR * NEAR / (FAR - NEAR)).toFixed(6)} / zz, k = rad / lT;
  ${small ? 'return texture(lA, vec3((q + o) / 4., d));' : `float a = 0.; a += texture(lA, vec3((q + o + vec2(k, k * .4)) / 4., d)); a += texture(lA, vec3((q + o + vec2(-k * .4, k)) / 4., d)); a += texture(lA, vec3((q + o - vec2(k, k * .4)) / 4., d)); a += texture(lA, vec3((q + o - vec2(-k * .4, k)) / 4., d)); return a * .25;`} }` : ''}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if (lOn > .5 && vOut < .5) {
  vec3 wn = inverseTransformDirection(nonPerturbedNormal, viewMatrix); vec4 rm = texture2D(lR, (vWP.xz + wn.xz * .4 - lB.xy) * lB.zw);
  if (rm.a != 0.) {
    if (rm.a > 0.) {
      float sunny = fract(rm.a) > .1 ? 0. : (1. - lDome) * lDay; reflectedLight.directDiffuse *= sunny; reflectedLight.directSpecular *= sunny; /* .25: a room with no way in for the sun */
      irradiance = vec3(0.); iblIrradiance = rm.rgb * (1. - .16 * wn.y);
      vec3 rf = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); radiance = rm.rgb * RECIPROCAL_PI * (.75 + .6 * smoothstep(-.3, .9, rf.y));
    }
    vec3 wp = vWP + wn * .05; float rid = floor(abs(rm.a) + .01);
    for (int i = 0; i < lN; i++) {
      vec3 v = wp - lP[i].xyz; float d2 = dot(v, v), dl = sqrt(d2), I = 1.; vec3 L = -v / max(dl, 1e-3); if (dot(L, wn) <= 0.) continue;
      if (abs(rid - lP[i].w) > .5 && (lD[i].w < 0. || texelFetch(lK, ivec2(int(rid + .5), int(lP[i].w + .5)), 0).r < .5)) continue;
      if (lD[i].w < -1.5 || lD[i].w >= 0.) { float z = dot(v, lD[i].xyz), c = z / max(dl, 1e-3); if (c < .27) continue; I = c * smoothstep(.27, .5, c); ${sh ? `if (lD[i].w >= 0.) I *= lShade(v + wn * min(.7, .04 + z * ${(TAN * 2).toFixed(4)} / lT * (lD[i].y < -.9 ? 2. : 4.) * sqrt(max(0., 1. - dot(L, wn) * dot(L, wn)))), lD[i].xyz, z, lD[i].w, lD[i].y < -.9 ? 1. : 3.);` : ''} if (I <= 0.) continue; }
      directLight.direction = normalize((viewMatrix * vec4(L, 0.)).xyz); directLight.color = lC[i].rgb * I / (d2 + lC[i].w); directLight.visible = true;
      RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
  }
}`);
  };

  /* ---------- what lights each room ---------- */
  const HANGS = i => B.isLight(i.kind) && !B.wallHung.includes(i.kind) && i.kind !== 'lampf';
  B.ceilingLit = (p, g, f) => Object.values(p.items).some(i => (HANGS(i) || i.kind === 'bulk' && (B.opt(i, 'pots') === 'yes' || B.opt(i, 'led') !== 'none')) && B.roomOf(g, i)?.id === f.id) || !f.r.vault && f.r.ct === 'tray' && B.co(f.r).led === 'yes';
  /* complete on its own once a light is in the ceiling; the person can set it either way */
  B.ceilingDone = (p, g, f) => f.r.done ?? B.ceilingLit(p, g, f);

  const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mul = (a, k) => a.map(v => v * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), lum = a => a[0] * .3 + a[1] * .59 + a[2] * .11, unit = h => { const a = lin(h); return mul(a, 1 / lum(a)); };
  const BULB = { warm: unit('#ffeed8'), neutral: unit('#fff7ee'), cool: unit('#e4eeff'), candle: unit('#ffd3a0'), amber: unit('#ffb45c'), red: mul(lin('#ff3b30'), 2.4), pink: mul(lin('#ff5fa8'), 2), purple: mul(lin('#a15cff'), 2.4), blue: mul(lin('#3f7dff'), 2.6), teal: mul(lin('#2fd6c8'), 1.5), green: mul(lin('#48d861'), 1.5) };
  /* light through a window, per square foot of glass: colour and strength */
  const SKY = { day: [unit('#e9f2ff'), 9], golden: [unit('#ffdfc2'), 5], evening: [unit('#9fb2e6'), .1] };

  B.lightList = (p, g, o) => {
    const L = [], R = {}, items = Object.entries(p.items), day = (p.day ?? 100) / 100, sky = [SKY[o.time][0], SKY[o.time][1] * day], sunC = mul(lin('#' + o.sunC.getHexString()), o.sunI * day);
    g.rooms.forEach((f, n) => { const H = f.r.vault ? (g.eave + g.ridge) / 2 : f.r.ceil, per = f.poly.reduce((s, a, i) => { const b = f.poly[(i + 1) % f.poly.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0), fin = q => lin(B.finish(p, ['room:' + f.id + ':' + q, 'all:' + q]).c), W = per * H, S = 2 * f.area + W, raw = add(add(mul(fin('floor'), f.area * .8), fin(B.ceilParts(f.r)[0]), f.area), fin('wall'), W).map(v => v / S * .92), rho = raw.map(v => Math.min(.78, (v + lum(raw)) / 2)); R[f.id] = { f, n: n + 1, S, rho, H, area: f.area, done: B.ceilingDone(p, g, f) || !!f.r.woff, sun: false, F: [0, 0, 0], link: [], loss: 0, E: [0, 0, 0] }; });
    const give = (r, F, c, l) => { r.F = add(r.F, c, F); if (l) L.push(Object.assign({ r, F, c: mul(c, l.d ? F / PI : F / (4 * PI)), soft: .15 }, l)); }, DN = [0, -1, 0];
    /* fixtures */
    for (const [, i] of items) { const f = B.roomOf(g, i), r = f && R[f.id]; if (!r || !B.ITEMS[i.kind]) continue; const parts = B.lightParts(i).filter(s => B.isOn(i, s)); if (!parts.length) continue; const K = i.kind, bulb = B.opt(i, K === 'apled' ? 'glow' : 'bulb'), dm = B.dimOf(i), c = mul(BULB[bulb] || BULB.warm, K === 'bulk' ? 1 : dm), a = i.rot * PI / 180, C = Math.cos(a), Q = Math.sin(a), at = (u, v) => [i.x + C * u - Q * v, i.y + Q * u + C * v], ceil = (x, y) => B.ceilAt(p, g, f, x, y), down = (F, u, v, z) => { const [x, y] = at(u, v); r.on = 1; give(r, F, c, { x, y, z: z ?? ceil(x, y) - .14, d: DN }); }, bare = (F, u, v, z, soft = .15) => { const [x, y] = at(u, v); r.on = 1; give(r, F, c, { x, y, z, soft }); };
      if (K === 'recess') for (const [u, v] of B.pots(i, f)) down(B.opt(i, 'size') === 'four' ? 24 : 34, u, v);
      else if (K === 'panel' || K === 'tube') { const F = K === 'tube' ? 32 * i.w : Math.min(200, 20 * i.w * i.d), n = Math.max(i.w, i.d) > 3 ? [-.25, .25] : [0]; for (const k of n) i.w >= i.d ? down(F / n.length, i.w * k, 0, ceil(i.x, i.y) - .3) : down(F / n.length, 0, i.d * k, ceil(i.x, i.y) - .3); }
      else if (K === 'bulk') { const z = B.baseCeil(g, f, i.x, i.y) - i.h; if (parts.includes('')) { const n = Math.max(1, Math.round(i.w / 4)); for (let k = 0; k < n; k++) down(34 * dm, i.w * ((k + .5) / n - .5), 0, z - .1); } const e = B.opt(i, 'led'); if (parts.includes('s')) for (const s of e === 'both' ? [-1, 1] : [1]) { const n = Math.max(1, Math.round(i.w / 5)); for (let k = 0; k < n; k++) bare(9 * B.dimOf(i, 's') * i.w / n, i.w * ((k + .5) / n - .5), s * (i.d / 2 + .25), z - .08); } }
      else if (K === 'apled') { const n = i.w > 4 ? [-.25, .25] : [0]; for (const k of n) bare(6 * i.w / n.length, i.w * k, .7, (i.z || 0) + i.h / 2, 1); }
      else if (K === 'apslat') { const e = B.opt(i, 'led') === 'edge' ? [-.5, .5] : i.w > 4 ? [-.25, .25] : [0]; for (const k of e) bare((B.opt(i, 'led') === 'edge' ? 4 * i.h : 5 * i.w) / e.length, (i.w + (Math.abs(k) === .5 ? .6 : 0)) * k, .6, (i.z || 0) + i.h / 2, 1); }
      else if (K === 'fire' || K === 'lantern') bare(K === 'fire' ? 14 : 3, 0, i.d / 2 + .5, (i.z || 0) + 1.2, 1);
      else if (K === 'flush') down(70, 0, 0, ceil(i.x, i.y) - i.h - .05);
      else if (K === 'fan') down(60, 0, 0, i.z + .02);
      else if (K === 'pendant') { const s = B.opt(i, 'style'), F = 45 * Math.min(1.6, Math.max(.7, i.w)); if (s === 'dome' || s === 'cone') { down(F, 0, 0, i.z + .02); } else { down(F * .5, 0, 0, i.z - .05); bare(F * .5, 0, 0, i.z + i.h * .4); } }
      else if (K === 'chand') { const n = i.w > 3 ? [-.3, .3] : [0], F = 110 / n.length; for (const k of n) { down(F * .65, i.w * k, 0, i.z - .06); bare(F * .35, i.w * k, 0, i.z + .4); } }
      else if (K === 'lampf') { bare(60, 0, 0, (i.z || 0) + i.h * .9); } else if (K === 'sconce') bare(26, 0, .35, i.z + i.h * .6); else if (K === 'vlight') { const n = i.w > 3 ? [-.25, .25] : [0]; for (const k of n) bare(20 * i.w / n.length, i.w * k, .45, i.z + i.h * .5); } else if (B.isLight(K)) bare(38, 0, 0, i.z ? i.z + i.h * .6 : i.h * .9); }
    for (const r of Object.values(R)) if (r.done && B.trayLit(r.f.r) && !r.f.r.toff) { const T = B.tray(r.f); if (T) T.forEach((a, i) => { const b = T[(i + 1) % T.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = r.f.c; if (l > 1) r.on = 1; if (l > 1) give(r, 7 * l * (r.f.r.tdim ?? 100) / 100, BULB[r.f.r.tbulb] || BULB.warm, { x: (a[0] + b[0]) / 2 * .93 + c[0] * .07, y: (a[1] + b[1]) / 2 * .93 + c[1] * .07, z: r.f.r.ceil - B.co(r.f.r).ch / 24 }); }); }
    /* the plain work light of a room that is still being designed */
    for (const r of Object.values(R)) if (!r.done) { const f = r.f, bb = f.bb, X = bb[2] - bb[0], Y = bb[3] - bb[1], n = Math.max(1, Math.min(2, Math.round(Math.max(X, Y) / 22))), k = (f.r.wdim ?? 100) / 100 * Math.max(.28, o.lampK) * (45 + Math.min(130, f.area / n * .28)); for (let i = 0; i < n; i++) { let x = n > 1 && X >= Y ? bb[0] + X * (i + .5) / n : (bb[0] + bb[2]) / 2, y = n > 1 && X < Y ? bb[1] + Y * (i + .5) / n : (bb[1] + bb[3]) / 2; if (!B.inside(f.poly, x, y)) [x, y] = f.c; L.push({ r, F: k * 4 * PI, c: mul(lin('#ffe2bd'), k), soft: 5, x, y, z: Math.min(f.r.vault ? 11 : f.r.ceil - 2, 12) }); } }
    /* glass and open doorways */
    for (const q of Object.values(p.opens)) { const w = g.W[q.wall]; if (!w) continue; const m = q.at + q.w / 2, side = k => w.hes.find(h => h.side === k && m >= h.s0 && m <= h.s1) || w.hes.find(h => h.side === k), A = side(1), C = side(-1), ra = A?.room && R[A.room.id], rb = C?.room && R[C.room.id], area = q.w * q.h, swing = Math.sin(Math.min(90, q.open || 0) * PI / 180), glass = q.type === 'window' ? .8 : q.type === 'opening' ? 1 : q.type === 'garage' ? { lites: .12, fullglass: .75 }[q.style] || 0 : ['glass', 'french'].includes(q.style) ? .6 + .3 * swing : (q.style === 'barn' ? (q.open || 0) / 90 : swing) * .9; if (!glass) continue;
      if (ra && rb) { if (ra !== rb) { ra.link.push([rb, area * glass]); rb.link.push([ra, area * glass]); } continue; }
      const r = ra || rb, h = ra ? A : C; if (!r) continue; r.loss += area * glass; r.sun = true; if (!r.done || !day) continue;
      const roofed = +w.w.porch > 0 && !w.w.open ? .4 : 1, F = area * glass * sky[1] * (g.below ? .45 : roofed), out = [-h.nx, -h.ny], face = Math.max(0, out[0] * o.sunD.x + out[1] * o.sunD.z), n = Math.max(1, Math.min(3, Math.ceil(q.w / 5))), z = q.sill + q.h / 2;
      r.F = add(r.F, sunC, area * glass * face * (g.below ? .3 : roofed < 1 ? .2 : .75));
      for (let k = 0; k < n; k++) { const s = q.at + q.w * (k + .5) / n; give(r, F / n, sky[0], { x: w.x + w.dx * s + h.nx * (h.o + .2), y: w.y + w.dy * s + h.ny * (h.o + .2), z, d: [h.nx, 0, h.ny], soft: area / n / PI, win: [w.dx * q.w / n / 2, w.dy * q.w / n / 2, q.h / 2] }); } }
    /* which rooms light can pass between, through open doorways: up to two in a row. The sun follows the same paths */
    for (const r of Object.values(R)) { r.see = new Set([r.n]); for (const [q] of r.link) { r.see.add(q.n); for (const [k] of q.link) r.see.add(k.n); } } { const by = Object.values(R); for (const r of by.filter(r => r.f.r.vault)) r.sun = true; const s0 = new Set(by.filter(r => r.sun).map(r => r.n)); for (const r of by) r.sun = [...r.see].some(n => s0.has(n)); if (!day) for (const r of by) r.sun = false; }
    /* bounce: each room passes some of its light on through its doorways */
    const Q = Object.values(R).filter(r => r.done); for (let k = 0; k < 14; k++) for (const r of Q) { const T = r.link.reduce((s, l) => s + l[1], 0) + r.loss; let inn = [0, 0, 0]; for (const [q, a] of r.link) if (q.done) inn = add(inn, q.E, a); r.E = r.rho.map((v, i) => (v * r.F[i] / r.S + inn[i] / r.S) / (1 - v + T / r.S)); }
    for (const r of Q) r.E = r.E.map(v => Math.max(v, .0035)); // just enough to make out shapes in the dark
    for (const r of Q) r.lum = lum(r.E) + lum(r.F) / r.S; return { L, R };
  };

  /* the exposure the eye settles on. With its lights off a dark room stays dark */
  B.eye = (H, time) => { if (!H || !H.done) return time === 'evening' ? 1.1 : 1.18; const e = Math.max(.8, Math.min(2.8, 1.3 * Math.pow(1.05 / Math.max(.02, H.lum), .55))); return H.on ? e : Math.min(e, 1.4); };

  /* the simplest lighting, for devices short on graphics memory: the same lights and switches for the room the person is in, without the per-room shader */
  B.plainLight = v => { const o = B.lightList(v.p, v.b.g, { time: v.time, sunC: v.sun.color, sunI: v.sunI, sunD: v.sunD, lampK: v.lampK }), r = o.R[v.here]; if (!r) return null; const L = B.Lights.prototype.merge(o.L.filter(l => l.r === r && !l.win), v.lamps.length); let win = [0, 0, 0]; for (const l of o.L) if (l.r === r && l.win) win = add(win, l.c, PI); return { r, L, amb: r.done ? add(r.E, win, 1 / r.S) : null, day: (v.p.day ?? 100) / 100 }; };

  B.Lights = class {
    constructor(r, tier) {
      this.r = r; this.tier = tier; this.max = NL; this.tex(8, 8); if (tier < 2) return; const T = small ? 384 : 768; this.T = T; const d = new THREE.DepthTexture(T * 4, T * 4); d.type = THREE.UnsignedIntType; d.compareFunction = 515; d.magFilter = d.minFilter = 1006;
      this.rt = new THREE.WebGLRenderTarget(T * 4, T * 4, { format: THREE.RedFormat, depthTexture: d, minFilter: 1003, magFilter: 1003 }); U.lT.value = T; U.lA.value = d;
      this.cam = new THREE.PerspectiveCamera(150, 1, NEAR, FAR); this.mat = new THREE.MeshBasicMaterial({ side: 2, colorWrite: false }); r.setRenderTarget(this.rt); r.clear(); r.setRenderTarget(null); }
    dispose() { this.rt?.depthTexture.dispose(); this.rt?.dispose(); U.lA.value = null; }
    tex(w, h) { U.lR.value?.dispose(); const t = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = 1003; t.needsUpdate = true; return U.lR.value = t; }
    /* a small plan of the floor that tells each spot which room it belongs to */
    map(g) {
      const [a, b, c, d] = [g.bb[0] - 3, g.bb[1] - 3, g.bb[2] + 3, g.bb[3] + 3], q = Math.max(.125, Math.max(c - a, d - b) / 384), w = Math.ceil((c - a) / q), h = Math.ceil((d - b) / q), id = new Int16Array(w * h), ins = new Uint8Array(w * h);
      const fill = (P, fn) => { for (let j = 0; j < h; j++) { const y = b + (j + .5) * q, X = []; P.forEach((u, k) => { const v = P[(k + 1) % P.length]; if ((u[1] > y) !== (v[1] > y)) X.push(u[0] + (v[0] - u[0]) * (y - u[1]) / (v[1] - u[1])); }); X.sort((m, n) => m - n); for (let k = 0; k + 1 < X.length; k += 2) for (let i = Math.max(0, Math.ceil((X[k] - a) / q - .5)); i < w && a + (i + .5) * q < X[k + 1]; i++) fn(j * w + i); } };
      for (const f of g.ext) fill(f.poly, k => ins[k] = 1); g.rooms.forEach((f, n) => fill(f.poly, k => { id[k] = n + 1; }));
      /* walls take the room nearest to them */
      let front = []; for (let k = 0; k < id.length; k++) if (id[k]) front.push(k); while (front.length) { const nx = []; for (const k of front) { const x = k % w; for (const m of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (m >= 0 && m < id.length && !id[m] && ins[m]) { id[m] = id[k]; nx.push(m); } } front = nx; }
      this.id = id; this.tex(w, h); U.lB.value.set(a, b, 1 / (w * q), 1 / (h * q)); }
    build(v) {
      const g = v.b.g; if (this.g !== g) { this.g = g; this.map(g); } const o = this.o = B.lightList(v.p, g, { time: v.time, sunC: v.sun.color, sunI: v.sunI, sunD: v.sunD, lampK: v.lampK }), R = g.rooms.map(f => o.R[f.id]), t = U.lR.value, D = t.image.data; for (let k = 0; k < this.id.length; k++) { const n = this.id[k]; if (!n) continue; const r = R[n - 1]; D.set(r.done ? [...r.E, n + (r.sun ? 0 : .25)] : [0, 0, 0, -n], k * 4); } t.needsUpdate = true; U.lOn.value = 1; U.lDay.value = (v.p.day ?? 100) / 100; { const N = R.length + 1; if (!U.lK.value || U.lK.value.image.width !== N) { U.lK.value?.dispose(); const k = U.lK.value = new THREE.DataTexture(new Float32Array(N * N * 4), N, N, THREE.RGBAFormat, THREE.FloatType); k.minFilter = k.magFilter = 1003; } const K = U.lK.value, d = K.image.data; d.fill(0); for (const r of R) for (const m of r.see) d[(m * N + r.n) * 4] = 1; K.needsUpdate = true; } this.key = ''; }
    /* join the closest pairs of like lights until they fit; the total stays the same */
    merge(L, n) { L = L.slice(); while (L.length > n) { let b = null, bd = 1e9; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], c = L[j]; if (!a.d !== !c.d || a.d && a.d[0] * c.d[0] + a.d[1] * c.d[1] + a.d[2] * c.d[2] < .9) continue; const d = Math.hypot(a.x - c.x, a.y - c.y, (a.z - c.z) * 3) + (a.F + c.F) * .004; if (d < bd) { bd = d; b = [i, j]; } } if (!b) { L.sort((a, c) => c.F - a.F).pop(); continue; } const a = L[b[0]], c = L[b[1]], F = a.F + c.F, k = c.F / (F || 1), mix = q => a[q] + (c[q] - a[q]) * k; L.splice(b[1], 1); const mx = mix('x'), my = mix('y'), ok = B.inside(a.r.f.poly, mx, my); /* never slide a light into a wall */ L[b[0]] = Object.assign({}, a, { F, c: a.c.map((v, i) => v + c.c[i]), x: ok ? mx : a.x, y: ok ? my : a.y, z: a.d && a.d[1] < 0 ? Math.min(a.z, c.z) : mix('z'), soft: Math.max(a.soft, c.soft) }); } return L; }
    /* the lights that matter from where the person stands; returns the exposure the eye settles on */
    pick(v) {
      if (!this.o) return 1.18; const { L, R } = this.o, w = v.w, g = this.g, here = g.rooms.find(f => f.id === v.here), H = here && R[here.id], near = Object.values(R).filter(r => r !== H).map(r => [r, Math.min(...r.f.poly.map((a, i) => { const b = r.f.poly[(i + 1) % r.f.poly.length]; return B.segD(w.x, w.y, ...a, ...b).d; }))]).sort((a, b) => a[1] - b[1]).map(q => q[0]), of = r => L.filter(l => l.r === r); 
      const key = [here?.id, ...near.slice(0, 5).map(r => r.f.id)].join(); if (key !== this.key) { this.key = key; const rest = near.some(r => of(r).length); let S = H ? this.merge(of(H), rest ? this.max - Math.ceil(this.max * .3) : this.max) : []; for (const r of near) { const left = this.max - S.length; if (left < 1) break; S.push(...this.merge(of(r), Math.min(left, H ? 3 : 6))); } this.S = S; this.load(v, S); }
      return B.eye(H, v.time); }
    load(v, S, j) {
      let t = 0; U.lN.value = S.length; S.forEach((l, i) => { const o = j ? j(l) : [0, 0, 0]; U.lP.value[i].set(l.x + o[0], l.z + o[1], l.y + o[2], l.r.n); U.lC.value[i].set(...l.c, l.soft); U.lD.value[i].set(...(l.d || DN0), l.d ? this.rt ? t++ : -2 : -1); }); if (!this.rt) { v.dirty = true; return; }
      /* draw the depth tiles */
      const r = this.r, s = v.s, cam = this.cam, hid = [], hide = m => { if (m && m.visible) { m.visible = false; hid.push(m); } }, cur = r.getRenderTarget(), ac = r.autoClear; hide(v.sky); hide(v.grass); hide(v.pad); for (const m of v.hi || []) hide(m); for (const m of v.house.children) if (!m.castShadow) hide(m); const E = s.environment; s.environment = null; s.overrideMaterial = this.mat; r.autoClear = false; const T = this.T, rt = this.rt;
      rt.scissorTest = true; for (let i = 0; i < S.length; i++) { const k = U.lD.value[i].w; if (k < 0) continue; const P = U.lP.value[i], D = U.lD.value[i], x = k % 4 * T, y = Math.floor(k / 4) * T; rt.viewport.set(x, y, T, T); rt.scissor.set(x, y, T, T); cam.position.set(P.x, P.y, P.z); cam.up.set(0, D.y < -.9 ? 0 : 1, D.y < -.9 ? -1 : 0); cam.lookAt(P.x + D.x, P.y + D.y, P.z + D.z); cam.updateMatrixWorld(); r.setRenderTarget(rt); r.clear(); r.render(s, cam); }
      s.overrideMaterial = null; s.environment = E; r.autoClear = ac; for (const m of hid) m.visible = true; r.setRenderTarget(cur); v.dirty = true; }
    /* for the slow render: move each light around inside its lamp or window, which softens its shadows */
    jitter(v, i) { const a = i * 2.39996, q = Math.sqrt(((i / 6 * .618) % 1)); this.load(v, this.S || [], l => { const u = q * Math.cos(a), w = q * Math.sin(a); return l.win ? [l.win[0] * u, l.win[2] * w, l.win[1] * u] : l.d ? [u * .22, 0, w * .22] : [u * .1, 0, w * .1]; }); }
  };
  const DN0 = [0, 0, 0];
}
