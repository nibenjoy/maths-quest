// Family wardrobe: count what each person has, see what to buy, tick it off.
// On its own, everything is kept on this phone, and a code copies the list to another phone. The newest change to each item wins.
// Inside the family app, the family store keeps one list for everyone: parents change it, children look.
const HOST = (() => { try { return parent !== window && parent.Family?.ready ? parent.Family : null; } catch { return null; } })(), LOOK = !!HOST && !HOST.can('wardrobe');
// Never on the shared shopping list. The store uses the same words to hide these from others (family/server/Code.js).
const PRIVATE = /underwear|undies|underpants|briefs|boxer|singlet|\bbras?\b|\bcrops?\b|\.vests?\b|period/i;
const KEY = 'familyWardrobe.v1';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let S = null, saveFailed = false;
let view = { tab: 'count', who: null, by: 'shop' };
let undoState = null, toastTimer = 0;

function save() {
  if (HOST) { if (S) HOST.set('wardrobe', slim(S), changed); return; }
  try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch { saveFailed = true; }
}
const whole = v => Math.max(0, Math.min(99, Math.round(Number(v) || 0)));
const text = (v, n = 200) => String(v ?? '').slice(0, n);

// Accept only well-formed people and items, whatever the source.
function clean(d) {
  if (!d || !Array.isArray(d.people) || !Array.isArray(d.items)) throw new Error('not a wardrobe list');
  const okId = v => typeof v === 'string' && /^[\w.-]{1,60}$/.test(v);
  const people = d.people.filter(p => p && okId(p.id)).map(p => ({
    id: p.id, name: text(p.name, 30) || 'Person', kind: Object.hasOwn(KINDS, p.kind) ? p.kind : 'home',
    z: (Array.isArray(p.z) ? p.z : []).filter(Array.isArray).slice(0, 60).map(r => [text(r[0], 80), text(r[1], 80)]), t: Number(p.t) || 0,
  }));
  const items = d.items.filter(i => i && okId(i.id) && people.some(p => p.id === i.p)).map(i => ({
    id: i.id, p: i.p, n: text(i.n, 80), g: GROUPS.includes(i.g) ? i.g : 'Basics', need: whole(i.need), have: i.have == null ? null : whole(i.have),
    pic: text(i.pic, 60), w: WHEN[i.w] ? Number(i.w) : 0, shop: text(i.shop, 60), size: text(i.size, 60),
    price: Math.max(0, Number(i.price) || 0), note: text(i.note, 300), o: !!i.o, x: !!i.x, t: Number(i.t) || 0,
  }));
  if (!people.length) throw new Error('no people');
  return { people, items };
}
// The newest change wins. An untouched local entry (t = 0) always gives way.
function merge(a, b) {
  const join = (x, y) => {
    const m = new Map(x.map(e => [e.id, e]));
    for (const e of y) { const old = m.get(e.id); if (!old || !old.t || e.t > old.t) m.set(e.id, e); }
    return [...m.values()];
  };
  return { people: join(a.people, b.people), items: join(a.items, b.items) };
}
const slim = d => ({ people: d.people, items: d.items.map(i => Object.fromEntries(Object.entries(i).filter(([k, v]) => v !== '' && v !== false && v !== 0 && v !== null || k === 'need' || k === 'have' && v === 0))) });
const toCode = d => packCode(slim(d));

try { S = clean(HOST ? HOST.get('wardrobe') : JSON.parse(localStorage.getItem(KEY))); } catch { S = null; }
try { Object.assign(view, JSON.parse(localStorage.getItem(KEY + '.view'))); } catch { /* first visit */ }
if (HOST) { view.tab = 'count'; view.who = HOST.me.wear || null; }

const live = () => S.items.filter(i => !i.x);
const short = i => i.have == null ? 0 : Math.max(0, i.need - i.have);
const person = id => S.people.find(p => p.id === id);
// A family's own photo stays on this phone, apart from the list. Otherwise show our drawing.
const OWN = KEY + '.photo.';
const ownPhoto = id => { try { const v = localStorage.getItem(OWN + id); return /^data:image\/jpeg;base64,[\w+/=]+$/.test(v) ? v : ''; } catch { return ''; } };
const picture = (key, own, back) => {
  if (own) return `<img src="${own}" alt="">`;
  const src = drawing(key, back);
  return src ? `<img src="${src}" alt="">` : '<span>No picture</span>';
};
const art = i => picture(i.pic || SPARE[i.id.split('.')[1]], ownPhoto(i.id));
function change(id, patch, message) {
  undoState = S;
  S = { ...S, items: S.items.map(i => i.id === id ? { ...i, ...patch, t: Date.now() } : i) };
  save(); render();
  if (message) toast(message, true);
}
function toast(message, undo) {
  clearTimeout(toastTimer);
  $('toast').innerHTML = `<span>${esc(message)}</span>${undo ? '<button id="undo" data-do="undo">Undo</button>' : ''}`;
  $('toast').className = 'on';
  toastTimer = setTimeout(() => { $('toast').className = ''; }, 6000);
}

// The list changed on another device, or something went on the shopping list.
function changed(names) {
  if (!names.includes('wardrobe') && !names.includes('shop')) return;
  if (names.includes('wardrobe')) { try { S = clean(HOST.get('wardrobe')); } catch { return; } undoState = null; }
  if (!$('dlg').open && !document.activeElement?.matches('input,textarea,select')) render();
}
const listed = i => HOST.get('shop')?.items.some(x => x.from === i.id && !x.d);
const toShop = i => !HOST || !short(i) || i.o ? '' : HOST.can('stock') ? '<p class="soft">In Shopping, Buy now</p>' : PRIVATE.test(`${i.id} ${i.n}`) ? '' : `<button class="toshop" id="shop-${i.id}" data-do="toshop" data-v="${i.id}"${listed(i) ? ' disabled' : ''}>${listed(i) ? 'On the shopping list' : 'Add to the shopping list'}</button>`;

function render() {
  const focus = document.activeElement?.id;
  try { localStorage.setItem(KEY + '.view', JSON.stringify(view)); } catch { /* only a convenience */ }
  if (!S) return welcome();
  $('tabs').hidden = false;
  if (!person(view.who)) view.who = S.people[0].id;
  const todo = live().filter(i => short(i) && !i.o);
  $('tabs').innerHTML = [['count', 'Count'], ['buy', 'Buy'], ['sizes', 'Sizes'], ['guide', 'Guide'], ['share', 'Share']].filter(t => !LOOK || t[0] !== 'share').map(([k, n]) =>
    `<button id="tab-${k}" data-do="tab" data-v="${k}" ${view.tab === k ? 'aria-current="page"' : ''}>${n}${k === 'buy' && todo.length ? `<i>${todo.length}</i>` : ''}</button>`).join('');
  const perPerson = view.tab === 'count' || view.tab === 'sizes';
  $('who').hidden = !perPerson;
  $('who').innerHTML = S.people.filter(p => view.tab === 'count' || p.kind !== 'home' && (!LOOK || p.id === HOST.me.wear)).map(p => `<button id="who-${p.id}" data-do="who" data-v="${p.id}" aria-pressed="${p.id === view.who}">${esc(p.name)}</button>`).join('');
  const views = { count, buy, sizes, guide, share };
  views[Object.hasOwn(views, view.tab) ? view.tab : 'count']();
  if (saveFailed) $('main').insertAdjacentHTML('afterbegin', '<p class="card warn">This phone is not saving your changes. Turn off Private Browsing, or copy your code from Share before you close this.</p>');
  if (focus && $(focus) && !$('dlg').open) $(focus).focus({ preventScroll: true });
}
function head(title, sub, rail = []) {
  $('rail').hidden = !rail.length;
  $('title').textContent = title; $('sub').textContent = sub;
  $('rail').innerHTML = rail.slice(0, innerWidth > 600 ? 8 : 5).map(k => picture(k)).join('');
}
const codeBox = action => `<textarea id="code" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Starts with WR"></textarea><p id="err" class="warn" role="alert"></p><div class="row"><button id="paste" data-do="paste">Paste</button><span class="file">Choose code file<input id="codefile" type="file" accept=".txt,text/plain" aria-label="Choose code file"></span><button class="main" id="load" data-do="load">${action}</button></div>`;
function loadCode() {
  const say = m => { $('err').textContent = m; };
  let got;
  say('');
  try { got = clean(unpackCode($('code').value)); } catch (e) { say(e instanceof CodeError ? e.message : `The code opened, but the list in it could not be used (${e.message}).`); return; }
  try {
    undoState = null; S = S ? merge(S, got) : got; save(); view.tab = 'count'; render(); toTop(); toast('List loaded');
  } catch (e) { if ($('err')) say(`The code is fine, but the app hit a problem: ${e.message}. Please send a screenshot of this.`); }
}
function welcome() {
  if (LOOK) { head('Wardrobe', 'Nothing here yet.'); $('who').hidden = true; $('tabs').hidden = true; $('main').innerHTML = '<p class="card">Mum or Dad will set this up.</p>'; return; }
  head('Wardrobe', 'Count it, see what is missing, buy only that.', ['shirtstack', 'kurti', 'floraldress', 'navyprint', 'bluejeans', 'runners', 'cardigan', 'stripedress']);
  $('who').hidden = true; $('tabs').hidden = true;
  $('main').innerHTML = `<h2>Set up this phone</h2><div class="card"><label for="code">Paste your family code</label>${codeBox('Load my family')}</div>
  <div class="card"><p>No code? Start with a standard list for two adults and two children, then change the names and numbers.</p><button id="standard" data-do="standard">Use the standard list</button></div>
  <p class="soft">${HOST ? 'The list is kept in your family store.' : 'Your list stays on this phone. Nothing is sent to a website.'}</p>`;
}
function status(i) {
  if (i.have == null) return '<span class="state no">Not counted</span>';
  if (short(i)) return `<span class="state buy">${i.o ? 'Ordered' : 'Buy'} ${short(i)}</span>`;
  return `<span class="state ok">${i.have > i.need ? `${i.have - i.need} spare` : 'Enough'}</span>`;
}
function count() {
  const p = person(view.who), mine = live().filter(i => i.p === p.id), done = mine.filter(i => i.have != null).length;
  head(p.name, `${done} of ${mine.length} counted`, []);
  $('main').innerHTML = GROUPS.map(g => {
    const list = mine.filter(i => i.g === g);
    return list.length ? `<h2>${g}</h2>` + list.map(i => `<div class="card item"><button class="art" id="art-${i.id}" data-do="edit" data-v="${i.id}" aria-label="Details for ${esc(i.n)}">${art(i)}</button><div><b>${esc(i.n)}</b><small>Need ${i.need}${i.size ? `, size ${esc(i.size)}` : ''}</small>${status(i)}</div>
    ${LOOK ? `<div class="step"><output aria-label="Have">${i.have ?? '–'}</output></div>` : `<div class="step"><button id="less-${i.id}" data-do="less" data-v="${i.id}" aria-label="One fewer ${esc(i.n)}">−</button><output aria-label="Have">${i.have ?? '–'}</output><button id="more-${i.id}" data-do="more" data-v="${i.id}" aria-label="One more ${esc(i.n)}">+</button></div>`}${toShop(i)}</div>`).join('') : '';
  }).join('') + (LOOK ? `<p class="soft" style="margin-top:14px">${p.id === HOST.me.wear ? 'Only you and your parents see your sizes and underwear.' : 'Sizes and underwear are private, so they are not shown here.'}</p>` : `<div class="row"><button class="main" id="add" data-do="add">Add an item</button></div><p class="soft" style="margin-top:14px">Count only clothes that fit and are in good condition. If there are none, tap − once to record 0. Tap a picture to change the number needed, size or shop.</p>`);
}
function buy() {
  const need = live().filter(short), open = need.filter(i => !i.o), sent = need.filter(i => i.o);
  const n = open.reduce((a, i) => a + short(i), 0), cost = open.reduce((a, i) => a + short(i) * i.price, 0), left = live().filter(i => i.have == null).length;
  head('To buy', 'Only what is missing after counting.');
  const row = i => `<div class="card item"><button class="art" id="art-${i.id}" data-do="edit" data-v="${i.id}" aria-label="Details for ${esc(i.n)}">${art(i)}</button><div><b>${short(i)} × ${esc(i.n)}</b><small>${esc([view.by === 'who' ? i.shop : person(i.p).name, i.size && 'size ' + i.size, view.by === 'when' ? i.shop : WHEN[i.w]].filter(Boolean).join(', '))}${i.price ? `, about $${(short(i) * i.price).toFixed(2)}` : ''}</small></div>${LOOK ? '' : `<button class="tick" id="got-${i.id}" data-do="got" data-v="${i.id}" aria-label="Bought ${esc(i.n)}">Got</button>`}${toShop(i)}</div>`;
  const keyOf = { shop: i => i.shop || 'Any shop', who: i => person(i.p).name, when: i => WHEN[i.w] }[view.by] || (i => i.shop || 'Any shop');
  const keys = view.by === 'when' ? WHEN : view.by === 'who' ? S.people.map(p => p.name) : [...new Set(open.map(keyOf))].sort();
  $('main').innerHTML = `<p class="big">${n} ${n === 1 ? 'thing' : 'things'} to buy</p><p class="soft">${cost ? `About $${cost.toFixed(2)} for items with a price. ` : ''}${left ? `${left} item types are not counted yet, so they are not here.` : 'Everything is counted.'}</p>
  <div class="seg">${[['shop', 'By shop'], ['who', 'By person'], ['when', 'By time']].map(([k, t]) => `<button id="by-${k}" data-do="by" data-v="${k}" aria-pressed="${view.by === k}">${t}</button>`).join('')}</div>`
    + [...new Set(keys)].map(k => { const l = open.filter(i => keyOf(i) === k); return l.length ? `<h2>${esc(k)}</h2>${l.map(row).join('')}` : ''; }).join('')
    + (sent.length ? `<h2>Ordered, on its way</h2>${sent.map(row).join('')}` : '')
    + (need.length && !LOOK ? `<div class="row"><button id="copybuy" data-do="copybuy">Send this list as a message</button></div>` : '');
}
function sizes() {
  if (LOOK) view.who = HOST.me.wear;
  if (!person(view.who) || person(view.who).kind === 'home') view.who = S.people[0].id;
  const p = person(view.who);
  head(`${p.name}'s sizes`, 'Check these before you buy.');
  if (LOOK) { $('main').innerHTML = `<div class="card">${p.z.map(r => `<p><b>${esc(r[0])}:</b> ${esc(r[1] || 'not set')}</p>`).join('') || '<p class="soft">No sizes yet.</p>'}</div><p class="soft">Only you and your parents see your sizes.</p>`; return; }
  $('main').innerHTML = `<h2>Sizes and measurements</h2><div class="card">${p.z.map((r, k) => `<div class="size"><input id="z${k}-0" data-z="${k}" data-c="0" value="${esc(r[0])}" aria-label="What"><input id="z${k}-1" data-z="${k}" data-c="1" value="${esc(r[1])}" placeholder="Not set" aria-label="Size for ${esc(r[0])}"><button id="zx${k}" data-do="zdel" data-v="${k}" aria-label="Remove ${esc(r[0])}">×</button></div>`).join('') || '<p class="soft">No sizes yet.</p>'}<div class="row"><button id="zadd" data-do="zadd">Add a size</button></div></div>
  <h2>Name</h2><div class="card"><input id="pname" maxlength="30" value="${esc(p.name)}" aria-label="Name"></div>`;
  $('who').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const about = i => GUIDE.find(g => g[4].includes(i.id.split('.')[1]));
function guide() {
  head('What each type means', 'Drawings only. Your own clothes will look different.');
  $('main').innerHTML = GUIDE.map(([title, what, when, pics]) => `<section class="card type"><div class="pics">${pics.map(k => `<figure>${picture(k, '', DRAWINGS[pics[0]].back)}<figcaption>${esc(DRAWINGS[k].n)}</figcaption></figure>`).join('')}</div><h2>${title}</h2><p>${what}</p><p class="when">${when}</p></section>`).join('');
}
function share() {
  head('Share', HOST ? 'Bring in a list, or keep a backup.' : 'Keep two phones the same.');
  $('main').innerHTML = `<h2>Send my list</h2><div class="card"><p>Sends a code with everyone's counts, names and sizes. Send it only to family. It is also your backup. Your own photos stay on this phone and are not in the code.</p><div class="row"><button class="main" id="send" data-do="send">Send my code</button></div><textarea id="out" readonly hidden aria-label="Your code"></textarea></div>
  <h2>Add a code from another phone</h2><div class="card"><p>Your own counts are kept. Where both phones changed the same item, the newest change wins.</p>${codeBox('Combine the lists')}</div>
  <h2>Start a new count</h2><div class="card"><p>Clears every count and keeps the numbers needed, sizes and shops. Use it at each wardrobe clear-out.</p><button id="reset" data-do="reset">Clear all counts</button></div>`;
}

const toTop = () => { $('main').scrollTop = 0; };
let draft = null;
function edit(i, isNew) {
  draft = { ...i, isNew, own: null };
  $('dlg').innerHTML = `<form id="f"><h2>${isNew ? 'Add an item' : esc(i.n)}</h2><div class="mine"><div class="art" id="e-art">${art(i)}</div><div>${about(i) ? `<p><b>${esc(about(i)[1])}</b> ${esc(about(i)[2])}</p>` : '<p class="soft">Pick a drawing, or use your own photo.</p>'}<label class="file">Use my own photo<input id="e-file" type="file" accept="image/*"></label></div></div>
  <div class="picks" aria-label="Drawings">${Object.keys(DRAWINGS).map(k => `<button type="button" id="pic-${k}" data-do="pic" data-v="${k}" aria-label="${esc(DRAWINGS[k].n)}" aria-pressed="${i.pic.split('+').includes(k)}">${picture(k)}</button>`).join('')}</div>
  <label>Name<input id="e-n" required maxlength="80" value="${esc(i.n)}"></label>
  <div class="two"><label>Need<input id="e-need" type="number" inputmode="numeric" min="0" max="99" value="${i.need}"></label><label>Have<input id="e-have" type="number" inputmode="numeric" min="0" max="99" value="${i.have ?? ''}" placeholder="Not counted"></label>
  <label>Size<input id="e-size" maxlength="60" value="${esc(i.size)}"></label><label>Price each ($)<input id="e-price" type="number" inputmode="decimal" min="0" step="0.01" value="${i.price || ''}"></label>
  <label>Shop<input id="e-shop" maxlength="60" value="${esc(i.shop)}" list="shops"></label><label>Buy<select id="e-w">${WHEN.map((w, k) => `<option value="${k}" ${k === i.w ? 'selected' : ''}>${w}</option>`).join('')}</select></label>
  <label>Group<select id="e-g">${GROUPS.map(g => `<option ${g === i.g ? 'selected' : ''}>${g}</option>`).join('')}</select></label><label>Order<select id="e-o"><option value="">Not ordered</option><option value="1" ${i.o ? 'selected' : ''}>Ordered</option></select></label></div>
  <label>Note<input id="e-note" maxlength="300" value="${esc(i.note)}"></label>
  <datalist id="shops">${[...new Set(live().map(x => x.shop).filter(Boolean))].map(s => `<option value="${esc(s)}">`).join('')}</datalist>
  <div class="row"><button class="main" type="submit" id="e-save">Save</button><button type="button" id="e-cancel" data-do="close">Cancel</button>${isNew ? '' : '<button type="button" class="warn" id="e-del" data-do="del">Remove</button>'}</div></form>`;
  $('dlg').showModal();
  $('dlg').scrollTop = 0;
  $('dlg').querySelector('.picks [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function saveItem() {
  const { isNew, own, ...i } = draft, v = k => $('e-' + k).value.trim();
  const next = { ...i, n: v('n') || i.n || 'Item', need: whole(v('need')), have: v('have') === '' ? null : whole(v('have')), size: v('size'), price: Math.max(0, Number(v('price')) || 0), shop: v('shop'), w: Number(v('w')), g: v('g'), o: !!v('o'), note: v('note') };
  if (own !== null) {
    try { if (own) localStorage.setItem(OWN + i.id, own); else localStorage.removeItem(OWN + i.id); } catch { toast('No room left on this phone for that photo.'); return; }
  }
  $('dlg').close();
  if (isNew) { undoState = S; S = { ...S, items: [...S.items, { ...next, t: Date.now() }] }; save(); render(); toast(`Added ${next.n}`, true); } else change(next.id, next, `Saved ${next.n}`);
}
function setSizes(z) { S = { ...S, people: S.people.map(p => p.id === view.who ? { ...p, z, t: Date.now() } : p) }; save(); }
// Shrink the photo to a small square before keeping it.
async function readPhoto(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode();
    const c = document.createElement('canvas'), n = Math.min(img.naturalWidth, img.naturalHeight); c.width = c.height = 320;
    c.getContext('2d').drawImage(img, (img.naturalWidth - n) / 2, (img.naturalHeight - n) / 2, n, n, 0, 0, 320, 320);
    return c.toDataURL('image/jpeg', .75);
  } finally { URL.revokeObjectURL(url); }
}
async function shareText(t, box) {
  if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(t); toast('Copied. Paste it into a message.'); } catch {
    if (box) { box.hidden = false; box.value = t; box.select(); toast('Select the text and copy it.'); } else toast('This phone blocked copying.');
  }
}
let code = '';
const actions = {
  tab: v => { view.tab = v; render(); toTop(); if (v === 'share') toCode(S).then(c => { code = c; }); },
  who: v => { view.who = v; render(); toTop(); },
  by: v => { view.by = v; render(); },
  less: v => { const i = S.items.find(x => x.id === v); change(v, { have: Math.max(0, (i.have ?? 0) - 1) }); },
  more: v => { const i = S.items.find(x => x.id === v); change(v, { have: whole((i.have ?? 0) + 1) }); },
  got: v => { const i = S.items.find(x => x.id === v); change(v, { have: i.need, o: false }, `Bought ${short(i)} × ${i.n}`); },
  toshop: v => { const i = S.items.find(x => x.id === v), n = short(i), who = HOST.people.find(p => p.wear === i.p); if (!listed(i)) HOST.addShop({ n: `${n} × ${i.n}`, g: i.g === 'School' ? 'School' : i.p === 'home' ? 'Home' : 'Clothes and shoes', f: who?.id || '', from: i.id, d: 0 }); toast('Added to the shopping list'); },
  edit: v => LOOK || edit(S.items.find(x => x.id === v)),
  add: () => edit({ id: `${view.who}.x${Date.now().toString(36)}`, p: view.who, n: '', g: 'Casual', need: 1, have: null, pic: '', w: 0, shop: '', size: '', price: 0, note: '', o: false, x: false }, true),
  pic: v => { draft.pic = v; draft.own = ''; $('e-art').innerHTML = picture(v); $('dlg').querySelectorAll('[data-do=pic]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); },
  close: () => $('dlg').close(),
  del: () => { $('dlg').close(); change(draft.id, { x: true }, `Removed ${draft.n}`); },
  // Restored items are stamped again, so another phone also takes the undo as the newest change.
  undo: () => { if (!undoState) return; const now = Date.now(), cur = new Map(S.items.map(i => [i.id, i])), old = new Set(undoState.items.map(i => i.id));
    S = { ...S, items: [...undoState.items.map(i => cur.get(i.id) === i ? i : { ...i, t: now }), ...S.items.filter(i => !old.has(i.id)).map(i => ({ ...i, x: true, t: now }))] };
    undoState = null; save(); render(); toast('Undone'); },
  reset: () => { undoState = S; const t = Date.now(); S = { ...S, items: S.items.map(i => ({ ...i, have: null, o: false, t })) }; save(); render(); toast('All counts cleared', true); },
  zadd: () => { setSizes([...person(view.who).z, ['', '']]); render(); $(`z${person(view.who).z.length - 1}-0`).focus(); },
  zdel: v => { setSizes(person(view.who).z.filter((_, k) => k !== Number(v))); render(); },
  standard: () => { S = clean(standardList()); save(); render(); },
  load: loadCode,
  paste: async () => {
    try { $('code').value = await navigator.clipboard.readText(); } catch { $('err').textContent = 'This phone did not allow it. Touch and hold in the box, then tap Paste.'; return; }
    loadCode();
  },
  // Safari only opens the share sheet straight from a tap, so the code is made when the tab opens.
  send: async () => { shareText(code || await toCode(S), $('out')); },
  copybuy: () => { const l = live().filter(i => short(i) && !i.o); shareText('To buy\n' + S.people.map(p => { const m = l.filter(i => i.p === p.id); return m.length ? `\n${p.name}\n` + m.map(i => `- ${short(i)} x ${i.n}${i.size ? ` (size ${i.size})` : ''}${i.shop ? `, ${i.shop}` : ''}`).join('\n') + '\n' : ''; }).join('')); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) actions[b.dataset.do](b.dataset.v); });
document.addEventListener('submit', e => { e.preventDefault(); saveItem(); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'codefile' && t.files[0]) t.files[0].text().then(c => { $('code').value = c; loadCode(); }, () => { $('err').textContent = 'That file could not be opened.'; });
  if (t.id === 'e-file' && t.files[0]) readPhoto(t.files[0]).then(d => { draft.own = d; $('e-art').innerHTML = picture('', d); }, () => toast('That photo could not be opened.'));
  if (t.dataset.z) setSizes(person(view.who).z.map((r, k) => k === Number(t.dataset.z) ? r.map((x, c) => c === Number(t.dataset.c) ? t.value.trim() : x) : r));
  if (t.id === 'pname' && t.value.trim()) { S = { ...S, people: S.people.map(p => p.id === view.who ? { ...p, name: t.value.trim(), t: Date.now() } : p) }; save(); render(); }
});
// iPhone can leave the page pushed up after the keyboard closes.
document.addEventListener('focusout', () => scrollTo(0, 0));
if (HOST) { document.documentElement.classList.add('in-app'); HOST.on(changed); }
render();
if (S && view.tab === 'share') toCode(S).then(c => { code = c; });
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
