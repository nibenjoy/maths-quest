/**
 * The private store for the family app. It runs in the family's own Google account, next to a private Google Sheet.
 * Every request carries a device's secret key. The store works out whose device it is and sends only what they may see.
 * There is no family data in this file. See README.md.
 * @OnlyCurrentDoc
 */
var DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], MAX_DOC = 400000, STORE = 4; // STORE: the app checks it, so an older store never gets pages it cannot keep

/* ---------- the rules: plain code, so the tests and the demo run exactly this ---------- */

// Underwear counts show only to the person and the parents. The Clothes page uses the same words.
var PRIVATE_ITEM = /underwear|undies|underpants|briefs|boxer|singlet|\bbras?\b|\bcrops?\b|\.vests?\b|period/i;
function isPrivateItem(i) { return PRIVATE_ITEM.test(i.id + ' ' + i.n); }

function parse(name) {
  var m = /^(days|start|ticks|words|growth|learnt|practice|diary|ideas)\/([A-Za-z0-9]{1,8})$/.exec(name);
  if (m) return (m[1] === 'days' || m[1] === 'start') && DAYS.indexOf(m[2]) < 0 ? null : { kind: m[1], id: m[2] };
  return name === 'shop' || name === 'later' || name === 'wardrobe' || name === 'info' ? { kind: name, id: '' } : null;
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
  if (n.kind === 'info') return !!me.owner;
  if (me.kid) return false;
  if (n.kind === 'practice') return isKid(all, n.id); // parents tick what has been practised
  return n.kind !== 'growth' || n.id === me.id || isKid(all, n.id);
}

// What this person may see of a document: all of it, part of it, or nothing (null).
function view(me, name, data, all) {
  var n = parse(name);
  if (!n) return null;
  if (n.kind === 'words' || n.kind === 'diary') return n.id === me.id ? data : null;
  if (n.kind === 'ticks') return seesAll(me) || n.id === me.id ? data : null;
  if ((n.kind === 'days' || n.kind === 'start') && !seesAll(me)) {
    var mine = {}; for (var f in data) mine[f] = data[f];
    mine.cards = ownCards(me, data.cards);
    return mine;
  }
  // Of the notes, everyone else receives only the house rules.
  if (n.kind === 'info' && !me.owner) return { sections: data.sections.filter(function (x) { return x.id === 'rules'; }) };
  if (n.kind === 'growth') {
    if (!me.kid) return n.id === me.id || isKid(all, n.id) ? data : null;
    // Children see their own height, never a weight.
    return n.id !== me.id ? null : { dob: data.dob, sex: data.sex, rows: (data.rows || []).filter(function (r) { return r.h; }).map(function (r) { return { date: r.date, h: r.h }; }) };
  }
  if (n.kind === 'wardrobe' && me.kid) {
    return {
      people: data.people.map(function (p) { return p.id === me.wear ? p : { id: p.id, name: p.name, kind: p.kind, z: [], t: p.t }; }),
      items: data.items.filter(function (i) { return i.p === me.wear || !isPrivateItem(i); }).map(function (i) {
        if (i.p === me.wear) return i;
        var c = {}; for (var k in i) if (k !== 'size' && k !== 'note') c[k] = i[k];
        return c;
      })
    };
  }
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
  if (kind === 'diary') return !!d.days && typeof d.days === 'object' && Object.keys(d.days).every(function (k) { return typeof d.days[k] === 'string'; });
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

if (typeof module !== 'undefined') module.exports = { handle: handle, fill: fill, sheetStore: sheetStore };
