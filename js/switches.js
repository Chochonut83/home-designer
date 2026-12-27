/* Light switches: every light can be switched, dimmed and coloured on its own, by kind, by room, or in groups the person makes.
   There is one truth, the switch on each light. Room, kind and group switches just work many of them at once. Loaded after decor.js. */
{
  const G = B.ITEMS, L = 'Lighting';
  /* colours a lamp can be. One shared list, so every light offers them all */
  const E = B.BULBS = { warm: ['Warm white', '#ffd9a0'], candle: ['Candle glow', '#ffb060'], neutral: ['Neutral white', '#fff0dc'], cool: ['Cool white', '#dcebff'], amber: ['Amber', '#ff9a2e'], red: ['Red', '#ff3b30'], pink: ['Pink', '#ff5fa8'], purple: ['Purple', '#a15cff'], blue: ['Blue', '#3f7dff'], teal: ['Teal', '#2fd6c8'], green: ['Green', '#48d861'] };
  const O = G.recess.opt.bulb[1]; for (const k in O) delete O[k]; for (const k in E) O[k] = E[k][0];
  G.apslat.opt.bulb = ['Light colour', O]; G.apled.opt.glow[1] = O;
  const bk = i => i.kind === 'apled' ? 'glow' : 'bulb', LAMPS = ['sconce', 'vlight', 'lampf'];
  B.CIRC = { ceil: 'Ceiling lights', lamp: 'Lamps and wall lights', acc: 'Accent lights' };

  /* what can be switched in one piece: '' for the piece itself, 's' for the light strip on a bulkhead */
  B.lightParts = i => { const k = i.kind; if (k === 'bulk') return [...B.opt(i, 'pots') === 'yes' ? [''] : [], ...B.opt(i, 'led') !== 'none' ? ['s'] : []]; if (k === 'apslat') return B.opt(i, 'led') !== 'none' ? [''] : []; return B.isLight(k) || k === 'apled' || k === 'fire' || k === 'lantern' ? [''] : []; };
  B.circuitOf = (i, s) => s || ['apslat', 'apled', 'fire', 'lantern'].includes(i.kind) ? 'acc' : LAMPS.includes(i.kind) ? 'lamp' : 'ceil';
  B.isOn = (i, s = '') => !i[s + 'off']; B.dimOf = (i, s = '') => (i[s + 'dim'] ?? 100) / 100;
  B.trayLit = r => !r.vault && r.ct === 'tray' && B.co(r).led === 'yes';
  /* the glowing material for a light: its colour and how bright it is set, or a dark lamp */
  B.glowName = (c, on, dim) => { if (!on) return 'glowoff'; const n = Math.max(1, Math.round(dim * 10)), k = 'glow_' + c + '_' + n; B.MAT[k] ||= { n: 'Lamp', p: 'plain', c: ['warm', 'candle', 'neutral', 'cool'].includes(c) ? '#ffffff' : '#2a2a2a', r: .5, e: E[c][1], lv: n / 10 }; return k; };
  B.glowOf = (i, s = '') => B.glowName(['fire', 'lantern'].includes(i.kind) ? 'candle' : B.opt(i, bk(i)) || 'warm', B.isOn(i, s), B.dimOf(i, s));
  B.trayGlow = r => B.glowName(E[r.tbulb] ? r.tbulb : 'warm', !r.toff, (r.tdim ?? 100) / 100);

  /* every switchable light on this floor. o holds the setting, s starts its name */
  B.units = (p, g) => { const out = [], had = new Set(), add = u => out.push(u); for (const [id, i] of Object.entries(p.items)) { if (!G[i.kind]) continue; const f = B.roomOf(g, i); for (const s of B.lightParts(i)) add({ id: 'i' + s + ':' + id, item: id, room: f?.id || '', c: B.circuitOf(i, s), o: i, s, n: s ? 'Bulkhead light strip' : i.kind === 'bulk' ? 'Bulkhead pot lights' : i.kind === 'apslat' ? 'Slat wall light' : G[i.kind].n, bk: ['fire', 'lantern'].includes(i.kind) ? null : bk(i), can: !['fire'].includes(i.kind) }); if (f) for (const s of B.lightParts(i)) had.add(f.id); }
    for (const f of g.rooms) { if (B.trayLit(f.r)) { add({ id: 't:' + f.id, room: f.id, c: 'acc', o: f.r, s: 't', n: 'Tray ceiling glow', bk: 'tbulb', can: 1 }); had.add(f.id); } if (!B.ceilingDone(p, g, f)) add({ id: 'w:' + f.id, room: f.id, c: 'ceil', o: f.r, s: 'w', n: 'Temporary room light', bk: null, can: 1, temp: 1 }); }
    const N = {}; for (const u of out) { const k = u.room + u.n; (N[k] ||= []).push(u); } for (const l of Object.values(N)) if (l.length > 1) l.forEach((u, j) => u.n += ' ' + (j + 1)); return out; };
  B.unitOn = u => !u.o[u.s + 'off'];
  B.setUnit = (u, on) => { if (on) delete u.o[u.s + 'off']; else u.o[u.s + 'off'] = 1; };
  B.dimUnit = (u, v) => { v = Math.max(5, Math.min(150, Math.round(v))); if (v === 100) delete u.o[u.s + 'dim']; else u.o[u.s + 'dim'] = v; };
  B.unitDim = u => u.o[u.s + 'dim'] ?? 100;
  B.unitColour = u => u.bk && (u.s === 't' ? E[u.o.tbulb] ? u.o.tbulb : 'warm' : B.opt(u.o, u.bk) || 'warm');
  /* scopes: all, room:ID, circ:KIND, cat:ROOM:KIND, grp:ID, u:UNIT */
  B.scopeUnits = (p, U, s) => { const [k, a, b] = s.split(':'); return k === 'all' ? U : k === 'room' ? U.filter(u => u.room === a) : k === 'circ' ? U.filter(u => u.c === a) : k === 'cat' ? U.filter(u => u.room === a && u.c === b) : k === 'grp' ? U.filter(u => p.lgs?.find(q => q.id === a)?.u.includes(u.id)) : U.filter(u => u.id === s.slice(2)); };

  /* "Off" used to be one of the lamp colours */
  const old = B.migrate; B.migrate = p => { old(p); for (const s of [p, ...Object.values(p.store || {})]) for (const i of Object.values(s.items || {})) if (i.bulb === 'off') { delete i.bulb; i.off = 1; if (i.kind === 'bulk') i.soff = 1; } return p; };
}
