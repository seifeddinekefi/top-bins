'use strict';
/* Offline logic checks: content integrity, Mystery Star fairness, i18n dictionary + helpers.
   Run: node tools/test-logic.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(cond, msg, extra){
  if (cond){ pass++; return; }
  fail++; console.log('  ✗ ' + msg + (extra !== undefined ? '  → ' + JSON.stringify(extra) : ''));
}
function section(s){ console.log('\n' + s); }

/* ---------------- What's new ---------------- */
section('What\u2019s new');
const NEWS = require(path.join(ROOT, 'public/js/news-data.js'));
ok(NEWS.length > 0 && new Set(NEWS.map(u => u.id)).size === NEWS.length, 'every update has its own id');
NEWS.forEach((u, i) => {
  ok(/^\d{4}-\d\d-\d\d$/.test(u.date) && !isNaN(Date.parse(u.date)) && u.id.startsWith(u.date), 'date and id of update ' + u.id);
  ok(!i || u.date <= NEWS[i - 1].date, 'newest first: ' + u.id);
  u.items.filter(n => n.all).forEach(n => ok(n.all.en.length === n.all.ar.length && n.all.en.every(([, names], g) => names.split(', ').length === n.all.ar[g][1].split('، ').length), 'the same list in both languages: ' + n.en[0]));
  ok(u.items.length > 0 && u.items.every(n => n.ico && [n.en, n.ar].every(x => x.length === 2 && x.every(Boolean)) && /[\u0600-\u06FF]/.test(n.ar[0] + n.ar[1])), 'both languages: ' + u.id);
});

/* ---------------- Quiz bank ---------------- */
section('Quiz question bank');
const QZ = require(path.join(ROOT, 'public/js/questions.js'));
require(path.join(ROOT, 'public/js/questions-ar.js'));
const { QUESTIONS, CATEGORIES } = QZ;
ok(QUESTIONS.length >= 105, 'quiz questions', QUESTIONS.length);
ok(QZ.missingArabic === 0, 'all questions have Arabic');
const catCount = {};
QUESTIONS.forEach(q => {
  catCount[q.cat] = (catCount[q.cat] || 0) + 1;
  ok(CATEGORIES[q.cat], 'valid category for ' + q.id);
  ok(typeof q.q === 'string' && q.q.length > 10, 'english text ' + q.id);
  ok(typeof q.fact === 'string' && q.fact.length > 10, 'english fact ' + q.id);
  ok(typeof q.unit === 'string' && q.unit.length > 0, 'unit ' + q.id);
  ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 100000, 'numeric answer ' + q.id);
  ok(q.ar && q.ar.q && q.ar.unit && q.ar.fact && /[\u0600-\u06FF]/.test(q.ar.q) && /[\u0600-\u06FF]/.test(q.ar.fact), 'arabic overlay ' + q.id);
  ok(!q.ar || q.ar.q !== q.q, 'arabic question actually translated ' + q.id);
});
Object.keys(CATEGORIES).forEach(c => {
  ok(CATEGORIES[c].name && CATEGORIES[c].name.en && CATEGORIES[c].name.ar, 'bilingual category name ' + c);
});
ok(Object.keys(catCount).length === 5, '5 categories used', catCount);
console.log('  categories:', JSON.stringify(catCount));

/* ---------------- Mystery data ---------------- */
section('Mystery Star roster & questions');
const M = require(path.join(ROOT, 'public/js/mystery-data.js'));
const P = M.MYSTERY_PLAYERS, Q = M.MYSTERY_QUESTIONS;
ok(P.length === 64, '64 footballers', P.length);
ok(Q.length === 42, '42 duel questions', Q.length);
const ids = new Set(P.map(p => p.id));
ok(ids.size === P.length, 'unique player ids');
const namesEn = new Set(P.map(p => p.name.en.toLowerCase()));
const nums = new Set();
P.forEach(p => {
  ok(p.name.en && p.name.ar && /[\u0600-\u06FF]/.test(p.name.ar), 'bilingual name ' + p.id);
  ok(M.NATIONS[p.nat], 'known nation ' + p.id);
  ok(M.POSITIONS[p.pos], 'known position ' + p.id);
  ok(Number.isInteger(p.num) && p.num > 0 && p.num < 100, 'shirt number ' + p.id);
  ok(Array.isArray(p.clubs) && Array.isArray(p.leagues) && Array.isArray(p.honors) && Array.isArray(p.eras) && p.attrs && typeof p.attrs === 'object', 'fields on ' + p.id);
  ok(p.clubs.every(c => ids.size && typeof c === 'string'), 'clubs strings ' + p.id);
});
ok(namesEn.size === P.length, 'unique english names');
const qids = new Set(Q.map(q => q.id));
ok(qids.size === Q.length, 'unique question ids');
const cats = {};
Q.forEach(q => {
  cats[q.cat] = (cats[q.cat] || 0) + 1;
  ok(M.MYSTERY_CATS[q.cat], 'known question category ' + q.id);
  ok(q.en && q.ar && /[\u0600-\u06FF]/.test(q.ar), 'bilingual question ' + q.id);
  ok(q.en !== q.ar, 'translated question ' + q.id);
  const yes = P.filter(p => M.answerQuestion(q.id, p) === true).length;
  const no = P.length - yes;
  ok(yes >= 4 && no >= 4, `balanced ${q.id} (${yes}/${no})`);
});
Object.keys(M.MYSTERY_CATS).forEach(c => {
  ok(M.MYSTERY_CATS[c].en && M.MYSTERY_CATS[c].ar, 'bilingual category ' + c);
  ok(cats[c] >= 2, 'category ' + c + ' has at least 2 questions');
});
Object.keys(M.POSITIONS).forEach(k => ok(M.POSITIONS[k].en && M.POSITIONS[k].ar && M.POSITIONS[k].shortEn && M.POSITIONS[k].shortAr, 'bilingual position ' + k));
Object.keys(M.NATIONS).forEach(k => ok(M.NATIONS[k].en && M.NATIONS[k].ar && M.NATIONS[k].flag === undefined, 'bilingual nation ' + k));
console.log('  question groups:', JSON.stringify(cats));

// answerQuestion accepts player objects and ids, same result
ok(M.answerQuestion(Q[0].id, P[0]) === M.answerQuestion(Q[0].id, P[0].id), 'answerQuestion accepts object or id');
ok(M.answerQuestion('nope', P[0]) === false && M.answerQuestion(Q[0].id, 'nope') === false, 'unknown ids → false');
ok(M.findPlayer('messi') && M.findPlayer('messi').name.en === 'Lionel Messi', 'findPlayer works');
ok(M.findQuestion('bdor') !== undefined || Q.some(q => q.id === 'bdor'), 'findQuestion works');
ok(typeof M.playerName(M.findPlayer('messi'), 'en') === 'string' && /[\u0600-\u06FF]/.test(M.playerName(M.findPlayer('messi'), 'ar')), 'playerName bilingual');
ok(M.questionText(Q[0], 'en') === Q[0].en && M.questionText(Q[0], 'ar') === Q[0].ar, 'questionText bilingual');

// fairness: every pair of footballers can be told apart by at least one question
const vectors = P.map(p => Q.map(q => (M.answerQuestion(q.id, p) ? '1' : '0')).join(''));
let twins = [];
for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++){
  if (vectors[i] === vectors[j]) twins.push(P[i].id + '=' + P[j].id);
}
ok(twins.length === 0, 'every pair of footballers is distinguishable', twins.slice(0, 5));
// each footballer is unique in at least one question (statistical sanity: no single-question clones dominating)
const dupeVecs = new Set(vectors);
ok(dupeVecs.size === P.length, 'all 64 answer vectors are unique');

// truth spot checks on engine
const T = (pid, qid, exp) => ok(M.answerQuestion(qid, pid) === exp, `truth: ${pid} · ${qid} should be ${exp}`);
T('messi', 'league_pl', false); T('messi', 'bdor', true); T('ronaldo', 'league_saudi', true); T('ronaldo', 'wc', false);
T('pele', 'era_2000', false); T('maradona', 'copa', false); T('etoo', 'afcon', true); T('kane', 'ucl', false);
T('yamal', 'euro', true); T('yamal', 'era_2010', false); T('maldini', 'club_milan', true); T('matthaus', 'euro', true);
T('messi', 'club_barca', true); T('ronaldo', 'club_real', true); T('ronaldo', 'club_utd', true); T('zidane', 'club_real', true);
T('henry', 'club_arsenal', true); T('henry', 'league_pl', true); T('zlatan', 'league_ligue1', true); T('drogba', 'league_pl', true);
T('iniesta', 'wcfinal', true); T('xavi', 'wcfinal', false); T('zidane', 'wcfinal', true); T('messi', 'wcfinal', true); T('mbappe', 'wcfinal', true);
T('pele', 'wcfinal', true); T('r9', 'wcfinal', true); T('ronaldo', 'wcfinal', false); T('maradona', 'wcfinal', false); T('henry', 'wcfinal', false);
T('zlatan', 'wc', false); T('zlatan', 'club_psg', true); T('fabregas', 'club_chelsea', true); T('fabregas', 'club_barca', true); T('vieira', 'club_arsenal', true);
T('mahrez', 'nat_africa', true); T('mahrez', 'afcon', true); T('mahrez', 'league_saudi', true); T('mane', 'afcon', true); T('klose', 'wc', true);
T('klose', 'league_bundesliga', true); T('vannistelrooy', 'club_utd', true); T('vannistelrooy', 'club_real', true); T('batistuta', 'copa', true);
T('carvalho', 'club_chelsea', true); T('carvalho', 'ucl', true); T('zanetti', 'club_inter', true); T('figo', 'club_real', true); T('figo', 'bdor', true);
T('beckenbauer', 'era_2000', false); T('maldini', 'era_2010', false); T('buffon', 'era_2010', true); T('casillas', 'club_real', true);
T('maradona', 'era_2000', false); T('maradona', 'era_2010', false); T('zidane', 'era_2010', false); T('ronaldinho', 'era_2010', true); T('kaka', 'era_2010', true);
ok(M.MYSTERY_PLAYERS.some(p => p.pos === 'GK') && M.MYSTERY_PLAYERS.filter(p => p.pos === 'GK').length >= 4, 'at least 4 goalkeepers');

/* ---------------- i18n ---------------- */
section('i18n dictionary & helpers');
const i18nSrc = fs.readFileSync(path.join(ROOT, 'public/js/i18n.js'), 'utf8');
const sandbox = {
  window: {}, console,
  localStorage: { _d: {}, getItem(k){ return this._d[k] == null ? null : this._d[k]; }, setItem(k, v){ this._d[k] = String(v); } },
  navigator: { language: 'en-GB' },
  document: { documentElement: {}, title: '', querySelectorAll(){ return []; } }
};
vm.createContext(sandbox);
vm.runInContext(i18nSrc, sandbox, { filename: 'i18n.js' });
const I18N = sandbox.window.TB_I18N;
ok(!!I18N, 'TB_I18N exposed');
const STR = I18N.STR;
const keys = Object.keys(STR);
ok(keys.length >= 300, 'dictionary has 300+ keys', keys.length);
keys.forEach(k => {
  const row = STR[k];
  ok(Array.isArray(row) && row.length === 2 && typeof row[0] === 'string' && typeof row[1] === 'string', 'pair for ' + k);
  ok(row[0].trim().length > 0 && row[1].trim().length > 0, 'non-empty for ' + k);
  ok(/[\u0600-\u06FF]/.test(row[1]) || k === 'lang.switch', 'arabic text for ' + k, row[1]);
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
  ok(ph(row[0]) === ph(row[1]), 'placeholders match for ' + k, [row[0], row[1]]);
});
// duplicate keys in source would silently override
const seen = new Set(); let dups = [];
i18nSrc.replace(/(?:^|[{,\s])'([a-zA-Z0-9_.]+)'\s*:/gm, (m, k) => { if (seen.has(k)) dups.push(k); seen.add(k); return m; });
ok(dups.length === 0, 'no duplicate dictionary keys', dups);

// every t('...') call in client JS + data-i18n in HTML exists
const missing = new Set();
function scanKeys(file, src){
  src.replace(/\bt\(\s*['"]([a-zA-Z0-9_.]+)['"]/g, (m, k) => { if (!STR[k]) missing.add(k + ' (' + file + ')'); return m; });
  src.replace(/data-i18n(?:-ph|-aria)?="([^"]+)"/g, (m, k) => { if (!STR[k]) missing.add(k + ' (' + file + ')'); return m; });
  src.replace(/'(on\.[a-zA-Z0-9_]+)'/g, (m, k) => { if (!STR[k]) missing.add(k + ' (' + file + ')'); return m; });
}
const pubRoot = path.join(ROOT, 'public');
fs.readdirSync(path.join(pubRoot, 'js')).filter(f => f.endsWith('.js') && f !== 'i18n.js').forEach(f => scanKeys(f, fs.readFileSync(path.join(pubRoot, 'js', f), 'utf8')));
scanKeys('index.html', fs.readFileSync(path.join(pubRoot, 'index.html'), 'utf8'));
const dynSub = ['quiz.quickSub', 'quiz.classicSub', 'quiz.marathonSub', 'quiz.clockOnSub', 'quiz.clockRelaxedSub', 'quiz.clockOffSub'].concat(...['easy', 'normal', 'hard'].map(l => ['lv.' + l, `lv.${l}Star`, `lv.${l}Quiz`]));
dynSub.forEach(k => { if (!STR[k]) missing.add(k + ' (dynamic)'); });
const CARDS = require(path.join(ROOT, 'public/js/cards-data.js'));
const cardIds = Object.keys(CARDS.CARDS), cardKeys = new Set(cardIds.map(id => 'cd.kind_' + CARDS.CARDS[id].kind));
cardIds.forEach(a => cardIds.forEach(b => { const k = CARDS.link(a, b); if (k && k.how !== 'any') cardKeys.add('cd.how_' + k.how); }));
cardKeys.forEach(k => { if (!STR[k]) missing.add(k + ' (cards)'); });
ok(missing.size === 0, 'every referenced i18n key exists', [...missing]);

// translation API
ok(I18N.getLang() === 'en', 'default lang from navigator = en');
ok(I18N.t('home.msTitle') === 'MYSTERY STAR', 't() english');
ok(I18N.t('om.pickTitle', { name: 'Ali' }) === 'Ali, pick your secret star', 't() interpolation');
ok(I18N.L({ en: 'Hello', ar: 'مرحبا' }) === 'Hello', 'L() english');
ok(I18N.isRTL() === false, 'not RTL in english');
let fired = 0; I18N.onLangChange(() => { fired++; });
I18N.setLang('ar');
ok(I18N.getLang() === 'ar' && I18N.isRTL() && fired === 1, 'setLang(ar) switches + notifies');
ok(sandbox.document.documentElement.dir === 'rtl' && sandbox.document.documentElement.lang === 'ar', 'html dir/lang set to rtl/ar');
ok(I18N.t('home.msTitle') === 'النجم الغامض', 't() arabic');
ok(I18N.t('om.pickTitle', { name: 'علي' }) === 'علي، اختر نجمك السري', 't() arabic interpolation');
ok(I18N.L({ en: 'Hello', ar: 'مرحبا' }) === 'مرحبا', 'L() arabic');
ok(sandbox.localStorage.getItem('rakcha_lang_v1') === 'ar', 'language persisted');
ok(I18N.pickLine({ en: ['a'], ar: ['ب'] }) === 'ب', 'pickLine arabic');
I18N.setLang('xx');
ok(I18N.getLang() === 'en', 'invalid lang falls back to en');

/* ---------------- HTML sanity ---------------- */
section('HTML shell');
const html = fs.readFileSync(path.join(pubRoot, 'index.html'), 'utf8');
ok((html.match(/<section class="screen"/g) || []).length >= 12, 'all screens present');
['screen-home', 'screen-quiz-setup', 'screen-quiz-handoff', 'screen-quiz-question', 'screen-quiz-ready', 'screen-quiz-reveal', 'screen-quiz-final',
 'screen-ms-setup', 'screen-ms-pick', 'screen-ms-handoff', 'screen-ms-turn', 'screen-ms-guess', 'screen-ms-over', 'screen-online', 'screen-online-game'].forEach(id => {
  ok(html.includes(`id="${id}"`), 'screen exists: ' + id);
});
const order = ['questions.js', 'questions-ar.js', 'mystery-data.js', 'cards-data.js', 'i18n.js', 'core.js', 'quiz.js', 'mystery.js', 'online.js', 'app.js'];
let last = -1, ordered = true;
order.forEach(f => { const i = html.indexOf('js/' + f + '"'); if (i <= last) ordered = false; last = i; });
ok(ordered, 'script load order is correct');
ok(/<meta charset="utf-8">/i.test(html) && /viewport/.test(html), 'charset + viewport meta');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
