/**
 * The private store for the family app. It runs in the family's own Google account, next to a private Google Sheet.
 * Every request carries a device's secret key. The store works out whose device it is and sends only what they may see.
 * There is no family data in this file. See README.md.
 * @OnlyCurrentDoc
 */
var DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], MAX_DOC = 400000, STORE = 6; // STORE: the app checks it, so an older store never gets pages it cannot keep

/* ---------- the rules: plain code, so the tests and the demo run exactly this ---------- */

function parse(name) {
  var m = /^(days|start|ticks|words|growth|learnt|practice|diary|ideas)\/([A-Za-z0-9]{1,8})$/.exec(name);
  if (m) return (m[1] === 'days' || m[1] === 'start') && DAYS.indexOf(m[2]) < 0 ? null : { kind: m[1], id: m[2] };
  return name === 'shop' || name === 'later' || name === 'wardrobe' || name === 'info' || name === 'laundry' || name === 'stock' ? { kind: name, id: '' } : null;
}
function isKid(all, id) { return all.some(function (p) { return p.id === id && p.kid; }); }

// Whose routine each person receives: the owner gets everyone's, and anyone else their own, with the tasks they share.
function seesAll(p) { return !!p.owner; }
function ownCards(me, cards) { return cards.filter(function (c) { return c.w.indexOf(me.id) >= 0; }); }
// Someone who receives only their own tasks sends back only those. Everyone else's stay as the store has them.
function keepOthers(me, name, data, now) {
  var n = parse(name);
  if (seesAll(me) || !now || n.kind !== 'days' && n.kind !== 'start') return data;
  var out = {}, hidden = now.data.cards.filter(function (c) { return c.w.indexOf(me.id) < 0; }), ids = hidden.map(function (c) { return c.i; });
  for (var k in data) out[k] = data[k];
  out.cards = hidden.concat(data.cards.filter(function (c) { return ids.indexOf(c.i) < 0; }));
  return out;
}

function mayWrite(me, name, all) {
  var n = parse(name);
  if (!n) return false;
  if (n.kind === 'shop' || n.kind === 'later') return true;
  if (n.kind === 'ticks' || n.kind === 'words' || n.kind === 'diary' || n.kind === 'ideas') return n.id === me.id;
  if (n.kind === 'learnt') return n.id === me.id && !!me.kid; // each child writes their own
  if (n.kind === 'info' || n.kind === 'laundry') return !!me.owner;
  if (me.kid) return false;
  if (n.kind === 'practice') return isKid(all, n.id); // parents tick what has been practised
  return n.kind !== 'growth' || n.id === me.id || isKid(all, n.id);
}

// What this person may see of a document: all of it, part of it, or nothing (null).
function view(me, name, data, all) {
  var n = parse(name);
  if (!n) return null;
  if (n.kind === 'words') return n.id === me.id ? data : null;
  if (n.kind === 'diary') {
    if (n.id === me.id) return data;
    if (me.kid) return null;
    // Parents read only the days started after the page began to say so. Earlier days stay private.
    var open = {}; for (var day in data.days) if (data.open && data.open[day] === 1) open[day] = data.days[day];
    return { days: open };
  }
  // The owner receives everyone's ticks and ideas. Others receive their own. Parents also receive the children's school notes.
  if (n.kind === 'ticks' || n.kind === 'ideas') return seesAll(me) || n.id === me.id ? data : null;
  if (n.kind === 'learnt' || n.kind === 'practice') return !me.kid || n.id === me.id ? data : null;
  if (me.kid && (n.kind === 'growth' || n.kind === 'wardrobe' || n.kind === 'stock')) return null; // the children's apps have no Health, Clothes or targets
  if ((n.kind === 'days' || n.kind === 'start') && !seesAll(me)) {
    var mine = {}; for (var f in data) mine[f] = data[f];
    mine.cards = ownCards(me, data.cards);
    return mine;
  }
  // Laundry: what each person wears, their jobs and where their things go. Own only, as with the routine.
  if (n.kind === 'laundry' && !seesAll(me)) {
    var part = {}; for (var g in data) part[g] = data[g];
    ['wear', 'jobs', 'care'].forEach(function (l) { part[l] = ownCards(me, data[l] || []); });
    return part;
  }
  // Of the notes, everyone else receives only the house rules.
  if (n.kind === 'info' && !me.owner) return { sections: data.sections.filter(function (x) { return x.id === 'rules'; }) };
  if (n.kind === 'growth') return n.id === me.id || isKid(all, n.id) ? data : null; // each parent: their own and the children's
  return data;
}

// Refuse anything the app itself could not have made, so one bad save cannot break everyone's app.
function wellFormed(name, d) {
  var kind = parse(name).kind, list = function (a, key) { return Array.isArray(a) && a.every(function (x) { return x && typeof x === 'object' && typeof x[key] === 'string'; }); };
  if (!d || typeof d !== 'object' || Array.isArray(d) || JSON.stringify(d).length > MAX_DOC) return false;
  if (kind === 'days' || kind === 'start') return list(d.cards, 'i') && d.cards.every(function (c) { return typeof c.w === 'string' && typeof c.t === 'string' && typeof c.h === 'number'; });
  if (kind === 'shop' || kind === 'later' || kind === 'ideas') return list(d.items, 'id') && d.items.every(function (x) { return typeof x.n === 'string' && x.n.length <= 300; });
  if (kind === 'learnt') return list(d.items, 'id') && d.items.every(function (x) { return typeof x.t === 'string' && typeof x.s === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.day); });
  if (kind === 'practice') return Object.keys(d).every(function (k) { return typeof d[k] === 'number'; });
  if (kind === 'diary') return !!d.days && typeof d.days === 'object' && (d.open === undefined || !!d.open && typeof d.open === 'object') && Object.keys(d.days).every(function (k) { return typeof d.days[k] === 'string'; });
  if (kind === 'laundry') return ['wear', 'jobs', 'care'].every(function (l) { return list(d[l], 'id') && d[l].every(function (x) { return typeof x.w === 'string'; }); });
  if (kind === 'stock') {
    return ['items', 'dishes'].every(function (l) { return list(d[l], 'id') && d[l].every(function (x) { return typeof x.n === 'string' && typeof x.g === 'string'; }); }) && d.items.every(function (x) { return typeof x.need === 'number'; }) && !!d.cl && typeof d.cl === 'object' && !Array.isArray(d.cl);
  }
  if (kind === 'wardrobe') return list(d.items, 'id') && list(d.people, 'id');
  if (kind === 'info') return list(d.sections, 'id');
  if (kind === 'growth') return list(d.rows, 'date');
  if (kind === 'words') return !!d.days && typeof d.days === 'object';
  return Object.keys(d).every(function (k) { return d[k] && typeof d[k] === 'object'; });
}
function publicPerson(p) { return { id: p.id, name: p.name, kid: !!p.kid, wear: p.wear || '', owner: !!p.owner }; }

function handle(req, store) {
  var people = store.get('people'), all = people ? people.data : [], h = store.hash(String(req.k || '')), me = null, device = null;
  all.forEach(function (p) { p.devices.forEach(function (d) { if (d.h === h) { me = p; device = d; } }); });
  if (!me) return { error: 'no-access' };
  var savePeople = function () { store.put('people', all); };

  if (req.op === 'sync') {
    var saved = {}, refused = [], docs = {}, have = req.have || {};
    (req.put || []).slice(0, 60).forEach(function (w) {
      if (!w || !mayWrite(me, w.doc, all) || !wellFormed(w.doc, w.data)) { refused.push(String(w && w.doc)); return; }
      var now = store.get(w.doc);
      // Someone else saved first: leave theirs. The newer copy goes back below for the device to combine and send again.
      if ((now ? now.v : 0) !== (w.v || 0)) return;
      saved[w.doc] = store.put(w.doc, keepOthers(me, w.doc, w.data, now));
    });
    store.names().forEach(function (n) {
      if (!parse(n)) return;
      var r = store.get(n);
      if (r.v === have[n] || r.v === saved[n]) return;
      var d = view(me, n, r.data, all);
      if (d) docs[n] = { v: r.v, data: d };
    });
    var cal = store.calendar();
    if (cal) { var cv = store.hash(JSON.stringify(cal)).slice(0, 12); if (cv !== have.cal) docs.cal = { v: cv, data: cal }; }
    if (store.now() - (device.seen || 0) > 36e5) { device.seen = store.now(); savePeople(); }
    var self = publicPerson(me); self.all = seesAll(me);
    return { store: STORE, me: self, people: all.map(publicPerson), docs: docs, saved: saved, refused: refused };
  }

  // Everything below changes who has access, so it is for the owner alone.
  if (!me.owner) return { error: 'not-allowed' };
  var p = all.filter(function (x) { return x.id === req.id; })[0], result = {};
  if (req.id && !p) return { error: 'no-person' };
  if (req.op === 'invite' && p) { result.key = store.newKey(); p.devices.push({ h: store.hash(result.key), made: store.now(), seen: 0 }); savePeople(); }
  else if (req.op === 'remove' && p) {
    if (req.device === device.h.slice(0, 12)) return { error: 'this-device' };
    p.devices = p.devices.filter(function (d) { return d.h.slice(0, 12) !== req.device; }); savePeople();
  } else if (req.op !== 'access') return { error: 'unknown' };
  result.access = all.map(function (x) {
    return { id: x.id, name: x.name, devices: x.devices.map(function (d) { return { id: d.h.slice(0, 12), made: d.made, seen: d.seen, here: d === device }; }) };
  });
  return result;
}

/* ---------- Google: the web address, the sheet and the calendar ---------- */

function doPost(e) {
  var lock = LockService.getScriptLock(), out;
  try {
    lock.waitLock(20000);
    out = handle(JSON.parse(e.postData.contents), sheetStore());
    SpreadsheetApp.flush();
  } catch (err) { console.error(err); out = { error: 'busy' }; } finally { lock.releaseLock(); }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('The family store is running.'); }

// One row for each document: name, version, time saved, then the text in pieces, as a cell holds at most 50,000 characters.
function sheetStore() {
  var book = SpreadsheetApp.getActive(), sheet = book.getSheetByName('Family data') || book.insertSheet('Family data'), rows = {};
  if (sheet.getLastRow()) sheet.getDataRange().getValues().forEach(function (r, i) { if (r[0]) rows[r[0]] = { row: i + 1, v: Number(r[1]), text: r.slice(3).map(function (x) { return String(x).slice(1); }).join('') }; });
  return {
    names: function () { return Object.keys(rows); },
    get: function (n) { return rows[n] ? { v: rows[n].v, data: JSON.parse(rows[n].text) } : null; },
    put: function (n, data) {
      var old = rows[n], text = JSON.stringify(data), v = (old ? old.v : 0) + 1, row = old ? old.row : sheet.getLastRow() + 1, cells = [];
      for (var i = 0; i < text.length; i += 45000) cells.push('~' + text.slice(i, i + 45000)); // "~" stops a piece being read as a number or formula
      if (sheet.getMaxColumns() < cells.length + 3) sheet.insertColumnsAfter(sheet.getMaxColumns(), cells.length + 3 - sheet.getMaxColumns());
      if (old) sheet.getRange(row, 4, 1, sheet.getMaxColumns() - 3).clearContent();
      sheet.getRange(row, 1, 1, cells.length + 3).setValues([[n, v, new Date().toISOString()].concat(cells)]);
      rows[n] = { row: row, v: v, text: text };
      return v;
    },
    calendar: calendarDoc,
    now: function () { return Date.now(); },
    newKey: function () { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); },
    hash: function (s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
  };
}

// The next three weeks from the shared family calendar and public holidays. No other calendar is ever read.
var CALENDARS = ['Family', 'Family Routine', 'Holidays in Australia'];
function calendarDoc() {
  var cache = CacheService.getScriptCache(), kept = cache.get('cal'), out = { events: [] };
  if (kept) return JSON.parse(kept);
  try {
    var zone = Session.getScriptTimeZone(), from = new Date(), to = new Date(from.getTime() + 21 * 864e5);
    from.setHours(0, 0, 0, 0);
    CALENDARS.forEach(function (name) {
      CalendarApp.getCalendarsByName(name).forEach(function (c) {
        c.getEvents(from, to).slice(0, 60).forEach(function (e) {
          var all = e.isAllDayEvent(), s = all ? e.getAllDayStartDate() : e.getStartTime();
          out.events.push({ d: Utilities.formatDate(s, zone, 'yyyy-MM-dd'), t: all ? '' : Utilities.formatDate(s, zone, 'HH:mm'), n: e.getTitle().slice(0, 100) });
        });
      });
    });
    out.events.sort(function (a, b) { return (a.d + a.t).localeCompare(b.d + b.t); });
  } catch (err) { console.error(err); return null; } // the rest of the app works without the calendar
  cache.put('cal', JSON.stringify(out).slice(0, 95000), 600);
  return out;
}

/* ---------- each person's routine in Google Calendar ---------- */

// One way only: the plan is changed in the app, and these calendars follow it. Each person has a separate calendar that this
// script made, holding only their own and shared tasks. The permission it asks for reaches no other calendar.
var AHEAD = 7, BEHIND = 8; // days kept filled, and days looked back over to clear old ones

function dayAfter(k, n) { return new Date(Date.parse(k) + n * 864e5).toISOString().slice(0, 10); }
// One person's tasks as events, from the day today (YYYY-MM-DD). Waiting tasks and turns by date work as in ../store.js.
function routineEvents(plan, id, today) {
  var out = [];
  for (var n = 0; n < AHEAD; n++) {
    var k = dayAfter(today, n), day = plan[DAYS[(new Date(k).getUTCDay() + 6) % 7]];
    (day ? day.cards : []).forEach(function (c) {
      if (c.w.indexOf(id) < 0 || c.from && k < c.from) return;
      var start = Date.parse(k) + (c.h * 60 + (c.a || 0)) * 6e4;
      if (c.swap && c.a != null && Math.round((Date.parse(k) - Date.parse(c.swap[0])) / 864e5) % 2) start += c.swap[1] * 6e4;
      var at = function (t) { return new Date(t).toISOString().slice(0, 19); };
      out.push({ s: at(start), e: at(start + Math.max(5, c.m || 0) * 6e4), t: c.t + (c.f === 2 ? ' (every 2nd week)' : c.f === 4 ? ' (monthly)' : '') });
    });
  }
  return out.sort(function (a, b) { return (a.s + a.t).localeCompare(b.s + b.t); });
}
// Makes a calendar match: adds what is missing, then removes whatever the plan does not have.
function matchCalendar(cal, want) {
  var name = function (x) { return [x.s, x.e, x.t].join('|'); }, spare = {}, count = { added: 0, removed: 0 };
  cal.list().forEach(function (x) { (spare[name(x)] = spare[name(x)] || []).push(x.id); });
  want.forEach(function (x) { if ((spare[name(x)] || []).length) spare[name(x)].pop(); else { cal.add(x); count.added++; } });
  Object.keys(spare).forEach(function (k) { spare[k].forEach(function (id) { cal.remove(id); count.removed++; }); });
  return count;
}
// The document "routines" says which calendar belongs to whom. It is not in parse(), so no device ever receives it.
// locked(f) runs f(store) while nobody else is saving. The calendar work, which is slow, stays outside it.
function startRoutines(locked, google, who) {
  locked(function (store) {
    var now = store.get('routines'), kept = now ? now.data : {};
    store.get('people').data.filter(who).forEach(function (p) {
      if (kept[p.id]) return;
      kept[p.id] = { cal: google.make('Routine - ' + p.name), done: '' };
      store.put('routines', kept);
    });
  });
}
function followPlan(locked, google, today) {
  var plan = {}, kept = {}, hash, failed = [];
  locked(function (store) {
    var now = store.get('routines'); kept = now ? now.data : {}; hash = store.hash;
    if (Object.keys(kept).length) DAYS.forEach(function (d) { var r = store.get('days/' + d); if (r) plan[d] = r.data; });
  });
  if (!Object.keys(kept).length) return failed;
  if (Object.keys(plan).length < 7) throw new Error('Part of the plan is missing. No calendar was changed.');
  Object.keys(kept).forEach(function (id) {
    try {
      var want = routineEvents(plan, id, today), mark = hash(JSON.stringify([today, want]));
      if (mark === kept[id].done) return;
      matchCalendar(google.open(kept[id].cal, today), want);
      locked(function (store) { var all = store.get('routines').data; if (all[id]) { all[id].done = mark; store.put('routines', all); } });
    } catch (err) { console.error(err); failed.push(id); } // the others still follow, and the next run tries this one again
  });
  return failed;
}

function lockedStore(f) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { f(sheetStore()); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
}
// Google refuses many changes in a row, so each one is followed by a short rest, and a refused one is tried again after a longer one.
function gently(change, rest) {
  for (var wait = 2000; ; wait *= 2) {
    try { change(); rest(250); return; } catch (err) { if (wait > 32000 || !/rate limit|quota|too many/i.test(String(err))) throw err; rest(wait); }
  }
}
function googleCalendars() {
  var zone = Session.getScriptTimeZone();
  return {
    make: function (name) { return Calendar.Calendars.insert({ summary: name, description: 'Follows the plan in the Family app. Changes made here are replaced.', timeZone: zone }).id; },
    open: function (cal, today) {
      var time = function (d) { return Utilities.parseDate(d + ' 00:00', zone, 'yyyy-MM-dd HH:mm').toISOString(); };
      return {
        list: function () {
          var out = [], page = null;
          do {
            var r = Calendar.Events.list(cal, { timeMin: time(dayAfter(today, -BEHIND)), timeMax: time(dayAfter(today, AHEAD + 1)), timeZone: zone, singleEvents: true, maxResults: 2500, pageToken: page });
            (r.items || []).forEach(function (e) { out.push({ id: e.id, s: String(e.start.dateTime || e.start.date).slice(0, 19), e: String(e.end.dateTime || e.end.date).slice(0, 19), t: e.summary || '' }); });
            page = r.nextPageToken;
          } while (page);
          return out;
        },
        // No reminders, and the time still shows as free.
        add: function (x) { gently(function () { Calendar.Events.insert({ summary: x.t, start: { dateTime: x.s, timeZone: zone }, end: { dateTime: x.e, timeZone: zone }, transparency: 'transparent', reminders: { useDefault: false, overrides: [] } }, cal); }, Utilities.sleep); },
        remove: function (id) { gently(function () { Calendar.Events.remove(cal, id); }, Utilities.sleep); }
      };
    }
  };
}
// Run from the editor: makes the owner's calendar, or everyone's. Running one again makes no second calendar.
function startMyRoutine() { startRoutines(lockedStore, googleCalendars(), function (p) { return p.owner; }); keepRoutines(); }
function startFamilyRoutines() { startRoutines(lockedStore, googleCalendars(), function () { return true; }); keepRoutines(); }
// For a timer, every 15 minutes. It changes a calendar only when the plan or the date has changed.
function keepRoutines() {
  var alone = LockService.getUserLock();
  if (!alone.tryLock(1000)) return; // the last run is still going
  try {
    var failed = followPlan(lockedStore, googleCalendars(), Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'));
    if (failed.length) throw new Error('Calendars not brought up to date: ' + failed.length);
  } finally { alone.releaseLock(); }
}

/* ---------- setting up, from the Apps Script editor ---------- */

// FAMILY = { people: [{id, name, kid, owner, wear}], docs: { 'days/mon': {...}, ... } }
function fill(store, family) {
  if (store.get('people')) throw new Error('This store is already set up. Nothing was changed.');
  var key = store.newKey();
  Object.keys(family.docs || {}).forEach(function (n) { store.put(n, family.docs[n]); });
  store.put('people', family.people.map(function (p) {
    return { id: p.id, name: p.name, kid: !!p.kid, owner: !!p.owner, wear: p.wear || '', devices: p.owner ? [{ h: store.hash(key), made: store.now(), seen: 0 }] : [] };
  }));
  return key;
}
// Run once, with a second file that says: var FAMILY = {...}
function setup() { calendarDoc(); console.log('Your owner code: ' + fill(sheetStore(), FAMILY)); }
// Only if every owner device is lost: makes a new owner code. The old ones keep working until removed in the app.
function newOwnerCode() {
  var store = sheetStore(), all = store.get('people').data, key = store.newKey();
  all.filter(function (p) { return p.owner; })[0].devices.push({ h: store.hash(key), made: store.now(), seen: 0 });
  store.put('people', all);
  console.log('Your new owner code: ' + key);
}

if (typeof module !== 'undefined') module.exports = { handle: handle, fill: fill, sheetStore: sheetStore, routineEvents: routineEvents, startRoutines: startRoutines, followPlan: followPlan, gently: gently };
