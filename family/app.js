// The family app. Each section has its own tab in the left panel. Week, Words and Clothes are their own pages, shown in frames.
{
const $ = s => document.querySelector(s), F = window.Family;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const D = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], dayOf = d => D[(d.getDay() + 6) % 7];
const hr = (h, a) => a == null ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}` : `${h % 12 || 12}:${pad(a)}`;
const nice = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => d.toLocaleDateString('en-AU', o);
// Name, then header colour and text colour. A section with a page of its own has its address and the colour behind it instead.
const TABS = {
  today: ['Today', '#ffd34d', '#1f2347'], week: ['Week', 'week/index.html?v=20', '#2b2f77'], meals: ['Meals', '#b8321f', '#fff'],
  learn: ['News', '../magpie/', '#ff8a66'], bible: ['Bible', '#2f5fa8', '#fff'], log: ['Learning log', '#9fdcc0', '#12352a'], journal: ['Journal', '#ffb199', '#1d1927'], ideas: ['Ideas', '#c9b6f2', '#231a45'], shopping: ['Shopping', '#f0a868', '#2b1a0c'], clothes: ['Clothes', '../wardrobe/', '#54204a'], laundry: ['Laundry', '#86d0f2', '#17264a'],
  health: ['Health', '#1b6a63', '#fff'], rules: ['Rules', '#3c7d3f', '#fff'], info: ['Info', '#8fd0ea', '#12253a'],
};
const OWNER = ['week', 'info'], PARENTS = ['meals', 'clothes', 'health'], mayOpen = t => !!TABS[t] && (!OWNER.includes(t) || !!F.me?.owner) && !(PARENTS.includes(t) && F.me?.kid), framed = t => TABS[t][1].includes('/');
const GROUPS = ['Groceries', 'Toiletries', 'Home', 'Clothes and shoes', 'School', 'Electronics', 'Appliances', 'Other'], MENU = { b: 'Breakfast', l: 'Lunch', s: 'Snacks', d: 'Dinner' }, OFTEN = { 2: 'every 2nd week', 4: 'monthly' };
const SUBJECTS = ['Maths', 'English', 'Science', 'History', 'Geography', 'Religion', 'PDHPE and sport', 'Technology', 'Music', 'Art', 'Drama', 'Language', 'Other'], IDEAS = ['To do', 'Make or build', 'Place to go', 'To learn'];

let V = { tab: 'today', who: null, on: null, term: null, sub: '', stock: { n: '', g: 'Groceries', need: '' }, form: { n: '', g: 'Groceries', f: '' }, learnt: { s: 'Maths', t: '' }, idea: { n: '', k: 'To do' }, rule: { n: '' }, day: null, bible: {}, access: null, link: null }, pending = false;
const parentMe = () => !F.me.kid, kids = () => F.people.filter(p => p.kid), color = id => `c${Math.max(0, F.people.findIndex(p => p.id === id)) % 4}`;
const tick = (on, act, label, off) => `<button class="tick" role="checkbox" aria-checked="${!!on}" aria-label="${esc(label)}" id="${esc(act.replace(/\W/g, '-'))}" data-do="${esc(act)}"${off ? ' disabled' : ''}></button>`;
const chips = (list, on) => `<div class="row chips">${list.map(p => `<button id="who-${p.id}" data-do="who:${p.id}" aria-pressed="${p.id === on}">${p.id === F.me.id ? 'Me' : esc(p.name)}</button>`).join('')}</div>`;
let toastT; const toast = t => { clearTimeout(toastT); $('#toast').textContent = t; $('#toast').className = 'on'; toastT = setTimeout(() => { $('#toast').className = ''; }, 5000); };

/* ---------- Today ---------- */
const sun = f => { const a = Math.PI * (1 - f), x = 190 + 150 * Math.cos(a), y = 106 - 72 * Math.sin(a); return `<svg viewBox="0 0 380 118" aria-hidden="true"><path d="M40 106A150 72 0 0 1 340 106" fill="none" stroke="#1f2347" stroke-width="3" stroke-dasharray="1 11" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="24" fill="#fff"/><circle cx="${x}" cy="${y}" r="17" fill="#e8502f"/></svg><svg class="hill" viewBox="0 0 380 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34V20Q60 0 130 16T270 14T380 18V34Z" fill="#23275a"/></svg>`; };
const when = e => { const n = Math.round((parse(e.d) - parse(key(new Date()))) / 864e5); return `${n <= 0 ? 'Today' : n === 1 ? 'Tomorrow' : nice(parse(e.d), n < 7 ? { weekday: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })}${e.t ? `, ${hr(+e.t.slice(0, 2), +e.t.slice(3))} ${+e.t.slice(0, 2) < 12 ? 'am' : 'pm'}` : ''}`; };
// One person's day, in the order the Week page shows. Work, school or sleep over several hours shows once.
function routine(cards, id) {
  return [...new Set(cards.map(c => c.h))].sort((a, b) => a - b).flatMap(h => F.order(cards.filter(c => c.h === h))).filter(c => c.w.includes(id))
    .filter((c, i, l) => !(c.k === 'rest' && l[i - 1]?.k === 'rest' && l[i - 1].t === c.t));
}
// The next seven days, so every day of the week is one tap away.
const strip = (now, on) => `<div class="days" role="group" aria-label="Day">${[...Array(7)].map((_, i) => { const d = add(now, i), k = key(d); return `<button id="on-${dayOf(d)}" data-do="on:${i ? k : ''}" aria-pressed="${k === on}" aria-label="${i ? esc(nice(d)) : 'Today'}">${i ? nice(d, { weekday: 'short' }) : 'Today'}<span>${d.getDate()}</span></button>`; }).join('')}</div>`;
function today() {
  const now = new Date(), k = key(now), on = V.on > k ? V.on : k, date = on === k ? now : parse(on), isToday = on === k, p = F.all && F.person(V.who) || F.me, me = p.id === F.me.id;
  const day = F.get('days/' + dayOf(date)) || { cards: [], menu: {} }, dinner = F.dish(day.menu, 'd');
  const list = routine(day.cards.filter(c => !F.waits(c, on)).map(c => F.turn(c, on)), p.id);
  const jobs = list.filter(c => c.k !== 'rest'), hours = [...new Set(list.map(c => c.h))], nowH = isToday ? hours.filter(h => h <= now.getHours()).pop() : null;
  const soon = (F.get('cal')?.events || []).filter(e => isToday ? e.d >= k && (e.d > k || !e.t || e.t >= `${pad(now.getHours())}:${pad(now.getMinutes())}`) : e.d === on);
  let last;
  const events = `<ul class="list">${soon.slice(0, 5).map(e => `<li><div><b>${esc(e.n)}</b><div class="soft">${esc(when(e))}</div></div></li>`).join('')}</ul>`;
  return { t: isToday ? me ? `Hi ${p.name}` : `${p.name}'s day` : me ? nice(date, { weekday: 'long' }) : `${p.name}'s ${nice(date, { weekday: 'long' })}`, s: isToday ? `${nice(now)}. ${jobs.length ? `${jobs.length} in the plan.` : 'Nothing planned.'}` : `${nice(date, { day: 'numeric', month: 'long' })}. ${jobs.length ? `${jobs.length} in the plan.` : 'Nothing planned.'}`, x: isToday ? sun(Math.min(1, Math.max(0, (now.getHours() + now.getMinutes() / 60 - 6) / 14.5))) : '', b:
    `${F.all ? chips(F.people, p.id) : ''}${strip(now, on)}${me && isToday ? shortcuts() : ''}<div class="cols"><section><h2>${me ? 'My routine' : 'Routine'}</h2>${me && p.kid ? '<p class="soft">Tick your jobs in Kit.</p>' : ''}
    <ul class="list">${list.map(c => { const at = c.a != null || c.h !== last ? hr(c.h, c.a) : ''; last = c.h; return `<li${c.h === nowH ? ' class="now"' : ''}><span class="at">${at}</span><div>${esc(c.t)}${c.f > 1 ? ` <span class="soft">(${OFTEN[c.f]})</span>` : ''}</div></li>`; }).join('') || '<li>Nothing in the plan for this day.</li>'}</ul></section>
    <section><h2>${isToday ? 'Tonight' : 'Dinner'}</h2><div class="duo"><div>${isToday ? '<span class="soft">Dinner</span>' : ''}<b>${esc(dinner) || 'Not chosen yet'}</b></div></div>
    ${isToday ? `<h2>Coming up</h2>${soon.length ? events : '<p class="soft">Nothing in the Family calendar for the next three weeks.</p>'}` : soon.length ? `<h2>In the calendar</h2>${events}` : ''}</section></div>` };
}

// Shortcuts at the top of your own day, so the daily words, journal and ideas are one tap away.
function shortcuts() {
  const id = F.me.id, w = F.get('words/' + id)?.days?.[key(new Date())] || {}, n = Math.min(3, w.heard?.length || 0), logged = (F.get('learnt/' + id)?.items || []).filter(x => x.day === key(new Date())).length, wrote = F.get('diary/' + id)?.days?.[key(new Date())], left = kids().flatMap(toPractise).length;
  const card = (tab, t, s) => `<button data-do="tab:${tab}"><b>${t}</b><span class="soft">${s}</span></button>`;
  return `<div class="short">${card('learn', 'News', n === 3 && w.quiz ? 'Words and quiz done' : n ? `${n} of 3 words` : 'And three new words')}${card('log', 'Learning log', !F.me.kid ? left ? `${left} to practise` : 'All practised' : logged ? `${logged} added today` : 'Add today\'s lessons')}${card('journal', 'Journal', wrote ? 'Written today' : 'Write about today')}${card('ideas', 'Ideas', 'Wishes and plans')}</div>`;
}

/* ---------- Learning log: what the children were taught. Journal: each person's own day. Parents see everyone's ---------- */
const learntBy = p => (F.get('learnt/' + p.id)?.items || []).map(x => ({ ...x, p, done: F.get('practice/' + p.id)?.[x.id] })).sort((a, b) => b.day.localeCompare(a.day) || b.id.localeCompare(a.id));
const toPractise = p => learntBy(p).filter(x => !x.done);
const byDay = (l, row) => [...new Set(l.map(x => x.day))].map(d => `<h3>${d === key(new Date()) ? 'Today' : esc(nice(parse(d)))}</h3><ul class="list">${l.filter(x => x.day === d).map(row).join('')}</ul>`).join('');
const oldStore = () => F.old ? `<p class="note">${F.me.owner ? 'This page needs the newer store script. Follow "Already set up?" in the setup guide.' : 'This page opens once the family store is updated.'}</p>` : '';
// Parents read each other's days and the children's, if the day was started with this line on the page. Older days stay with their writer.
const readers = () => F.me.kid ? 'Mum and Dad' : F.people.filter(p => !p.kid && p.id !== F.me.id).map(p => esc(p.name)).join(' and ');
const dayNote = (d, k) => d?.days?.[k] && !d.open?.[k] ? '<b>Nobody else sees this day in the app.</b> You wrote it before the others could read this page.' : `<b>${readers() || 'Only you'} can read this.</b> It saves as you write.`;
const whoChips = l => `<div class="row chips"><button id="who-" data-do="who:" aria-pressed="${!V.who}">Everyone</button>${l.map(p => `<button id="who-${p.id}" data-do="who:${p.id}" aria-pressed="${p.id === V.who}">${esc(p.name)}</button>`).join('')}</div>`;
function log() {
  const me = F.me, now = key(new Date()), f = V.learnt;
  const text = x => `<div><b>${esc(x.s)}</b>${!me.kid && kids().length > 1 ? ` <span class="tag ${color(x.p.id)}">${esc(x.p.name)}</span>` : ''}<div class="free">${esc(x.t)}</div>${me.kid && x.done ? '<div class="soft">Practised</div>' : ''}</div>`;
  if (me.kid) return { t: 'Learning log', s: 'What I was taught at school.', b: `${oldStore()}${F.can('learnt/' + me.id) ? `<form data-form="learnt"><div class="add"><select id="l-s" name="s" aria-label="Subject">${SUBJECTS.map(s => `<option${s === f.s ? ' selected' : ''}>${s}</option>`).join('')}</select><input id="l-d" name="day" type="date" aria-label="Day" required max="${now}" value="${f.day && f.day <= now ? f.day : now}"></div><textarea id="l-t" name="t" maxlength="1000" rows="3" required aria-label="What was taught" placeholder="What was taught? Write one thing at a time.">${esc(f.t)}</textarea><button class="go">Add</button></form>` : ''}
      ${byDay(learntBy(me), x => `<li>${text(x)}<button id="ld-${esc(x.id)}" data-do="dellearnt:${esc(x.id)}" aria-label="Delete ${esc(x.s)}">Delete</button></li>`) || '<p class="note">Nothing added yet.</p>'}` };
  const l = kids().filter(p => !V.who || p.id === V.who).flatMap(learntBy).sort((a, b) => b.day.localeCompare(a.day)), todo = l.filter(x => !x.done), done = l.filter(x => x.done), row = x => `<li>${tick(x.done, `practised:${x.p.id}.${x.id}`, `Practised ${x.s}: ${x.t}`)}${text(x)}</li>`;
  return { t: 'Learning log', s: 'What the children were taught at school.', b: `${oldStore()}${kids().length > 1 ? whoChips(kids()) : ''}<h2>To practise</h2>
      <p class="soft">Tick each one once they have practised it.</p>${byDay(todo, row) || '<p class="note">Nothing waiting.</p>'}${todo.length ? '<div class="row" style="margin-top:14px"><button data-do="sendpractice">Send this list</button></div>' : ''}${done.length ? `<details id="practised"><summary>Practised (${done.length})</summary>${byDay(done, row)}</details>` : ''}` };
}
function journal() {
  const me = F.me, now = key(new Date());
  let theirs = '';
  if (!me.kid) {
    const others = F.people.filter(p => p.id !== me.id), wrote = others.filter(p => !V.who || p.id === V.who).flatMap(p => Object.entries(F.get('diary/' + p.id)?.days || {}).map(([day, t]) => ({ day, t, p }))).sort((a, b) => b.day.localeCompare(a.day)), week = key(add(new Date(), -7)), entry = x => `<li><div><span class="tag ${color(x.p.id)}">${esc(x.p.name)}</span><div class="free" style="margin-top:6px">${esc(x.t)}</div></div></li>`, old = wrote.filter(x => x.day < week).slice(0, 90);
    theirs = `<section><h2>Their day</h2>${whoChips(others)}
      ${byDay(wrote.filter(x => x.day >= week), entry) || '<p class="note">Nothing written this week.</p>'}${old.length ? `<details id="older"><summary>Older (${old.length})</summary>${byDay(old, entry)}</details>` : ''}</section>`;
  }
  const mine = F.get('diary/' + me.id), days = mine?.days || {}, d = V.day && V.day <= now ? V.day : now, past = Object.keys(days).filter(k => k !== d).sort().reverse();
  return { t: 'Journal', s: me.kid ? 'How my day was.' : 'How my day was, and theirs.', b: `${oldStore()}<div class="${theirs ? 'cols even' : ''}">
    <section id="myday"><h2>My day</h2>${F.can('diary/' + me.id) ? `<label for="day-t">${d === now ? 'Today' : esc(nice(parse(d)))}</label><p class="soft" id="day-who" style="margin:4px 0 8px">${dayNote(mine, d)}</p><textarea id="day-t" aria-describedby="day-who" data-date="${d}" maxlength="5000" rows="7" placeholder="What happened? How did it feel?">${esc(days[d])}</textarea>${d === now ? '' : '<div class="row" style="margin-top:8px"><button data-do="day:">Back to today</button></div>'}` : ''}
    ${past.length ? `<details id="earlier"><summary>Earlier days (${past.length})</summary><ul class="list">${past.slice(0, 60).map(k => `<li><div><b>${esc(nice(parse(k)))}</b><div class="soft">${esc(days[k].slice(0, 80))}${days[k].length > 80 ? '...' : ''}</div></div><button id="dy-${k}" data-do="day:${k}" aria-label="Open ${esc(nice(parse(k)))}">Open</button></li>`).join('')}</ul></details>` : ''}</section>
    ${theirs}</div>` };
}

/* ---------- Ideas: your own. The owner sees everyone's ---------- */
function ideas() {
  const f = V.idea, all = F.me.owner, l = F.people.filter(p => all ? !V.who || p.id === V.who : p.id === F.me.id).flatMap(p => (F.get('ideas/' + p.id)?.items || []).map(x => ({ ...x, p }))).sort((a, b) => !!a.d - !!b.d || b.at - a.at);
  return { t: 'Ideas', s: `Things ${all ? 'we' : 'I'} wish to do, make, learn or see.`, b: `${oldStore()}${F.can('ideas/' + F.me.id) ? `<form data-form="idea" class="add"><div class="wide"><input id="i-n" name="n" maxlength="200" autocomplete="off" placeholder="I would like to..." aria-label="My idea" value="${esc(f.n)}"><button class="go">Add</button></div><select id="i-k" name="k" aria-label="Kind of idea">${IDEAS.map(k => `<option${k === f.k ? ' selected' : ''}>${k}</option>`).join('')}</select></form>` : ''}
    ${all ? `<div class="row chips" style="margin-top:14px"><button id="who-" data-do="who:" aria-pressed="${!V.who}">Everyone</button>${F.people.map(p => `<button id="who-${p.id}" data-do="who:${p.id}" aria-pressed="${p.id === V.who}">${p.id === F.me.id ? 'Me' : esc(p.name)}</button>`).join('')}</div>` : ''}
    ${l.length ? `<ul class="list">${l.map(x => { const own = x.p.id === F.me.id; return `<li>${own ? tick(x.d, 'idea:' + x.id, `Done: ${x.n}`) : ''}<div><span class="${x.d ? 'done' : ''}">${esc(x.n)}</span><div class="soft">${esc(x.k)}${x.d ? ', done' : ''}</div></div>${all ? `<span class="tag ${color(x.p.id)}">${esc(x.p.name)}</span>` : ''}${own ? `<button id="xi-${esc(x.id)}" data-do="delidea:${esc(x.id)}" aria-label="Delete ${esc(x.n)}">Delete</button>` : ''}</li>`; }).join('')}</ul>` : '<p class="note">No ideas here yet. Add the first one.</p>'}` };
}

/* ---------- Shopping: what to buy now, and what we keep at home with a target for each thing ---------- */
// Everyone has the one list (shop). Parents also keep targets: how many we want, how many we have, and how often it is checked.
// What is short then joins Buy now on the parents' devices by itself. Things live in "stock", clothes in "wardrobe" (the Clothes
// pages), and what the meals need comes from the menu. In stock: items, dishes (what each needs), cl (how often a piece of
// clothing is checked) and reviewed (when the targets were last looked at).
const OFTENS = { w: ['Weekly', 7], f: ['Fortnightly', 14], m: ['Monthly', 30], q: ['Quarterly', 91], h: ['Half-yearly', 182], y: ['Yearly', 365] };
const kinds = (id, on) => `<select id="${id}" name="g" aria-label="Kind">${GROUPS.map(g => `<option${g === on ? ' selected' : ''}>${g}</option>`).join('')}</select>`;
const groupOf = x => GROUPS.includes(x.g) ? x.g : 'Other', lower = t => t.trim().toLowerCase(), EMPTY = () => ({ items: [], dishes: [], cl: {} });
const things = t => (t || '').split(/[,\n]/).map(oneLine).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)), past = (k, n) => !k || key(add(parse(k), n)) <= key(new Date());
function weekDishes() {
  const out = new Map();
  for (const d of D) for (const k in MENU) for (const x of ['', '2']) { const n = oneLine(F.get('days/' + d)?.menu?.[k + x] || ''); if (n) { const o = out.get(lower(n)) || { n, when: [] }; o.when.push(`${dayName(d).slice(0, 3)} ${MENU[k].toLowerCase()}`); out.set(lower(n), o); } }
  return [...out.values()];
}
// Everything with a target. buy: how many are missing. due: time to check it again. b: how many we had before it was ticked as bought.
function stock() {
  if (!F.can('stock')) return [];
  const doc = { ...EMPTY(), ...F.get('stock') }, clothes = F.get('wardrobe'), need = new Map(), out = [];
  for (const d of weekDishes()) for (const n of things(doc.dishes.find(x => x.id === lower(d.n))?.g)) { const o = need.get(lower(n)) || { n, why: [] }; o.why.push(d.n); need.set(lower(n), o); }
  for (const x of doc.items) { const m = need.get(lower(x.n)); if (m) need.delete(lower(x.n)); if (m || !x.m) out.push({ ...x, why: m?.why }); }
  for (const [k, m] of need) out.push({ id: 'm.' + k, n: m.n, g: 'Groceries', f: 'w', need: 1, why: m.why, m: 1 });
  for (const x of clothes?.items || []) if (!x.x) { const c = doc.cl[x.id] || {}; out.push({ id: x.id, n: x.n, g: x.g === 'School' ? 'School' : x.p === 'home' ? 'Home' : 'Clothes and shoes', f: c.f || 'h', need: x.need, have: x.have, at: [c.at, x.have != null && x.t > 1e12 ? key(new Date(x.t)) : ''].filter(Boolean).sort().pop(), b: c.b, o: x.o, note: [x.size && `size ${x.size}`, x.shop].filter(Boolean).join(', '), p: x.p, who: F.people.find(p => p.wear === x.p)?.id, wear: 1 }); }
  return out.map(x => ({ ...x, f: OFTENS[x.f] ? x.f : 'm', due: past(x.at, OFTENS[x.f]?.[1] || 30), buy: x.b == null && x.have != null && !x.o ? Math.max(0, x.need - x.have) : 0 }));
}
// Change one thing. have goes to the clothes list for clothes, and the rest beside it.
function keep(rows, patch) {
  const at = key(new Date()), set = (o, p) => { for (const k in p) if (p[k] == null) delete o[k]; else o[k] = p[k]; };
  const wear = rows.filter(x => x.wear), all = rows.map(x => [x, { at, ...patch(x) }]);
  if (wear.length) F.edit('wardrobe', { people: [], items: [] }, d => { for (const [x, p] of all) { const i = d.items.find(i => i.id === x.id); if (i && x.wear) { for (const k of ['have', 'need']) if (p[k] != null) i[k] = p[k]; i.t = Date.now(); } } }, changed);
  F.edit('stock', EMPTY(), d => { d.cl ||= {}; for (const [x, p] of all) { if (x.wear) { const { have, need, ...rest } = p; set(d.cl[x.id] ||= {}, rest); continue; } let i = d.items.find(i => i.id === x.id); if (!i) d.items.push(i = { id: x.id, n: x.n, g: x.g, f: x.f, need: x.need, m: 1 }); set(i, p); } }, changed);
}
const rowOf = id => stock().find(x => x.id === id);
const times = x => `${x.buy > 1 || x.need > 1 ? `${x.b != null ? x.need - x.b : x.buy} × ` : ''}${x.n}`;
const shopTabs = rows => !F.can('stock') ? '' : `<div class="row chips tabs"><button id="sub-" data-do="sub:" aria-pressed="${!V.sub}">Buy now</button>${Object.entries(OFTENS).map(([k, [t]]) => { const n = rows.filter(x => x.f === k && x.due).length; return `<button id="sub-${k}" data-do="sub:${k}" aria-pressed="${V.sub === k}" aria-label="${t}${n ? `, ${n} to check` : ''}">${t}${n ? ` <i>${n}</i>` : ''}</button>`; }).join('')}</div>`;
function shopping() {
  const rows = stock(); if (V.sub && F.can('stock')) return stockPage(V.sub, rows);
  const list = F.get('shop')?.items || [], f = V.form, names = list.filter(x => !x.d).map(x => lower(x.n)), more = rows.filter(x => (x.buy || x.b != null) && !names.includes(lower(x.n)));
  const all = [...list.map(x => ({ act: 'shop:' + x.id, n: x.n, g: groupOf(x), who: x.f, d: x.d, at: x.at })), ...more.map(x => ({ act: 'bought:' + x.id, n: times(x), g: groupOf(x), who: x.who, d: x.b != null, at: 0, why: x.why?.join(', ') }))], left = all.filter(x => !x.d).length;
  const row = x => `<li>${tick(x.d, x.act, x.n)}<div><span class="${x.d ? 'done' : ''}">${esc(x.n)}</span>${x.why ? `<div class="soft">For ${esc(x.why)}</div>` : ''}</div>${F.person(x.who) ? `<span class="tag ${color(x.who)}">${esc(F.person(x.who).name)}</span>` : ''}</li>`;
  const due = Object.entries(OFTENS).map(([k, [t]]) => [k, t, rows.filter(x => x.f === k && x.due).length]).filter(x => x[2]), review = F.can('stock') && rows.some(x => !x.m) && past(F.get('stock')?.reviewed, 365);
  return { t: 'Shopping', s: `${left || 'Nothing'}${left ? left === 1 ? ' thing' : ' things' : ''} to buy.`, b: `${shopTabs(rows)}${F.me.owner && !F.can('stock') ? `<p class="note" style="margin:0 0 14px">${esc(later(''))}</p>` : ''}
    ${due.length || review ? `<div class="note duelist"><b>Time to check</b> ${due.map(([k, t, n]) => `<button data-do="sub:${k}">${t}: ${n}</button>`).join('')}${review ? '<button data-do="sub:y">Yearly target review</button>' : ''}</div>` : ''}
    <form data-form="shop" class="add"><div class="wide"><input id="f-n" name="n" maxlength="80" autocomplete="off" placeholder="Add something" aria-label="Add to the shopping list" value="${esc(f.n)}"><button class="go">Add</button></div>
    ${kinds('f-g', f.g)}<select id="f-f" name="f" aria-label="Who it is for"><option value="">For everyone</option>${F.people.map(p => `<option value="${p.id}"${p.id === f.f ? ' selected' : ''}>For ${esc(p.name)}</option>`).join('')}</select></form>
    ${GROUPS.map(g => { const l = all.filter(x => x.g === g).sort((a, b) => !!a.d - !!b.d || b.at - a.at); return l.length ? `<h3>${g}</h3><ul class="list">${l.map(row).join('')}</ul>` : ''; }).join('') || '<p class="note">The list is empty.</p>'}
    <div class="row" style="margin-top:14px">${all.some(x => x.d) ? '<button data-do="clear">Clear what is bought</button>' : ''}${left ? '<button data-do="sendlist">Send the list</button>' : ''}</div>`, all };
}
// One of Weekly to Yearly: count what we have against the target.
function stockPage(f, rows) {
  const [title] = OFTENS[f], l = rows.filter(x => x.f === f), plain = l.filter(x => !x.wear), due = l.filter(x => x.due).length, rest = plain.filter(x => x.due).length, buy = l.filter(x => x.buy).length, doc = { ...EMPTY(), ...F.get('stock') }, v = V.stock;
  const row = x => `<li class="st${x.due ? ' due' : ''}"><div><button class="name" id="st-${esc(x.id)}" data-do="target:${esc(x.id)}">${esc(x.n)}</button><div class="soft">${esc([x.o ? 'Ordered' : x.buy ? `Buy ${x.buy}` : x.b != null ? 'Bought' : x.have == null ? 'Not counted' : x.due ? 'Time to check' : 'Enough', x.why && `for ${x.why.join(', ')}`, x.note].filter(Boolean).join(', '))}</div></div><span class="step"><button id="ls-${esc(x.id)}" data-do="less:${esc(x.id)}" aria-label="One less ${esc(x.n)}">−</button><span aria-live="polite"><b>${x.have ?? '?'}</b> of ${x.need}</span><button id="mo-${esc(x.id)}" data-do="more:${esc(x.id)}" aria-label="One more ${esc(x.n)}">+</button></span></li>`;
  const dishes = weekDishes(), wear = (F.get('wardrobe')?.people || []).map(p => [p, l.filter(x => x.wear && x.p === p.id)]).filter(x => x[1].length);
  const orders = f === 'w' ? D.flatMap(d => (F.get('days/' + d)?.cards || []).filter(c => /grocer/i.test(c.t) && !F.waits(c, key(new Date()))).map(c => `${dayName(d)} ${hr(c.h, c.a)}${c.a == null ? '' : c.h < 12 ? ' am' : ' pm'}`)) : [];
  const meals = f !== 'w' ? '' : dishes.length ? `<details id="dishes" class="dishes"><summary>What this week's meals need (${dishes.length} dishes)</summary><p class="soft">Write what to buy for each, with commas. It joins this page, and is kept for next time.</p>${dishes.map((x, i) => `<label for="di-${i}">${esc(x.n)} <span class="soft">${esc(x.when.join(', '))}</span></label><textarea id="di-${i}" data-dish="${esc(x.n)}" rows="1" maxlength="600" placeholder="Rice, onions, tomatoes">${esc(doc.dishes.find(y => y.id === lower(x.n))?.g || '')}</textarea>`).join('')}</details>`
    : `<p class="note">The Meals page is empty, so no groceries come from it yet.${F.me.owner ? ' <button data-do="tab:meals" style="margin-left:6px">Fill in Meals</button>' : ''}</p>`;
  return { t: 'Shopping', s: `${title}: ${l.length} ${l.length === 1 ? 'thing' : 'things'}${due ? `, ${due} to check` : ''}${buy ? `, ${buy} to buy` : ''}.${orders.length ? ` Grocery order: ${orders.join(' and ')}.` : ''}`, b: `${shopTabs(rows)}
    ${f === 'y' ? `<p class="note" style="margin:0 0 14px">${doc.reviewed ? `Targets last reviewed ${esc(nice(parse(doc.reviewed), { day: 'numeric', month: 'long', year: 'numeric' }))}. Next review a year later.` : 'The targets have not been reviewed yet.'} <button data-do="reviewed" style="margin-left:6px">Reviewed today</button></p>` : ''}
    ${meals}${l.length ? '<p class="soft" style="margin-top:12px">Set how many we have. What is short goes to Buy now. Tap a name to change its target.</p>' : ''}
    ${GROUPS.map(g => { const m = plain.filter(x => groupOf(x) === g); return m.length ? `<h3>${g}</h3><ul class="list">${m.map(row).join('')}</ul>` : ''; }).join('')}
    ${rest ? `<div class="row" style="margin-top:12px"><button class="go" data-do="enough:${f}">${rest === plain.length ? 'We have enough of everything' : `The other ${rest} are enough`}</button></div>` : ''}
    ${wear.length ? `<h2>Clothes</h2>${wear.map(([p, m]) => { const n = m.filter(x => x.due).length; return `<details id="wear-${esc(p.id)}"><summary>${esc(p.name)}: ${m.length} ${m.length === 1 ? 'thing' : 'things'}${n ? `, ${n} to count` : ''}</summary><ul class="list">${m.map(row).join('')}</ul></details>`; }).join('')}<div class="row" style="margin-top:8px"><button data-do="tab:clothes">Open Clothes, with pictures and sizes</button></div>` : ''}
    ${doc.items.some(x => !x.m) ? '' : '<p class="note">New here? Start from a suggested list of about 40 everyday things, then change the targets or delete what you do not need. <button data-do="starter" style="margin-top:8px">Add the suggested list</button></p>'}
    <h2>Add to ${title.toLowerCase()}</h2><form data-form="stock" class="add"><div class="wide"><input id="sk-n" name="n" maxlength="60" autocomplete="off" required placeholder="What we keep at home" aria-label="Name" value="${esc(v.n)}"><button class="go">Add</button></div><select id="sk-g" name="g" aria-label="Kind">${GROUPS.map(g => `<option${g === v.g ? ' selected' : ''}>${g}</option>`).join('')}</select><input id="sk-t" name="need" type="number" inputmode="numeric" min="1" max="99" required aria-label="Target" placeholder="Target" value="${esc(v.need)}"></form>` };
}
function targetForm(id) {
  const x = rowOf(id); if (!x) return;
  dialog(`<form data-form="target" data-id="${esc(id)}"><h2>${esc(x.n)}</h2>${x.wear ? '' : `<label>Name<input name="n" required maxlength="60" value="${esc(x.n)}"></label><label>Kind${kinds('tg-g', x.g)}</label>`}<label>Target: how many we want<input name="need" type="number" inputmode="numeric" min="0" max="99" required value="${x.need}"></label><label>How often to check<select name="f">${Object.entries(OFTENS).map(([k, [t]]) => `<option value="${k}"${k === x.f ? ' selected' : ''}>${t}</option>`).join('')}</select></label><div class="row"><button class="go">Save</button><button type="button" data-do="close">Cancel</button>${x.wear || x.m ? '' : `<button type="button" class="bad" data-do="delstock:${esc(id)}">Delete</button>`}</div></form>`);
}
// Name, kind and target. A starting point only: the family changes it.
const STARTER = {
  w: 'Milk, 2 litres:Groceries:2;Bread:Groceries:2;Eggs, dozen:Groceries:1;Yoghurt:Groceries:1;Fruit for the week:Groceries:1;Vegetables for the week:Groceries:1;Lunchbox snacks:Groceries:1',
  f: 'Rice, bag:Groceries:1;Cooking oil:Groceries:1;Flour:Groceries:1;Breakfast cereal:Groceries:2;Tea and coffee:Groceries:1;Onions and potatoes:Groceries:1',
  m: 'Toilet paper, pack:Toiletries:1;Tissues, box:Toiletries:2;Toothpaste:Toiletries:2;Hand soap:Toiletries:2;Shampoo:Toiletries:1;Body wash:Toiletries:1;Dishwasher tablets, pack:Home:1;Laundry detergent:Home:1;Paper towel, pack:Home:1;Bin bags, roll:Home:1;Cleaning spray:Home:1',
  q: 'Toothbrushes:Toiletries:4;Sunscreen:Toiletries:1;Deodorant:Toiletries:2;Sponges and cloths:Home:4;AA batteries:Electronics:8;Exercise books and pens:School:4',
  h: 'Light bulbs:Home:2;First aid supplies:Home:1;Tea towels:Home:4;Phone chargers and cables:Electronics:2',
  y: 'Smoke alarm batteries:Home:2;Pillows:Home:4;Kettle:Appliances:1;Toaster:Appliances:1;Iron:Appliances:1;Vacuum cleaner:Appliances:1;Headphones:Electronics:2',
};
// Until version 13 Shopping also had a Later list. The owner's device moves whatever a phone put there to the shopping list.
function moveLater() {
  const old = F.me?.owner && F.get('later')?.items || [];
  if (!old.length) return;
  F.edit('shop', { items: [] }, s => { for (const { price, ...x } of old) if (!s.items.some(y => y.id === x.id)) s.items.push({ ...x, n: price ? `${x.n} (about $${price})` : x.n, d: 0 }); });
  F.set('later', { items: [] });
}

/* ---------- Meals: one week's menu that stays until the owner changes it on the page ---------- */
const dayName = d => nice(add(new Date(2027, 0, 4), D.indexOf(d)), { weekday: 'long' });
function meals() {
  const now = dayOf(new Date()), tonight = F.dish(F.get('days/' + now)?.menu, 'd'), own = F.can('days/mon');
  // Two cells for each meal: b is the main and b2 the side, and so on.
  const cell = (d, m, k, t) => ['', '2'].map((x, i) => { const v = m[k + x] || '', part = i ? 'Side' : 'Main'; return own ? `<textarea id="mn-${d}-${k + x}" data-menu="${d}.${k + x}" rows="1" maxlength="60" placeholder="${part}" aria-label="${dayName(d)} ${t}, ${part}" enterkeyhint="next">${esc(v)}</textarea>` : `<div class="${i ? 'side' : 'main'}">${esc(v)}</div>`; }).join('');
  const row = d => { const m = F.get('days/' + d)?.menu || {}; return `<div role="row" class="mrow${d === now ? ' today' : ''}"><div role="rowheader">${dayName(d)}</div>${Object.entries(MENU).map(([k, t]) => `<div role="cell">${cell(d, m, k, t)}</div>`).join('')}</div>`; };
  return { t: 'Meals', s: tonight ? `Tonight: ${tonight}.` : 'Tonight is not chosen yet.', b: `<div role="table" aria-label="Our menu each week" class="mtable${own ? ' edit' : ''}"><div role="row" class="mrow mhead"><div role="columnheader"><span>Day</span></div>${Object.values(MENU).map(t => `<div role="columnheader">${t}</div>`).join('')}</div>${D.map(row).join('')}</div>${own ? '<p class="soft" style="margin-top:12px">It saves as you write and stays the same each week until you change it.</p>' : ''}<div class="row" style="margin-top:12px"><button data-do="sub:w">Groceries for these meals</button></div>` };
}
// Clothes opens from Shopping. With a store that cannot keep targets it has its own tab, as before.
const inShopping = k => k === 'clothes' && F.can('stock');
// A cell grows with its words, so nothing is cut off.
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; };
const growAll = () => document.querySelectorAll('.mtable textarea,.rules textarea,.dishes textarea').forEach(grow);
addEventListener('resize', growAll);
document.fonts?.ready.then(growAll);

/* ---------- Rules: short points kept as the "rules" section of info. The owner changes them, everyone reads them ---------- */
const RULES = { id: 'rules', title: 'House rules', text: '' }, rulesNow = () => (F.get('info')?.sections.find(x => x.id === 'rules')?.text || '').split('\n').map(x => x.trim()).filter(Boolean);
const setRules = (f, from) => F.edit('info', { sections: [] }, d => { let x = d.sections.find(x => x.id === 'rules'); if (!x) d.sections.push(x = { ...RULES }); x.text = f(rulesNow()).filter(Boolean).join('\n'); }, from);
const oneLine = t => t.replace(/\s+/g, ' ').trim();
function rules() {
  const l = rulesNow(), own = F.me.owner;
  return { t: 'Rules', s: 'What we all agree to at home.', b: `${l.length ? `<ul class="rules">${l.map((t, i) => own ? `<li><textarea id="ru-${i}" data-rule="${i}" rows="1" maxlength="140" aria-label="Rule ${i + 1}" enterkeyhint="done">${esc(t)}</textarea><button data-do="delrule:${i}" aria-label="Delete ${esc(t)}">Delete</button></li>` : `<li><span>${linked(t)}</span></li>`).join('')}</ul>` : '<p class="note">No rules yet.</p>'}
    ${own ? `<form data-form="rule" class="add" style="margin-top:16px"><div class="wide"><input id="ru-n" name="n" maxlength="140" autocomplete="off" placeholder="Add a short rule" aria-label="New rule" value="${esc(V.rule.n)}"><button class="go">Add</button></div></form><p class="soft" style="margin-top:12px">Tap a rule to change it. Everyone reads these, and only you can change them.</p>` : ''}` };
}

/* ---------- Bible: a verse and a family reading for each day, and the New Testament. The words are files in bible/, fetched when first needed ---------- */
const NT = 'mat:Matthew:28,mrk:Mark:16,luk:Luke:24,jhn:John:21,act:Acts:28,rom:Romans:16,1co:1 Corinthians:16,2co:2 Corinthians:13,gal:Galatians:6,eph:Ephesians:6,php:Philippians:4,col:Colossians:4,1th:1 Thessalonians:5,2th:2 Thessalonians:3,1ti:1 Timothy:6,2ti:2 Timothy:4,tit:Titus:3,phm:Philemon:1,heb:Hebrews:13,jas:James:5,1pe:1 Peter:5,2pe:2 Peter:3,1jn:1 John:5,2jn:2 John:1,3jn:3 John:1,jud:Jude:1,rev:Revelation:22'.split(',').map(x => { const [id, name, n] = x.split(':'); return { id, name, n: +n }; });
const texts = {}, book = id => NT.find(b => b.id === id);
// Gives the file once it is here, null while it is on its way and false if it could not come. Raise b when these files change.
function text(name) {
  if (texts[name] == null) { texts[name] = 0; fetch(`bible/${name}.json?b=1`).then(r => r.ok ? r.json() : false).catch(() => false).then(d => { texts[name] = d; if (V.tab === 'bible' && F.ready) { if (typing() && name !== V.bible.b) pending = true; else draw(); if (name === V.bible.b) $('#nt').scrollIntoView(); } }); }
  return texts[name] || (texts[name] === false ? false : null);
}
const waitFor = t => t === false ? '<p class="note">This needs the internet the first time. <button data-do="again" style="margin-left:6px">Try again</button></p>' : '<p class="note">Opening...</p>';
const lines = t => t.split('\n').map(l => { const n = l.length - l.trimStart().length; return `<p${n ? ` class="q${n}"` : ''}>${esc(l.trim()).replace(/\{(\d+)\}/g, '<sup>$1</sup>')}</p>`; }).join('');
// Everyone's phone counts the same days, so all have the same verse, reading and reader.
const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const place = () => { try { const [b, c] = localStorage.getItem('family.bible').split('.'); if (book(b) && c >= 1 && c <= book(b).n) return { b, c: +c }; } catch { /* nothing read yet */ } };
function openBible(b, c) { V.bible.b = b; V.bible.c = c; try { localStorage.setItem('family.bible', `${b}.${c}`); } catch { /* it still opens */ } draw(); $('#nt').scrollIntoView(); }
const GRACE = ['Bless us, O Lord, and bless this food we are about to eat.', 'Bless the hands that prepared it, and provide for those who have none.', 'Through Christ our Lord. Amen.'];
function bible() {
  const n = dayNo(), all = text('verses'), v = all && all[V.bible.v ?? n % all.length], reads = text('readings'), r = reads && reads[n % reads.length], who = F.people[n % F.people.length], b = book(V.bible.b), c = V.bible.c, old = place();
  const chapters = b && text(b.id), i = NT.indexOf(b), prev = b && (c > 1 ? [b, c - 1] : NT[i - 1] && [NT[i - 1], NT[i - 1].n]), next = b && (c < b.n ? [b, c + 1] : NT[i + 1] && [NT[i + 1], 1]), to = (x, t) => x ? `<button data-do="read:${x[0].id}.${x[1]}">${t} ${esc(x[0] === b ? `chapter ${x[1]}` : x[0].name)}</button>` : '';
  return { t: 'Bible', s: 'A verse, grace, a family reading and the New Testament.', b: `<section class="verse"><h2>${V.bible.v == null ? 'Verse of the day' : 'Another verse'}</h2>${v ? `<blockquote>${esc(v[4])}</blockquote><p class="ref">${esc(`${v[1]} ${v[2]}:${v[3]}`)}</p><div class="row"><button data-do="another">Show another</button>${V.bible.v == null ? '' : '<button data-do="todays">Back to today\'s</button>'}${book(v[0]) ? `<button data-do="read:${v[0]}.${v[2]}">Read the chapter</button>` : ''}</div>` : waitFor(all)}</section>
    <section class="verse" id="grace"><h2>Grace before meals</h2>${GRACE.map(x => `<blockquote>${x}</blockquote>`).join('')}</section>
    <section class="reading"><h2>Family reading</h2>${r ? `<p><span class="tag ${color(who.id)}">${who.id === F.me.id ? 'Your turn to read tonight' : `${esc(who.name)} reads tonight`}</span></p><h3>${esc(r[1])}</h3><p class="soft">${esc(r[0])}</p><div class="scripture">${lines(r[2])}</div>` : waitFor(reads)}</section>
    <section id="nt"><h2>New Testament</h2><div class="add"><select id="nt-b" aria-label="Book">${b ? '' : '<option value="">Choose a book</option>'}${NT.map(x => `<option value="${x.id}"${x === b ? ' selected' : ''}>${x.name}</option>`).join('')}</select><select id="nt-c" aria-label="Chapter"${b ? '' : ' disabled'}>${b ? [...Array(b.n)].map((_, k) => `<option value="${k + 1}"${k + 1 === c ? ' selected' : ''}>Chapter ${k + 1}</option>`).join('') : '<option>Chapter</option>'}</select></div>
    ${b ? `<h3 class="ch-h">${esc(b.name)} ${c}</h3>${chapters ? `<div class="scripture">${lines(chapters[c - 1])}</div><div class="row">${to(prev, 'Back to')}${to(next, 'Go to')}</div>` : waitFor(chapters)}` : old ? `<div class="row" style="margin-top:12px"><button class="go" data-do="read:${old.b}.${old.c}">Carry on from ${esc(book(old.b).name)} ${old.c}</button></div>` : ''}
    <p class="soft" style="margin-top:18px">World English Bible, Catholic edition. Public domain, from eBible.org.</p></section>` };
}
document.addEventListener('change', e => { const t = e.target; if (t.id === 'nt-b' && t.value) openBible(t.value, 1); if (t.id === 'nt-c') openBible(V.bible.b, +t.value); });

/* ---------- Info: the owner's settings and notes ---------- */
const linked = t => esc(t).replace(/(^|\s)(\+?\d[\d ]{6,}\d|000)(?=\s|$|\.)/g, (_, a, n) => `${a}<a href="tel:${n.replace(/ /g, '')}">${n}</a>`);
// Lines such as "Morning: 7:52" become a small table. Anything else stays as written.
const prose = t => { const l = t.split('\n').filter(x => x.trim()), kv = l.map(x => /^([^:]{1,30}): (.+)$/.exec(x)); return l.length && kv.every(Boolean) ? `<dl class="facts">${kv.map(m => `<dt>${esc(m[1])}</dt><dd>${linked(m[2])}</dd>`).join('')}</dl>` : `<p class="free">${linked(t)}</p>`; };
function info() {
  const s = (F.get('info')?.sections || []).filter(x => x.id !== 'rules');
  return { t: 'Info', s: 'Settings and notes. Only you have this page.', b: `<div class="cols even"><section><h2>Devices</h2>${devices()}</section><section><h2>Notes</h2>${s.map(x => `<h3>${esc(x.title)}</h3>${prose(x.text)}<div class="row" style="margin-top:8px"><button id="sec-${esc(x.id)}" data-do="section:${esc(x.id)}" aria-label="Change ${esc(x.title)}">Change</button></div>`).join('') || '<p class="note">Nothing here yet.</p>'}<div class="row" style="margin-top:20px"><button data-do="section:">Add a note</button></div>${F.store >= 5 ? '' : `<p class="note">${OPEN}</p>`}</section></div>` };
}
// Before store version 5 the script still sends pages that the app now shows to fewer people.
const OPEN = 'Until the store script is updated, nobody receives anyone else\'s journal, and the other phones still hold a few things they no longer show, such as other people\'s ideas.';
function sectionForm(id) {
  const s = F.get('info')?.sections.find(x => x.id === id) || { title: '', text: '' };
  dialog(`<form data-form="section" data-id="${esc(id)}"><h2>${id ? 'Change this note' : 'New note'}</h2><label>Title<input name="title" required maxlength="60" value="${esc(s.title)}"></label><label>What it says<textarea name="text" maxlength="4000" rows="8">${esc(s.text)}</textarea></label><p class="soft">Only you see this. Write "Name: detail" on each line for a neat list.</p><div class="row"><button class="go">Save</button><button type="button" data-do="close">Cancel</button>${id ? `<button type="button" class="bad" data-do="delsection:${esc(id)}">Delete</button>` : ''}</div></form>`);
}

/* ---------- Laundry: what each person wears through the day, where it goes, and the day's laundry jobs ---------- */
// d is the days of an entry. c is a word from a task's name: the entry takes the time of that person's nearest such task within
// three hours of at (e: when it ends), so it moves when the plan does. Without one it stays at at.
// s is 1 for school weeks and 0 for holidays. Without it the entry is for both.
let art = 0; // the Clothes page's drawings, fetched when first needed
function picture(k) {
  if (!art) { art = 1; const s = document.createElement('script'); s.src = '../wardrobe/drawings.js'; s.onload = () => { art = 2; if (V.tab === 'laundry') draw(); }; s.onerror = () => { art = 0; s.remove(); }; document.head.append(s); }
  const l = k?.split('+') || []; return art === 2 && l.every(x => DRAWINGS[x]) ? `<img src="${drawing(k)}" alt="">` : '<i></i>';
}
const later = d => F.store >= 6 ? d : F.me.owner ? 'This page needs the newer store script. Update it in Apps Script, as last time.' : 'This page opens once the family store is updated.';
function laundry() {
  const doc = F.get('laundry'), now = key(new Date()), on = V.on > now ? V.on : now, date = parse(on), d = dayOf(date), all = F.all;
  const school = on >= (doc?.school || '') && !(doc?.breaks || []).some(([a, b]) => on >= a && on <= b), s = V.term ?? +school;
  const cards = (F.get('days/' + d)?.cards || []).map(c => F.turn(c, on)), at = x => { const [h, a] = x.at.split(':').map(Number), m = h * 60 + a, l = x.c ? cards.filter(c => c.a != null && lower(c.t).includes(x.c) && [...x.w].every(w => c.w.includes(w))).map(c => c.h * 60 + c.a + (x.e ? c.m || 0 : 0)) : []; return l.filter(t => Math.abs(t - m) <= 180).sort((p, q) => Math.abs(p - m) - Math.abs(q - m))[0] ?? m; };
  const clock = m => `${hr(Math.floor(m / 60), m % 60)} ${m < 720 ? 'am' : 'pm'}`, pick = (l, id) => (l || []).filter(x => x.d.includes(d) && (x.s ?? s) === s && (!id || x.w.includes(id))).map(x => ({ ...x, m: at(x) })).sort((a, b) => a.m - b.m);
  const who = all ? V.who : F.me.id, people = F.people.filter(p => !who || p.id === who), one = people.length === 1, title = `Laundry${on === now ? '' : `, ${nice(date, { weekday: 'long' })}`}`;
  if (!doc) return { t: 'Laundry', s: 'What we wear, and where it goes.', b: `<p class="note">${esc(later('Nothing here yet.'))}</p>` };
  const wear = p => `<section class="wear">${one ? '<h2>What to wear</h2>' : `<h2><span class="tag ${color(p.id)}">${esc(p.name)}</span></h2>`}<ul class="list">${pick(doc.wear, p.id).map(x => `<li>${picture(x.pic)}<div><b>${x.u ? 'Until ' : ''}${clock(x.m)}</b> ${esc(x.t)}<div class="soft">${esc(x.to)}</div></div></li>`).join('') || '<li>Nothing for this day.</li>'}</ul>${doc.bags?.[p.id] ? `<p class="soft">Socks and underwear: own ${esc(doc.bags[p.id])} bag, at every change.</p>` : ''}</section>`;
  const jobs = `<section><h2>Laundry jobs</h2><ul class="list jobs">${pick(doc.jobs, who).map(x => `<li><div><b>${clock(x.m)}</b> ${esc(x.n)}${one ? '' : ` ${[...x.w].map(F.person).filter(Boolean).map(p => `<span class="tag ${color(p.id)}">${esc(p.name)}</span>`).join(' ')}`}<div class="soft">${esc(x.t)}</div></div></li>`).join('') || '<li>None on this day.</li>'}</ul></section>`;
  const care = (doc.care || []).filter(x => !who || x.w.includes(who));
  return { t: title, s: `${nice(date)}. ${s ? 'School' : 'Holidays'}.`, b: `${all ? whoChips(F.people) : ''}${strip(now, on)}<div class="row chips"><button id="term-1" data-do="term:1" aria-pressed="${s === 1}">School weeks</button><button id="term-0" data-do="term:0" aria-pressed="${s === 0}">Holidays</button></div>
    ${one ? `<div class="cols">${wear(people[0])}${jobs}</div>` : `${jobs}<div class="cols even">${people.map(wear).join('')}</div>`}
    ${care.length ? `<details id="care"><summary>Where each thing goes</summary>${care.map(x => `<h3>${esc(x.n)}</h3><dl class="facts">${[['Taken off', x.off], ['Washed', x.wash], ['Dried', x.dry], ['Ironed', x.iron], ['Put away', x.put]].filter(r => r[1]).map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>`).join('')}</details>` : ''}` };
}

/* ---------- Health: height, weight and BMI. The store keeps it as growth/ ---------- */
const bmi = (w, h) => Math.round(w / (h / 100) ** 2 * 10) / 10, age = (dob, d) => (parse(d) - parse(dob)) / 315576e5;
const bandAt = (t, a) => { const i = Math.min(31, Math.max(0, Math.floor((a - 2) * 2))), f = Math.min(1, Math.max(0, (a - 2) * 2 - i)); return t[i].map((v, k) => v + (t[i + 1][k] - v) * f); };
// pts: [[x, y]], band: x => [low, high], marks: [[x, label]]
function chart(pts, { band, marks, unit, label }) {
  const x0 = pts[0][0], x1 = pts.at(-1)[0], xs = [...Array(41)].map((_, i) => x0 + (x1 - x0) * i / 40), b = band && xs.map(band), all = [...pts.map(p => p[1]), ...(b || []).flat()], lo = Math.floor(Math.min(...all) - 1), hi = Math.ceil(Math.max(...all) + 1);
  const X = x => 36 + (x1 > x0 ? (x - x0) / (x1 - x0) : 1) * 276, Y = v => 152 - (v - lo) / (hi - lo) * 122, at = (x, y) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`, [ex, ey] = pts.at(-1), up = pts.length < 2 || ey >= pts.at(-2)[1];
  return `<svg viewBox="0 0 340 178" class="ch" role="img" aria-label="${esc(label)}. Latest ${ey}${unit}">${b ? `<path d="M${xs.map((x, i) => at(x, b[i][1])).join('L')}L${xs.map((x, i) => at(x, b[i][0])).reverse().join('L')}Z" fill="var(--band)"/>` : ''}
  ${[lo, Math.round((lo + hi) / 2), hi].map(v => `<path d="M32 ${Y(v)}H320" stroke="var(--line)"/><text x="28" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}<path d="M${pts.map(p => at(...p)).join('L')}" fill="none" stroke="var(--teal)" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(ex)}" cy="${Y(ey)}" r="6" fill="var(--teal)"/>
  <text class="v" x="${X(ex) + 8}" y="${Y(ey) + (up ? -13 : 25)}" text-anchor="end">${ey}${unit}</text>${marks.map(([x, t]) => `<text x="${X(x)}" y="172" text-anchor="middle">${t}</text>`).join('')}</svg>`;
}
function health() {
  const can = [F.person(F.me.id), ...kids()], p = can.find(x => x.id === V.who) || can[0], kid = p.kid, me = p.id === F.me.id, g = F.get('growth/' + p.id);
  const month = d => nice(parse(d), { month: 'short', year: 'numeric' }), top = chips(can, p.id), foot = `<p class="soft" style="margin-top:14px">${kid ? `Only ${esc(p.name)}'s parents see this.` : 'Only you see this page.'}</p><div class="row" style="margin-top:14px">${F.can('growth/' + p.id) && (!kid || g?.dob) ? '<button class="go" data-do="measure">Add a measurement</button>' : ''}</div>`;
  let H = null;
  const rows = (g?.rows || []).slice().sort((a, b) => a.date.localeCompare(b.date)).map(r => ({ ...r, h: r.h || (kid ? null : H), x: age(kid && g.dob ? g.dob : '1970-01-01', r.date) })).filter(r => { H = r.h || H; return (r.h || r.w) && (!kid || r.x >= 2); });
  if (!rows.length) return { t: me ? 'My health' : `${p.name}'s health`, s: 'Nothing recorded yet.', b: top + '<p class="note">Measurements will show here.</p>' + foot };
  const h = rows.filter(r => r.h), w = rows.filter(r => r.w), both = rows.filter(r => r.h && r.w), lastH = h.at(-1), lastW = w.at(-1), lastB = both.at(-1), sex = p.kid && CDC[g.sex], recent = l => kid ? l : l.slice(-25);
  const marks = l => { const a = l[0].x, b = l.at(-1).x; if (kid) { const s = Math.max(1, Math.ceil((b - a) / 7)), o = []; for (let y = Math.ceil(a); y <= b; y += s) o.push([y, y]); return o; } return (l.length < 3 ? [l.at(-1)] : [l[0], l[l.length >> 1], l.at(-1)]).map(r => [r.x, nice(parse(r.date), { month: 'short', year: '2-digit' })]); };
  const draw = (l, f, band, unit, label) => { l = recent(l); return l.length > 1 ? chart(l.map(r => [r.x, f(r)]), { band, marks: marks(l), unit, label }) : '<p class="note">The chart starts with the second measurement.</p>'; };
  const girl = g.sex === 'f' ? ['girl', 'girls'] : ['boy', 'boys'], back = kid && lastH && h.filter(r => r.x <= lastH.x - .95).at(-1), up = back ? +(lastH.h - back.h).toFixed(1) : 0;
  const cols = [['Height', r => r.h && r.h + ' cm'], ['Weight', r => r.w && r.w + ' kg'], ['BMI', r => r.h && r.w && bmi(r.w, r.h)]];
  const all = `<details id="rows"><summary>All measurements</summary><table><tr><th>Month</th>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr>${rows.slice().reverse().map(r => `<tr><td>${month(r.date)}</td>${cols.map(c => `<td>${c[1](r) || ''}</td>`).join('')}</tr>`).join('')}</table></details>`;
  const hChart = lastH ? `<h2>Height, by age</h2>${draw(h, r => r.h, sex ? x => bandAt(sex.h, x) : null, ' cm', 'Height by age')}` : '';
  const body = `<div class="duo"><div><span class="soft">Height</span><b>${lastH ? lastH.h + ' cm' : 'None yet'}</b></div><div><span class="soft">Weight</span><b>${lastW ? lastW.w + ' kg' : 'None yet'}</b></div><div><span class="soft">BMI</span><b>${lastB ? bmi(lastB.w, lastB.h) : 'None yet'}</b></div></div>
    ${kid ? `<div class="cols" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))"><section>${lastB ? `<h2>BMI, by age</h2>${draw(both, r => bmi(r.w, r.h), sex ? x => bandAt(sex.b, x) : null, '', 'BMI by age, with the usual range')}<p class="soft">Shaded: usual range for a ${girl[0]} of the same age.</p>` : ''}</section><section>${hChart}<p class="soft">Shaded: most ${girl[1]} of the same age.</p></section></div><p class="note">The pattern over time matters more than one reading. A GP can answer any questions.</p>`
      : `<div class="cols" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))"><section><h2>Weight, last two years</h2>${draw(w, r => r.w, null, ' kg', 'Weight by month')}</section><section>${lastB ? `<h2>BMI, last two years</h2>${draw(both, r => bmi(r.w, r.h), null, '', 'BMI by month')}` : ''}</section></div>`}`;
  return { t: me ? 'My health' : `${p.name}'s health`, s: `Last measured ${month(rows.at(-1).date)}.`, b: top + body + all + foot, p };
}
function measureForm() {
  const p = health().p || (parentMe() && kids().find(k => k.id === V.who)) || F.me, d = new Date();
  dialog(`<form data-form="measure" data-id="${p.id}"><h2>${p.id === F.me.id ? 'My measurement' : esc(p.name)}</h2><label>Month<input name="date" type="month" required value="${d.getFullYear()}-${pad(d.getMonth() + 1)}" max="${d.getFullYear()}-${pad(d.getMonth() + 1)}"></label><label>Height (cm)<input name="h" type="number" inputmode="decimal" step="0.1" min="30" max="230"></label><label>Weight (kg)<input name="w" type="number" inputmode="decimal" step="0.1" min="2" max="250"></label><p class="soft">Leave a box empty to keep what is there. Add it to the Health Data workbook too: that stays the main record.</p><div class="row"><button class="go">Save</button><button type="button" data-do="close">Cancel</button></div></form>`);
}

/* ---------- Devices: the owner gives each phone and iPad its own link ---------- */
const appAddress = () => location.href.split('#')[0], linkFor = k => `${appAddress()}#j=${F.link.id}.${k}`;
function devices() {
  const when = t => t ? new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : 'not yet';
  return `<p class="soft">Each phone and iPad has its own private link.</p>${V.link ? `<div class="note" style="margin-top:0"><b>${esc(V.link.name)}'s new link</b><p>Send it only to ${esc(V.link.name)}. Anyone holding it can open the app as ${esc(V.link.name)}.</p><textarea id="newlink" readonly rows="3" aria-label="The new link">${esc(V.link.url)}</textarea><div class="row" style="margin-top:10px"><button class="go" data-do="sharelink">Send the link</button><button data-do="hidelink">Done</button></div></div>` : ''}
    ${!V.access ? '<p>Loading the list...</p>' : V.access.map(p => `<h3>${esc(p.name)}</h3><ul class="list">${p.devices.map((d, i) => `<li><div>Device ${i + 1}${d.here ? ' (this one)' : ''}<div class="soft">Link made ${when(d.made)}, last used ${when(d.seen)}</div></div>${d.here ? '' : `<button class="bad" data-do="revoke:${p.id}.${d.id}" aria-label="Remove ${esc(p.name)}'s device ${i + 1}">Remove</button>`}</li>`).join('') || '<li class="soft">No device yet.</li>'}</ul><div class="row"><button id="inv-${p.id}" data-do="invite:${p.id}">Make a link for ${esc(p.name)}</button></div>`).join('')}
    <p class="note">If a phone or iPad is lost, remove it here. It loses access the next time it connects.</p>`;
}
const owner = async (op, more) => { try { const r = await F.call(op, more); V.access = r.access; return r; } catch (e) { toast(SAY[e.message] || 'That did not work. Try again.'); } finally { if (V.tab === 'info') draw(); } };

/* ---------- opening the app on a device ---------- */
const SAY = {
  unreachable: 'This device cannot reach the family store. Check the internet. On a child\'s iPad, also allow script.google.com and script.googleusercontent.com in Screen Time, under approved websites.',
  'wrong-answer': 'The address opened, but it is not answering as the family store. In Apps Script, check that the web app runs as Me and that access is Anyone.',
  'no-access': 'This link does not work any more. Ask for a new one.', busy: 'The family store is busy. Trying again shortly.', full: 'This device is out of space, or in private browsing, so changes may not be kept here.', 'this-device': 'This is the device you are using.',
};
const readLink = t => { const m = /#j=([\w-]{10,})\.(\w{16,})/.exec(t); return m && { id: m[1], key: m[2] }; };
function welcome(msg = '') {
  document.body.classList.remove('app'); panel(false); $('#nav').hidden = $('#bar').hidden = true; $('#frames').hidden = true; $('#page').hidden = false;
  top_({ t: 'Our family', s: 'One place for our day at home.', x: sun(.3) }, TABS.today);
  $('#main').innerHTML = `<div class="welcome">${msg ? `<p class="note" role="alert" style="margin-top:0">${esc(msg)}</p>` : ''}<form data-form="join"><label>Paste the link you were given<textarea name="link" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" required></textarea></label><div class="row" style="margin-top:12px"><button class="go">Open</button></div></form>
  <details><summary>Setting up the family for the first time</summary><form data-form="first"><label>Web app address<input name="url" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://script.google.com/macros/s/..." required></label><label>Owner code<input name="code" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" required></label><div class="row" style="margin-top:12px"><button class="go">Connect</button></div></form></details></div>`;
}
// On an iPhone or iPad the address keeps the link, so a Home Screen icon made from this page opens signed in.
// Anywhere else the browser remembers the link, so the address does not show it to anyone who sees the screen.
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function address(key) {
  let kept = false; try { kept = JSON.parse(localStorage.getItem('family.link'))?.key === key; } catch { /* keep it in the address */ }
  history.replaceState(null, '', APPLE || !kept ? linkFor(key) : appAddress());
}
async function join(l) {
  $('#main').innerHTML = '<p>Opening your family app...</p>';
  F.connect(l);
  address(l.key);
  try { await F.sync(); start(); } catch (e) { const gone = e.message === 'no-access'; if (!F.ready) { if (gone) history.replaceState(null, '', appAddress()); welcome(SAY[e.message] || SAY.unreachable); if (!gone) $('[name=link]').value = linkFor(l.key); } }
}

/* ---------- drawing ---------- */
const VIEWS = { today, shopping, meals, info, rules, bible, health, journal, ideas, log, laundry };
const top_ = (o, [, h, hi]) => { $('#top').style.cssText = `--h:${h};--hi:${hi}`; $('#top').innerHTML = `<div class="in"><div class="words"><h1>${esc(o.t)}</h1><p>${esc(o.s)}</p></div>${o.x || ''}</div>`; };
function notice() {
  const n = $('#notice'), s = F.status, t = s === 'ok' ? '' : s === 'unreachable' && !navigator.onLine ? `You are offline.${F.waiting ? ' Your changes will be sent when you are back.' : ''}` : SAY[s] || 'Not saved yet. Trying again.';
  n.hidden = !t; if (n.textContent !== t) n.textContent = t;
}
function draw() {
  if (!F.ready) return;
  pending = false; document.body.classList.add('app');
  if (!mayOpen(V.tab)) V.tab = 'today';
  const id = document.activeElement?.id, inPage = id && $('#page').contains(document.activeElement), sel = inPage && document.activeElement.selectionStart, tab = V.tab, frame = framed(tab), look = TABS[tab];
  $('#nav').hidden = $('#bar').hidden = false;
  $('#nav').innerHTML = Object.entries(TABS).filter(([k]) => mayOpen(k) && !inShopping(k)).map(([k, t]) => `<button id="nav-${k}" data-do="tab:${k}"${k === (inShopping(tab) ? 'shopping' : tab) ? ' aria-current="page"' : ''}><i style="background:${framed(k) ? t[2] : t[1]}"></i>${t[0]}</button>`).join('');
  $('#bar').style.cssText = frame ? `--h:${look[2]};--hi:${tab === 'learn' ? '#1d1927' : '#fff'}` : `--h:${look[1]};--hi:${look[2]}`; $('#bar b').textContent = look[0];
  if (id?.startsWith('nav-')) document.getElementById(id)?.focus({ preventScroll: true });
  $('#page').hidden = !!frame; $('#frames').hidden = !frame; notice();
  if (frame) {
    $('#frames').style.setProperty('--fh', look[2]);
    let f = $(`#frames [data-tab=${tab}]`);
    if (!f) { f = document.createElement('iframe'); f.dataset.tab = tab; f.title = TABS[tab][0]; f.src = TABS[tab][1]; $('#frames').append(f); }
    document.querySelectorAll('#frames iframe').forEach(x => { x.hidden = x !== f; });
    return;
  }
  const open = [...document.querySelectorAll('#main details[open]')].map(d => d.id), o = VIEWS[tab]();
  top_(o, look); $('#top').classList.toggle('same', o.t === look[0]); $('#main').innerHTML = o.b; growAll(); for (const d of document.querySelectorAll('#main details')) d.open = open.includes(d.id);
  if (inPage) { const e = document.getElementById(id); e?.focus({ preventScroll: true }); if (e && sel != null && e.setSelectionRange) try { e.setSelectionRange(sel, sel); } catch { /* not a text box */ } }
}
const dialog = html => { $('#dlg').innerHTML = html; $('#dlg').showModal(); $('#dlg').scrollTop = 0; };
// News from another device waits while someone is typing or choosing.
const typing = () => $('#page').contains(document.activeElement) && document.activeElement.matches('textarea,select,input');
let started = false, lastDay = key(new Date());
function start() {
  if (!started) { started = true; F.on(changed); try { const t = sessionStorage.getItem('family.tab'); sessionStorage.removeItem('family.tab'); if (mayOpen(t)) V.tab = t; } catch { /* stay on Today */ } }
  sawAll = F.all; draw();
}
let sawAll;
function changed(names) { if (names.includes('*') && F.status === 'ok') moveLater(); if (F.ready && sawAll !== F.all) { if (sawAll != null) { $('#frames [data-tab=week]')?.remove(); V.who = null; draw(); } sawAll = F.all; } if (!F.ready) { document.querySelectorAll('#frames iframe').forEach(f => f.remove()); $('#dlg').close(); started && welcome(SAY[F.status]); return; } if (!names.some(n => n !== '*') || framed(V.tab)) notice(); else if (typing()) pending = true; else draw(); }
document.addEventListener('focusout', () => setTimeout(() => { if (pending && !typing()) draw(); }, 500)); // the wait lets a tap that ended the typing land first
document.addEventListener('visibilitychange', () => { if (!document.hidden && F.ready && key(new Date()) !== lastDay) { lastDay = key(new Date()); V.tab = 'today'; V.who = V.on = null; draw(); } });
setInterval(() => { if (F.ready && V.tab === 'today' && !typing() && !document.hidden) draw(); }, 300000);

// On a phone the panel slides in from the Menu button. On a wider screen it is always there.
function panel(open) {
  const was = document.body.classList.contains('open'); document.body.classList.toggle('open', open); $('#shade').hidden = !open; $('#menu').setAttribute('aria-expanded', open);
  for (const x of ['#page', '#frames', '#bar']) $(x).inert = open;
  if (open) ($('#nav [aria-current]') || $('#nav button'))?.focus({ preventScroll: true }); else if (was) $('#menu').focus({ preventScroll: true });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('open')) panel(false); });
document.addEventListener('change', e => { const i = e.target.dataset?.rule; if (i) { setRules(l => l.map((x, k) => k === +i ? oneLine(e.target.value) || x : x), changed); pending = true; } }); // drawn a moment later, so a tap on Delete still lands
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.rule && !e.isComposing) { e.preventDefault(); e.target.blur(); } });
// Enter moves to the next box of the menu.
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target.dataset?.menu || e.isComposing) return; e.preventDefault(); const l = [...document.querySelectorAll('[data-menu]')], n = l[l.indexOf(e.target) + 1]; if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } else e.target.blur(); });
matchMedia('(min-width:760px)').addEventListener('change', () => panel(false));

const act = {
  panel: () => panel(true), shut: () => panel(false), on: d => { V.on = d || null; draw(); },
  tab: t => { panel(false); V.day = V.on = V.term = null; V.sub = ''; V.bible = {}; V.tab = t; V.who = null; V.link = null; draw(); $('#page').scrollTop = 0; if (t === 'info') { V.access = null; draw(); owner('access'); } },
  who: id => { V.who = id; draw(); }, term: s => { V.term = +s; draw(); },
  sub: f => { V.tab = 'shopping'; V.sub = f; draw(); $('#page').scrollTop = 0; },
  less: id => { const x = rowOf(id); if (x) keep([x], x => ({ have: Math.max(0, (x.have ?? x.need) - 1), b: null })); draw(); },
  more: id => { const x = rowOf(id); if (x) keep([x], x => ({ have: x.have == null ? x.need : Math.min(99, x.have + 1), b: null })); draw(); },
  enough: f => { const l = stock().filter(x => x.f === f && x.due && !x.wear); keep(l, x => ({ have: x.have ?? x.need })); draw(); toast(`${l.length} checked`); },
  bought: id => { const x = rowOf(id); if (x) keep([x], x => x.b != null ? { have: x.b, b: null } : { have: x.need, b: x.have ?? 0 }); draw(); },
  target: targetForm, delstock: id => { F.edit('stock', EMPTY(), d => { d.items = d.items.filter(x => x.id !== id); }); $('#dlg').close(); draw(); },
  reviewed: () => { F.edit('stock', EMPTY(), d => { d.reviewed = key(new Date()); }); draw(); },
  starter: () => { F.edit('stock', EMPTY(), d => { for (const f in STARTER) for (const t of STARTER[f].split(';')) { const [n, g, need] = t.split(':'); if (!d.items.some(x => lower(x.n) === lower(n))) d.items.push({ id: 's' + F.newId(), n, g, f, need: +need }); } d.reviewed ||= key(new Date()); }); draw(); toast('Added. Check each tab and change what does not suit you.'); },
  shop: id => {
    F.edit('shop', { items: [] }, s => { const x = s.items.find(x => x.id === id); if (x) x.d = x.d ? 0 : Date.now(); });
    const x = F.get('shop').items.find(x => x.id === id), y = x?.d && stock().find(y => y.buy && lower(y.n) === lower(x.n)); // the same thing was also short at home
    if (y) keep([y], y => ({ have: y.need }));
  },
  idea: id => F.edit('ideas/' + F.me.id, { items: [] }, s => { const x = s.items.find(x => x.id === id); if (x) x.d = x.d ? 0 : Date.now(); }),
  delidea: id => F.edit('ideas/' + F.me.id, { items: [] }, s => { s.items = s.items.filter(x => x.id !== id); }),
  dellearnt: id => F.edit('learnt/' + F.me.id, { items: [] }, s => { s.items = s.items.filter(x => x.id !== id); }),
  practised: x => { const [p, id] = x.split('.'); F.edit('practice/' + p, {}, d => { if (d[id]) delete d[id]; else d[id] = Date.now(); }); },
  sendpractice: () => share(kids().filter(k => !V.who || k.id === V.who).map(k => { const l = toPractise(k); return l.length ? `${k.name} to practise\n${l.map(x => `- ${x.s}: ${x.t}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n')),
  day: d => { V.day = d || null; draw(); $('#myday').scrollIntoView(); },
  clear: () => { F.edit('shop', { items: [] }, s => { s.items = s.items.filter(x => !x.d); }); const l = stock().filter(x => x.b != null); if (l.length) keep(l, x => ({ at: x.at, b: null })); draw(); },
  sendlist: () => { const l = shopping().all.filter(x => !x.d); share(GROUPS.map(g => { const m = l.filter(x => x.g === g); return m.length ? `${g}\n${m.map(x => `- ${x.n}${F.person(x.who) ? ` (${F.person(x.who).name})` : ''}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n')); },
  another: () => { const n = texts.verses.length, now = V.bible.v ?? dayNo() % n; V.bible.v = (now + 1 + Math.floor(Math.random() * (n - 1))) % n; draw(); }, todays: () => { V.bible.v = null; draw(); },
  read: x => { const [b, c] = x.split('.'); openBible(b, +c); }, again: () => { for (const k in texts) if (texts[k] === false) delete texts[k]; draw(); },
  section: sectionForm, measure: measureForm, close: () => $('#dlg').close(),
  delrule: i => setRules(l => l.filter((_, k) => k !== +i)),
  delsection: id => { F.edit('info', { sections: [] }, s => { s.sections = s.sections.filter(x => x.id !== id); }); $('#dlg').close(); draw(); },
  invite: async id => { const r = await owner('invite', { id }); if (r?.key) { V.link = { name: F.person(id).name, url: linkFor(r.key) }; draw(); $('#page').scrollTop = 0; } },
  revoke: x => { const [id] = x.split('.'); dialog(`<h2>Remove this device?</h2><p>${esc(F.person(id).name)}'s device loses access. You can make a new link later.</p><div class="row"><button class="go" data-do="revoked:${esc(x)}">Remove it</button><button data-do="close">Cancel</button></div>`); },
  revoked: x => { const [id, device] = x.split('.'); $('#dlg').close(); owner('remove', { id, device }); },
  sharelink: () => share(V.link.url), hidelink: () => { V.link = null; draw(); },
  demo: async id => { await F.sync(); F.connect({ id: 'demo', key: DEMO.keys[id] }); document.querySelectorAll('#frames iframe').forEach(f => f.remove()); V.who = V.on = null; V.link = null; F.sync().then(() => { demoBar(); draw(); }); },
};
async function share(text) {
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message.'); } catch { $('#newlink')?.select(); toast('Select the text and copy it.'); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; const s = b.dataset.do, i = s.indexOf(':'); act[i < 0 ? s : s.slice(0, i)](i < 0 ? undefined : s.slice(i + 1)); if (pending) draw(); });
document.addEventListener('input', e => {
  const t = e.target, keep = { shop: V.form, learnt: V.learnt, idea: V.idea, rule: V.rule, stock: V.stock }[t.form?.dataset.form];
  if (keep) keep[t.name] = t.value;
  if (t.dataset.rule) grow(t);
  if (t.dataset.menu) { const [day, k] = t.dataset.menu.split('.'); F.edit('days/' + day, { cards: [], menu: {} }, d => { d.menu = { ...d.menu, [k]: t.value.replace(/\s+/g, ' ').trim() }; }, changed); grow(t); }
  if (t.dataset.dish) { const n = t.dataset.dish; F.edit('stock', EMPTY(), d => { const x = (d.dishes ||= []).find(x => x.id === lower(n)); if (x) x.g = t.value; else d.dishes.push({ id: lower(n), n, g: t.value }); }, changed); grow(t); pending = true; }
  if (t.id === 'day-t') { // no redraw: the words are already on the page
    const k = t.dataset.date;
    F.edit('diary/' + F.me.id, { days: {} }, d => {
      if (!t.value.trim()) { delete d.days[k]; delete d.open?.[k]; return; }
      if (!d.days[k]) (d.open ||= {})[k] = 1; // started with the line that says who can read it
      d.days[k] = t.value;
    }, changed);
    $('#day-who').innerHTML = dayNote(F.get('diary/' + F.me.id), k);
  }
});
const forms = {
  rule: () => { const n = oneLine(V.rule.n); if (!n) return; V.rule.n = ''; setRules(l => [...l, n]); },
  idea: () => { const f = V.idea, n = f.n.trim(); if (!n) return; f.n = ''; F.edit('ideas/' + F.me.id, { items: [] }, s => s.items.push({ id: 'i' + F.newId(), n, k: f.k, at: Date.now(), d: 0 })); },
  learnt: (f, v) => { if (!v.t) return; V.learnt = { s: v.s, t: '' }; F.edit('learnt/' + F.me.id, { items: [] }, s => s.items.push({ id: 'l' + F.newId(), day: v.day, s: v.s, t: v.t })); toast('Added'); },
  shop: () => { const f = V.form, n = f.n.trim(); if (!n) return; f.n = ''; F.addShop({ n, g: f.g, f: f.f, d: 0 }); },
  stock: (f, v) => { const n = oneLine(v.n); if (!n) return; if (stock().some(x => !x.wear && !x.m && lower(x.n) === lower(n))) return toast(`${n} is already there.`); V.stock = { ...V.stock, n: '', need: '' }; F.edit('stock', EMPTY(), d => { d.items = d.items.filter(x => !(x.m && lower(x.n) === lower(n))); d.items.push({ id: 's' + F.newId(), n, g: v.g, f: V.sub, need: +v.need }); d.reviewed ||= key(new Date()); }); },
  target: (f, v) => { const x = rowOf(f.dataset.id); $('#dlg').close(); if (x) keep([x], () => ({ ...v, need: +v.need, at: x.at, ...(x.wear ? {} : { m: null }) })); draw(); },
  section: (f, v) => { F.edit('info', { sections: [] }, s => { const x = s.sections.find(x => x.id === f.dataset.id); if (x) Object.assign(x, v); else s.sections.push({ id: 'i' + Date.now().toString(36), ...v }); }); $('#dlg').close(); },
  measure: (f, v) => { if (!v.h && !v.w) return toast('Type a height, a weight or both.'); F.edit('growth/' + f.dataset.id, { dob: '', sex: '', rows: [] }, g => { const date = v.date + '-01', r = g.rows.find(r => r.date === date) || (g.rows.push({ date }), g.rows.at(-1)); for (const k of ['h', 'w']) if (v[k]) r[k] = Number(v[k]); }); $('#dlg').close(); },
  join: (f, v) => { const l = readLink(v.link); if (l) join(l); else welcome('That is not a full link. Copy all of it, up to the last letter.'); },
  first: (f, v) => { const m = /\/s\/([\w-]{10,})\/exec/.exec(v.url), c = v.code.trim(); if (!m) return toast('The address should end in /exec.'); if (!/^\w{16,}$/.test(c)) return toast('That code does not look complete.'); join({ id: m[1], key: c }); },
};
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target, v = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, x.trim()])); forms[f.dataset.form](f, v); if (pending) draw(); });

const demoBar = () => { $('#demo').hidden = false; $('#demo').innerHTML = `<span>Made-up family. See it as</span>${F.people.map(p => `<button data-do="demo:${p.id}" aria-pressed="${p.id === F.me.id}">${p.name}</button>`).join('')}`; };
function demo() {
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  Promise.all([load('demo.js?v=20'), load('server/Code.js?v=20')]).then(async () => {
    const st = DEMO.store(), first = fill(st, DEMO.FAMILY); DEMO.keys = { T: first };
    for (const p of DEMO.FAMILY.people.slice(1)) DEMO.keys[p.id] = handle({ k: first, op: 'invite', id: p.id }, st).key;
    F.demo(async r => JSON.parse(JSON.stringify(handle(JSON.parse(JSON.stringify(r)), st))), DEMO.keys.E);
    await F.sync(); demoBar(); start();
  });
}
addEventListener('hashchange', () => { const l = readLink(location.hash); if (l && l.key !== F.link?.key) location.reload(); });
if (location.hash === '#demo') demo();
else {
  F.load();
  const l = readLink(location.hash);
  if (l && l.key !== F.link?.key) join(l);
  else if (F.ready) { address(F.link.key); start(); F.sync().catch(() => {}); }
  else if (F.link) join(F.link);
  else welcome();
}
navigator.storage?.persist?.().catch(() => {});
/* ---------- new versions ---------- */
// A page can stay open for days. It looks for a new version when someone comes back to it, and every half hour. It opens the
// new version by itself when the page is out of sight and nothing is half done. Otherwise it offers a button.
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let reg, newer = false;
  const HALF = 'dialog[open],textarea:focus,select:focus,input:focus:not([type=checkbox]),body.dragging,body.dragging2';
  const busy = () => F.waiting || [document, ...[...document.querySelectorAll('#frames iframe')].map(f => f.contentDocument)].some(d => d?.querySelector(HALF));
  const reopen = () => { try { sessionStorage.setItem('family.tab', V.tab); } catch { /* opens on Today */ } location.reload(); };
  const settle = () => { if (!newer) return; if (document.hidden && !busy()) reopen(); else $('#newer').hidden = false; };
  $('#update').onclick = async () => { await F.sync().catch(() => {}); reopen(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { newer = true; settle(); } });
  navigator.serviceWorker.register('sw.js').then(r => { reg = r; }).catch(() => {});
  const look = () => reg?.update().catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); else look(); });
  setInterval(look, 1800000);
}
}
