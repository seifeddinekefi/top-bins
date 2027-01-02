const q = require('../public/js/questions.js');
require('../public/js/questions-ar.js');
require('../public/js/questions-more.js');
const m = require('../public/js/mystery-data.js');

let fail = 0;
function check(cond, msg){ if (!cond){ fail++; console.log('FAIL:', msg); } }

console.log('Quiz questions:', q.QUESTIONS.length, '| missing Arabic:', q.missingArabic);
check(q.QUESTIONS.length === 332, '332 quiz questions expected');
['easy', 'normal', 'hard'].forEach(l => {
  check(q.QUESTIONS.filter(x => x.level === l).length >= 60, 'enough ' + l + ' questions');
  check(m.STARS[l].length >= 50 && new Set(m.STARS[l]).size === m.STARS[l].length && m.STARS[l].every(id => m.findPlayer(id)), l + ' footballers exist, once each');
});
check(new Set(q.QUESTIONS.map(x => x.q)).size === q.QUESTIONS.length, 'no question twice');
q.QUESTIONS.forEach(x => check(q.CATEGORIES[x.cat] && ['easy', 'normal', 'hard'].includes(x.level) && x.a < 100000, 'category, difficulty and answer size: ' + x.id));
check(q.missingArabic === 0, 'every quiz question has Arabic');
const ids = new Set();
q.QUESTIONS.forEach(x => {
  check(!ids.has(x.id), 'duplicate id ' + x.id); ids.add(x.id);
  check(Number.isInteger(x.a) && x.a > 0, 'answer must be positive int ' + x.id);
  check(x.ar && x.ar.q && x.ar.unit && x.ar.fact, 'missing ar fields ' + x.id);
  check(/[\u0600-\u06FF]/.test(x.ar.q), 'ar question must be Arabic ' + x.id);
});
console.log('Mystery players:', m.MYSTERY_PLAYERS.length, '| questions:', m.MYSTERY_QUESTIONS.length);
const pids = new Set();
m.MYSTERY_PLAYERS.forEach(p => {
  check(!pids.has(p.id), 'dup player ' + p.id); pids.add(p.id);
  check(m.NATIONS[p.nat], 'unknown nation ' + p.nat + ' for ' + p.id);
  check(m.POSITIONS[p.pos], 'bad pos ' + p.id);
  check(/[\u0600-\u06FF]/.test(p.name.ar), 'player ar name ' + p.id);
});
const qids = new Set();
m.MYSTERY_QUESTIONS.forEach(x => {
  check(!qids.has(x.id), 'dup q ' + x.id); qids.add(x.id);
  check(/[\u0600-\u06FF]/.test(x.ar), 'question ar ' + x.id);
  check(m.MYSTERY_CATS[x.cat], 'bad cat ' + x.id);
  const yes = m.MYSTERY_PLAYERS.filter(p => m.answerQuestion(x.id, p)).length;
  const line = (x.id + '                    ').slice(0, 20) + yes + '/' + m.MYSTERY_PLAYERS.length;
  if (yes < 4 || yes > m.MYSTERY_PLAYERS.length - 4) { fail++; console.log('FAIL: unbalanced ' + line); }
  else console.log('  ' + line);
});
// spot checks of engine truth
const T = (pid, qid, exp) => check(m.answerQuestion(qid, pid) === exp, `truth mismatch: ${pid} ${qid} expected ${exp}`);
T('messi', 'league_pl', false); T('messi', 'bdor', true); T('ronaldo', 'league_saudi', true); T('ronaldo', 'wc', false);
T('pele', 'era_2000', false); T('maradona', 'copa', false); T('drogba', 'afcon', false); T('etoo', 'afcon', true);
T('kane', 'ucl', false); T('koulibaly', 'nat_africa', true); T('yamal', 'euro', true); T('yamal', 'era_2010', false);
T('maldini', 'club_milan', true); T('bellingham', 'league_pl', false); T('salah', 'club_chelsea', true);
// Arabic: the word after a number, and one spelling of a name in the quiz, the cards and the search list
const { QUESTIONS: QS, arWord } = require('../public/js/questions.js');
[[1, 'هدف'], [8, 'أهداف'], [10, 'أهداف'], [11, 'هدفًا'], [36, 'هدفًا'], [100, 'هدف'], [101, 'هدف'], [104, 'أهداف'], [260, 'هدفًا']]
  .forEach(([n, word]) => check(arWord(n, 'أهداف') === word, 'Arabic word after ' + n));
QS.forEach(q => check(arWord(1, q.ar.unit) !== arWord(5, q.ar.unit), 'unit without Arabic forms: ' + q.ar.unit));
m.addPlayers(require('../public/js/footballers.js'));
const spelled = {};
m.everyone().forEach(p => { (spelled[p.en] = spelled[p.en] || []).push(p.ar); });
const sameName = (en, ar) => check(!spelled[en] || spelled[en].includes(ar), `two Arabic spellings of ${en}: ${ar} and ${spelled[en]}`);
Object.values(require('../public/js/cards-data.js').CARDS).forEach(c => sameName(c.en, c.ar));
require('fs').readFileSync(require('path').join(__dirname, '../public/js/questions-more.js'), 'utf8').split('\n').map(r => r.split('|')).filter(c => c.length > 6)
  .forEach(c => { const at = /^[\u0600-\u06ff]/.test(c[1]) ? 0 : 1; if (c[at]) sameName(c[at], c[at + 1]); });
console.log(fail ? `\n${fail} failure(s)` : '\nAll data checks passed');
process.exit(fail ? 1 : 0);
