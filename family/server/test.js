// node family/server/test.js : checks who can read and change what, saving, and combining edits from two devices.
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { handle, fill, sheetStore, routineEvents, startRoutines, followPlan, gently } = require('./Code.js'), DEMO = require('../demo.js');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok  ', name); };
const st = DEMO.store(), owner = fill(st, DEMO.FAMILY), call = (k, op, more = {}) => JSON.parse(JSON.stringify(handle({ k, op, ...more }, st)));
const key = Object.fromEntries(['G', 'E', 'M'].map(id => [id, call(owner, 'invite', { id }).key])); key.T = owner;
const see = id => call(key[id], 'sync').docs, put = (id, doc, data, v) => call(key[id], 'sync', { put: [{ doc, data, v: v ?? st.docs[doc]?.v ?? 0 }] });

ok('no key, wrong key', () => { assert.equal(call('', 'sync').error, 'no-access'); assert.equal(call('x', 'sync').error, 'no-access'); });
ok('everyone reads shopping and rules, and gets the week and menu', () => { put('E', 'ticks/E', { '2027-01-01': { a: 1 } }); for (const id of 'TGEM') { const d = see(id); for (const k of ['days/mon', 'shop', 'info', 'cal']) assert(d[k], id + k); } });
ok('only the owner receives everyone\'s tasks and ticks; others get their own and shared ones', () => {
  const full = st.docs['days/mon'].data; assert.deepEqual(see('T')['days/mon'].data, full); assert(see('T')['ticks/E']);
  for (const id of 'GEM') { const d = see(id); for (const k of ['days/mon', 'start/mon']) { assert.deepEqual(d[k].data.cards, full.cards.filter(c => c.w.includes(id))); assert(d[k].data.cards.some(c => c.w.length > 1)); assert.deepEqual(d[k].data.menu, full.menu); } assert.equal(!!d['ticks/E'], id === 'E'); }
  assert.deepEqual(['T', 'G', 'E'].map(id => call(key[id], 'sync').me.all), [true, false, false]);
});
ok('a parent who sees only their own cannot remove or change anyone else\'s tasks', () => {
  const doc = 'days/sat', was = st.docs[doc].data.cards, hid = was.filter(c => !c.w.includes('G')), mine = see('G')[doc].data, now = () => st.docs[doc].data.cards, kept = () => assert.deepEqual(now().filter(c => hid.some(h => h.i === c.i)), hid);
  const own = mine.cards.find(c => c.w === 'G'), shared = mine.cards.find(c => c.w === 'TGEM');
  own.t = 'Moved'; mine.cards.push({ ...own, i: 'new1', t: 'Added' }); mine.menu.d = 'Soup'; put('G', doc, mine); kept(); assert.equal(now().length, was.length + 1); assert.equal(now().find(c => c.i === own.i).t, 'Moved'); assert.equal(st.docs[doc].data.menu.d, 'Soup');
  shared.w = 'EM'; put('G', doc, mine); kept(); assert.equal(now().find(c => c.i === shared.i).w, 'EM'); assert(!see('G')[doc].data.cards.some(c => c.i === shared.i));
  shared.t = 'Old copy'; put('G', doc, mine); assert.notEqual(now().find(c => c.i === shared.i).t, 'Old copy'); assert.equal(now().filter(c => c.i === shared.i).length, 1);
  put('G', doc, { cards: [], menu: {} }); kept(); assert(!now().some(c => c.w.includes('G')));
  put('G', doc, { cards: [{ ...hid[0], w: 'G', t: 'Hijack' }], menu: {} }); kept();
});
ok('the list of people and keys never leaves the store', () => { for (const id of 'TGEM') { const t = JSON.stringify(call(key[id], 'sync')); assert(!/devices|"h":"h/.test(t)); } });
ok('children receive no measurements and no clothes; parents receive the clothes', () => { for (const id of 'EM') assert(!Object.keys(see(id)).some(k => /^(growth|wardrobe)/.test(k))); for (const id of 'TG') assert.deepEqual(see(id).wardrobe.data, st.docs.wardrobe.data); });
ok('laundry: own and shared only, the owner sees all and is the only one to change it', () => {
  const was = st.docs.laundry.data; assert.deepEqual(see('T').laundry.data, was);
  for (const id of 'GEM') { const d = see(id).laundry.data; for (const l of ['wear', 'jobs', 'care']) { assert(d[l].length); assert.deepEqual(d[l], was[l].filter(x => x.w.includes(id))); } assert.deepEqual(put(id, 'laundry', was).refused, ['laundry']); }
  assert(put('T', 'laundry', was).saved.laundry); for (const d of [{}, { ...was, wear: [{ id: 'a' }] }, { ...was, jobs: 5 }]) assert.deepEqual(put('T', 'laundry', d).refused, ['laundry']);
});
ok('targets in Shopping: parents read and change them, children neither', () => {
  const was = st.docs.stock.data; for (const id of 'TG') { assert.deepEqual(see(id).stock.data, was); assert(put(id, 'stock', was).saved.stock); } for (const id of 'EM') { assert(!see(id).stock); assert.deepEqual(put(id, 'stock', was).refused, ['stock']); }
  for (const d of [{}, { ...was, items: [{ id: 'a', n: 'x', g: 'y' }] }, { ...was, cl: [] }, { ...was, dishes: 4 }]) assert.deepEqual(put('G', 'stock', d).refused, ['stock']);
});
ok('parents see children and self, not each other', () => { assert.deepEqual(Object.keys(see('T')).filter(k => k.startsWith('growth')).sort(), ['growth/E', 'growth/M', 'growth/T']); assert(!see('G')['growth/T']); });
ok('words are private', () => { put('E', 'words/E', { days: {}, tricky: {} }); assert(see('E')['words/E']); assert(!see('T')['words/E'] && !see('M')['words/E']); });
ok('children cannot change the plan, clothes, info or growth, or tick for others', () => { for (const doc of ['days/mon', 'start/mon', 'wardrobe', 'info', 'growth/E', 'ticks/M', 'words/M', 'people', 'cal', 'junk']) { const was = JSON.stringify(st.docs[doc]); assert.deepEqual(put('E', doc, st.docs[doc]?.data || { a: {} }).refused, [doc]); assert.equal(JSON.stringify(st.docs[doc]), was); } });
ok('a parent cannot write the other parent\'s growth or the people list', () => { for (const doc of ['growth/T', 'people', 'ticks/T']) assert.deepEqual(put('G', doc, { rows: [] }).refused, [doc]); });
ok('children add to the shopping list', () => { const s = st.docs.shop.data; s.items.push({ id: 'new', n: 'Pencils', g: 'School' }); assert(put('M', 'shop', s).saved.shop); });
ok('My day: parents read days marked open, their own aside; children read only their own', () => {
  for (const w of 'TGE') {
    const doc = 'diary/' + w, mine = { days: { '2027-02-01': 'Secret ' + w, '2027-02-02': 'Shared' }, open: { '2027-02-02': 1 } }; assert(put(w, doc, mine).saved[doc]); assert.deepEqual(see(w)[doc].data, mine);
    for (const id of 'TGEM') if (id !== w) { assert.deepEqual(see(id)[doc]?.data, 'TG'.includes(id) ? { days: { '2027-02-02': 'Shared' } } : undefined); assert(!JSON.stringify(call(key[id], 'sync')).includes('Secret ' + w)); assert.deepEqual(put(id, doc, mine).refused, [doc]); }
    delete mine.open; put(w, doc, mine); assert.deepEqual(see(w === 'T' ? 'G' : 'T')[doc].data, { days: {} });
  }
  assert.deepEqual(put('E', 'diary/E', { days: {}, open: 5 }).refused, ['diary/E']);
});
ok('children log what they learnt, only they and the parents read it, only parents tick practice', () => { const l = { items: [{ id: 'a', day: '2027-02-01', s: 'Maths', t: 'Fractions' }] }; assert(put('E', 'learnt/E', l).saved['learnt/E']); for (const id of 'TGEM') assert.equal(!!see(id)['learnt/E'], 'TGE'.includes(id)); for (const id of 'TGM') assert(put(id, 'learnt/E', l).refused.length); assert(put('T', 'learnt/T', l).refused.length); assert(put('G', 'practice/E', { a: 1 }).saved['practice/E']); for (const id of 'TGEM') assert.equal(!!see(id)['practice/E'], 'TGE'.includes(id)); for (const id of 'EM') assert(put(id, 'practice/E', { a: 1 }).refused.length); assert(put('T', 'practice/T', { a: 1 }).refused.length); });
ok('everyone reads the rules; only the owner receives the other notes or changes any', () => { const was = st.docs.info.data; assert(was.sections.length > 1); assert.deepEqual(see('T').info.data, was); for (const id of 'GEM') { assert.deepEqual(see(id).info.data.sections.map(x => x.id), ['rules']); assert.deepEqual(put(id, 'info', was).refused, ['info']); } assert(put('T', 'info', was).saved.info); });
ok('ideas: own to write, own to read, and the owner reads all; Later list: everyone', () => { const l = { items: [{ id: 'a', n: 'Tree house' }] }; assert(put('E', 'ideas/E', l).saved['ideas/E']); for (const id of 'TGEM') assert.equal(!!see(id)['ideas/E'], 'TE'.includes(id)); assert(put('M', 'ideas/E', l).refused.length && put('T', 'ideas/E', l).refused.length); for (const id of 'TGEM') assert(put(id, 'later', l).saved.later); });
ok('malformed saves refused', () => { for (const d of [null, [], { items: 5 }, { items: [{ id: 1, n: 'x' }] }, { items: [{ id: 'a' }] }]) for (const doc of ['shop', 'later', 'ideas/M']) assert.deepEqual(put('M', doc, d).refused, [doc]); for (const d of [{ days: { a: 1 } }, {}]) assert.deepEqual(put('M', 'diary/M', d).refused, ['diary/M']); assert.deepEqual(put('M', 'learnt/M', { items: [{ id: 'a', day: 'x', s: '', t: '' }] }).refused, ['learnt/M']); for (const d of [null]) assert.deepEqual(put('M', 'shop', d).refused, ['shop']); assert.deepEqual(put('T', 'days/mon', { cards: [{ i: 'x' }] }).refused, ['days/mon']); });
ok('an old version does not overwrite', () => { const v = st.docs.info.v; assert(put('T', 'info', { sections: [] }, v).saved.info); const r = put('T', 'info', { sections: [{ id: 'z' }] }, v); assert(!r.saved.info && r.docs.info.data.sections.length === 0); });
ok('only the owner manages devices', () => { for (const id of 'GEM') for (const op of ['access', 'invite', 'remove']) assert.equal(call(key[id], op, { id: 'E' }).error, 'not-allowed'); });
ok('removing a device ends its access; the owner cannot remove the one in use', () => {
  const a = call(owner, 'access').access, e = a.find(p => p.id === 'M').devices[0]; call(owner, 'remove', { id: 'M', device: e.id }); assert.equal(call(key.M, 'sync').error, 'no-access');
  assert.equal(call(owner, 'remove', { id: 'T', device: a.find(p => p.id === 'T').devices[0].id }).error, 'this-device');
});
ok('setting up twice changes nothing', () => assert.throws(() => fill(st, DEMO.FAMILY)));

// The sheet: a small stand-in for Google's, to check long documents survive being cut into cells.
ok('sheet saves and reads long text', () => {
  let grid = [], cols = 26; const pad = r => { while (r.length < cols) r.push(''); return r; };
  const sheet = { getLastRow: () => grid.length, getMaxColumns: () => cols, insertColumnsAfter: (_, k) => { cols += k; grid.forEach(pad); }, getDataRange: () => ({ getValues: () => grid.map(r => [...r]) }),
    getRange: (r, c, _h, w) => ({ clearContent: () => { for (let i = 0; i < w; i++) grid[r - 1][c - 1 + i] = ''; }, setValues: ([v]) => { grid[r - 1] ||= pad([]); v.forEach((x, i) => { assert(String(x).length <= 50000); grid[r - 1][c - 1 + i] = x; }); } }) };
  global.SpreadsheetApp = { getActive: () => ({ getSheetByName: () => sheet }) };
  const big = { a: '=1+1 "é" '.repeat(20000) }; let s = sheetStore(); s.put('a', big); s.put('b', { x: 1 }); s.put('a', { x: 2 }); s.put('b', big);
  s = sheetStore(); assert.deepEqual(s.get('a'), { v: 2, data: { x: 2 } }); assert.deepEqual(s.get('b'), { v: 2, data: big });
});

// Two devices, running the app's own store.js.
/* each person's routine in Google Calendar, against pretend calendars */
const week = cards => Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(d => [d, { cards }]));
ok('a routine becomes seven days of events: own and shared tasks, waiting tasks, turns by date', () => {
  const plan = week([{ w: 'TG', t: 'Walk', h: 8, a: 30, m: 45 }, { w: 'G', t: 'Hers', h: 9, a: 0, m: 10 }, { w: 'T', t: 'Later', from: '2027-02-01', h: 10, a: 0, m: 10 },
    { w: 'T', t: 'Turn', h: 19, a: 0, m: 15, swap: ['2027-01-28', 15] }, { w: 'T', t: 'Sheets', h: 17, a: null, m: 0, f: 2 }, { w: 'T', t: 'Late', h: 23, a: 50, m: 20 }]);
  const l = routineEvents(plan, 'T', '2027-01-28'), of = t => l.filter(x => x.t.startsWith(t));
  assert.equal(of('Walk').length, 7); assert.deepEqual(of('Walk')[0], { s: '2027-01-28T08:30:00', e: '2027-01-28T09:15:00', t: 'Walk' }); assert.equal(of('Hers').length, 0);
  assert.deepEqual(of('Later').map(x => x.s.slice(0, 10)), ['2027-02-01', '2027-02-02', '2027-02-03']);
  assert.deepEqual(of('Turn').slice(0, 3).map(x => x.s.slice(11, 16)), ['19:00', '19:15', '19:00']);
  assert.deepEqual(of('Sheets')[0], { s: '2027-01-28T17:00:00', e: '2027-01-28T17:05:00', t: 'Sheets (every 2nd week)' }); assert.equal(of('Late')[0].e, '2027-01-29T00:10:00');
  const one = routineEvents({ ...week([]), mon: { cards: [{ w: 'T', t: 'Bins', h: 7, a: 0, m: 5 }] } }, 'T', '2027-01-28'); assert.deepEqual(one.map(x => x.s.slice(0, 10)), ['2027-02-01']);
});
ok('a change Google refuses for going too fast is tried again, and any other fault is not', () => {
  let n = 0, w = []; gently(() => { if (n++ < 2) throw new Error('Rate Limit Exceeded'); }, t => w.push(t)); assert.equal(n, 3); assert.deepEqual(w, [2000, 4000, 250]);
  n = 0; assert.throws(() => gently(() => { n++; throw new Error('Not Found'); }, () => {})); assert.equal(n, 1); n = 0; assert.throws(() => gently(() => { n++; throw new Error('Rate Limit Exceeded'); }, () => {})); assert.equal(n, 6);
});
ok('the calendars follow the plan one way, only change when it does, and reach no device', () => {
  const s = DEMO.store(), k = fill(s, DEMO.FAMILY), cals = {}, locked = f => f(s); let n = 0, adds = 0, lists = 0, broken = '';
  const google = { make: name => { const id = 'c' + ++n; cals[id] = { name, ev: [] }; return id; }, open: id => ({ list: () => { lists++; if (id === broken) throw new Error('gone'); return cals[id].ev.slice(); }, add: x => { adds++; cals[id].ev.push({ ...x, id: 'e' + ++n }); }, remove: e => { cals[id].ev = cals[id].ev.filter(x => x.id !== e); } }) };
  const day = '2027-01-04', plan = () => Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map(d => [d, s.docs['days/' + d].data])), bare = id => cals[id].ev.map(({ id, ...x }) => x).sort((a, b) => (a.s + a.t).localeCompare(b.s + b.t));
  const err = console.error; console.error = () => {};
  try {
    assert.deepEqual(followPlan(locked, google, day), []); assert.equal(n, 0); // nothing until it is started
    startRoutines(locked, google, p => p.owner); startRoutines(locked, google, p => p.owner); assert.equal(Object.keys(cals).length, 1);
    const mine = Object.keys(cals)[0]; followPlan(locked, google, day); assert(bare(mine).length > 40); assert.deepEqual(bare(mine), routineEvents(plan(), 'T', day));
    const a = adds, l = lists; followPlan(locked, google, day); assert.equal(adds, a); assert.equal(lists, l);
    s.docs['days/tue'].data.cards.find(c => c.w === 'T').t = 'Renamed'; cals[mine].ev.push({ id: 'typed', s: day + 'T03:00:00', e: day + 'T04:00:00', t: 'Typed here' });
    followPlan(locked, google, day); assert.equal(adds, a + 1); assert.deepEqual(bare(mine), routineEvents(plan(), 'T', day));
    followPlan(locked, google, '2027-01-05'); assert(bare(mine).every(x => x.s >= '2027-01-05')); assert(bare(mine).some(x => x.s.startsWith('2027-01-11')));
    startRoutines(locked, google, () => true); assert.equal(Object.keys(cals).length, 4); broken = mine; assert.deepEqual(followPlan(locked, google, '2027-01-06'), ['T']);
    const kid = s.docs.routines.data.E.cal; assert.deepEqual(bare(kid), routineEvents(plan(), 'E', '2027-01-06')); broken = ''; assert.deepEqual(followPlan(locked, google, '2027-01-06'), []); assert.deepEqual(bare(mine), routineEvents(plan(), 'T', '2027-01-06'));
    const out = handle({ k, op: 'sync', put: [{ doc: 'routines', data: {}, v: 9 }] }, s); assert.equal(out.docs.routines, undefined); assert.deepEqual(out.refused, ['routines']); assert(!JSON.stringify(out).includes(kid + '"'));
    const was = s.docs['days/wed'], before = JSON.stringify(cals); delete s.docs['days/wed']; assert.throws(() => followPlan(locked, google, '2027-01-07')); assert.equal(JSON.stringify(cals), before); s.docs['days/wed'] = was;
  } finally { console.error = err; }
});

(async () => {
  const device = k => {
    const cx = { console, setTimeout, clearTimeout, setInterval() {}, document: { addEventListener() {}, hidden: false }, addEventListener() {}, localStorage: { setItem() {}, getItem: () => null, removeItem() {} } }; cx.window = cx;
    const F = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../store.js'), 'utf8') + ';Family', cx), net = { down: false, during: null, answer: null };
    F.demo(async r => { const out = JSON.parse(JSON.stringify(handle(JSON.parse(JSON.stringify(r)), st))); net.answer?.(out); net.during?.(); net.during = null; if (net.down) throw new Error('unreachable'); return out; }, k); return [F, net];
  };
  const J = x => JSON.parse(JSON.stringify(x)), both = async (...l) => { for (const F of l) await F.sync(); for (const F of l) await F.sync(); };
  const [T] = device(key.T), [G, gnet] = device(key.G), [E] = device(key.E), [T2] = device(handle({ k: key.T, op: 'invite', id: 'T' }, st).key); await both(T, T2, G, E);
  let gone; T.edit('days/tue', 0, d => { d.cards[0].t = 'Changed by Tom'; }); T2.edit('days/tue', 0, d => { const c = d.cards.filter(c => c.w === 'G'); c[0].t = 'Changed on the laptop'; d.menu.d = 'Soup'; d.cards = d.cards.filter(x => x !== c[1]); gone = c[1].i; });
  G.edit('days/tue', 0, d => { d.cards = []; d.menu = {}; }); // the app lets only the owner change the plan and the menu
  T.addShop({ n: 'Rice', g: 'Groceries' }); E.addShop({ n: 'Glue', g: 'School' }); await both(T, T2, G, E);
  ok('edits on two devices are combined', () => { const d = J(T.get('days/tue')); assert.deepEqual(J(G.get('days/tue')).cards.map(c => c.i).sort(), d.cards.filter(c => c.w.includes('G')).map(c => c.i).sort()); assert.equal(d.cards[0].t, 'Changed by Tom'); assert(d.cards.some(c => c.t === 'Changed on the laptop')); assert(d.cards.some(c => c.w === 'E')); assert.equal(d.menu.d, 'Soup'); assert(gone && !d.cards.some(c => c.i === gone)); const s = J(G.get('shop')).items.map(x => x.n); assert(s.includes('Rice') && s.includes('Glue')); });
  // The store saved it, but the answer never arrived.
  gnet.down = true; G.addShop({ n: 'Once', g: 'Home' }); await G.sync().catch(() => {}); gnet.down = false; await both(G, T);
  ok('a lost answer does not double or lose a change', () => assert.equal(J(T.get('shop')).items.filter(x => x.n === 'Once').length, 1));
  gnet.during = () => G.addShop({ n: 'Meanwhile', g: 'Home' }); G.addShop({ n: 'First', g: 'Home' }); await both(G, T);
  ok('a change made while saving is kept', () => { const s = J(T.get('shop')).items.map(x => x.n); assert(s.includes('First') && s.includes('Meanwhile')); });
  E.set('days/mon', { cards: [] });
  ok('a child\'s device does not even try to change the plan', () => assert(J(E.get('days/mon')).cards.length > 5));
  // A device that already holds the whole plan, from before the store sent only a person's own.
  const [O, onet] = device(call(owner, 'invite', { id: 'G' }).key), all = st.docs['days/wed'].data.cards;
  onet.answer = out => { out.store = 2; delete out.me.all; for (const n in st.docs) if (/^(days|start|ticks|ideas)/.test(n) && !out.saved[n]) out.docs[n] = J(st.docs[n]); };
  await O.sync(); const held = J(O.get('days/wed')).cards.length, tick = !!O.get('ticks/E') && !!O.get('ideas/E'); O.me.owner = true; O.edit('days/wed', 0, d => { d.menu.d = 'Kept'; }); O.me.owner = false; /* a change still waiting from an older app, which let any parent edit */ onet.answer = null; await O.sync();
  ok('a device that held everyone\'s plan drops it once the store is updated, and loses no change', () => {
    assert.equal(held, all.length); assert(tick); const c = J(O.get('days/wed')).cards; assert(c.length < held && c.every(x => x.w.includes('G'))); assert.equal(O.get('ticks/E'), undefined); assert.equal(O.get('ideas/E'), undefined);
    assert.equal(st.docs['days/wed'].data.cards.length, all.length); assert.equal(st.docs['days/wed'].data.menu.d, 'Kept');
  });
  const id = call(owner, 'access').access.find(p => p.id === 'E').devices[0].id; await T.call('remove', { id: 'E', device: id }); await E.sync().catch(() => {});
  ok('a removed device is emptied', () => { assert.equal(E.status, 'no-access'); assert.equal(E.get('shop'), undefined); });
  console.log(`${n} checks passed`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
