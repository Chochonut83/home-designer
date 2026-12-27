/* Stairs built in sections: a run of risers, a landing, a turn, more risers, in any order.
   i.st = { r: riser height, t: tread depth, w: stair width, parts: [{ k: 'run', n: risers } | { k: 'land', w: across, d: deep, turn }] }, all in feet.
   A run of n risers has n - 1 treads: the last riser steps up onto the landing or the next floor. Loaded after stairs.js. */
{
  const G = B.ITEMS.stairs, T = B.STURN = { right: 'Right 90°', left: 'Left 90°', backr: 'Back, to the right', backl: 'Back, to the left', on: 'Straight ahead' }, isC = i => B.opt(i, 'form') === 'custom' && i.st;
  G.opt.form[1].custom = 'Built in sections'; const R0 = 7.5 / 12, T0 = 10 / 12, copy = q => JSON.parse(JSON.stringify(q));
  B.stairKinds = { straight: 'Straight', L: 'One turn', U: 'Turns back', two: 'Two turns', custom: 'Step by step' };
  B.stTotal = st => st.parts.reduce((s, q) => s + (q.k === 'run' ? q.n : 0), 0);
  /* the smallest landing that holds the stairs on and off it */
  B.landMin = (st, turn) => /^back/.test(turn) ? [2 * st.w, 2] : turn === 'on' ? [st.w, 1] : [st.w, st.w];

  const lay = i => {
    const st = i.st, W = st.w, { r, t } = st, fl = [], pads = [], path = [], all = []; let c = [0, 0], dir = [0, -1], z = 0, exit = c; const mv = (a, u, m, v = [0, 0], n = 0) => [a[0] + u[0] * m + v[0] * n, a[1] + u[1] * m + v[1] * n];
    for (const q of st.parts) { const x = [-dir[1], dir[0]];
      if (q.k === 'run') { const k = q.n - 1, f = { o: mv(c, x, -W / 2), dir, x, W, k, len: k * t, t, z0: z, n: q.n }; fl.push(f); all.push(f); path.push(mv(c, dir, k ? .3 : 0)); c = mv(c, dir, f.len); z += q.n * r; path.push(c); exit = c; continue; }
      const [mw, md] = B.landMin(st, q.turn), w = Math.max(mw, q.w || 0), d = Math.max(md, q.d || 0), R = q.turn, uA = R === 'left' || R === 'backl' ? w - W : R === 'on' ? (w - W) / 2 : 0, o = mv(c, x, -W / 2 - uA), a = { o, dir, x, w, d, z, uA, inW: W, land: 1 };
      /* where the way off is, measured clockwise round the edge from the near left corner */
      a.out = R === 'right' ? [d + w, d + w + W] : R === 'left' ? [d - W, d] : R === 'on' ? [d + uA, d + uA + W] : R === 'backr' ? [2 * d + w, 2 * d + w + W] : [2 * d + 2 * w - W, 2 * d + 2 * w];
      const mid = mv(o, x, uA + W / 2);
      if (R === 'right' || R === 'left') { const e = mv(mid, dir, d - W / 2); path.push(e); c = mv(mv(o, dir, d - W / 2), x, R === 'right' ? w : 0); dir = R === 'right' ? x : [-x[0], -x[1]]; } else if (R === 'on') c = mv(mid, dir, d); else { const u = R === 'backr' ? w - W / 2 : W / 2; path.push(mv(mid, dir, d / 2), mv(mv(o, x, u), dir, d / 2)); c = mv(o, x, u); dir = [-dir[0], -dir[1]]; }
      pads.push(a); all.push(a); exit = c; }
    const box = a => { const w = a.land ? a.w : a.W, d = a.land ? a.d : a.len, C = [[0, 0], [w, 0], [w, d], [0, d]].map(([u, v]) => mv(a.o, a.x, u, a.dir, v)), X = C.map(q => q[0]), Y = C.map(q => q[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; };
    const bb = all.map(box).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]), sx = -bb[0], sy = -(bb[1] + bb[3]) / 2, sh = q => [q[0] + sx, q[1] + sy];
    for (const a of all) { a.o = sh(a.o); a.b = box(a); } for (const a of pads) [a.s0, a.n0, a.s1, a.n1] = a.b;
    /* a later section that passes over an earlier one: leave it open below, and note the headroom */
    const zAt = (a, X, Y) => { const v = (X - a.o[0]) * a.dir[0] + (Y - a.o[1]) * a.dir[1]; return a.land ? a.z : a.z0 + r * Math.min(a.k, Math.floor(v / t) + 1); }; let head = 99;
    all.forEach((a, j) => { for (let m = 0; m < j; m++) { const e = all[m].b, x0 = Math.max(a.b[0], e[0]), x1 = Math.min(a.b[2], e[2]), y0 = Math.max(a.b[1], e[1]), y1 = Math.min(a.b[3], e[3]); if (x1 - x0 < .05 || y1 - y0 < .05) continue; a.over = 1; for (let u = .05; u < 1; u += .15) for (let v = .05; v < 1; v += .15) { const X = x0 + (x1 - x0) * u, Y = y0 + (y1 - y0) * v; head = Math.min(head, zAt(a, X, Y) - (a.land ? .85 : .9) - zAt(all[m], X, Y)); } } });
    return { form: 'custom', N: B.stTotal(st), r, t, sw: W, fl, pads, all, head, w: Math.max(.5, bb[2] - bb[0]), d: Math.max(.5, bb[3] - bb[1]), base: sh([0, 0]), exit: sh(exit), path: path.map(sh), top: z };
  };
  let last = null; const run = B.stairRun; B.stairRun = i => { if (!isC(i)) return run(i); const key = JSON.stringify(i.st); if (last?.key !== key) last = { key, R: lay(i) }; return last.R; };
  const num = B.stairN; B.stairN = i => isC(i) ? B.stTotal(i.st) : num(i);
  B.stairFit = i => { const R = B.stairRun(i); i.w = R.w; i.d = R.d; return i; };

  /* change the sections while the bottom step stays where it is */
  const world = (i, [a, b]) => { const u = i.rot * Math.PI / 180, c = Math.cos(u), s = Math.sin(u); return [c * (a - i.w / 2) - s * b, s * (a - i.w / 2) + c * b]; };
  const hold = (i, b0, fn) => { const p0 = world(i, b0), at = [i.x + p0[0], i.y + p0[1]]; fn(); B.stairFit(i); const q = world(i, B.stairRun(i).base); i.x = at[0] - q[0]; i.y = at[1] - q[1]; };
  B.stairEdit = (g, i, fn) => { hold(i, B.stairRun(i).base, () => { const st = copy(i.st); fn(st); const P = []; for (const q of st.parts) { const e = P[P.length - 1]; if (q.k === 'run' && e?.k === 'run') e.n += q.n; else P.push(q); } st.parts = P; i.st = st; }); B.stairSnap(g, i, 1); };

  /* add or take away risers at the top so the last one lands on the next floor, then make them all the same height */
  B.stairFinish = (st, h, want) => { const L = st.parts; let d = Math.max(2, Math.round(h / (want || st.r))) - B.stTotal(st); if (d > 0) { const e = L[L.length - 1]; if (e?.k === 'run') e.n += d; else L.push({ k: 'run', n: d }); } while (d < 0) { const e = L[L.length - 1]; if (e.k !== 'run') { L.pop(); continue; } const m = Math.min(e.n, -d); e.n -= m; d += m; if (!e.n) L.pop(); } st.r = h / B.stTotal(st); return st; };
  B.newStairs = (kind, h) => { const N = Math.max(3, Math.round(h / R0)), w = 3, land = turn => ({ k: 'land', turn, w: /^back/.test(turn) ? 2 * w + .25 : w, d: w }), r = n => ({ k: 'run', n }), a = Math.round(N / 2), b = Math.max(1, Math.round(N / 3)), st = { r: h / N, t: T0, w, parts: kind === 'L' ? [r(a), land('right'), r(N - a)] : kind === 'U' ? [r(a), land('backr'), r(N - a)] : kind === 'two' ? [r(b), land('right'), r(b), land('right'), r(Math.max(1, N - 2 * b))] : [r(kind === 'custom' ? Math.min(5, N) : N)] }; if (kind === 'custom') st.r = R0; return B.stairFit({ kind: 'stairs', form: 'custom', guard: 'yes', rot: 0, x: 0, y: 0, h, st }); };
  const size = B.stairSize; B.stairSize = i => { if (!isC(i)) return size(i); i.st = B.stairFinish(copy(i.st), i.h, R0); i.st.t = Math.max(T0, i.st.t); return B.stairFit(i); };
  /* turn an older staircase into sections of the same size */
  B.stairSections = i => { const R = run(i), left = B.opt(i, 'turn') === 'left', f = R.fl[0], b0 = [f.o[0] + f.x[0] * f.W / 2, f.o[1] + f.x[1] * f.W / 2]; hold(i, b0, () => { const a = R.pads[0]; i.st = { r: R.r, t: R.t, w: f.W, parts: a ? [{ k: 'run', n: f.k + 1 }, { k: 'land', turn: R.form === 'U' ? left ? 'backl' : 'backr' : left ? 'left' : 'right', w: a.s1 - a.s0, d: a.n1 - a.n0 }, { k: 'run', n: R.fl[1].k }] : [{ k: 'run', n: R.N }] }; i.form = 'custom'; for (const k of ['steps', 'sw', 'turn']) delete i[k]; }); return i; };

  /* outline on the plan: every section joined, with an open middle filled in */
  const foot = B.stairFoot; B.stairFoot = (i, grow = 0, low = 0) => { if (!isC(i)) return foot(i, grow, low); const R = B.stairRun(i); let L = R.all.filter(a => !low || (a.land ? a.z >= low : a.z0 + R.r * a.k > low)).map(a => { if (a.land || !low) return a.b; const v = Math.max(0, Math.min(a.len * .85, (low - a.z0) / R.r * a.t)), p = [a.o[0] + a.dir[0] * v, a.o[1] + a.dir[1] * v], q = [a.o[0] + a.dir[0] * a.len + a.x[0] * a.W, a.o[1] + a.dir[1] * a.len + a.x[1] * a.W]; return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; }).filter(b => b[2] - b[0] > .02 && b[3] - b[1] > .02); if (!L.length) L = [R.all[R.all.length - 1].b]; if (L[0][2] - L[0][0] < .02 || L[0][3] - L[0][1] < .02) L = [[0, -i.d / 2, i.w, i.d / 2]];
    const ax = k => { const V = L.flatMap(b => [b[k], b[k + 2]]).sort((a, b) => a - b); return V.filter((v, j) => !j || v - V[j - 1] > .01); }, X = ax(0), Y = ax(1), nx = X.length - 1, ny = Y.length - 1, on = Array.from({ length: nx }, (_, a) => Array.from({ length: ny }, (_, b) => { const u = (X[a] + X[a + 1]) / 2, v = (Y[b] + Y[b + 1]) / 2; return L.some(q => u > q[0] && u < q[2] && v > q[1] && v < q[3]); }));
    for (let more = true; more;) { more = false; const fill = (n, m, get) => { for (let a = 0; a < n; a++) { let lo = -1, hi = -1; for (let b = 0; b < m; b++) if (on[get(a, b)[0]][get(a, b)[1]]) { if (lo < 0) lo = b; hi = b; } for (let b = lo + 1; b < hi; b++) { const [p, q] = get(a, b); if (!on[p][q]) on[p][q] = more = true; } } }; fill(nx, ny, (a, b) => [a, b]); fill(ny, nx, (b, a) => [a, b]); }
    const E = new Map(), at = (a, b) => a >= 0 && b >= 0 && a < nx && b < ny && on[a][b], put = (a, b, c, d) => E.set(a + ',' + b, [c, d]); for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) if (on[a][b]) { if (!at(a, b - 1)) put(a, b, a + 1, b); if (!at(a + 1, b)) put(a + 1, b, a + 1, b + 1); if (!at(a, b + 1)) put(a + 1, b + 1, a, b + 1); if (!at(a - 1, b)) put(a, b + 1, a, b); }
    let P = [], [k] = E.keys(); const s0 = k; for (let n = 0; n < 400; n++) { const q = E.get(k); if (!q) break; P.push(k.split(',').map(Number)); k = q.join(); if (k === s0) break; } P = P.filter((q, j) => { const a = P[(j + P.length - 1) % P.length], b = P[(j + 1) % P.length]; return !(a[0] === q[0] && b[0] === q[0] || a[1] === q[1] && b[1] === q[1]); });
    P = P.map(([a, b]) => { const w = world(i, [X[a], Y[b]]); return [i.x + w[0], i.y + w[1]]; }); return grow ? B.grow(P, grow) : P; };

  /* the open edges of a landing, walking round from the way on to the way off: left side first, then right */
  B.padRails = (a, rail, m = .1) => { const { w, d, uA } = a, per = 2 * (w + d), pt = p => { p = (p + per) % per; const [u, v] = p <= d ? [0, p] : p <= d + w ? [p - d, d] : p <= 2 * d + w ? [w, 2 * d + w - p] : [per - p, 0], q = (x, l) => Math.max(m, Math.min(l - m, x)), U = q(u, w), V = q(v, d); return [a.o[0] + a.x[0] * U + a.dir[0] * V, a.o[1] + a.x[1] * U + a.dir[1] * V]; }, out = [], go = (s, e) => { if (e < s) e += per; const K = [s, ...[0, d, d + w, 2 * d + w].flatMap(c => [c, c + per]).filter(c => c > s + .05 && c < e - .05).sort((x, y) => x - y), e]; for (let j = 1; j < K.length; j++) if (K[j] - K[j - 1] > .15) { const A = pt(K[j - 1]), Z = pt(K[j]); if (Math.hypot(A[0] - Z[0], A[1] - Z[1]) > .12) out.push([A, Z]); } }; const inL = (per - uA) % per, inR = per - uA - a.inW; if (rail === 'both' || rail === 'left') go(inL, a.out[0] < inL - 1e-6 ? a.out[0] + per : a.out[0]); if (rail === 'both' || rail === 'right') go(a.out[1], inR < a.out[1] - 1e-6 ? inR + per : inR); return out; };
}
