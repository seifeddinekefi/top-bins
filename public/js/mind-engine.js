/* MIND READER, the brain. Think of a footballer and it finds him with yes or no questions.
   Every footballer has a weight: how well he fits the answers so far, starting from how famous he is. A wrong
   answer only makes the right footballer less likely, it never removes him. Pure logic, no screen. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./mystery-data.js'));
  else root.TB_MIND = factory(root.TB_MYSTERY);
})(typeof self !== 'undefined' ? self : this, function(M){
'use strict';

const RULES = {
  MAX_QUESTIONS: 30,        // after this it can only guess
  MAX_GUESSES: 3,           // wrong three times: the player wins
  MIN_BEFORE_GUESS: 6,
  SURE: 0.86,               // guesses as soon as it is this sure...
  SURE_LATE: 0.6,           // ...or this sure after LATE questions
  LATE: 20
};
/* The five possible answers: how much each one means "yes" (1) or "no" (-1). */
const ANSWERS = { yes: 1, probably: 0.55, unknown: 0, unlikely: -0.55, no: -1 };

/* What is known about one footballer and one question. */
const NO = 0, YES = 1, UNKNOWN = 2, LIKELY = 3, UNLIKELY = 4;

const ARAB = new Set(['DZ', 'MA', 'TN', 'EG', 'LY', 'MR', 'SD', 'KSA', 'AE', 'QA', 'KW', 'BH', 'OM', 'IQ', 'SY', 'JO', 'LB', 'PS', 'YE', 'KM', 'DJ', 'SO']);
const EUROPE = new Set('FR EN ES PT DE IT BE NL HR NO PL SE CZ WA UA SC DK FI IS IE NIR CH AT GR TR RU RS SI SK HU RO BG BA ME MK AL XK GE AM AZ BY LT LV EE MD CY MT LU FO IL KZ'.split(' '));
const THE = new Set(['NL', 'US', 'CZ', 'CI', 'CD', 'AE', 'PH', 'FO', 'DO', 'CF', 'GM']);      // "the Netherlands"
const NORDIC = new Set(['SE', 'NO', 'DK', 'FI', 'IS', 'FO']);

/* ---------------- Questions ----------------
   easy: how likely people are to know the answer (1 everybody, 0.5 only fans). */
const text = (en, ar) => ({ en, ar });
const FIXED = [
  ['pos_GK', 1, 'pos', 'Is he a goalkeeper?', 'هل هو حارس مرمى؟'],
  ['pos_DF', 1, 'pos', 'Is he a defender?', 'هل هو مدافع؟'],
  ['pos_MF', 0.95, 'pos', 'Is he a midfielder?', 'هل هو لاعب وسط؟'],
  ['pos_FW', 1, 'pos', 'Is he a forward?', 'هل هو مهاجم؟'],
  ['x_cb', 0.85, 'pos', 'Does he play in the centre of the defence?', 'هل يلعب في قلب الدفاع؟'],
  ['x_fb', 0.85, 'pos', 'Is he a left-back or a right-back?', 'هل هو ظهير أيمن أو أيسر؟'],
  ['x_dm', 0.8, 'pos', 'Is he a defensive midfielder?', 'هل هو لاعب وسط دفاعي؟'],
  ['x_am', 0.8, 'pos', 'Is he an attacking midfielder?', 'هل هو لاعب وسط هجومي؟'],
  ['x_wing', 0.88, 'pos', 'Is he a winger?', 'هل هو جناح؟'],
  ['x_st', 0.88, 'pos', 'Is he a striker, a real number 9?', 'هل هو رأس حربة (رقم 9)؟'],
  ['africa', 1, 'nat', 'Is his national team African?', 'هل منتخب بلاده إفريقي؟'],
  ['south', 1, 'nat', 'Is his national team South American?', 'هل منتخب بلاده من أمريكا الجنوبية؟'],
  ['europe', 1, 'nat', 'Is his national team European?', 'هل منتخب بلاده أوروبي؟'],
  ['arab', 1, 'nat', 'Is he from an Arab country?', 'هل هو من بلد عربي؟'],
  ['nordic', 0.95, 'nat', 'Is he from a Nordic country, such as Sweden or Denmark?', 'هل هو من بلد إسكندنافي مثل السويد أو الدنمارك؟'],
  ['active', 0.98, 'time', 'Is he still playing today?', 'هل ما زال يلعب حتى اليوم؟'],
  ['w_any', 0.85, 'cup', 'Has he ever been to a World Cup?', 'هل شارك في كأس العالم من قبل؟'],
  ['x_wcfinal', 0.7, 'cup', 'Has he scored in a World Cup final?', 'هل سجّل في نهائي كأس العالم؟'],
  ['x_manager', 0.8, 'life', 'Has he worked as a coach?', 'هل عمل مدرباً؟'],
  ['capped', 0.8, 'life', 'Has he ever played for his senior national team?', 'هل لعب مع المنتخب الأول لبلاده؟'],
  ['x_century', 0.65, 'life', 'Has he played 100 matches or more for his country?', 'هل لعب 100 مباراة أو أكثر مع منتخب بلاده؟'],
  ['goals', 0.65, 'life', 'Has he scored 30 goals or more for his country?', 'هل سجّل 30 هدفاً أو أكثر مع منتخب بلاده؟'],
  ['oneclub', 0.8, 'life', 'Has he spent his whole career at one club?', 'هل قضى مسيرته كلها في نادٍ واحد؟'],
  ['manyclubs', 0.7, 'life', 'Has he played for seven clubs or more?', 'هل لعب لسبعة أندية أو أكثر؟'],
  ['x_abroad', 0.65, 'life', 'Was he born in a different country from the one he plays for?', 'هل وُلد في بلد غير البلد الذي يمثّله؟'],
  ['tall', 0.75, 'life', 'Is he very tall, 1.90 m or more?', 'هل هو طويل جداً (1.90 م أو أكثر)؟'],
  ['short', 0.7, 'life', 'Is he short, 1.70 m or less?', 'هل هو قصير القامة (1.70 م أو أقل)؟'],
  ['x_onename', 0.8, 'name', 'Is he known by just one name, like Pelé?', 'هل يُعرف باسم واحد فقط، مثل بيليه؟']
];
const HARD_LEAGUES = 0.75;

/* ---------------- The data, unpacked ---------------- */
let brain = null;
const first = (name, S) => S.fold(name).replace(/^ال/, '').slice(0, 1);
const last = (name, S) => S.fold(name).split(' ').pop().replace(/^ال/, '').slice(0, 1);

/* data: mind-data.js. S: player-search.js (for spelling). lang: name questions use the letters of this language. */
function wake(data, S, lang){
  const everyone = M.everyone(), size = everyone.length;
  const rows = data.rows.split('\n'), base = data.base.length, code = new Int16Array(128).fill(-1);
  for (let i = 0; i < base; i++) code[data.base.charCodeAt(i)] = i;
  if (rows.length !== size) throw new Error('mind-data.js does not match footballers.js');
  const questions = [], columns = [], at = Object.create(null);
  const add = (id, easy, kind, words, late) => {
    at[id] = questions.length;
    questions.push({ id, easy, kind, en: words.en, ar: words.ar, late: !!late });
    columns.push(new Uint8Array(size));
    return columns[columns.length - 1];
  };
  FIXED.forEach(q => add(q[0], q[1], q[2], text(q[3], q[4])));

  const known = Object.create(null); everyone.forEach(p => { known[p.id] = p; });
  const tagColumn = data.tags.map(([id, en, ar]) => {
    const kind = id[0], rest = id.slice(2);
    if (id in at) return columns[at[id]];
    if (kind === 'c') return add(id, 0.93, 'club', text(`Has he played for ${en}?`, `هل لعب مع ${ar}؟`));
    if (kind === 'l') return add(id, ['pl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'mls', 'saudi'].includes(rest) ? 0.95 : HARD_LEAGUES, 'league', text(`Has he played in ${en}?`, `هل لعب في ${ar}؟`));
    if (kind === 'h') return add(id, ['uel', 'lib'].includes(rest) ? 0.7 : 0.92, 'cup', text(`Has he won ${en}?`, `هل فاز ب${ar}؟`));
    if (kind === 'w') return add(id, 0.75, 'cup', text(`Was he at the ${en} World Cup?`, `هل كان في كأس العالم ${ar}؟`));
    if (kind === 'e') return add(id, 0.7, 'cup', text(`Was he at Euro ${en}?`, `هل كان في يورو ${ar}؟`));
    if (kind === 'm') return add(id, 0.86, 'mate', text(`Has he been a teammate of ${known[rest].en} at a club?`, `هل زامل ${known[rest].ar} في أحد الأندية؟`));
    return new Uint8Array(size);                                // x_xDF and friends: only used below
  });
  const tagAt = Object.create(null); data.tags.forEach((t, i) => { tagAt[t[0]] = i; });

  const nations = Object.create(null), letters = Object.create(null), born = [], decades = [];
  for (let y = 1950; y <= 2005; y += 5) born.push([y, add('born_' + y, 0.8, 'time', text(`Was he born in ${y} or later?`, `هل وُلد في عام ${y} أو بعده؟`))]);
  for (let y = 1950; y <= 2010; y += 10) decades.push([y, add('dec_' + y, 0.9, 'time', text(`Did he play in the ${y}s?`, `هل لعب في الفترة ${y}–${y + 9}؟`))]);
  const col = id => columns[at[id]];
  const letter = (where, l, i) => {
    if (!l || (lang === 'ar') === /[a-z]/.test(l)) return;            // a few footballers have no Arabic name
    const id = where + '_' + l;
    if (!(id in at)) letters[id] = add(id, 0.72, 'name', where === 'first'
      ? text(`Does his first name start with the letter ${l.toUpperCase()}?`, `هل يبدأ اسمه الأول بحرف «${l}»؟`)
      : text(`Does his last name start with the letter ${l.toUpperCase()}?`, `هل يبدأ اسمه الأخير بحرف «${l}»؟`), true);
    letters[id][i] = YES;
  };

  const fame = new Float64Array(size), SUB = ['x_cb', 'x_fb', 'x_dm', 'x_am', 'x_wing', 'x_st'], HOME = { x_cb: 'DF', x_fb: 'DF', x_dm: 'MF', x_am: 'MF', x_wing: 'FW', x_st: 'FW' };
  for (let i = 0; i < size; i++){
    const p = M.findPlayer(everyone[i].id), row = rows[i], n = k => code[row.charCodeAt(k)];
    const birth = n(0) ? n(0) + 1923 : 0, from = n(1) ? n(1) + 1935 : 0, to = n(2) ? n(2) + 1940 : 0;
    const height = n(3) ? n(3) + 149 : 0, caps = n(4) - 1, goals = n(5) - 1, clubs = n(6), placeKnown = n(7) === 1;
    fame[i] = Math.pow(2, n(8) / 6);
    const has = new Set();
    for (let k = 9; k < row.length; k += 2){ const t = n(k) * base + n(k + 1); has.add(data.tags[t][0]); tagColumn[t][i] = YES; }

    // where he plays: a second position makes a "no" uncertain
    ['GK', 'DF', 'MF', 'FW'].forEach(k => { col('pos_' + k)[i] = p.pos === k ? YES : has.has('x_x' + k) ? UNKNOWN : NO; });
    if (p.pos !== 'GK') SUB.forEach(k => {
      if (has.has(k)) return;
      const near = HOME[k] === p.pos || has.has('x_x' + HOME[k]) || (k === 'x_wing' && p.pos === 'MF');
      col(k)[i] = !near ? NO : SUB.some(s => HOME[s] === p.pos && has.has(s)) ? UNLIKELY : UNKNOWN;
    });
    // where he is from
    if (p.nat){
      (nations[p.nat] || (nations[p.nat] = add('nat_' + p.nat, 1, 'nat', text(`Is his national team ${THE.has(p.nat) ? 'the ' : ''}${M.NATIONS[p.nat].en}?`, `هل منتخب بلاده هو ${M.NATIONS[p.nat].ar}؟`))))[i] = YES;
      col('africa')[i] = p.attrs.nat_africa ? YES : NO;
      col('south')[i] = p.attrs.nat_sa ? YES : NO;
      col('europe')[i] = EUROPE.has(p.nat) ? YES : NO;
      col('arab')[i] = ARAB.has(p.nat) ? YES : NO;
      col('nordic')[i] = NORDIC.has(p.nat) ? YES : NO;
    }
    if (!placeKnown && !has.has('x_abroad')) col('x_abroad')[i] = UNKNOWN;
    // when he played
    const today = data.year;
    col('active')[i] = !to ? UNKNOWN : to >= today ? YES : to === today - 1 ? UNLIKELY : NO;
    born.forEach(([y, c]) => { c[i] = !birth ? UNKNOWN : birth >= y + 2 ? YES : birth >= y ? LIKELY : birth >= y - 2 ? UNLIKELY : NO; });
    decades.forEach(([y, c]) => { const years = from ? Math.min(to, y + 9) - Math.max(from, y) : -9; c[i] = !from ? UNKNOWN : years >= 2 ? YES : years >= 0 ? LIKELY : NO; });
    // career
    col('capped')[i] = caps > 0 ? YES : caps < 0 ? LIKELY : NO;
    if (!has.has('x_century')) col('x_century')[i] = caps >= 90 ? UNKNOWN : caps < 0 ? UNLIKELY : NO;
    col('goals')[i] = goals < 0 ? UNLIKELY : goals >= 33 ? YES : goals >= 30 ? LIKELY : goals >= 25 ? UNLIKELY : NO;
    col('oneclub')[i] = clubs === 1 ? (to >= today ? LIKELY : YES) : clubs === 0 ? UNKNOWN : NO;
    col('manyclubs')[i] = clubs >= 8 ? YES : clubs === 7 ? LIKELY : clubs === 6 || clubs === 5 ? UNLIKELY : clubs ? NO : UNKNOWN;
    if (!has.has('x_manager')) col('x_manager')[i] = to >= today - 1 ? NO : UNLIKELY;
    col('tall')[i] = !height ? UNKNOWN : height >= 190 ? YES : height >= 187 ? LIKELY : height >= 184 ? UNLIKELY : NO;
    col('short')[i] = !height ? UNKNOWN : height <= 170 ? YES : height <= 172 ? LIKELY : height <= 175 ? UNLIKELY : NO;
    // his name
    const name = lang === 'ar' ? everyone[i].ar : everyone[i].en;
    letter('first', first(name, S), i);
    if (/\s/.test(name.trim())) letter('last', last(name, S), i);
  }
  // more likely to be thought of: the famous, and for Arabic speakers the players of Arab countries
  const start = new Float64Array(size);
  let total = 0;
  for (let i = 0; i < size; i++){
    const p = M.findPlayer(everyone[i].id);
    start[i] = Math.pow(fame[i] + 12, -1.05) * (lang === 'ar' && ARAB.has(p.nat) ? 2.5 : 1);
    total += start[i];
  }
  for (let i = 0; i < size; i++) start[i] /= total;
  const row = Object.create(null); everyone.forEach((p, i) => { row[p.id] = i; });
  brain = { size, questions, columns, at, start, row, ids: everyone.map(p => p.id), lang };
  return brain;
}

/* ---------------- Thinking ---------------- */
/* Chance that someone thinking of a footballer says yes, from what is known. Questions people know less well forgive more. */
function chances(q){
  const slip = 0.025 + (1 - q.easy) * 0.22;
  return [slip, 1 - slip, 0.5, 0.72, 0.28];                    // NO, YES, UNKNOWN, LIKELY, UNLIKELY
}
const newGame = () => ({ answers: [], wrong: [] });            // answers: [[question id, answer]], wrong: rejected ids

function weights(game){
  const w = Float64Array.from(brain.start);
  game.answers.forEach(([id, answer]) => {
    const q = brain.at[id], lean = ANSWERS[answer];
    if (q === undefined || !lean) return;
    const c = brain.columns[q], fit = chances(brain.questions[q]).map(p => 0.5 + (p - 0.5) * lean);
    for (let i = 0; i < w.length; i++) w[i] *= fit[c[i]];
  });
  game.wrong.forEach(id => { if (id in brain.row) w[brain.row[id]] = 0; });
  let total = 0;
  for (let i = 0; i < w.length; i++) total += w[i];
  for (let i = 0; i < w.length; i++) w[i] /= total;
  return w;
}
const entropy = p => (p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)));

/* The question that is expected to narrow it down most, preferring ones people can answer. */
function bestQuestion(game, w, random){
  const alive = [], asked = new Set(game.answers.map(a => a[0])), n = game.answers.length;
  let top = 0;
  for (let i = 0; i < w.length; i++) if (w[i] > top) top = w[i];
  for (let i = 0; i < w.length; i++) if (w[i] > top * 1e-4) alive.push(i);
  const kinds = game.answers.slice(-2).map(a => brain.questions[brain.at[a[0]]].kind);
  const names = game.answers.filter(a => brain.questions[brain.at[a[0]]].kind === 'name').length;
  const unsure = kind => game.answers.filter(a => a[1] === 'unknown' && brain.questions[brain.at[a[0]]].kind === kind).length;
  const scored = [];
  brain.questions.forEach((q, k) => {
    if (asked.has(q.id) || (q.late && (n < 12 || names >= 4))) return;
    const c = brain.columns[k], p = chances(q), h = p.map(entropy), sums = [0, 0, 0, 0, 0];
    for (let j = 0; j < alive.length; j++) sums[c[alive[j]]] += w[alive[j]];
    let yes = 0, noise = 0, all = 0;
    for (let v = 0; v < 5; v++){ yes += sums[v] * p[v]; noise += sums[v] * h[v]; all += sums[v]; }
    let score = (entropy(yes / all) - noise / all) * q.easy;
    if (kinds.length === 2 && kinds[0] === q.kind && kinds[1] === q.kind) score *= 0.82;     // not three of a kind in a row
    score *= Math.pow(0.85, unsure(q.kind));                                                   // they don't know this sort of thing
    scored.push([score, q]);
  });
  scored.sort((a, b) => b[0] - a[0]);
  if (!scored.length || scored[0][0] < 0.004) return null;
  // the first questions vary from game to game
  const close = scored.filter(s => s[0] >= scored[0][0] * (n < 4 ? 0.8 : 0.96)).slice(0, 6);
  return close[Math.floor(random() * close.length)][1];
}

/* What to do next: { ask: question } or { guess: id } or { lost: true }, with sure (0 to 1) and left (how many still fit). */
function next(game, random){
  const w = weights(game), n = game.answers.length;
  let best = 0, spread = 0;
  for (let i = 0; i < w.length; i++){ if (w[i] > w[best]) best = i; if (w[i] > 0) spread -= w[i] * Math.log(w[i]); }
  const sure = w[best], left = Math.max(1, n || game.wrong.length ? Math.round(Math.exp(spread)) : w.length), out = { sure, left };
  if (game.wrong.length >= RULES.MAX_GUESSES) return Object.assign(out, { lost: true });
  const since = n - (game.lastGuess || 0);                                                     // think again after a wrong guess
  const ready = n >= RULES.MIN_BEFORE_GUESS && (!game.wrong.length || since >= 2) && sure >= (n >= RULES.LATE ? RULES.SURE_LATE : RULES.SURE);
  const q = ready || n >= RULES.MAX_QUESTIONS ? null : bestQuestion(game, w, random || Math.random);
  return Object.assign(out, q ? { ask: q } : { guess: brain.ids[best] });
}
function answer(game, questionId, value){ game.answers.push([questionId, value]); }
function reject(game, id){ game.wrong.push(id); game.lastGuess = game.answers.length; }

/* The answers that did not fit the footballer they were thinking of: [question, what they said, what we have]. */
function surprises(game, id){
  const i = brain.row[id];
  if (i === undefined) return [];
  return game.answers.filter(([q, a]) => { const v = brain.columns[brain.at[q]][i], lean = ANSWERS[a]; return (v === YES && lean < 0) || (v === NO && lean > 0); })
    .map(([q, a]) => ({ question: brain.questions[brain.at[q]], said: a, truth: brain.columns[brain.at[q]][i] === YES }));
}
const known = (questionId, id) => brain.columns[brain.at[questionId]][brain.row[id]];
const question = id => brain.questions[brain.at[id]];

return { RULES, ANSWERS, wake, awake: () => brain, newGame, next, answer, reject, surprises, known, question, weights };
});
