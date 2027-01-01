// The app's data on this device. It keeps a copy to work offline, sends changes, and combines edits made on two devices.
// The Week, Learn and Clothes pages use it through parent.Family.
const Family = (() => {
  const KEY = 'family.v1', LINK = 'family.link', copy = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
  let link = null, D = { me: null, people: [], docs: {} }, send = null, keep = true, timer = 0, running = null, status = 'ok';
  const watchers = new Set();
  const same = (a, b) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const k = Object.keys(a);
    return k.length === Object.keys(b).length && k.every(x => same(a[x], b[x]));
  };

  /* Combine: base is what both started from. A change made on one side is kept. If both changed the same thing, ours wins. */
  const idOf = x => x && typeof x === 'object' ? x.id ?? x.i ?? x.date : undefined;
  function merge(base, mine, theirs) {
    if (same(mine, base) || same(mine, theirs)) return theirs;
    if (same(theirs, base)) return mine;
    if (Array.isArray(mine) && Array.isArray(theirs)) {
      const b = Array.isArray(base) ? base : [], every = f => [...b, ...mine, ...theirs].every(f);
      if (every(x => idOf(x) !== undefined)) {
        const map = l => new Map(l.map(x => [idOf(x), x])), B = map(b), M = map(mine), T = map(theirs);
        return [...new Set([...T.keys(), ...M.keys()])].map(k => merge(B.get(k), M.get(k), T.get(k))).filter(x => x !== undefined);
      }
      if (every(x => typeof x !== 'object')) return [...theirs.filter(x => mine.includes(x) || !b.includes(x)), ...mine.filter(x => !theirs.includes(x) && !b.includes(x))];
      return mine;
    }
    if (mine === undefined) return theirs; // removed here, but changed on the other device: keep the change
    if (mine && theirs && typeof mine === 'object' && typeof theirs === 'object' && !Array.isArray(mine) && !Array.isArray(theirs)) {
      const out = {};
      for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) { const v = merge(base?.[k], mine[k], theirs[k]); if (v !== undefined) out[k] = v; }
      return out;
    }
    return mine;
  }

  const persist = () => { if (keep) try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { status = 'full'; } };
  const tell = names => watchers.forEach(f => { try { f(names); } catch (e) { console.error(e); } });
  const setStatus = s => { if (s !== status) { status = s; tell([]); } };
  const waiting = () => Object.values(D.docs).some(d => d.dirty);

  async function google(body) {
    let r;
    try {
      r = await fetch(`https://script.google.com/macros/s/${link.id}/exec`, { method: 'POST', body: JSON.stringify(body), credentials: 'omit', redirect: 'follow', signal: AbortSignal.timeout?.(40000) });
    } catch { throw new Error('unreachable'); }
    try { return await r.json(); } catch { throw new Error('wrong-answer'); }
  }
  async function call(op, more = {}) {
    const r = await (send || google)({ ...more, k: link.key, op });
    if (r.error) throw new Error(r.error);
    return r;
  }
  async function once() {
    const sent = Object.entries(D.docs).filter(([, d]) => d.dirty).map(([doc, d]) => ({ doc, v: d.v, data: copy(d.data) }));
    const have = Object.fromEntries(Object.entries(D.docs).map(([n, d]) => [n, d.v]));
    const r = await call('sync', { put: sent, have }), changed = [];
    // What this person may see has changed, or the store has new rules: fetch those pages again, and drop what is no longer theirs to see.
    if (D.me?.id === r.me.id && (D.me.all !== r.me.all || D.store !== (r.store || 1))) {
      const part = n => /^(days|start|ticks|learnt|practice|ideas|growth|diary)\/|^(info|wardrobe|laundry|stock)$/.test(n);
      Object.assign(r.docs, (await call('sync', { put: [], have: Object.fromEntries(Object.entries(have).filter(([n]) => !part(n))) })).docs);
      for (const n of Object.keys(D.docs)) if (part(n) && !r.docs[n] && !D.docs[n].dirty) { delete D.docs[n]; changed.push(n); }
    }
    D.me = r.me; D.people = r.people; D.store = r.store || 1;
    for (const w of sent) {
      const d = D.docs[w.doc], v = r.saved[w.doc];
      if (v) { d.v = v; d.dirty = !same(d.data, w.data); d.base = d.dirty ? w.data : undefined; }
      else if (r.refused.includes(w.doc)) { // not allowed: put back what the store has
        if (d.v) { d.data = d.base; d.dirty = false; d.base = undefined; } else delete D.docs[w.doc];
        changed.push(w.doc);
      }
    }
    for (const [n, got] of Object.entries(r.docs)) {
      const d = D.docs[n];
      if (d?.dirty) { d.data = merge(d.base, d.data, got.data); d.base = got.data; d.v = got.v; d.dirty = !same(d.data, got.data); if (!d.dirty) d.base = undefined; }
      else D.docs[n] = { v: got.v, data: got.data };
      changed.push(n);
    }
    persist();
    return changed;
  }
  // Only one conversation with the store at a time. Changes made meanwhile go straight after.
  function sync() {
    clearTimeout(timer);
    if (!link) return Promise.resolve();
    return running ||= (async () => {
      try {
        let all = [];
        for (let i = 0; i < 5; i++) { all = all.concat(await once()); if (!waiting()) break; }
        status = 'ok'; tell([...all, '*']);
      } catch (e) {
        if (e.message === 'no-access') { forget(); status = 'no-access'; tell(['*']); }
        else { setStatus(e.message === 'busy' ? 'busy' : e.message); clearTimeout(timer); timer = setTimeout(sync, 15000); }
        throw e;
      } finally { running = null; if (waiting() && status === 'ok') soon(); }
    })();
  }
  const quiet = () => sync().catch(() => {});
  const soon = () => { clearTimeout(timer); timer = setTimeout(quiet, 1200); };
  // An old tab whose link was replaced must not remove the new link that another tab has saved.
  function forget() {
    let other = false; try { const kept = JSON.parse(localStorage.getItem(LINK)); other = !!(kept && link && kept.key !== link.key); } catch { /* nothing kept */ }
    link = null; D = { me: null, people: [], docs: {} };
    if (keep && !other) for (const k of [KEY, LINK]) localStorage.removeItem(k);
  }

  const NEW = ['learnt', 'practice', 'diary', 'ideas', 'later']; // kept only by store version 2 and up
  const F = {
    get old() { return !!D.me && !(D.store >= 2); },
    get me() { return D.me; }, get people() { return D.people; }, get status() { return status; }, get waiting() { return waiting(); }, get link() { return link; },
    get all() { return !D.me || (D.me.all ?? !!D.me.owner); }, // sees everyone's routine, not only their own
    get ready() { return !!D.me; },
    get store() { return D.store || 1; },
    person: id => D.people.find(p => p.id === id),
    get: name => copy(D.docs[name]?.data),
    // The store checks this too. Here it only decides which buttons to show.
    can(name) {
      if (!D.me) return false;
      const [kind, id] = name.split('/');
      if (F.old && NEW.includes(kind)) return false;
      if (kind === 'shop' || kind === 'later') return true;
      if (kind === 'stock') return !D.me.kid && D.store >= 6; // an older store cannot keep them
      if (['days', 'start', 'info', 'laundry'].includes(kind)) return !!D.me.owner; // the plan, the menu, the rules and notes
      if (['ticks', 'words', 'diary', 'ideas'].includes(kind)) return id === D.me.id;
      return kind === 'learnt' ? id === D.me.id && D.me.kid : !D.me.kid;
    },
    set(name, data, from) {
      if (!F.can(name)) return;
      const d = D.docs[name] ||= { v: 0, data: undefined }, next = copy(data);
      if (same(d.data, next)) return;
      if (!d.dirty) { d.base = d.data; d.dirty = true; }
      d.data = next; persist(); soon();
      watchers.forEach(f => { if (f !== from) try { f([name]); } catch (e) { console.error(e); } });
    },
    edit(name, empty, change, from) { const d = F.get(name) || empty; change(d); F.set(name, d, from); },
    newId: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    // One hour's tasks in order, for Week, Today and the printed page. Tasks go by person, then tasks for several people.
    // Cards placed by hand (p) keep their place, and any other card joins its person's group. Tasks with an exact time (a)
    // then swap among themselves into time order, so a task without a time stays where it was put.
    order(cards) {
      const ids = D.people.map(p => p.id), rank = c => (c.w.length > 1 ? 10 : 0) + ids.indexOf(c.w[0]), out = cards.filter(c => c.p != null).sort((a, b) => a.p - b.p);
      for (const c of cards.filter(c => c.p == null).sort((a, b) => rank(a) - rank(b) || a.o - b.o)) {
        let k = out.length;
        if (out.some(x => x.p != null)) while (k && rank(out[k - 1]) > rank(c)) k--;
        out.splice(k, 0, c);
      }
      const timed = out.filter(c => c.a != null).sort((a, b) => a.a - b.a);
      return out.map(c => c.a != null ? timed.shift() : c);
    },
    // A task with a from date stays out of the day until then, such as school during the holidays. k: YYYY-MM-DD
    waits: (c, k) => !!c.from && k < c.from,
    // Taking turns by date: swap is [first day, minutes]. On the day after the first day, and every second day from then,
    // the task starts that many minutes later (or earlier, if negative). It has nothing to do with the day of the week.
    turn(c, k) {
      if (!c.swap || c.a == null || !(Math.round((Date.parse(k) - Date.parse(c.swap[0])) / 864e5) % 2)) return c;
      const m = c.h * 60 + c.a + c.swap[1];
      return { ...c, h: Math.floor(m / 60), a: m % 60 };
    },
    // One meal in words, main then side. k: b, l, s or d.
    dish: (menu, k) => [menu?.[k], menu?.[k + '2']].filter(Boolean).join(', '),
    addShop(item) { F.edit('shop', { items: [] }, s => s.items.push({ id: 's' + F.newId(), by: D.me.id, at: Date.now(), ...item })); },
    on(f) { watchers.add(f); }, off(f) { watchers.delete(f); },
    sync, call, forget, merge,
    connect(l) { // { id, key }: replaces whatever this device had
      if (keep) localStorage.setItem(LINK, JSON.stringify(l));
      if (link?.key !== l.key) { D = { me: null, people: [], docs: {} }; if (keep) localStorage.removeItem(KEY); }
      link = l; status = 'ok';
    },
    demo(f, key) { keep = false; send = f; F.connect({ id: 'demo', key }); },
    load() {
      try { link = JSON.parse(localStorage.getItem(LINK)); if (link) D = JSON.parse(localStorage.getItem(KEY)) || D; } catch { /* start again from the store */ }
    },
  };
  addEventListener('online', quiet);
  document.addEventListener('visibilitychange', () => { if (link) quiet(); });
  setInterval(() => { if (!document.hidden && link) quiet(); }, 60000);
  return F;
})();
window.Family = Family;
