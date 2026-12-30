// Run before publishing: node magpie/check.js [YYYY-MM-DD]
// With a date, the newest edition must be for that date.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { START, WORDS } = require('./words.js');
const bad = [], need = (ok, msg) => { if (!ok) bad.push(msg); };
const SOURCES = ['abc.net.au', 'csiro.au', 'nasa.gov', 'australian.museum', 'bom.gov.au', 'sbs.com.au', 'bbc.com', 'bbc.co.uk', 'theconversation.com',
  'theguardian.com', 'reuters.com', 'apnews.com', 'aap.com.au', 'who.int', 'un.org', 'iucn.org', 'whales.org', 'thedailystar.net', 'theillawarraflame.com.au', 'spokesman.com', 'michaelwest.com.au',
  'aljazeera.com', 'npr.org', 'fauna-flora.org', 'spaceflightnow.com', 'mysailing.com.au']; // some of these carry full Reuters, AAP or AFP reports
const isDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(new Date(d));
const text = (s, max, where) => need(typeof s === 'string' && s.trim() && s.length <= max && !/[\u2013\u2014<>]/.test(s), `${where}: missing, too long, or has a dash or bracket that is not allowed`);

const seen = new Set();
WORDS.forEach((w, i) => {
  need(!seen.has(w.w), `word ${w.w}: repeated`); seen.add(w.w);
  need(/^[a-z]+$/.test(w.w), `word ${w.w}: letters only`);
  need(['noun', 'verb', 'adjective'].includes(w.type), `word ${w.w}: type`);
  need(new RegExp(`\\b${w.w}\\b`, 'i').test(w.ex), `word ${w.w}: the example must use the exact word`);
  need(w.go.length === 2, `word ${w.w}: two common uses`);
  text(w.m, 100, `word ${w.w} meaning`); text(w.ex, 120, `word ${w.w} example`); text(w.say, 40, `word ${w.w} say`);
});
// Each word has three recordings, made from the sentence as it is now.
const heard = JSON.parse(fs.readFileSync(path.join(__dirname, 'audio/words/index.json'), 'utf8'));
WORDS.forEach(w => need(heard[w.w] === crypto.createHash('sha256').update(w.ex).digest('hex').slice(0, 8)
  && ['', '-slow', '-ex'].every(e => fs.existsSync(path.join(__dirname, `audio/words/${w.w}${e}.mp3`))), `word ${w.w}: needs recording, run record.py words`));
need(WORDS.length % 3 === 0, 'words: the total must divide by three');

const { editions } = JSON.parse(fs.readFileSync(path.join(__dirname, 'news.json'), 'utf8'));
need(editions.length >= 1 && editions.length <= 7, 'news: keep 1 to 7 editions');
editions.forEach((e, i) => {
  need(isDate(e.date), `edition ${e.date}: date`);
  need(!i || e.date < editions[i - 1].date, `edition ${e.date}: newest first, one a day`);
  // Six full stories in a balanced mix (eight up to 29 December 2026). A note to the reader is needed to go over the hard news limit.
  const half = e.date < '2026-12-30' ? 4 : 3, most = half === 4 ? 1100 : 850;
  const count = f => e.stories.filter(f).length, first = e.stories[0], last = e.stories[e.stories.length - 1];
  need(e.stories.every((s, j) => s.section === (j < half ? 'Australia' : 'World')) && e.stories.length === half * 2, `edition ${e.date}: ${half} Australia, then ${half} World`);
  need(e.stories.every(s => s.body), `edition ${e.date}: every item needs its full story`);
  need(e.stories.every(s => ['good', 'interesting', 'hard'].includes(s.tone)), `edition ${e.date}: tone of each story`);
  need(first.tone !== 'hard' && last.tone === 'good', `edition ${e.date}: start light, finish on good news`);
  if (e.note) text(e.note, 200, `edition ${e.date} note`);
  need(count(s => s.tone === 'good') >= (e.note ? 2 : 3), `edition ${e.date}: not enough good news`);
  need(e.note || count(s => s.tone === 'hard') <= 2, `edition ${e.date}: too much hard news without a note`);
  const words = e.stories.map(s => [s.title, ...(s.body || []), s.why || ''].join(' ')).join(' ').split(/\s+/).length;
  need(words <= most, `edition ${e.date}: ${words} words is too long, keep each story short`);
  e.stories.forEach((s, j) => {
    const at = `${e.date} "${s.title}"`;
    text(s.title, 150, `${at} headline`);
    if (s.body) {
      text(s.place, 80, `${at} place`); text(s.why, 160, `${at} why it matters`); text(s.ask, 140, `${at} question`);
      need(s.body.length >= 2 && s.body.length <= 4, `${at}: 2 to 4 paragraphs`);
      s.body.forEach(p => text(p, 420, `${at} paragraph`));
      need(s.words.length >= 1 && s.words.length <= 3, `${at}: 1 to 3 explained words`);
      s.words.forEach(g => { text(g.w, 30, `${at} word`); text(g.m, 100, `${at} meaning`); need(s.body.join(' ').toLowerCase().includes(g.w), `${at}: "${g.w}" is not in the story`); });
    }
    if (s.audio) { // optional, but it must match the story word for word
      const code = crypto.createHash('sha256').update([s.title, ...s.body, s.why].join('\n')).digest('hex').slice(0, 8);
      need(s.audio === `audio/${e.date}-${j}-${code}.mp3`, `${at}: changed since it was recorded, run record.py again`);
      need(fs.existsSync(path.join(__dirname, s.audio)), `${at}: recording is missing`);
    }
    need(s.also, `${at}: needs a second source`);
    [s.source, s.also].filter(Boolean).forEach(o => {
      text(o.name, 40, `${at} source`); need(isDate(o.date) && o.date <= e.date, `${at}: source date`);
      let host = ''; try { const u = new URL(o.url); host = u.protocol === 'https:' ? u.hostname : ''; } catch {}
      need(SOURCES.some(h => host === h || host.endsWith('.' + h)), `${at}: source ${host || 'link'} is not on the list`);
    });
  });
});
const want = process.argv[2];
if (want) need(editions[0].date === want, `news: newest edition is ${editions[0].date}, not ${want}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const left = Math.floor(WORDS.length / 3) - Math.floor((new Date(want || editions[0].date) - new Date(START)) / 864e5) - 1;
console.log(`OK. ${editions.length} editions, ${WORDS.length} words, ${left} days of new words left after this one.`);
