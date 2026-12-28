/* The building: data, units, and turning a list of walls into rooms. Lengths are decimal feet. */
const B = {};
{
  B.FRAMES = {
    '2x4': { n: '2×4 wood', t: 3.5 }, '2x6': { n: '2×6 wood', t: 5.5 }, '2x8': { n: '2×8 wood', t: 7.25 },
    '2x10': { n: '2×10 wood', t: 9.25 }, 'post6': { n: '6×6 post frame', t: 7 }, 'post8': { n: '8×8 post frame', t: 9 },
    'stl358': { n: '3⅝" steel stud', t: 3.625, steel: 1 }, 'stl6': { n: '6" steel stud', t: 6, steel: 1 },
    'iron8': { n: '8" steel frame', t: 8, steel: 1 }, 'icf': { n: '8" concrete (ICF)', t: 11, solid: 1 },
    'custom': { n: 'Custom depth', t: 5.5 }
  };
  B.uid = () => Math.random().toString(36).slice(2, 9);
  B.frameIn = w => w.frame === 'custom' ? (w.depth || 5.5) : B.FRAMES[w.frame].t;
  B.thick = w => (B.frameIn(w) + 1) / 12;               // framing plus 1/2" board each side

  B.fmt = (ft, metric) => {
    if (metric) return (ft * .3048).toFixed(2) + ' m';
    let i = Math.round(ft * 12 * 2) / 2; const s = i < 0 ? '-' : ''; i = Math.abs(i);
    const f = Math.floor(i / 12), r = i - f * 12;
    return s + f + "'" + (r ? ' ' + (Math.floor(r) || (r % 1 ? '' : 0)) + (r % 1 ? '½' : '') + '"' : '');
  };

  /* default sizes for openings */
  B.OPEN = {
    door: { n: 'Door', w: 3, h: 80 / 12, sill: 0, style: 'shaker', styles: { shaker: 'Shaker panel', flat: 'Flat slab', six: 'Six panel', glass: 'Full glass', barn: 'Sliding barn door', french: 'Double French' } },
    window: { n: 'Window', w: 3, h: 5, sill: 2.5, style: 'hung', styles: { hung: 'Double hung', picture: 'Picture', casement: 'Casement', slider: 'Slider', grid: 'Divided lite' } },
    garage: { n: 'Overhead door', w: 12, h: 10, sill: 0, style: 'ribbed', styles: { ribbed: 'Ribbed', carriage: 'Carriage panel', lites: 'With window row', fullglass: 'Full-view glass' } },
    opening: { n: 'Cased opening', w: 5, h: 7.5, sill: 0, style: 'cased', styles: { cased: 'Cased', plain: 'Drywall wrapped' } }
  };
  B.ITEMS = {
    base: { n: 'Base cabinets', w: 8, d: 2.08, h: 3 }, upper: { n: 'Upper cabinets', w: 8, d: 1.08, h: 3, z: 4.5 },
    island: { n: 'Kitchen island', w: 8, d: 3.5, h: 3 }, pantry: { n: 'Tall cabinet', w: 3, d: 2.08, h: 7.5 },
    range: { n: 'Range', w: 3, d: 2.2, h: 3 }, hood: { n: 'Range hood', w: 3, d: 1.7, h: 3.5, z: 5.5 }, fridge: { n: 'Refrigerator', w: 3, d: 2.5, h: 6 },
    vanity: { n: 'Vanity', w: 5, d: 1.8, h: 2.9 }, tub: { n: 'Bathtub', w: 5.5, d: 2.6, h: 1.9 }, shower: { n: 'Glass shower', w: 5, d: 3, h: 7 }, toilet: { n: 'Toilet', w: 1.5, d: 2.3, h: 2.5 },
    fire: { n: 'Fireplace', w: 6, d: 2, h: 16 }, post: { n: 'Post', w: .67, d: .67, h: 9 }, beam: { n: 'Beam', w: 16, d: .67, h: .9, z: 9 },
    pendant: { n: 'Pendant light', w: 1, d: 1, h: 1, z: 6 }, sofa: { n: 'Sofa', w: 7.5, d: 3.1, h: 2.6 }, table: { n: 'Table', w: 7, d: 3.3, h: 2.5 }, bed: { n: 'Bed', w: 6.4, d: 7, h: 4 }, rug: { n: 'Rug', w: 10, d: 8, h: .05 }
  };

  B.shell = (name, L, W, H, frame) => {
    const p = B.start('barn', name, B.shapePts('rect', L, W), H, frame);
    return p;
  };
  B.addNode = (p, x, y) => { for (const k in p.nodes) { const n = p.nodes[k]; if (Math.hypot(n.x - x, n.y - y) < .05) return k; } const id = B.uid(); p.nodes[id] = { x, y }; return id; };
  B.addWall = (p, a, b, h, frame, name) => { const id = B.uid(); p.walls[id] = { a, b, h, frame, oc: 16, name: name || 'Wall ' + (Object.keys(p.walls).length + 1) }; return id; };
  B.wallXY = (p, x1, y1, x2, y2, h, f, n) => B.addWall(p, B.addNode(p, x1, y1), B.addNode(p, x2, y2), h, f, n);
  B.addOpen = (p, wall, type, at, o) => { const d = B.OPEN[type], id = B.uid(); p.opens[id] = Object.assign({ wall, type, at, w: d.w, h: d.h, sill: d.sill, style: d.style, open: 0 }, o); return id; };
  B.addItem = (p, kind, x, y, rot, o) => { const d = B.ITEMS[kind], id = B.uid(); p.items[id] = Object.assign({ kind, x, y, rot: rot || 0, w: d.w, d: d.d, h: d.h, z: d.z || 0 }, o); return id; };

  B.sample = () => {
    const p = B.shell('Sample barndominium', 60, 40, 12, '2x6'), W = {}; p.id = 'sample';
    for (const k in p.walls) W[p.walls[k].name.split(' ')[0]] = k;
    p.roof.pitch = 6; p.walls[W.Front].porch = 8;
    const e = B.thick({ frame: '2x6' }) / 2, w = (n, ...a) => W[n] = B.wallXY(p, ...a, n);
    w('Shop wall', 40, e, 40, 40 - e, 12, '2x6'); w('Bedroom hall wall', e, 14, 40, 14, 9, '2x4');
    w('Bath left wall', 14, e, 14, 14, 9, '2x4'); w('Bath right wall', 23, e, 23, 14, 9, '2x4');
    w('Mudroom side wall', 30, 28, 30, 40 - e, 9, '2x4'); w('Mudroom back wall', 30, 28, 40, 28, 9, '2x4');
    const o = (n, t, at, x) => B.addOpen(p, W[n], t, at, x);
    /* Back runs left→right, Right back→front, Front right→left, Left front→back */
    o('Back', 'window', 4, { w: 5, h: 4.5 }); o('Back', 'window', 17, { w: 3, h: 2, sill: 5, style: 'picture' }); o('Back', 'window', 28.5, { w: 5, h: 4.5 });
    o('Front', 'window', 7, { w: 6, h: 4, sill: 3.5 }); o('Front', 'door', 23.3, { style: 'glass' });
    o('Front', 'door', 39.5, { w: 6, h: 8, style: 'french' }); o('Front', 'window', 33, { w: 5, h: 6, sill: 2 }); o('Front', 'window', 47.5, { w: 5, h: 6, sill: 2 }); 
    o('Left', 'window', 3, { w: 6, h: 7, sill: 1.2, style: 'picture' }); o('Left', 'window', 16, { w: 6, h: 7, sill: 1.2, style: 'picture' }); o('Left', 'window', 30, { w: 4, h: 4.5 });
    o('Right', 'garage', 9, { w: 14, h: 10, style: 'lites' }); o('Right', 'door', 30);
    o('Shop wall', 'door', 32, { style: 'flat' }); o('Bedroom hall wall', 'door', 10.2, { open: 80 }); o('Bedroom hall wall', 'door', 16.7, { style: 'barn' }); o('Bedroom hall wall', 'door', 23.6, {});
    o('Mudroom side wall', 'opening', 3.5);
    const m = (k, x, y, r, z) => B.addItem(p, k, x, y, r, z);
    m('base', 30.3, 15.25, 0, { w: 5, front: 'drawers' }); m('range', 34.3, 15.3, 0, { style: 'pro' }); m('base', 37.7, 15.25, 0, { w: 3.8 }); m('hood', 34.3, 15.06, 0, { style: 'curve' });
    m('upper', 30.3, 14.76, 0, { w: 5 }); m('upper', 37.7, 14.76, 0, { w: 3.8 }); m('island', 32, 21.5, 180, { w: 8, sink: 'farm', style: 'shaker' }); for (const x of [29.6, 32, 34.4]) m('stool', x, 23.5, 180); m('fridge', 38.4, 25.2, 90);
    m('pendant', 30, 21.5); m('pendant', 34, 21.5); m('fire', 6, 15.2, 0); m('sofa', 6.5, 27.3, 180); m('rug', 6.5, 23.5); m('table', 20, 32, 0); m('chand', 20, 32, 0, { style: 'wheel', z: 7 }); m('mirror', 15, 14.32, 0, { w: 2.6, style: 'round', h: 2.6, z: 4.2 });
    m('bed', 4.2, 7, 270); m('vanity', 15.2, 8, 270, { sink: 'double' }); m('mirror', 14.31, 8, 270, { w: 4, h: 3.2, z: 3.7, style: 'arch' }); m('vlight', 14.55, 8, 270, { z: 7.2 }); m('tub', 18.6, 1.9, 0); m('toilet', 21.5, 6.5, 90); m('bed', 35.6, 6.5, 90);
    const g = B.solve(p), nm = [['Great room and kitchen', 10, 30], ['Primary bedroom', 7, 7], ['Bathroom', 18, 7], ['Second bedroom', 31, 7], ['Mudroom', 35, 34], ['Shop', 50, 20]];
    for (const [n, x, y] of nm) { const r = g.rooms.find(r => B.inside(r.poly, x, y)); if (!r) continue; const q = p.rooms[r.id]; q.name = n;
      const f = (k, v) => p.fin['room:' + r.id + ':' + k] = v;
      if (n[0] === 'G') { q.vault = true; f('ceiling', { m: 'tg', c: '#b98a5a' }); }
      if (n === 'Shop') { q.ceil = 12; q.base = 0; f('floor', { m: 'flake' }); f('wall', { m: 'rib', c: '#e9e9e6' }); }
      if (n === 'Bathroom') { f('floor', { m: 'hex' }); q.wain = 4; f('wainscot', { m: 'zellige' }); f('wall', { m: 'paint', c: '#dfe3dc' }); }
      if (n === 'Primary bedroom') { f('floor', { m: 'plush' }); f('wall', { m: 'paint', c: '#c9cfc6' }); }
      if (n === 'Second bedroom') { f('floor', { m: 'plush' }); f('wall', { m: 'paint', c: '#d9d3c8' }); }
      if (n === 'Mudroom') { f('floor', { m: 'slate' }); q.wain = 4.5; f('wainscot', { m: 'bead', c: '#5d6b63' }); }
    }
    return p;
  };

  B.inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  B.area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  B.centre = P => { // a point well inside the polygon, for labels and for matching rooms after an edit
    let bx = 1e9, by = 1e9, tx = -1e9, ty = -1e9, best = [P[0][0], P[0][1]], bd = -1;
    for (const [x, y] of P) { bx = Math.min(bx, x); by = Math.min(by, y); tx = Math.max(tx, x); ty = Math.max(ty, y); }
    for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
      const x = bx + (tx - bx) * i / 16, y = by + (ty - by) * j / 16; if (!B.inside(P, x, y)) continue; let d = 1e9;
      for (let k = 0; k < P.length; k++) d = Math.min(d, B.segD(x, y, P[k][0], P[k][1], P[(k + 1) % P.length][0], P[(k + 1) % P.length][1]).d);
      if (d > bd) { bd = d; best = [x, y]; }
    } return best;
  };
  B.segD = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)); return { d: Math.hypot(ax + dx * t - x, ay + dy * t - y), t }; };

  /* Wall lines and how they join. SH slides a wall sideways off the line between its two ends, see B.shifts. */
  const graph = (p, SH) => {
    const pts = [], pid = (x, y) => { let i = pts.findIndex(q => Math.hypot(q.x - x, q.y - y) < .04); if (i < 0) { i = pts.length; pts.push({ x, y, out: [] }); } return i; };
    const W = {}, ids = Object.keys(p.walls), hes = [];
    for (const id of ids) { const w = p.walls[id], a = p.nodes[w.a], b = p.nodes[w.b], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < .1) continue;
      const dx = (b.x - a.x) / L, dy = (b.y - a.y) / L, q = SH?.[id] || 0; W[id] = { id, w, sh: q, n0: [a.x, a.y], n1: [b.x, b.y], x: a.x - dy * q, y: a.y + dx * q, x2: b.x - dy * q, y2: b.y + dx * q, L, dx, dy, t: B.thick(w), cuts: [[0, pid(a.x, a.y)], [L, pid(b.x, b.y)]], hes: [] }; }
    const ws = Object.values(W);
    for (let i = 0; i < ws.length; i++) for (let j = 0; j < ws.length; j++) { if (i === j) continue; const u = ws[i], v = ws[j];
      for (const [[x, y], X, Y] of [[v.n0, v.x, v.y], [v.n1, v.x2, v.y2]]) { const s = (x - u.x) * u.dx + (y - u.y) * u.dy, n = (x - u.x) * -u.dy + (y - u.y) * u.dx; if (Math.min(Math.abs(n), Math.abs(n + u.sh)) < .06 && s > .06 && s < u.L - .06) u.cuts.push([Math.max(.07, Math.min(u.L - .07, s + (X - x) * u.dx + (Y - y) * u.dy)), pid(x, y)]); }
      if (j > i) { const c = u.dx * v.dy - u.dy * v.dx; if (Math.abs(c) > .01) { const ex = v.x - u.x, ey = v.y - u.y, s = (ex * v.dy - ey * v.dx) / c, r = (ex * u.dy - ey * u.dx) / c; if (s > .06 && s < u.L - .06 && r > .06 && r < v.L - .06) { const k = pid(u.x + u.dx * s, u.y + u.dy * s); u.cuts.push([s, k]); v.cuts.push([r, k]); } } }
    }
    const seen = new Set();
    for (const w of ws) { w.cuts.sort((a, b) => a[0] - b[0]); for (let i = 1; i < w.cuts.length; i++) { const [s0, a] = w.cuts[i - 1], [s1, b] = w.cuts[i]; if (a === b) continue; const key = Math.min(a, b) + '_' + Math.max(a, b); if (seen.has(key)) continue; seen.add(key);
      const f = { W: w, u: a, v: b, dx: w.dx, dy: w.dy, side: 1 }, g = { W: w, u: b, v: a, dx: -w.dx, dy: -w.dy, side: -1 }; f.tw = g; g.tw = f; for (const h of [f, g]) { h.nx = -h.dy; h.ny = h.dx; h.o = w.t / 2; h.s0 = s0; h.s1 = s1; hes.push(h); pts[h.u].out.push(h); w.hes.push(h); } } }
    for (const q of pts) q.out.sort((a, b) => Math.atan2(a.dy, a.dx) - Math.atan2(b.dy, b.dx));
    for (const h of hes) { const o = pts[h.v].out, i = o.indexOf(h.tw); h.next = o[(i - 1 + o.length) % o.length]; }
    /* framing in front of a foundation wall moves only the inside face */
    { const did = new Set(); for (const h of hes) { if (did.has(h)) continue; const L = []; let q = h, s = 0; do { did.add(q); L.push(q); s += pts[q.u].x * pts[q.v].y - pts[q.v].x * pts[q.u].y; q = q.next; } while (q !== h && L.length < 5000); for (const k of L) k.inn = s / 2 > .5; }
      for (const w of ws) w.off = { 1: w.t / 2, '-1': w.t / 2 }; for (const h of hes) if (h.W.w.fur && B.FRAMES[h.W.w.frame].solid && h.inn && !h.tw.inn) h.W.off[h.side] = h.o = B.furOff(h.W.w); }
    return { pts, W, ws, hes };
  };
  /* A wall can keep one face in line with a face of the wall it carries on from: flush = { w: that wall, s: 1 or -1, which of its own sides }.
     Worked out fresh each time, so it holds when framing, studs or board change. Returns how far each such wall sits off its centre line. */
  B.shifts = p => { if (!Object.values(p.walls).some(w => w.flush)) return null; const { W } = graph(p), out = {}, get = (id, n) => { if (id in out) return out[id]; const v = W[id], q = v?.w.flush, u = q && W[q.w]; if (!u || n > 8) return 0; const r = B.flushBy(v, u, q.s, get(q.w, n + 1)); return out[id] = r === null ? 0 : r; }; for (const id in W) get(id, 0); return out; };
  /* how far v has to move for its side s to be level with the matching face of u, itself moved by su */
  B.flushBy = (v, u, s, su = 0) => { if (u === v || Math.abs(v.dx * u.dy - v.dy * u.dx) > .03) return null; const same = Math.sign(v.dx * u.dx + v.dy * u.dy), nx = -v.dy * s, ny = v.dx * s, at = q => q.n0[0] * nx + q.n0[1] * ny, d = at(u) + su * s * same + u.off[s * same] - at(v) - v.off[s]; return Math.abs(d) > 2.5 ? null : d * s; };

  /* Walls → graph → closed faces. Every face is a room; the outer face is the exterior skin. */
  B.solve = (p, bare) => {
    const { pts, W, ws, hes } = graph(p, B.shifts(p));
    for (const h of hes) { const n = h.next, on = (q, s) => [q.W.x + q.W.dx * s + q.nx * q.o, q.W.y + q.W.dy * s + q.ny * q.o], c = h.dx * n.dy - h.dy * n.dx, a1 = on(h, h.side > 0 ? h.s1 : h.s0), a2 = on(n, n.side > 0 ? n.s0 : n.s1);
      if (Math.abs(c) < .03) { h.B = a1; n.A = a2; h.dead = h.dx * n.dx + h.dy * n.dy < 0; } else { const k = ((a2[0] - a1[0]) * n.dy - (a2[1] - a1[1]) * n.dx) / c; h.B = n.A = [a1[0] + h.dx * k, a1[1] + h.dy * k]; } }
    const faces = []; for (const h of hes) { if (h.f) continue; const f = { hes: [], poly: [], raw: [] }; let g = h, n = 0; do { g.f = f; f.hes.push(g); f.raw.push([pts[g.u].x, pts[g.u].y]); f.poly.push(g.A, g.B); g = g.next; } while (g !== h && n++ < 5000); faces.push(f); }
    const clean = P => P.filter((q, i) => { const r = P[(i + P.length - 1) % P.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > .01; });
    const rooms = [], outs = [];
    for (const f of faces) { f.poly = clean(f.poly); (B.area(f.raw) > .5 ? rooms : outs).push(f); }
    /* keep room names and finishes attached to the same space when walls move */
    const left = new Set(Object.keys(p.rooms)), got = new Set();
    for (const f of rooms) f.c = B.centre(f.poly);
    for (const f of rooms) for (const k of left) { const r = p.rooms[k]; if (B.inside(f.raw, r.x, r.y)) { f.id = k; left.delete(k); got.add(k); break; } }
    for (const f of rooms) if (!f.id) { let b = null, bd = 6; for (const k of left) { const r = p.rooms[k], d = Math.hypot(r.x - f.c[0], r.y - f.c[1]); if (d < bd) { bd = d; b = k; } } if (b) { f.id = b; left.delete(b); } else { f.id = B.uid(); p.rooms[f.id] = { name: 'Room ' + (rooms.indexOf(f) + 1), ceil: 9, vault: false, base: 5.5, crown: 0, wain: 0 }; } }
    for (const k of left) delete p.rooms[k];
    for (const f of rooms) { f.p = p; const r = p.rooms[f.id]; r.x = f.c[0]; r.y = f.c[1]; f.r = r; f.area = Math.abs(B.area(f.poly)); const xs = f.poly.map(q => q[0]), ys = f.poly.map(q => q[1]); f.bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
    const ext = []; for (const f of outs) { const q = f.raw[0], q2 = f.raw[1] || q, host = rooms.find(r => !r.hes.some(h => f.hes.includes(h.tw)) && B.inside(r.poly, (q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2)); f.host = host; if (!host) { f.out = true; ext.push(f); } }
    for (const h of hes) { h.room = h.f.host || (h.f.out ? null : h.f); h.ext = !h.room; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const f of ext) for (const [x, y] of f.poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 < x0) { x0 = y0 = 0; x1 = y1 = 10; }
    let eave = 0; for (const w of ws) { w.ext = w.hes.some(h => h.ext); w.lone = w.hes.every(h => h.ext); if (w.ext && !w.lone) eave = Math.max(eave, w.w.h); w.vault = w.hes.some(h => h.room && h.room.r.vault); } eave = eave || 10;
    for (const w of ws) { const pr = q => (q[0] - w.x) * w.dx + (q[1] - w.y) * w.dy, span = L => { let a = 1e9, b = -1e9; for (const h of L) for (const q of [h.A, h.B]) { a = Math.min(a, pr(q)); b = Math.max(b, pr(q)); } return [a, b]; };
      const eh = w.hes.filter(h => h.ext); w.spanO = w.ext && !w.lone && eh.length ? span(eh) : [1, -1].map(s => span(w.hes.filter(h => h.side === s))).reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a); w.span = p.meas === 'in' && w.ext && !w.lone ? span(w.hes.filter(h => !h.ext)) : w.spanO; w.len = w.span[1] - w.span[0]; }
    /* roof */
    const lv = p.levels && B.level(p), up = !bare && p.levels && B.above(p), over = up ? B.solve(B.levelView(p, up.id), true).ext.map(f => f.poly) : [];
    const roof = B.roof(ext.map(f => f.poly), over, bare || lv && lv.below ? { type: 'none' } : p.roof, eave), roofZ = roof.z, covered = (x, y) => over.some(P => B.inside(P, x, y));
    const plan = w => w.ext && !w.lone && w.w.h >= eave - .02 || w.vault && w.w.h >= 7;
    const top = (w, s) => { const x = w.x + w.dx * s, y = w.y + w.dy * s; if (over.length && covered(x, y)) return w.w.h; if (plan(w)) return roofZ(x, y); return w.ext && !w.lone ? Math.min(w.w.h, roofZ(x, y)) : w.w.h; };
    const kinks = (w, a, b, cut) => { const C = roof.kinks(w.x, w.y, w.dx, w.dy, a, b, cut); for (const P of over) for (let i = 0; i < P.length; i++) { const u = P[i], v = P[(i + 1) % P.length], ex = v[0] - u[0], ey = v[1] - u[1], c = w.dx * ey - w.dy * ex; if (Math.abs(c) < 1e-6) continue; const s = ((u[0] - w.x) * ey - (u[1] - w.y) * ex) / c; if (s > a + .01 && s < b - .01) C.push(s); } return C; };
    return { pts, W, hes, rooms, ext, bb: [x0, y0, x1, y1], eave, roofZ, top, kinks, roof, over, covered, below: !!(lv && lv.below), ridge: roof.ridge };
  };

  /* walls that carry straight on from an end of this one, or that it already lines up with */
  B.inLine = (g, v) => Object.values(g.W).filter(u => u !== v && Math.abs(v.dx * u.dy - v.dy * u.dx) < .03 && (u.id === v.w?.flush?.w || [v.n0, v.n1].some(a => [u.n0, u.n1].some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < .1))));
  /* A new wall from a to b, t thick: which face should line up with the wall it starts or ends at. touch: the finished corner the person aimed for, if any. */
  B.autoFlush = (g, a, b, t, touch = []) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) return null; const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, v = { n0: a, n1: b, dx, dy, off: { 1: t / 2, '-1': t / 2 } }, W = Object.values(g.W);
    for (const [e, k] of [[a, 0], [b, 1]]) { const near = q => Math.hypot(q[0] - e[0], q[1] - e[1]) < .1, way = k ? -1 : 1, ends = W.flatMap(u => [near(u.n0) ? { u, x: u.dx, y: u.dy } : null, near(u.n1) ? { u, x: -u.dx, y: -u.dy } : null]).filter(Boolean), on = ends.find(q => Math.abs(dx * q.y - dy * q.x) < .03 && (q.x * dx + q.y * dy) * way < 0); if (!on) continue;
      let s = 0; const T = touch[k]; if (T) { const n = (T[0] - e[0]) * -dy + (T[1] - e[1]) * dx; if (Math.abs(n) > .1) s = Math.sign(n); } if (!s) { const n = ends.reduce((m, q) => Math.abs(dx * q.y - dy * q.x) < .03 ? m : m + (q.y * dx - q.x * dy), 0); if (Math.abs(n) > .1) s = -Math.sign(n); }
      if (!s) { const same = Math.sign(dx * on.u.dx + dy * on.u.dy), d = on.u.off[same] - on.u.off[-same]; s = Math.abs(d) > .01 ? Math.sign(d) : 0; } if (!s) { if (Math.abs(on.u.t - t) < .01) continue; s = Math.abs(dx) > .7 ? -Math.sign(dx) : Math.sign(dy); }
      const sh = B.flushBy(v, on.u, s, on.u.sh); if (sh !== null && Math.abs(sh) > .004) return { w: on.u.id, s, sh }; } return null; };

  /* Slide nodes along (dx,dy), taking every wall square to that direction with them so corners stay square. */
  B.shift = (p, start, dx, dy, dist) => {
    const S = new Set(start), q = [...start], N = p.nodes, SH = B.shifts(p), near = (n, id, a, b) => { const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, m = SH?.[id] || 0, x = -(b.y - a.y) / L * m, y = (b.x - a.x) / L * m; return Math.min(B.segD(n.x, n.y, a.x, a.y, b.x, b.y).d, m ? B.segD(n.x, n.y, a.x + x, a.y + y, b.x + x, b.y + y).d : 9) < .06; };
    while (q.length) { const n = N[q.pop()]; for (const id in p.walls) { const w = p.walls[id], a = N[w.a], b = N[w.b], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < .01 || Math.abs(((b.x - a.x) * dx + (b.y - a.y) * dy) / L) > .02) continue; if (!near(n, id, a, b)) continue;
      for (const k in N) if (!S.has(k) && near(N[k], id, a, b)) { S.add(k); q.push(k); } } }
    /* doors and windows stay where they are when only the start of their wall moves */
    for (const o of Object.values(p.opens)) { const w = p.walls[o.wall]; if (!w || !S.has(w.a) || S.has(w.b)) continue; const a = N[w.a], b = N[w.b], L = Math.hypot(b.x - a.x, b.y - a.y) || 1; o.at -= dist * (dx * (b.x - a.x) + dy * (b.y - a.y)) / L; }
    for (const k of S) { N[k].x += dx * dist; N[k].y += dy * dist; } return S;
  };
  /* Exact new length; which end moves is the caller's choice. */
  B.setLength = (p, id, len, end) => {
    const g = B.solve(p).W[id]; if (!g || !(len > .5)) return false; const w = p.walls[id], d = len - g.len;
    const moved = end === 'a' ? B.shift(p, [w.a], -g.dx, -g.dy, d) : B.shift(p, [w.b], g.dx, g.dy, d);
    return moved;
  };
  /* Change framing. Outside walls keep their outside face, so the building stays the size you entered. */
  B.setFrame = (p, id, ch) => { const g = B.solve(p).W[id], w = p.walls[id], t0 = B.thick(w); Object.assign(w, ch); const d = (B.thick(w) - t0) / 2; if (!g || !d || !g.ext || g.lone || g.sh) return; const h = g.hes.find(h => h.ext); B.shift(p, [w.a, w.b], -h.nx, -h.ny, d); };
  /* Put a partition across a room, a clear distance from its left or back wall. */
  B.split = (p, rid, dir, dist, frame, h) => {
    const g = B.solve(p), f = g.rooms.find(r => r.id === rid); if (!f) return null; const t = B.thick({ frame }) / 2, v = dir === 'v', q = (v ? f.bb[0] : f.bb[1]) + dist + t, xs = [];
    for (let i = 0; i < f.raw.length; i++) { const a = f.raw[i], b = f.raw[(i + 1) % f.raw.length], A = v ? a : [a[1], a[0]], C = v ? b : [b[1], b[0]]; if ((A[0] > q) !== (C[0] > q)) xs.push(A[1] + (C[1] - A[1]) * (q - A[0]) / (C[0] - A[0])); }
    xs.sort((a, b) => a - b); if (xs.length < 2) return null; return v ? B.wallXY(p, q, xs[0], q, xs[1], h, frame) : B.wallXY(p, xs[0], q, xs[1], q, h, frame);
  };
  B.prune = p => { const u = new Set(); for (const w of Object.values(p.walls)) { u.add(w.a); u.add(w.b); } for (const k in p.nodes) if (!u.has(k)) delete p.nodes[k]; for (const k in p.opens) if (!p.walls[p.opens[k].wall]) delete p.opens[k]; };
}
