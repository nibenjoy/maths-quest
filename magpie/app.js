{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const nice = k => parse(k).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- saved progress ---------- */
// On its own, Magpie keeps progress on this device. Inside the family app, the family store keeps it.
const HOST = (() => { try { return parent !== window && parent.Family?.ready ? parent.Family : null; } catch { return null; } })(), DOC = HOST && `words/${HOST.me.id}`;
const STORE = 'magpie-v1';
let state = { days: {}, tricky: {} }, saveFailed = false;
try { state = { ...state, ...(HOST ? HOST.get(DOC) : JSON.parse(localStorage.getItem(STORE) || '{}')) }; } catch { saveFailed = true; }
const save = () => { if (HOST) return HOST.set(DOC, state, changed); try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { saveFailed = true; } };
const day = k => state.days[k] ||= { heard: [], read: [], quiz: null, own: '' };

let today = key(new Date()), shown = today, tab = 'weather';
// The same three words for everyone on a date. After the last word the list starts again.
const wordsFor = k => { const n = Math.max(0, daysBetween(START, k)) * 3; return [0, 1, 2].map(i => WORDS[(n + i) % WORDS.length]); };
const collected = () => Object.keys(state.days).sort().reverse().flatMap(k => wordsFor(k).filter(w => state.days[k].heard.includes(w.w)));

// Progress made on this person's other device. The page waits if they are writing or in the quiz.
function changed(names) {
  if (!names.includes(DOC)) return;
  state = { days: {}, tricky: {}, ...HOST.get(DOC) }; loadWeather();
  if (tab === 'quiz' && quiz || document.activeElement?.matches('textarea,input')) frame(); else draw();
}
// Moving progress from the old Magpie icon into the family app: a code made there is pasted here.
const toCode = () => 'MAGPIE:' + btoa(encodeURIComponent(JSON.stringify(state)));
function addCode(text) {
  const got = JSON.parse(decodeURIComponent(atob(/MAGPIE:([\w+/=]+)/i.exec(text.replace(/\s/g, ''))[1]))), list = a => Array.isArray(a) ? a.filter(x => typeof x === 'string') : [], both = (a, b) => [...new Set([...a, ...list(b)])];
  for (const [k, d] of Object.entries(got.days)) if (/^\d{4}-\d\d-\d\d$/.test(k) && d) { const o = day(k), q = d.quiz; o.heard = both(o.heard, d.heard); o.read = both(o.read, d.read); if (!o.quiz && q) o.quiz = { score: Number(q.score) || 0, of: Number(q.of) || 0 }; o.own ||= String(d.own || '').slice(0, 300); if (d.news) o.news = true; }
  for (const w of Object.keys(got.tricky || {})) if (WORDS.some(x => x.w === w)) state.tricky[w] ||= 2;
}

/* ---------- listening ---------- */
// Everything read aloud is a recording made by record.py, never the device's own voice.
const player = new Audio(); let playing = null, failed = null;
player.preload = 'none';
// One word or its sentence. how: '' as spoken, '-slow' slowly, '-ex' the example sentence.
function sayWord(w, how, b) {
  hush();
  const name = b.dataset.name ||= b.textContent;
  b.textContent = name;
  player.src = `audio/words/${w}${how}.mp3`;
  player.play().catch(e => { if (e.name !== 'AbortError') b.textContent = 'Could not play. Try again'; });
}

/* ---------- news ---------- */
let editions = null, edition = 0, newsError = false;
const safeUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
async function loadNews() {
  try {
    const r = await fetch('news.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const list = (await r.json()).editions.filter(e => e.date <= today && e.stories.length).sort((a, b) => b.date.localeCompare(a.date));
    // Keep the reader on the edition they have open when a newer one arrives.
    const open = editions?.[edition]?.date, at = list.findIndex(e => e.date === open);
    edition = edition > 0 && at > 0 ? at : 0;
    editions = list; newsError = false;
  } catch { newsError = true; }
  if (tab === 'news') draw(); else frame();
}

/* ---------- what is finished ---------- */
// The news is done after at least one story from Australia and one from the world.
const newsDone = () => { const d = day(today), e = editions?.[0]; if (!e) return !!d.news;
  if (!d.news && ['Australia', 'World'].every(n => e.stories.some((s, i) => s.section === n && s.body && d.read.includes(`${e.date}/${i}`)))) { d.news = true; save(); }
  return !!d.news; };
const done = () => { const d = day(today); return [newsDone(), wordsFor(today).every(w => d.heard.includes(w.w)), !!d.quiz]; };

function frame() {
  const d = done(), n = d.filter(Boolean).length;
  $('#date').textContent = nice(today);
  $('#scene').innerHTML = magpieSVG(d);
  $('#status').textContent = saveFailed ? 'This device is not saving your progress. Turn off private browsing.'
    : n === 3 ? 'All done for today. The nest is full!'
    : n ? `${n} of 3 treasures found today.` : 'Find three treasures: news, word and quiz.';
  $('#tabs').innerHTML = [['weather', 'Weather'], ['news', 'News', d[0]], ['words', 'Word', d[1]], ['quiz', 'Quiz', d[2]]]
    .map(([id, name, ok]) => `<button data-tab="${id}"${(tab === 'nest' ? 'words' : tab) === id ? ' aria-current="page"' : ''}>${name}${ok ? '<span class="tick" role="img" aria-label="done"></span>' : ''}</button>`).join('');
}

/* ---------- words ---------- */
const wordCard = w => `<article class="word"><h3>${esc(w.w)}</h3>
  <p class="say">${esc(w.say)} <span class="soft">${w.type}</span></p>
  <div class="row"><button class="main" data-say="${esc(w.w)}">Hear it</button><button data-slow="${esc(w.w)}">Slowly</button><button data-ex="${esc(w.w)}">Sentence</button></div>
  <p class="m">${esc(w.m)}</p>
  <p class="ex">${esc(w.ex).replace(new RegExp(`\\b${w.w}\\b`, 'i'), '<b>$&</b>')}</p>
  <p class="soft">Often used as: ${w.go.map(esc).join('; ')}</p></article>`;
function wordsView() {
  const d = state.days[shown] || { heard: [], own: '' }, isToday = shown === today;
  return `<div class="head"><h2>${isToday ? 'Today\'s three words' : esc(nice(shown))}</h2><div class="row">
    ${shown > START ? '<button data-go="-1">Day before</button>' : ''}${isToday ? '' : '<button data-go="1">Day after</button><button data-go="0">Today</button>'}</div></div>
  <div class="words">${wordsFor(shown).map(wordCard).join('')}</div>
  <div class="own"><label for="own">Your turn: write a sentence with one of these words</label>
  <textarea id="own" maxlength="300">${esc(d.own || '')}</textarea></div>
  ${isToday ? '<p class="next"><button class="main" data-tab="quiz">Next: the quiz</button></p>' : ''}
  <p class="next"><button data-tab="nest">See all my words</button></p>`;
}

/* ---------- news ---------- */
// Each story can have a recording (record.py). Nothing plays until the reader asks.
const canHear = s => /^audio\/[\w-]+\.mp3$/.test(s.audio || '');
const label = f => failed === f ? 'Could not play. Try again' : playing === f ? 'Stop reading' : 'Read it to me';
const relabel = () => document.querySelectorAll('[data-story]').forEach(b => { b.textContent = label(b.dataset.story); });
function hush() { playing = null; player.pause(); relabel(); }
function readStory(f) {
  failed = null;
  if (playing === f) return hush();
  playing = f; player.src = f; relabel();
  player.play().catch(e => { if (playing === f && e.name !== 'AbortError') { failed = f; hush(); } });
}
player.addEventListener('ended', hush);
// Inside the family app, stop when another tab is opened.
player.addEventListener('timeupdate', () => { if (playing && window.frameElement?.hidden) hush(); });
const sourceLink = s => { const u = safeUrl(s.url), n = esc(s.name); return `${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${n}</a>` : n} (${esc(parse(s.date).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }))})`; };
// Editions used to have some headline-only items, so a story without a body still shows safely.
function storyView(s, id, read) {
  const src = `<p class="src soft">Facts from ${sourceLink(s.source)}${s.also ? `, checked with ${sourceLink(s.also)}` : ''}</p>`;
  if (!s.body) return `<article class="story"><h3>${esc(s.title)}</h3>${src}</article>`;
  return `<article class="story"><h3>${esc(s.title)}</h3><p class="place">Where: ${esc(s.place)}</p>
    <div class="full">${s.body.map(p => `<p>${esc(p)}</p>`).join('')}
    <p><b>Why it matters:</b> ${esc(s.why)}</p>
    <dl>${s.words.map(g => `<div><dt>${esc(g.w)}:</dt> <dd>${esc(g.m)}</dd></div>`).join('')}</dl>
    <p class="ask">Talk about it: ${esc(s.ask)}</p></div>
    <div class="row">${read.includes(id) ? '<button disabled>Done</button>' : `<button class="main" data-read="${id}">I have read this</button>`}${canHear(s) ? `<button data-story="${esc(s.audio)}">${label(s.audio)}</button>` : ''}</div>
    ${src}</article>`;
}
// At about 170 words a minute, a steady pace for a 12 year old.
const minutes = e => Math.max(1, Math.round(e.stories.map(s => [s.title, s.place || '', ...(s.body || []), s.why || '', ...(s.words || []).map(g => `${g.w} ${g.m}`), s.ask || ''].join(' ')).join(' ').split(/\s+/).length / 170));
function newsView() {
  if (!editions) return newsError ? '<h2>The news could not load</h2><p>Check the internet and try again. Your words and quiz still work.</p><p class="next"><button class="main" data-reload>Try again</button></p>' : '<p>Loading the news...</p>';
  const e = editions[edition];
  if (!e) return '<h2>No news yet</h2><p>Your words and quiz are ready to go.</p>';
  const read = state.days[today]?.read || [];
  return `<div class="head"><h2>News for ${esc(nice(e.date))}</h2><div class="row">
    ${editions[edition + 1] ? '<button data-ed="1">Older</button>' : ''}${edition ? '<button data-ed="-1">Newer</button>' : ''}</div></div>
  ${edition === 0 && e.date !== today ? '<p class="note">Today\'s news has not arrived yet, so this is the latest we have.</p>' : ''}
  ${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}
  ${edition === 0 ? `<p class="soft">${e.stories.length} stories, about ${minutes(e)} minutes to read them all. Read at least one from Australia and one from the world.</p>` : ''}
  ${['Australia', 'World'].map(n => `<section class="part"><h2>${n}</h2>${e.stories.map((s, i) => s.section === n ? storyView(s, `${e.date}/${i}`, read) : '').join('')}</section>`).join('')}
  <p class="src soft">Links may be blocked on your device. The stories here make sense without them.</p>
  <p class="next"><button class="main" data-tab="words">Next: today's words</button></p>`;
}

/* ---------- weather ---------- */
// The place is kept with this person's progress. The last forecast is kept on the device, for when it is offline.
const WX = 'magpie-weather';
let weather = null, weatherError = false, asking = null;
try { weather = JSON.parse(localStorage.getItem(WX)); if (!Array.isArray(weather?.days)) weather = null; } catch { weather = null; }
const myPlace = () => PLACES.find(p => p.name === state.place);
async function loadWeather() {
  const p = myPlace();
  if (!p || asking === p || weather?.place === p.name && Date.now() - weather.made < 36e5 && weather.days.some(d => d.date === today)) return;
  asking = p; weatherError = false;
  try {
    const w = await getForecast(p);
    if (asking !== p) return; // another place was chosen meanwhile
    weather = w;
    try { localStorage.setItem(WX, JSON.stringify(w)); } catch {}
  } catch { if (asking !== p) return; weatherError = true; }
  asking = null;
  if (tab === 'weather' && document.activeElement?.id !== 'place') draw();
}
const pick = (n, steps) => steps.find(([from]) => n >= from)[1];
const SKY = [[95, 'thunderstorms'], [85, 'snow showers'], [80, 'showers'], [71, 'snow'], [66, 'icy rain'], [65, 'heavy rain'], [61, 'rain'], [51, 'drizzle'], [45, 'fog'], [3, 'cloudy skies'], [2, 'some sun and some cloud'], [1, 'mostly sunny skies'], [0, 'sunny skies']];
const FEEL = [[40, 'Extremely hot'], [35, 'Very hot'], [30, 'Hot'], [25, 'Warm'], [20, 'Mild'], [14, 'Cool'], [-99, 'Cold']];
const UV = [[11, 'extreme'], [8, 'very high'], [6, 'high'], [3, 'moderate'], [0, 'low']];
const wet = d => d.rain >= 40 || d.code >= 61 && d.rain >= 20;
const summary = d => `${pick(d.hi, FEEL)} with ${pick(d.code, SKY)}, from ${d.lo} up to ${d.hi} degrees.`;
// Sun protection from a UV of 3 is the Australian advice.
function bring(d) {
  const l = [];
  if (d.uv >= 3) l.push('Hat, sunscreen and sunglasses');
  if (wet(d)) l.push('Raincoat or umbrella');
  if (d.hi >= 30) l.push('Extra water and light, loose clothes');
  if (d.hi < 20) l.push(d.hi < 14 ? 'A warm coat' : 'A jumper or jacket');
  else if (d.lo < 14) l.push('A jumper for the morning');
  return l.length ? l : ['Nothing special today'];
}
function careful(d) {
  const l = [];
  if (d.code >= 95) l.push('Storms are possible. If you hear thunder, go indoors.');
  if (d.hi >= 35) l.push('Stay in the shade in the middle of the day, and drink water often.');
  if (d.gust >= 60) l.push('Strong gusts are possible, so keep away from big trees.');
  return l;
}
function placePicker() {
  const states = [...new Set(PLACES.map(p => p.state))];
  return `<label for="place">Nearest place</label><select id="place"><option value="">Choose</option>${states.map(s => `<optgroup label="${esc(s)}">${PLACES.filter(p => p.state === s).map(p => `<option${p.name === state.place ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('')}</select>
    <p class="soft">${HOST ? 'Your choice is kept in the family\'s private store.' : 'Your choice is kept on this device.'}</p>`;
}
function weatherView() {
  const next = '<p class="next"><button class="main" data-tab="news">Next: the news</button></p>';
  const p = myPlace(), again = '<p class="next"><button data-forecast>Try again</button></p>';
  if (!p) return `<h2>Where are you?</h2><p>Choose the place nearest to you. You only need to do this once.</p><div class="place-box">${placePicker()}</div>${next}`;
  const change = `<details class="move"><summary>Change place</summary><div class="place-box">${placePicker()}</div></details>`;
  const days = weather?.place === p.name ? weather.days : [], i = days.findIndex(d => d.date === today), d = days[i], after = days[i + 1];
  if (!d) return (weatherError ? `<h2>The weather could not load</h2><p>Check the internet and try again. If it never loads on this device, ask an adult to allow the website api.open-meteo.com in Screen Time.</p>${again}` : '<p>Loading the weather...</p>') + next + change;
  const care = careful(d);
  return `<h2>Weather for ${esc(nice(today))}</h2><p class="lead">${summary(d)}</p>
  <div class="parts">${['Morning', 'Afternoon', 'Evening'].map((n, k) => `<div><h3>${n}</h3><p class="deg">${Number(d.parts[k][0])}&deg;</p><p>${Number(d.parts[k][1])}% chance of rain</p></div>`).join('')}</div>
  <div class="two"><section><h3>What to expect</h3><ul>
    <li><b>Rain:</b> ${pick(d.rain, [[70, 'very likely'], [40, 'fairly likely'], [20, 'a small chance'], [0, 'unlikely']])}${d.mm ? `, about ${Number(d.mm)} mm` : ''}.</li>
    <li><b>Wind:</b> ${pick(d.wind, [[62, 'very strong'], [40, 'strong'], [20, 'breezy'], [0, 'light']])}, up to ${Number(d.wind)} km/h.</li>
    <li><b>UV from the sun:</b> ${pick(d.uv, UV)} (${Number(d.uv)}).${d.uv >= 3 ? ' Cover up outside.' : ''}</li></ul></section>
  <section><h3>Wear or take</h3><ul>${bring(d).map(x => `<li>${x}</li>`).join('')}</ul></section></div>
  ${care.length ? `<div class="note care">${care.map(x => `<p>${x}</p>`).join('')}</div>` : ''}
  ${after ? `<p><b>Tomorrow:</b> ${summary(after)}</p>` : ''}
  ${next}
  <p class="src soft">For ${esc(p.name)}. Updated ${esc(new Date(weather.made).toLocaleString('en-AU', { weekday: 'long', hour: 'numeric', minute: '2-digit' }))}. It can change, and it does not show official warnings. An adult can check those with the Bureau of Meteorology. Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>.</p>${change}`;
}

/* ---------- quiz ---------- */
let quiz = null;
function makeQuiz() {
  const now = wordsFor(today), meaning = w => ({ kind: 'choose', w, ask: `What does "${w.w}" mean?`, right: w.m,
    opts: shuffle([w.m, ...shuffle(WORDS.filter(x => x.type === w.type && x !== w)).slice(0, 3).map(x => x.m)]) });
  const word = w => ({ kind: 'choose', w, review: true, ask: `Which word means: ${w.m}?`, right: w.w,
    opts: shuffle([w.w, ...shuffle(WORDS.filter(x => x.type === w.type && x !== w)).slice(0, 3).map(x => x.w)]) });
  const spell = w => ({ kind: 'spell', w, ask: 'Type the missing word' });
  // Up to three earlier words: ones that went wrong first, then words from 1, 3, 7, 14 and 30 days ago.
  const seen = Object.keys(state.days).filter(k => k < today && state.days[k].quiz);
  const old = seen.flatMap(k => wordsFor(k)).filter(w => !now.includes(w));
  const due = [1, 3, 7, 14, 30].map(n => add(today, -n)).filter(k => seen.includes(k)).flatMap(k => shuffle(wordsFor(k)).slice(0, 1));
  const review = [...new Set([...shuffle(old.filter(w => state.tricky[w.w])), ...due, ...shuffle(old)])].filter(w => old.includes(w)).slice(0, 3);
  return { on: today, i: 0, score: 0, answered: null, qs: [...shuffle(now).map(meaning), ...shuffle(now).slice(0, 2).map(spell), ...review.map(word)] };
}
const clean = s => s.trim().toLowerCase().replace(/[^a-z]/g, '');
function answer(value) {
  const q = quiz.qs[quiz.i];
  if (quiz.answered) return;
  const ok = q.kind === 'spell' ? clean(value) === q.w.w : value === q.right;
  quiz.answered = { value, ok };
  if (ok) { quiz.score++; if (q.review && state.tricky[q.w.w] && --state.tricky[q.w.w] <= 0) delete state.tricky[q.w.w]; }
  else state.tricky[q.w.w] = 2; // two right answers on later days clear it
  if (quiz.i === quiz.qs.length - 1) { const d = day(today); if (!d.quiz) d.quiz = { score: quiz.score, of: quiz.qs.length }; }
  save(); draw(); $('#nextq').focus();
}
function quizView() {
  if (quiz && quiz.on !== today) quiz = null;
  if (!quiz) {
    const q = state.days[today]?.quiz;
    return `<div class="quiz"><h2>${q ? `Quiz done: ${q.score} out of ${q.of}` : 'Ready for the quiz?'}</h2>
    <p>${q ? 'Your first score is the one that counts. You can play again for practice.' : 'It covers today\'s three words, plus some from earlier days. Tricky words come back until you know them.'}</p>
    <p class="next"><button class="main" data-start>${q ? 'Play again' : 'Start'}</button></p></div>`;
  }
  if (quiz.i >= quiz.qs.length) return `<div class="quiz"><h2>You got ${quiz.score} out of ${quiz.qs.length}</h2>
    <p>${quiz.score === quiz.qs.length ? 'Every single one. Brilliant!' : 'The ones you missed will come back on another day.'}</p>
    <p class="next row"><button class="main" data-tab="nest">See my words</button><button data-start>Play again</button></p></div>`;
  const q = quiz.qs[quiz.i], a = quiz.answered;
  const body = q.kind === 'choose'
    ? `<div class="opts">${q.opts.map((o, i) => `<button data-opt="${i}"${a ? ' disabled' : ''} class="${a && o === q.right ? 'right' : a && o === a.value ? 'wrong' : ''}">${esc(o)}</button>`).join('')}</div>`
    : `<p>${esc(q.w.ex).replace(new RegExp(`\\b${q.w.w}\\b`, 'i'), '______')}</p><p class="soft">It means: ${esc(q.w.m)}</p>
      <form id="spell"><input id="spelling" aria-label="Missing word" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" value="${a ? esc(a.value) : ''}"${a ? ' disabled' : ''}>
      <div class="row">${a ? '' : '<button class="main">Check</button>'}<button type="button" data-listen="${esc(q.w.w)}">Hear the word</button></div></form>`;
  return `<div class="quiz"><div class="bar"><i style="width:${(quiz.i + (a ? 1 : 0)) / quiz.qs.length * 100}%"></i></div>
    <p class="soft">Question ${quiz.i + 1} of ${quiz.qs.length}${q.review ? ', from an earlier day' : ''}</p><h3>${esc(q.ask)}</h3>${body}
    ${a ? `<div class="fb" role="status"><p><b>${a.ok ? 'Correct!' : `Not quite. The answer is: ${esc(q.kind === 'spell' ? q.w.w : q.right)}`}</b></p>${q.kind === 'spell' ? '' : `<p>${esc(q.w.ex)}</p>`}</div><button class="main" id="nextq" data-next>${quiz.i < quiz.qs.length - 1 ? 'Next question' : 'See my score'}</button>` : ''}</div>`;
}

/* ---------- my words ---------- */
function nestView() {
  const ws = [...new Set(collected())], full = Object.values(state.days).filter(d => d.quiz).length;
  const move = HOST ? '<details class="move"><summary>Bring in my words from the old Magpie</summary><p>In the old Magpie, open Word, then See all my words, and copy the code. Then paste it here.</p><form id="bring"><textarea id="mcode" aria-label="Code from the old Magpie" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><p id="merr" role="alert"></p><button class="main">Add them</button></form></details>'
    : '<details class="move"><summary>Moving to the family app?</summary><p>Copy this code, then paste it in the family app: News, Word, See all my words.</p><p class="next"><button data-copy>Copy my code</button></p><textarea id="mout" readonly hidden aria-label="Your code"></textarea></details>';
  if (!ws.length) return '<h2>Your nest is empty</h2><p>Tap "Hear it" on a word and it will be kept here.</p><p class="next"><button class="main" data-tab="words">Go to today\'s words</button></p>' + (HOST ? move : '');
  return `<p><button data-tab="words">Back to today's words</button></p><div class="head"><h2>${ws.length} ${ws.length === 1 ? 'word' : 'words'} collected</h2><p>${full} ${full === 1 ? 'quiz' : 'quizzes'} finished</p></div>
  <ul class="list">${ws.map(w => `<li><div><b>${esc(w.w)}</b>${state.tricky[w.w] ? '<span class="tag">Tricky</span>' : ''}<br>${esc(w.m)}</div><button data-listen="${esc(w.w)}" aria-label="Hear ${esc(w.w)}">Hear</button></li>`).join('')}</ul>${move}`;
}

/* ---------- drawing and taps ---------- */
function draw() { frame(); $('#main').innerHTML = { weather: weatherView, words: wordsView, news: newsView, quiz: quizView, nest: nestView }[tab](); }
function go(t) {
  tab = t; hush();
  if (t === 'words') shown = today;
  draw();
  const top = $('header').offsetHeight; if (scrollY > top) scrollTo(0, top);
  $('#main').focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.tab) go(d.tab);
  else if (d.say || d.slow || d.ex) {
    const w = d.say || d.slow || d.ex;
    sayWord(w, d.ex ? '-ex' : d.slow ? '-slow' : '', b);
    const h = day(shown).heard;
    if (!h.includes(w)) { h.push(w); save(); frame(); }
  }
  else if (d.story) readStory(d.story);
  else if (d.listen) sayWord(d.listen, '', b);
  else if (d.go) { const n = Number(d.go); shown = n ? add(shown, n) : today; if (shown > today) shown = today; draw(); }
  else if (d.ed) { hush(); edition += Number(d.ed); draw(); scrollTo(0, $('header').offsetHeight); }
  else if (d.read) { const r = day(today).read; if (!r.includes(d.read)) r.push(d.read); save(); draw(); }
  else if ('copy' in d) { const o = $('#mout'), show = () => { o.hidden = false; o.value = toCode(); o.select(); }; navigator.clipboard ? navigator.clipboard.writeText(toCode()).then(() => { b.textContent = 'Copied'; }, show) : show(); }
  else if ('forecast' in d) { weatherError = false; draw(); loadWeather(); }
  else if ('reload' in d) { newsError = false; draw(); loadNews(); }
  else if ('start' in d) { quiz = makeQuiz(); draw(); }
  else if (d.opt) answer(quiz.qs[quiz.i].opts[d.opt]);
  else if ('next' in d) { quiz.i++; quiz.answered = null; draw(); if (quiz.qs[quiz.i]?.kind === 'spell') $('#spelling').focus(); else $('#main').focus({ preventScroll: true }); }
});
document.addEventListener('submit', e => { e.preventDefault();
  if (e.target.id === 'bring') { try { addCode($('#mcode').value); save(); draw(); } catch { $('#merr').textContent = 'That is not a full Magpie code. Copy it again.'; } return; }
  const v = $('#spelling').value; if (clean(v)) answer(v); });
document.addEventListener('change', e => { if (e.target.id === 'place' && e.target.value) { state.place = e.target.value; weatherError = false; asking = null; save(); draw(); loadWeather(); $('#main').focus({ preventScroll: true }); } });
document.addEventListener('input', e => { if (e.target.id === 'own') { day(shown).own = e.target.value; save(); } });
// The app stays open in the background overnight, so check the date and the news on return.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const k = key(new Date());
  if (k !== today) { today = shown = k; quiz = null; edition = 0; tab = 'weather'; draw(); }
  loadNews(); loadWeather();
});
if (HOST) { document.documentElement.classList.add('in-app'); HOST.on(changed); }
draw(); loadNews(); loadWeather();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
