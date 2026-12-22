/* Roofs for any outline. The footprint is covered with overlapping rectangles ("wings"); each gets its own
   gable, hip or slope, and wherever two overlap the higher one shows, which is how real valleys form. */
{
  const at = (f, x, y) => f[0] * x + f[1] * y + f[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], neg = f => f.map(v => -v);
  const clip = B.clip = (P, f) => { const R = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], x = at(f, ...a), y = at(f, ...b); if (x >= -1e-9) R.push(a); if ((x > 1e-9 && y < -1e-9) || (x < -1e-9 && y > 1e-9)) { const t = x / (x - y); R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return R; };
  const big = P => P.length > 2 && Math.abs(B.area(P)) > .002;
  /* convex P minus the convex region where every f is positive */
  const carve = (P, F) => { let q = P; for (const f of F) { q = clip(q, f); if (!big(q)) return [P]; } const out = []; q = P; for (const f of F) { const o = clip(q, neg(f)); if (big(o)) out.push(o); q = clip(q, f); } return out; };
  B.edges = P => { const s = Math.sign(B.area(P)); return P.map((a, i) => { const b = P[(i + 1) % P.length]; return [-(b[1] - a[1]) * s, (b[0] - a[0]) * s, ((b[1] - a[1]) * a[0] - (b[0] - a[0]) * a[1]) * s]; }); };
  B.tris = P => { const v = P.map(q => new THREE.Vector2(...q)); if (THREE.ShapeUtils.isClockWise(v)) v.reverse(); return THREE.ShapeUtils.triangulateShape(v, []).map(t => t.map(i => [v[i].x, v[i].y])); };
  B.grow = (P, d) => { const s = Math.sign(B.area(P)), n = P.length, E = P.map((a, i) => { const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l }; }); return P.map((q, i) => { const a = E[(i + n - 1) % n], b = E[i], c = a.dx * b.dy - a.dy * b.dx, p = [q[0] + a.dy * s * d, q[1] - a.dx * s * d], r = [q[0] + b.dy * s * d, q[1] - b.dx * s * d]; if (Math.abs(c) < .05) return p; const k = ((r[0] - p[0]) * b.dy - (r[1] - p[1]) * b.dx) / c; return [p[0] + a.dx * k, p[1] + a.dy * k]; }); };

  const uniq = L => L.sort((a, b) => a - b).filter((v, i, A) => !i || v - A[i - 1] > .06);
  const rects = (polys, cutout) => { // largest rectangles that fit, until the outline is covered
    const all = [...polys, ...cutout]; for (const P of polys) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.abs(a[0] - b[0]) > .06 && Math.abs(a[1] - b[1]) > .06) return null; }
    for (const P of cutout) for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (Math.abs(a[0] - b[0]) > .06 && Math.abs(a[1] - b[1]) > .06) return null; }
    const X = uniq(all.flatMap(P => P.map(q => q[0]))), Y = uniq(all.flatMap(P => P.map(q => q[1]))), n = X.length - 1, m = Y.length - 1; if (n < 1 || m < 1 || n * m > 1600) return n * m > 1600 ? null : [];
    const on = [...Array(n)].map((_, i) => [...Array(m)].map((_, j) => { const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; return polys.some(P => B.inside(P, x, y)) && !cutout.some(P => B.inside(P, x, y)); })), S = [...Array(n + 1)].map(() => new Array(m + 1).fill(0)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) S[i + 1][j + 1] = S[i][j + 1] + S[i + 1][j] - S[i][j] + (on[i][j] ? 1 : 0);
    const full = (a, b, c, d) => a >= 0 && b >= 0 && c <= n && d <= m && S[c][d] - S[a][d] - S[c][b] + S[a][b] === (c - a) * (d - b), R = [];
    for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) if (on[a][b]) for (let c = a + 1; c <= n && full(a, b, c, b + 1); c++) for (let d = b + 1; d <= m && full(a, b, c, d); d++) if (!full(a - 1, b, c, d) && !full(a, b - 1, c, d) && !full(a, b, c + 1, d) && !full(a, b, c, d + 1)) R.push([a, b, c, d]);
    R.sort((p, q) => (X[q[2]] - X[q[0]]) * (Y[q[3]] - Y[q[1]]) - (X[p[2]] - X[p[0]]) * (Y[p[3]] - Y[p[1]])); const need = new Set(); on.forEach((c, i) => c.forEach((v, j) => v && need.add(i * 1000 + j))); const keep = []; for (const r of R) { let hit = 0; for (let i = r[0]; i < r[2]; i++) for (let j = r[1]; j < r[3]; j++) if (need.delete(i * 1000 + j)) hit = 1; if (hit) keep.push(r.map((v, k) => k % 2 ? Y[v] : X[v])); if (!need.size) break; } return keep; };

  B.roof = (polys, cutout, R, eave) => {
    if (R.type === 'none' || !polys.length) return { pieces: [], z: () => eave, kinks: () => [], ridge: eave };
    const k = R.pitch / 12, ov = R.over, xs = polys.flatMap(P => P.map(q => q[0])), ys = polys.flatMap(P => P.map(q => q[1])); let L = rects(polys, cutout), free = null;
    if (!L) { L = [[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]]; free = polys; }
    const W = L.map(([x0, y0, x1, y1], i) => { const ax = i === 0 && L.length === 1 ? R.dir === 'x' : i === 0 && Math.abs((x1 - x0) - (y1 - y0)) < 6 ? R.dir === 'x' : x1 - x0 >= y1 - y0, a = [k, 0, eave - k * x0], b = [-k, 0, eave + k * x1], c = [0, k, eave - k * y0], d = [0, -k, eave + k * y1]; const pl = R.type === 'flat' || !k ? [[0, 0, eave]] : R.type === 'shed' ? [ax ? c : a] : R.type === 'hip' ? [a, b, c, d] : ax ? [c, d] : [a, b]; return { r: [x0, y0, x1, y1], pl, F: [[1, 0, ov - x0], [-1, 0, x1 + ov], [0, 1, ov - y0], [0, -1, y1 + ov]] }; });
    const zw = (w, x, y) => Math.min(...w.pl.map(f => at(f, x, y))), inR = (w, x, y, e) => x > w.r[0] - e && x < w.r[2] + e && y > w.r[1] - e && y < w.r[3] + e;
    const z = (x, y) => { if (free) return zw(W[0], x, y); for (const e of [.08, ov + .1]) { let b = -1e9; for (const w of W) if (inR(w, x, y, e)) b = Math.max(b, zw(w, x, y)); if (b > -1e9) return b; } return eave; };
    const pieces = []; W.forEach((w, i) => w.pl.forEach((f, fi) => { let L; const lo = w.pl.filter((_, q) => q !== fi).map(o => sub(o, f)); if (free) L = free.flatMap(P => B.tris(B.grow(P, ov))); else { const [a, b, c, d] = w.r; L = [[[a - ov, b - ov], [c + ov, b - ov], [c + ov, d + ov], [a - ov, d + ov]]]; } for (const g of lo) L = L.map(P => clip(P, g)).filter(big);
      W.forEach((v, j) => { if (j === i) return; for (const o of v.pl) { const up = sub(o, f), flat = Math.hypot(up[0], up[1]) < 1e-6; if (flat && (up[2] < -1e-6 || Math.abs(up[2]) <= 1e-6 && j > i)) continue; const Q = [...v.F, ...v.pl.filter(q => q !== o).map(q => sub(q, o)), ...(flat ? [] : [up])]; L = L.flatMap(P => carve(P, Q)).filter(big); } });
      for (const P of L) pieces.push({ P, f }); }));
    /* where a wall below changes slope along its length */
    const kinks = (x, y, dx, dy, a, b, level) => { const C = [], h = (x, y) => z(x, y), pl = W.flatMap(w => w.pl), solve = f => { const m = f[0] * dx + f[1] * dy; if (Math.abs(m) > 1e-6) C.push(-at(f, x, y) / m); }; for (let i = 0; i < pl.length; i++) { for (let j = i + 1; j < pl.length; j++) solve(sub(pl[i], pl[j])); if (level < 1e8) solve([pl[i][0], pl[i][1], pl[i][2] - level]); } if (W.length > 1) for (const w of W) { solve([1, 0, -w.r[0]]); solve([1, 0, -w.r[2]]); solve([0, 1, -w.r[1]]); solve([0, 1, -w.r[3]]); } const v = s => h(x + dx * s, y + dy * s); return C.filter(s => s > a + .01 && s < b - .01 && (Math.abs(v(s - .01) + v(s + .01) - 2 * v(s)) > 1e-4 || level < 1e8 && Math.abs(v(s) - level) < .01)); };
    let ridge = eave; for (const q of pieces) for (const v of q.P) ridge = Math.max(ridge, at(q.f, ...v)); return { pieces, z, kinks, ridge, at };
  };
}
