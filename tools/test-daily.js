'use strict';
/* Daily games, "no repeats" and the daily transfer check (with a stand-in for Wikipedia). */
const Fresh = require('../lib/fresh.js');
const Daily = require('../lib/daily.js');
const Live = require('../lib/live-data.js');
const { SOURCES, CLUB_OF } = require('../lib/career-sources.js');
const { CLUBS, CAREERS } = require('../lib/career-data.js');
const M = require('../public/js/mystery-data.js');
const CARDS = require('../public/js/cards-data.js');
const { QUESTIONS } = require('../public/js/questions.js');
require('../public/js/questions-ar.js');

let pass = 0, fail = 0;
function ok(cond, msg){ if (cond) pass++; else { fail++; console.log('  FAIL ' + msg); } }

/* ---- the same puzzle for everyone, nobody twice until everyone has had a day ---- */
const stars = M.MYSTERY_PLAYERS.map(p => p.id), careers = Object.keys(CAREERS);
const d = Daily.createDaily(stars, careers), again = Daily.createDaily(stars.slice().reverse(), careers.slice().reverse());
const DAYS = 1500, S = [], C = [];
for (let n = 1; n <= DAYS; n++){ S.push(d.starOn(n)); C.push(d.careerOn(n)); }
ok(S.every((id, i) => again.starOn(i + 1) === id) && C.every((id, i) => again.careerOn(i + 1) === id), 'every server start gives the same puzzles');
ok(new Set(S.slice(0, stars.length)).size === stars.length, 'Daily Star uses every footballer before repeating');
ok(new Set(C.slice(0, careers.length - 2 * Daily.APART)).size === careers.length - 2 * Daily.APART, 'Daily Career starts without repeats');
const gap = list => { const at = {}; let min = Infinity; list.forEach((id, i) => { if (id in at) min = Math.min(min, i - at[id]); at[id] = i; }); return min; };
ok(gap(S) === stars.length, 'Daily Star repeats only after ' + stars.length + ' days');
ok(gap(C) >= 35, 'Daily Career leaves at least 35 days between repeats, got ' + gap(C));
let near = 0;
C.forEach((id, i) => { for (let k = -Daily.APART; k <= Daily.APART; k++) if (S[i + k] === id) near++; });
ok(near === 0, 'the two games never share a footballer within a week');
ok(Daily.dayOf(Date.UTC(2026, 11, 24, 23, 59, 59)) === 1 && Daily.dayOf(Date.UTC(2026, 11, 25)) === 2, 'the day changes at midnight UTC');
ok(Daily.endOf(1) === Date.UTC(2026, 11, 25), 'day 1 ends at midnight UTC');

/* ---- no repeats ---- */
const ids = QUESTIONS.map(q => q.id), KNOWN = { quiz: new Set(ids) };
let mem = Fresh.create(), used = [];
for (let i = 0; i < ids.length; i++) used.push(Fresh.take(mem, 'quiz', ids, 1)[0]);
ok(new Set(used).size === ids.length, 'a room goes through all questions before repeating');
ok(Fresh.take(mem, 'quiz', ids, 1)[0] === used[0], 'then the one seen longest ago comes back');
mem = Fresh.create();
Fresh.learn(mem, { quiz: ids.slice(0, 60) }, KNOWN); Fresh.learn(mem, { quiz: ids.slice(50, 95) }, KNOWN);
const first = Fresh.take(mem, 'quiz', ids, 10);
ok(first.every(id => ids.indexOf(id) >= 95), 'questions nobody in the room has seen come first');
Fresh.learn(mem, { quiz: ['nope', 5, null, '__proto__'] }, KNOWN); Fresh.learn(mem, 'x', KNOWN); Fresh.learn(mem, { quiz: 'wc1' }, KNOWN); Fresh.learn(mem, null, KNOWN);
ok(Object.keys(mem.last.quiz).every(id => KNOWN.quiz.has(id)), 'nonsense from a phone is ignored');
ok(new Set(Fresh.take(mem, 'quiz', ids, 20)).size === 20, 'one draw never has the same question twice');

/* ---- answers that can change say which date they are for ---- */
QUESTIONS.filter(q => /\bhas\b/i.test(q.q) && !/^How many goals has (Lionel Messi scored for Barcelona|Cristiano Ronaldo scored for Real)/.test(q.q))
  .forEach(q => ok(/by the end of \d{4}/.test(q.q), q.id + ': a count that can still grow needs "by the end of <year>"'));
QUESTIONS.filter(q => /by the end of/.test(q.q)).forEach(q => ok(q.ar.q.includes('حتى نهاية ' + /by the end of (\d+)/.exec(q.q)[1]), q.id + ': Arabic has the same date'));

/* ---- transfers ---- */
Object.keys(SOURCES).forEach(id => ok(M.findPlayer(id), 'known footballer: ' + id));
Object.keys(CLUB_OF).forEach(t => ok(CLUBS[CLUB_OF[t]], 'known club: ' + t));
Object.keys(SOURCES).filter(id => CAREERS[id]).forEach(id => { const c = CAREERS[id]; ok(CLUB_OF[SOURCES[id][2]] === c[c.length - 1].key, id + ': career ends at the club last seen on Wikipedia'); });

const box = (list, extra = '') => '{{Infobox football biography\n| name = X\n' + list.map((c, i) => `| years${i + 1} = 20${10 + i}–\n| clubs${i + 1} = ${c}`).join('\n') + '\n| nationalteam1 = [[Nowhere]]\n' + extra + '}}\ntext';
const listOf = id => { const [, n, last] = SOURCES[id]; return Array(n - 1).fill('[[Old Club FC|Old]]').concat(`[[${last}|Last]]`); };
function fake(now, before = {}, facts = {}){
  return {
    async openings(titles){ return new Map(titles.map(t => { const id = Object.keys(SOURCES).find(k => SOURCES[k][0] === t); return [t, { title: t, text: now[id] || box(listOf(id)) }]; })); },
    async openingAt(t){ const id = Object.keys(SOURCES).find(k => SOURCES[k][0] === t); return before[id] || box(listOf(id)); },
    async clubFacts(t){ return facts[t] || null; }
  };
}
const plus = (id, ...clubs) => box(listOf(id).concat(clubs));
(async () => {
  const parsed = Live.clubsIn(box(['[[A FC|A]]<ref>x [[Not me]]</ref>', '→ [[b_FC]] (loan)', '<!-- [[Hidden]] -->']));
  ok(parsed.length === 2 && parsed[0].title === 'A FC' && parsed[0].name === 'A' && parsed[1].title === 'B FC' && parsed[1].loan && !parsed[0].loan, 'reads clubs, links and loans');

  const checked = CAREERS.messi.length, roster = JSON.stringify([M.findPlayer('messi').clubs, M.findPlayer('haaland').clubs, M.findPlayer('haaland').leagues]);
  ok(!Object.keys(await Live.check(fake({}))).length, 'no moves, no changes');

  const moved = plus('haaland', '[[Real Madrid CF|Real Madrid]]'), facts = { 'Real Madrid CF': { ar: 'ريال مدريد', leagues: ['Q324867'] }, 'New FC': { ar: 'نادٍ جديد', leagues: ['Q1'] }, 'Latin FC': { ar: 'Latin FC', leagues: [] } };
  await Live.check(fake({ haaland: moved }, {}, facts));
  ok(CAREERS.haaland[CAREERS.haaland.length - 1].key === 'city', 'a move that was not there three days ago waits');
  let up = await Live.check(fake({ haaland: moved }, { haaland: moved }, facts));
  const h = M.findPlayer('haaland'), end = CAREERS.haaland[CAREERS.haaland.length - 1];
  ok(end.key === 'real' && end.ar === 'ريال مدريد' && !end.loan, 'a settled move is added to Career Path');
  ok(h.clubs.includes('real') && h.leagues.includes('laliga') && M.answerQuestion('club_real', 'haaland') && M.answerQuestion('league_laliga', 'haaland'), 'and to Mystery Star');
  ok(CARDS.link('player:haaland', 'club:real'), 'and to El Último');
  ok(up.haaland.length === 1 && up.haaland[0].key === 'real', 'and phones are told');
  const len = CAREERS.haaland.length;
  await Live.check(fake({ haaland: moved }, { haaland: moved }, facts));
  ok(CAREERS.haaland.length === len, 'the next check does not add it twice');
  await Live.check(fake({ yamal: plus('yamal', '[[New FC|New]]'), messi: plus('messi', '→ [[New FC|New]] (loan)') }, { yamal: plus('yamal', '[[New FC]]'), messi: plus('messi', '[[New FC]]') }, facts));
  ok(JSON.stringify([M.findPlayer('messi').clubs, h.clubs, h.leagues]) === roster && !M.answerQuestion('club_real', 'haaland'), 'an edit that was undone on Wikipedia is undone here');
  const last = CAREERS.messi[CAREERS.messi.length - 1];
  ok(CAREERS.messi.length === checked + 1 && last.en === 'New' && last.ar === 'نادٍ جديد' && last.loan, 'a club new to the game gets its Arabic name from Wikidata');
  await Live.check(fake({ messi: plus('messi', '[[Latin FC]]') }, { messi: plus('messi', '[[Latin FC]]') }, facts));
  ok(CAREERS.messi.length === checked && Live.state.unclear.includes('messi'), 'no Arabic name: left out and reported');
  await Live.check(fake({ messi: 'page was blanked', salah: box(['[[Joke FC]]']) }));
  ok(CAREERS.messi.length === checked && Live.state.unclear.includes('messi') && Live.state.unclear.includes('salah'), 'an article that no longer lines up is ignored');
  await Live.check(fake({ haaland: moved }, { haaland: moved }, facts));
  const road = CAREERS.wthyyb.length, stays = plus('wthyyb', '[[FC Barcelona|Barcelona]]'), barca = { 'FC Barcelona': { ar: 'برشلونة', leagues: ['Q324867'] } };
  ok(CAREERS.wthyyb[road - 1].key === 'barca' && CAREERS.wthyyb[road - 1].loan, 'Rashford is on loan at Barcelona');
  await Live.check(fake({ haaland: moved, wthyyb: stays }, { haaland: moved, wthyyb: stays }, { ...facts, ...barca }));
  ok(CAREERS.wthyyb.length === road && !Live.state.unclear.includes('wthyyb'), 'a loan that became a transfer is not shown twice');
  let threw = false;
  try { await Live.check({ openings: async () => { throw new Error('offline'); } }); } catch (e) { threw = true; }
  ok(threw && CAREERS.haaland[CAREERS.haaland.length - 1].key === 'real', 'Wikipedia unreachable: nothing is lost');

  console.log(`daily: ${pass} passed, ${fail} failed`);
  if (fail) process.exitCode = 1;
})();
