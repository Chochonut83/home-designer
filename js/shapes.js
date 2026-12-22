/* Starting shapes, floor levels, and edits that change the outline. */
{
  const F = B.FRAMES; F.conc8 = { n: '8" poured concrete', t: 8, solid: 1 }; F.block8 = { n: '8" concrete block', t: 7.625, solid: 1 };
  B.DATA = ['nodes', 'walls', 'opens', 'items', 'rooms'];

  /* outside corners, clockwise on screen from the back left */
  B.SHAPES = {
    sides: { n: 'My own shape', d: {} },
    rect: { n: 'Rectangle', d: {}, f: (L, W) => [[0, 0], [L, 0], [L, W], [0, W]] },
    L: { n: 'L shape', d: { a: ['Notch, side to side', .45], b: ['Notch, back to front', .45] }, corner: 1, f: (L, W, a, b) => [[0, 0], [L, 0], [L, W - b], [L - a, W - b], [L - a, W], [0, W]] },
    T: { n: 'T shape', d: { a: ['Stem width', .4], b: ['Stem depth', .45] }, f: (L, W, a, b) => [[0, 0], [L, 0], [L, W - b], [(L + a) / 2, W - b], [(L + a) / 2, W], [(L - a) / 2, W], [(L - a) / 2, W - b], [0, W - b]] },
    U: { n: 'U shape', d: { a: ['Courtyard width', .4], b: ['Courtyard depth', .5] }, f: (L, W, a, b) => [[0, 0], [L, 0], [L, W], [(L + a) / 2, W], [(L + a) / 2, W - b], [(L - a) / 2, W - b], [(L - a) / 2, W], [0, W]] },
    Z: { n: 'Z shape', d: { a: ['Offset, side to side', .35], b: ['Offset, back to front', .5] }, f: (L, W, a, b) => [[0, 0], [L - a, 0], [L - a, W - b], [L, W - b], [L, W], [a, W], [a, b], [0, b]] },
    cut: { n: 'Angled corner', d: { a: ['Cut, side to side', .3], b: ['Cut, back to front', .3] }, corner: 1, f: (L, W, a, b) => [[0, 0], [L, 0], [L, W - b], [L - a, W], [0, W]] }
  };
  B.shapePts = (k, L, W, a, b, corner) => { const S = B.SHAPES[k]; a = Math.max(1, Math.min(a || 0, L - 2)); b = Math.max(1, Math.min(b || 0, W - 2)); if (k === 'Z') { a = Math.min(a, L / 2 - 1); b = Math.min(b, W - 1); } let P = S.f(L, W, a, b); if (S.corner && corner) { if (corner[1] === 'l') P = P.map(q => [L - q[0], q[1]]); if (corner[0] === 'b') P = P.map(q => [q[0], W - q[1]]); if (B.area(P) < 0) P.reverse(); } return P; };
  B.DIRS = { r: ['Right', 0], dr: ['Down and right', 45], d: ['Down', 90], dl: ['Down and left', 135], l: ['Left', 180], ul: ['Up and left', 225], u: ['Up', 270], ur: ['Up and right', 315], a: ['Other angle', 0] };
  /* follow the walls one by one; the last wall closes the shape by itself */
  B.sidesPts = L => { const P = [[0, 0]]; let x = 0, y = 0; for (const [d, l, g] of L) { const a = (d === 'a' ? -(g || 0) : B.DIRS[d][1]) * Math.PI / 180; x += Math.cos(a) * l; y += Math.sin(a) * l; P.push([+x.toFixed(4), +y.toFixed(4)]); } const e = P[P.length - 1]; if (Math.hypot(e[0], e[1]) < .1) P.pop(); return P; };
  B.crosses = P => { const n = P.length, o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (!i && j === n - 1) continue; const a = P[i], b = P[i + 1], c = P[j], d = P[(j + 1) % n]; if (o(a, b, c) * o(a, b, d) < -1e-6 && o(c, d, a) * o(c, d, b) < -1e-6) return true; } return false; };

  const side = (dx, dy) => Math.abs(dx) > Math.abs(dy) * 1.01 ? dx > 0 ? 'Back' : 'Front' : Math.abs(dy) > Math.abs(dx) * 1.01 ? dy > 0 ? 'Right' : 'Left' : 'Angled';
  B.outlineWalls = (p, P, H, frame) => { P = P.slice(); if (B.area(P) < 0) P.reverse(); P = P.filter((q, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > .01; }); const x = Math.min(...P.map(q => q[0])), y = Math.min(...P.map(q => q[1])); P = P.map(q => [q[0] - x, q[1] - y]); const Q = B.grow(P, -B.thick({ frame }) / 2), ids = Q.map(q => B.addNode(p, ...q)), n = {}; P.forEach((a, i) => { const b = P[(i + 1) % P.length], s = side(b[0] - a[0], b[1] - a[1]); n[s] = (n[s] || 0) + 1; B.addWall(p, ids[i], ids[(i + 1) % ids.length], H, frame, s + ' wall' + (n[s] > 1 ? ' ' + n[s] : '')); }); return p; };

  const LOOK = {
    house: { roof: { type: 'gable', pitch: 7, over: 1.2, dir: 'x' }, wains: 0, fin: { siding: { m: 'lap', c: '#e9e7e0' }, roof: { m: 'shing' }, exttrim: { m: 'enamel' }, window: { m: 'white' }, fascia: { m: 'enamel' }, garage: { m: 'enamel' }, extdoor: { m: 'enamel', c: '#22324a' }, porchpost: { m: 'enamel' } } },
    barn: { roof: { type: 'gable', pitch: 4, over: 1.5, dir: 'x' }, wains: 3, fin: {} },
    basement: { roof: { type: 'none', pitch: 6, over: 1, dir: 'x' }, wains: 0, fin: { floor: { m: 'plush' }, window: { m: 'white' } } },
    room: { roof: { type: 'none', pitch: 6, over: 1, dir: 'x' }, wains: 0, fin: {} }
  };
  B.TYPES = { house: { n: 'House', s: 'One or more floors', L: 44, W: 30, H: 9, f: '2x6' }, barn: { n: 'Barndominium', s: 'Open shell with tall walls', L: 60, W: 40, H: 12, f: '2x6' }, basement: { n: 'Basement', s: 'Below ground, concrete walls', L: 40, W: 28, H: 8, f: 'conc8' }, room: { n: 'Single room', s: 'Kitchen, bath, bedroom, anything', L: 14, W: 12, H: 8, f: '2x4' } };
  B.start = (type, name, P, H, frame, x = {}) => { if (x.inside) P = B.grow(P, B.thick({ frame })); const k = LOOK[type], p = { id: B.uid(), name, metric: !!x.metric, meas: x.inside ? 'in' : 'out', type, nodes: {}, walls: {}, opens: {}, items: {}, rooms: {}, fin: {}, own: {}, roof: Object.assign({}, k.roof), wains: k.wains, updated: 0, ver: 3, levels: [{ id: 'L1', name: type === 'basement' ? 'Basement' : type === 'room' ? 'Room' : 'Main floor', below: type === 'basement' ? 1 : 0 }], lv: 'L1', store: {} }; for (const q in k.fin) p.fin['all:' + q] = Object.assign({}, k.fin[q]); B.outlineWalls(p, P, H, frame); const g = B.solve(p), bb = g.bb; p.roof.dir = bb[2] - bb[0] >= bb[3] - bb[1] ? 'x' : 'y'; for (const f of g.rooms) { f.r.ceil = type === 'barn' ? Math.min(H, 9) : Math.min(H, 9); if (type === 'basement') f.r.name = 'Basement'; if (type === 'room') f.r.name = 'Room'; } if (x.below) B.addLevel(p, 1); if (x.above) B.addLevel(p, 0); return p; };

  /* ---- levels: the one being edited lives on the project itself, the rest wait in p.store ---- */
  B.useLevel = (p, id) => { if (id === p.lv || !p.store[id]) return; const s = p.store[p.lv] = {}; for (const k of B.DATA) s[k] = p[k]; Object.assign(p, p.store[id]); delete p.store[id]; p.lv = id; };
  B.levelView = (p, id) => id === p.lv ? p : Object.assign({}, p, p.store[id], { lv: id, store: Object.assign({}, p.store, { [p.lv]: Object.fromEntries(B.DATA.map(k => [k, p[k]])) }) });
  B.level = p => p.levels.find(l => l.id === p.lv);
  B.above = p => p.levels[p.levels.findIndex(l => l.id === p.lv) + 1]; B.under = p => p.levels[p.levels.findIndex(l => l.id === p.lv) - 1];
  B.levelH = q => { const g = B.solve(q, true); return g.eave + 1; };
  /* floor height of each level above the ground floor */
  B.elev = p => { const E = {}, L = p.levels, i0 = Math.max(0, L.findIndex(l => !l.below)); let z = 0; for (let i = i0; i < L.length; i++) { E[L[i].id] = z; z += B.levelH(B.levelView(p, L[i].id)); } z = 0; for (let i = i0 - 1; i >= 0; i--) { z -= B.levelH(B.levelView(p, L[i].id)); E[L[i].id] = z; } if (L[0].below && !L.some(l => !l.below)) E[L[0].id] = 0; return E; };
  B.addLevel = (p, below) => { const L = p.levels, src = B.levelView(p, (below ? L[0] : L[L.length - 1]).id), g = B.solve(src, true), id = B.uid(), q = { nodes: {}, walls: {}, opens: {}, items: {}, rooms: {}, lv: id, levels: L, roof: { type: 'none' }, store: {}, fin: {} }, fr = below ? 'conc8' : '2x6';
    for (const f of g.ext) { const P = f.poly.slice(), n = {}, x = Math.min(...P.map(v => v[0])), y = Math.min(...P.map(v => v[1])), t = { nodes: {}, walls: {} }; B.outlineWalls(t, P, below ? 8 : Math.min(9, g.eave), fr); for (const k in t.nodes) q.nodes[k] = { x: t.nodes[k].x + x, y: t.nodes[k].y + y }; Object.assign(q.walls, t.walls); }
    const up = L.filter(l => !l.below).length; L[below ? 'unshift' : 'push']({ id, name: below ? 'Basement' : ['Main floor', 'Second floor', 'Third floor', 'Fourth floor'][up] || 'Floor ' + (up + 1), below: below ? 1 : 0 }); const s = {}; for (const f of B.solve(q, true).rooms) { f.r.name = below ? 'Basement' : 'Upstairs'; f.r.ceil = below ? 8 : 8.5; } for (const k of B.DATA) s[k] = q[k]; p.store[id] = s; return id; };
  B.dropLevel = (p, id) => { if (p.levels.length < 2) return; if (p.lv === id) { const i = p.levels.findIndex(l => l.id === id); B.useLevel(p, (p.levels[i - 1] || p.levels[i + 1]).id); } p.levels = p.levels.filter(l => l.id !== id); delete p.store[id]; };

  /* push part of a wall out, or in, to make a bump-out, bay or notch */
  B.bump = (p, id, from, wide, out) => { const g = B.solve(p).W[id], w = p.walls[id]; if (!g) return false; const h = g.hes.find(q => q.ext) || g.hes[0], a = g.span[0] + from, b = a + wide; if (a < .3 || b > g.L - .3 || wide < 1 || Math.abs(out) < .3) return false; const at = (s, n) => B.addNode(p, g.x + g.dx * s + h.nx * n, g.y + g.dy * s + h.ny * n), end = w.b, N = [at(a, 0), at(a, out), at(b, out), at(b, 0)], mk = (u, v, n) => { const k = B.addWall(p, u, v, w.h, w.frame, n); p.walls[k].oc = w.oc; if (w.depth) p.walls[k].depth = w.depth; return k; }; w.b = N[0]; mk(N[0], N[1], w.name + ', return'); const m = mk(N[1], N[2], w.name + (out > 0 ? ', bump-out' : ', recess')); mk(N[2], N[3], w.name + ', return 2'); const r = mk(N[3], end, w.name + ', far part');
    for (const o of Object.values(p.opens)) if (o.wall === id) { const c = o.at + o.w / 2; if (c > b) { o.wall = r; o.at -= b; } else if (c > a) { o.wall = m; o.at -= a; } } return m; };

  const old = B.migrate; B.migrate = p => { old(p); if (p.ver < 3) { p.levels = [{ id: 'L1', name: 'Main floor', below: 0 }]; p.lv = 'L1'; p.store = {}; p.own = {}; p.type = 'barn'; const g = B.solve(p), N = { front: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0] }; for (const k in p.porch || {}) if (+p.porch[k] > 0) { let best = null; for (const w of Object.values(g.W)) { const h = w.hes.find(h => h.ext); if (h && h.nx * N[k][0] + h.ny * N[k][1] > .9 && (!best || w.len > best.len)) best = w; } if (best) best.w.porch = +p.porch[k]; } delete p.porch; p.ver = 3; } p.own ||= {}; return p; };
}
