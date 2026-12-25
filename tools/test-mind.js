'use strict';
/* Mind Reader: the data, and whether the Professor really finds people. Run: node tools/test-mind.js */
const M = require('../public/js/mystery-data.js');
M.addPlayers(require('../public/js/footballers.js'));
const S = require('../public/js/player-search.js'), B = require('../public/js/mind-engine.js'), data = require('../public/js/mind-data.js');
let n = 0, bad = 0;
const ok = (yes, what) => { n++; if (!yes){ bad++; console.log('✗ ' + what); } };
let seed = 11;
const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

/* the two files describe the same footballers in the same order */
let sum = 7;
M.everyone().forEach(p => { for (let i = 0; i < p.id.length; i++) sum = (sum * 31 + p.id.charCodeAt(i)) % 1000000007; });
ok(sum === data.sum && data.rows.split('\n').length === M.everyone().length, 'mind-data.js belongs to this footballers.js');

const brain = B.wake(data, S, 'en'), id = name => S.find(name)[0];
ok(brain.questions.every(q => q.en && q.ar && !/undefined|null/.test(q.en + q.ar) && /[\u0621-\u064a]/.test(q.ar)), 'every question is in English and Arabic');
ok(new Set(brain.questions.map(q => q.id)).size === brain.questions.length, 'no question twice');

/* facts everybody knows */
const club = en => brain.questions.find(q => q.en === `Has he played for ${en}?`).id;
const mate = (a, b) => B.known('m_' + id(a), id(b));
[['pos_FW', 'messi', 1], ['active', 'zidane', 0], ['h_wc', 'cristiano ronaldo', 0], ['arab', 'mahrez', 1], ['nat_DZ', 'slimani', 1], ['w_2014', 'neuer', 1], ['pos_GK', 'buffon', 1], ['x_onename', 'pele', 1],
  [club('Real Madrid'), 'zidane', 1], [club('Barcelona'), 'cristiano ronaldo', 0], [club('Leicester City'), 'mahrez', 1], [club('Manchester United'), 'cantona', 1], ['l_mls', 'beckham', 1], ['oneclub', 'totti', 1]]
  .forEach(([q, who, v]) => ok(B.known(q, id(who)) === v, `${q} for ${who} is ${v}, not ${B.known(q, id(who))}`));
ok(mate('messi', 'neymar') === 1 && mate('messi', 'xavi') === 1 && mate('messi', 'pele') === 0 && mate('cristiano ronaldo', 'benzema') === 1, 'teammates');
/* where the hand-checked footballers and the new facts overlap, they agree */
M.MYSTERY_PLAYERS.forEach(p => { ok(B.known('pos_' + p.pos, p.id) === 1, p.id + ' position'); p.leagues.forEach(l => ok(B.known('l_' + l, p.id) === 1, p.id + ' ' + l)); });

/* someone answers about a footballer; slips: which answers (by number) are wrong */
function play(target, slips){
  const game = B.newGame();
  for (;;){
    const s = B.next(game, random);
    if (s.lost) return { found: false, game };
    if (s.ask){
      const v = B.known(s.ask.id, target), wrong = (slips || []).includes(game.answers.length);
      B.answer(game, s.ask.id, v === 2 ? 'unknown' : (v === 1 || v === 3) !== wrong ? (v === 3 ? 'probably' : 'yes') : (v === 4 ? 'unlikely' : 'no'));
      if (game.answers.length > B.RULES.MAX_QUESTIONS) throw new Error('too many questions');
    } else if (s.guess === target) return { found: true, game };
    else B.reject(game, s.guess);
  }
}
const order = M.everyone().map((p, i) => i).sort((a, b) => brain.start[b] - brain.start[a]).map(i => brain.ids[i]);
const run = (ids, slips) => { const r = ids.map(x => play(x, slips)); return { found: r.filter(x => x.found).length / ids.length, asked: r.reduce((a, x) => a + x.game.answers.length, 0) / ids.length }; };
const famous = run(order.slice(0, 30)), slip = run(order.slice(0, 30), [2]), others = run(order.filter((x, i) => i > 400 && i < 6000 && i % 180 === 0));
ok(famous.found === 1 && famous.asked < 15, `famous footballers: found ${famous.found}, questions ${famous.asked}`);
ok(slip.found >= 0.9, `with one wrong answer: found ${slip.found}`);
ok(others.found >= 0.85, `less famous footballers: found ${others.found}`);

/* giving up, and what he learns when he loses */
const game = B.newGame();
['yes', 'yes', 'no'].forEach(a => B.answer(game, B.next(game, random).ask.id, a));
brain.ids.slice(0, B.RULES.MAX_GUESSES).forEach(x => B.reject(game, x));
ok(B.next(game, random).lost === true, 'three wrong guesses and he loses');
const lie = B.newGame(); B.answer(lie, 'pos_GK', 'yes'); B.answer(lie, 'nat_AR', 'yes');
ok(B.surprises(lie, id('messi')).length === 1 && B.surprises(lie, id('messi'))[0].truth === false, 'shows which answers did not fit');
const same = B.newGame(); for (let i = 0; i < 12; i++) B.answer(same, B.next(same, random).ask.id, 'unknown');
ok(new Set(same.answers.map(a => a[0])).size === 12, 'never asks the same thing twice, even when you know nothing');

const ar = B.wake(data, S, 'ar');
ok(ar.questions.some(q => /^first_[\u0621-\u064a]$/.test(q.id)) && !ar.questions.some(q => /^(first|last)_[a-z]$/.test(q.id)), 'Arabic letters for Arabic names');
console.log(bad ? `${bad} of ${n} checks failed` : `✓ Mind Reader: all ${n} checks passed (famous ${famous.asked.toFixed(1)} questions, others ${others.asked.toFixed(1)}, found ${(others.found * 100).toFixed(0)}%)`);
process.exit(bad ? 1 : 0);
