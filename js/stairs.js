/* Stairs: straight, L-shaped and U-shaped. One description of the path drives the 3D shape, the plan symbol and the openings.
   In a piece's own frame s runs left to right (0 to w) and n runs from the top edge (-d/2) to the bottom step (+d/2). */
{
  const D = B.ITEMS.stairs, NOSE = .08, GO = .84; // GO: tread depth used for a new staircase, about 10 in
  D.opt = Object.assign({ form: ['Shape', { straight: 'Straight', L: 'L-shaped, one landing', U: 'U-shaped, turns back' }], turn: ['Turns to the', { right: 'Right going up', left: 'Left going up' }] }, D.opt, { under: ['Space underneath', { open: 'Open', closed: 'Closed in' }], guard: ['Railing around the opening above', { no: 'No', yes: 'Yes' }] });

  B.stairN = i => i.steps || Math.max(3, Math.round(i.h / .63));
  B.stairRun = i => {
    const form = B.opt(i, 'form'), left = B.opt(i, 'turn') === 'left', { w, d, h } = i, e = d / 2, N = B.stairN(i), r = h / N;
    const F = (o, dir, W, len, k, z0) => ({ o, dir, x: [-dir[1], dir[0]], W, len, k, t: len / k, z0 });
    if (form === 'straight') return { form, N, r, t: d / N, fl: [F([0, e], [0, -1], w, d, N, 0)], pads: [] };
    if (form === 'L') { const sw = Math.max(1.5, Math.min(i.sw || 3.2, w - 1, d - 1)), a = d - sw, b = w - sw, k1 = Math.max(1, Math.min(N - 2, Math.round((N - 1) * a / (a + b)))), k2 = Math.max(1, N - 1 - k1), z = r * (k1 + 1);
      return { form, N, r, sw, t: Math.min(a / k1, b / k2), fl: [F([left ? w - sw : 0, e], [0, -1], sw, a, k1, 0), left ? F([w - sw, -e + sw], [-1, 0], sw, b, k2, z) : F([sw, -e], [1, 0], sw, b, k2, z)], pads: [{ s0: left ? w - sw : 0, s1: left ? w : sw, n0: -e, n1: -e + sw, z }] }; }
    const sw = Math.max(1, (w - .3) / 2), pd = Math.max(1.5, Math.min(sw, d - 1)), a = d - pd, k1 = Math.max(1, Math.ceil((N - 1) / 2)), k2 = Math.max(1, N - 1 - k1), z = r * (k1 + 1);
    return { form, N, r, sw, t: Math.min(a / k1, a / k2), fl: [F([left ? w - sw : 0, e], [0, -1], sw, a, k1, 0), F([left ? sw : w, -e + pd], [0, 1], sw, a, k2, z)], pads: [{ s0: 0, s1: w, n0: -e, n1: -e + pd, z }] };
  };
  /* a comfortable size for the height it has to climb */
  B.stairSize = i => { const N = B.stairN(i), f = B.opt(i, 'form'), k = N - 1, q = v => Math.round(v * 12) / 12; if (f === 'straight') { i.w = Math.min(i.w, 4); i.d = q(N * GO); if (i.w < 2.5) i.w = 3.2; } else { const sw = i.sw = 3.2; if (f === 'L') { i.d = q(sw + Math.ceil(k / 2) * GO); i.w = q(sw + Math.floor(k / 2) * GO); } else { i.w = 2 * sw + .3; i.d = q(sw + Math.ceil(k / 2) * GO); } } return i; };

  /* outline on the plan. low leaves out the first part of the climb, where there is still headroom under the ceiling */
  B.stairFoot = (i, grow = 0, low = 0) => {
    const R = B.stairRun(i), { w, d } = i, e = d / 2, f = R.fl[0], n = e - Math.max(0, Math.min(f.len * .85, low / R.r * f.t)), left = B.opt(i, 'turn') === 'left', { sw } = R; let P;
    if (R.form === 'straight') P = [[0, -e], [w, -e], [w, n], [0, n]];
    else if (R.form === 'L') { const y = -e + sw; P = [[0, n], [0, -e], [w, -e], [w, y], [sw, y], [sw, n]]; }
    else P = low ? [[0, n], [0, -e], [w, -e], [w, e], [sw, e], [sw, n]] : [[0, -e], [w, -e], [w, e], [0, e]];
    if (left && R.form !== 'straight') P = P.map(q => [w - q[0], q[1]]);
    const c = Math.cos(i.rot * Math.PI / 180), s = Math.sin(i.rot * Math.PI / 180); P = P.map(([a, b]) => [i.x + c * (a - w / 2) - s * b, i.y + s * (a - w / 2) + c * b]); return grow ? B.grow(P, grow) : P;
  };
  /* the opening to cut in one room: pulled inside the walls when the stairs stand right against them */
  B.stairHole = (P, room) => {
    const near = q => { let b = null; room.forEach((a, k) => { const c = room[(k + 1) % room.length], z = B.segD(q[0], q[1], ...a, ...c); if (!b || z.d < b.d) b = { d: z.d, x: a[0] + (c[0] - a[0]) * z.t, y: a[1] + (c[1] - a[1]) * z.t, n: [-(c[1] - a[1]), c[0] - a[0]] }; }); return b; };
    const pull = q => { const b = near(q), l = Math.hypot(...b.n) || 1, sg = Math.sign(B.area(room)), out = !B.inside(room, ...q); if (!out && b.d > .012) return q; return b.d > .9 ? null : [b.x + b.n[0] / l * sg * .015, b.y + b.n[1] / l * sg * .015]; };
    const Q = P.map(q => { for (let k = 0; q && k < 3; k++) q = pull(q); return q; }); /* a corner needs pulling in from both walls */
    if (Q.some(q => !q || !B.inside(room, ...q)) || Math.abs(B.area(Q)) < 2) return null;
    if (Q.some((q, k) => { const r = Q[(k + 1) % Q.length]; return [.2, .5, .8].some(t => !B.inside(room, q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t)); }) || room.some(q => B.inside(Q, ...q))) return null; return Q;
  };
  B.stairCheck = (p, i) => { const R = B.stairRun(i), out = { R, steep: R.r > .655 || R.t < .82, state: '' }; if (B.opt(i, 'dir') === 'up' && p.type !== 'room') { const up = B.above(p); if (!up) out.state = 'none'; else out.state = B.solve(B.levelView(p, up.id), true).rooms.some(f => B.stairHole(B.stairFoot(i, .06), f.poly)) ? 'ok' : 'blocked'; } else if (B.opt(i, 'dir') === 'down') out.state = B.under(p) ? 'down' : 'nodown'; return out; };

  /* stand against walls, and never through them */
  B.stairSnap = (g, i, only) => { const f = B.roomOf(g, i); if (!f) return; const a = i.rot * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), hx = (i.w * c + i.d * s) / 2, hy = (i.w * s + i.d * c) / 2;
    const ray = (dx, dy) => { let m = 1e9; f.poly.forEach((u, k) => { const v = f.poly[(k + 1) % f.poly.length], ex = v[0] - u[0], ey = v[1] - u[1], z = dx * ey - dy * ex; if (Math.abs(z) < 1e-6) return; const t = ((u[0] - i.x) * ey - (u[1] - i.y) * ex) / z, q = ((u[0] - i.x) * dy - (u[1] - i.y) * dx) / z; if (t > 0 && q >= 0 && q <= 1) m = Math.min(m, t); }); return m; };
    for (const [h, k, dx, dy] of [[hx, 'x', 1, 0], [hy, 'y', 0, 1]]) { const A = ray(dx, dy) - h, C = ray(-dx, -dy) - h; if (Math.min(A, C) < (only ? 0 : .8)) i[k] += A < C ? A - .02 : .02 - C; } };

  /* ---------- 3D ---------- */
  B.stairs3d = (it, c) => {
    const { S, at, hexa, count, cut } = c, { rod, O } = c.kit, R = B.stairRun(it), { r, N } = R, dn = O('dir') === 'down', y0 = dn ? -it.h : 0, lim = c.doll ? cut : 1e9, open = O('style') === 'open', shut = O('under') === 'closed' && !open && !dn, rail = O('rail'), W = it.w;
    const loc = f => (u, z, v) => [f.o[0] + f.x[0] * u + f.dir[0] * v, z, f.o[1] + f.x[1] * u + f.dir[1] * v], mk = f => { const l = loc(f); return (...a) => at(...l(...a)); }, bx = (part, q, u0, u1, z0, z1, v0, v1, o) => { if (z1 - z0 > .001) hexa(S(part), [q(u0, z0, v0), q(u1, z0, v0), q(u1, z0, v1), q(u0, z0, v1), q(u0, z1, v0), q(u1, z1, v0), q(u1, z1, v1), q(u0, z1, v1)], o); };
    const H = 2.9, post = (a, z, z1) => { const e = .1; hexa(S('rail'), [z, z1].flatMap(y => [[-e, -e], [e, -e], [e, e], [-e, e]].map(([p, q]) => at(a[0] + p, y, a[1] + q)))); };
    const guard = (a, b, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / .4)); if (z > lim) return; rod('rail', [a[0], z + H, a[1]], [b[0], z + H, b[1]], .07); if (c.doll) return; for (let i = 0; i <= n; i++) { const t = i / n, s = a[0] + (b[0] - a[0]) * t, q = a[1] + (b[1] - a[1]) * t; rod('rail', [s, z, q], [s, z + H, q], .03); } };
    for (const f of R.fl) { const q = mk(f), g = loc(f), z0 = y0 + f.z0, k = Math.min(f.k, Math.floor((lim - z0) / r + 1e-6)); if (k < 1) continue; const L = k * f.t, zt = z0 + k * r, w = f.W;
      for (let i = 0; i < k; i++) { const y = z0 + r * (i + 1), v = f.t * i; bx('tread', q, .08, w - .08, y - .1, y, v - NOSE, v + f.t + .02, i * 2.3); if (!open) bx('stringer', q, .1, w - .1, y - r, y - .1, v, v + .05); }
      const lo = Math.max(y0, z0 - .8), top = zt + .1, tb = Math.max(lo, zt - .9), str = u => hexa(S('stringer'), [q(u, lo, 0), q(u + .12, lo, 0), q(u + .12, tb, L), q(u, tb, L), q(u, z0 + r + .1, 0), q(u + .12, z0 + r + .1, 0), q(u + .12, top, L), q(u, top, L)]); str(0); str(w - .12);
      if (shut && !f.over) hexa(S('stringer'), [q(.02, y0, 0), q(w - .02, y0, 0), q(w - .02, y0, L), q(.02, y0, L), q(.02, z0 + r * .8, .06), q(w - .02, z0 + r * .8, .06), q(w - .02, zt - .2, L), q(.02, zt - .2, L)]);
      const side = u => { if (c.doll) return rod('rail', g(u, z0 + r + 1, 0), g(u, Math.min(lim, zt + 1), L), .06); rod('rail', g(u, z0 + r + H, f.t / 2), g(u, zt + H, L), .07); const e = [f.o[0] + f.x[0] * u, f.o[1] + f.x[1] * u]; post(e, z0, z0 + 3.5); for (let i = 0; i < k; i++) for (const b of [.25, .75]) rod('rail', g(u, z0 + r * (i + 1), f.t * (i + b)), g(u, z0 + r * (i + 1) + H + r * (b - .5), f.t * (i + b)), .03); };
      if (rail === 'both' || rail === 'left') side(.1); if (rail === 'both' || rail === 'right') side(w - .1); count(S('tread'), w * f.t * f.k); }
    /* the last riser, up to the floor above */
    if (R.form === 'custom' && !open && it.st.parts[it.st.parts.length - 1].k === 'run') { const f = R.fl[R.fl.length - 1], y = y0 + f.z0 + f.k * r; if (y + r <= lim + .01) bx('stringer', mk(f), .1, f.W - .1, y, y + r - .02, f.len, f.len + .05); }
    const left = O('turn') === 'left', e = it.d / 2;
    for (const a of R.pads) { const z = y0 + a.z; if (z > lim) continue; const q = (u, y, v) => at(u, y, v), m = .08; bx('tread', q, a.s0 + m, a.s1 - m, z - .1, z, a.n0 + m, a.n1 + NOSE, 1); bx('stringer', q, a.s0, a.s1, !shut || a.over ? z - .85 : y0, z - .1, a.n0, a.n1); if (!shut && !dn && !a.over) for (const s of [a.s0, a.s1 - .3]) for (const n of [a.n0, a.n1 - .3]) bx('stringer', q, s, s + .3, y0, z - .85, n, n + .3); count(S('tread'), (a.s1 - a.s0) * (a.n1 - a.n0));
      if (a.land) { for (const [p, o] of B.padRails(a, rail)) { guard(p, o, z); if (!c.doll) { post(p, z, z + 3.1); post(o, z, z + 3.1); } } continue; }
      const out = left ? 'right' : 'left'; if (rail === 'both' || rail === out) { const far = left ? a.s1 - .1 : a.s0 + .1, near = left ? a.s0 + .1 : a.s1 - .1, b = a.n0 + .1; guard([far, a.n1], [far, b], z); guard([far, b], [near, b], z); if (R.form === 'U') guard([near, b], [near, a.n1], z); if (!c.doll) post([far, b], z, z + 3.1); } }
  };
  /* railing on the floor above, around the open sides of the well */
  B.stairGuard = (i, P, room, kit) => { const R = B.stairRun(i), f = R.fl[R.fl.length - 1], c = Math.cos(i.rot * Math.PI / 180), s = Math.sin(i.rot * Math.PI / 180), W = (a, b) => [i.x + c * (a - i.w / 2) - s * b, i.y + s * (a - i.w / 2) + c * b], ex = R.exit ? W(...R.exit) : W(f.o[0] + f.x[0] * f.W / 2 + f.dir[0] * f.len, f.o[1] + f.x[1] * f.W / 2 + f.dir[1] * f.len), { hexa, S, doll } = kit, H = 3, sg = Math.sign(B.area(P));
    const bar = (a, b, z0, z1, t) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l * t, (b[1] - a[1]) / l * t], v = [-u[1], u[0]], C = [[a, -1, -1], [b, 1, -1], [b, 1, 1], [a, -1, 1]].map(([q, m, n]) => [q[0] + u[0] * m + v[0] * n, q[1] + u[1] * m + v[1] * n]); hexa(S('rail'), [z0, z1].flatMap(z => C.map(q => [q[0], z, q[1]]))); };
    P.forEach((a, k) => { let b = P[(k + 1) % P.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) return; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [u[1] * sg, -u[0] * sg], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!B.inside(room, m[0] + o[0] * .7, m[1] + o[1] * .7)) return;
      const run = (p, q) => { const n = Math.hypot(q[0] - p[0], q[1] - p[1]); if (n < .5) return; const off = v => [v[0] + o[0] * .12, v[1] + o[1] * .12]; p = off(p); q = off(q); bar(p, q, H - .12, H, .09); bar(p, q, .28, .36, .05); const K = Math.max(1, Math.round(n / (doll ? 4 : .38))); for (let j = 0; j <= K; j++) { const t = j / K, x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], e = j === 0 || j === K ? .09 : .025; bar(x, [x[0] + u[0] * .001, x[1] + u[1] * .001], e > .05 ? 0 : .3, H - .1, e); } };
      const z = B.segD(ex[0], ex[1], ...a, ...b); if (z.d < .3) { /* leave the way off the top step clear */ const h = f.W / 2 + .1, t = z.t * l; run(a, [a[0] + u[0] * (t - h), a[1] + u[1] * (t - h)].map((v, j) => t - h > 0 ? v : a[j])); run([b[0], b[1]].map((v, j) => t + h < l ? a[j] + u[j] * (t + h) : v), b); } else run(a, b); }); };

  /* ---------- plan symbol ---------- */
  B.stairPlan = (c, i, k, X, Y, col, down) => { const R = B.stairRun(i), e = i.d / 2; c.save(); c.translate(X(i.x), Y(i.y)); c.rotate(i.rot * Math.PI / 180); const P = (a, b) => [(a - i.w / 2) * k, b * k], q = (f, u, v) => P(f.o[0] + f.x[0] * u + f.dir[0] * v, f.o[1] + f.x[1] * u + f.dir[1] * v), line = L => L.forEach((v, j) => c[j ? 'lineTo' : 'moveTo'](...v)); c.fillStyle = 'rgba(255,255,255,.9)'; c.strokeStyle = col; c.lineWidth = 1.2;
    c.beginPath(); for (const f of R.fl) { line([q(f, 0, 0), q(f, f.W, 0), q(f, f.W, f.len), q(f, 0, f.len)]); c.closePath(); } for (const a of R.pads) { line([P(a.s0, a.n0), P(a.s1, a.n0), P(a.s1, a.n1), P(a.s0, a.n1)]); c.closePath(); } c.fill(); c.stroke();
    c.beginPath(); for (const f of R.fl) for (let j = 1; j < f.k; j++) line([q(f, 0, f.t * j), q(f, f.W, f.t * j)]); c.stroke();
    const f = R.fl[0], l = R.fl[R.fl.length - 1], a = R.pads[0], L = R.path ? R.path.map(v => P(...v)).filter((v, j, A) => !j || Math.hypot(v[0] - A[j - 1][0], v[1] - A[j - 1][1]) > .5) : [q(f, f.W / 2, f.len * .06)]; if (R.form === 'L') L.push(P((a.s0 + a.s1) / 2, (a.n0 + a.n1) / 2)); if (R.form === 'U') { const m = (a.n0 + a.n1) / 2; L.push(P(f.o[0] + f.x[0] * f.W / 2, m), P(l.o[0] + l.x[0] * l.W / 2, m)); } if (!R.path) L.push(q(l, l.W / 2, l.len * .94)); if (L.length < 2) return c.restore(); if (down) L.reverse(); const z = L[L.length - 1], y = L[L.length - 2], g = Math.atan2(z[1] - y[1], z[0] - y[0]), h = Math.min(f.W * k * .25, 14); c.lineWidth = 1.8; c.beginPath(); line(L); for (const v of [2.6, -2.6]) { c.moveTo(...z); c.lineTo(z[0] + Math.cos(g + v) * h, z[1] + Math.sin(g + v) * h); } c.stroke(); c.restore(); };
}
