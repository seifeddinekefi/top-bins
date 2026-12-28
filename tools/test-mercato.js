#!/usr/bin/env node
/* Mercato, the auction game: footballers, money, auction and cup. Run: node tools/test-mercato.js */
const G = require('../lib/mercato-game.js');
const Bot = require('../lib/mercato-bot.js');
const Fresh = require('../lib/fresh.js');
const M = require('../public/js/mystery-data.js');
M.addPlayers(require('../public/js/footballers.js'));
let pass = 0, fail = 0;
function ok(c, msg){ if (c) pass++; else { fail++; console.log('  ✗ ' + msg); } }
const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const taker = (rnd, mem = Fresh.create()) => (k, ids, n) => Fresh.take(mem, k, ids, n, rnd);
const names = n => Array.from({ length: n }, (_, i) => 'p' + (i + 1));

/* ---------- Footballers ---------- */
const all = Object.values(G.PLAYERS);
ok(all.length > 500, 'more than 500 footballers, got ' + all.length);
all.forEach(p => {
  const f = M.findPlayer(p.id);
  ok(f && f.name.en && f.name.ar && M.NATIONS[f.nat] && G.POS.includes(f.pos), p.id + ' has names, a country and a position');
  ok(p.r >= 70 && p.r <= 99 && p.clubs.length && p.clubs.every(c => G.CLUBS[c]), p.id + ' has a rating and clubs');
});
const seenNames = {}; all.forEach(p => { const n = M.findPlayer(p.id).name.en; ok(!seenNames[n], 'two footballers called ' + n); seenNames[n] = 1; });

/* ---------- Whole games ---------- */
/* idle: these never do anything. mad: bids at random. Everyone else is a computer. */
function play(n, size, seed, o = {}){
  const rnd = rng(seed), ids = names(n), g = G.create(ids, { size }, taker(rnd, o.mem), rnd);
  let steps = 0, lot = -1, max = {}, bids = 0;
  const start = g.size * G.RULES.moneyPerPlace, check = why => ids.forEach(id => {
    const m = g.managers[id], paid = m.team.reduce((s, x) => s + x.paid, 0);
    if (m.money + paid !== start || m.money < G.places(m)) throw new Error(`${why}: ${id} has ${m.money}, paid ${paid}, ${G.places(m)} places left`);
  });
  while (g.phase !== 'over'){
    if (++steps > 20000) throw new Error('never ends, phase ' + g.phase);
    if (g.phase === 'bid'){
      if (lot !== g.lot.n){ lot = g.lot.n; max = {}; }
      const can = ids.filter(id => id !== g.lot.by && G.canBid(g, id) && !(o.idle || []).includes(id));
      const id = can[Math.floor(rnd() * can.length)];
      if (!id) G.timeUp(g);
      else if ((o.mad || []).includes(id)) G.bid(g, id, g.lot.n, g.lot.price, G.RULES.steps[Math.floor(rnd() * 3)]) || G.pass(g, id);
      else {
        if (!(id in max)) max[id] = Bot.worth(g, id, o.level || 'normal', rnd);
        const m = Bot.move(g, max[id], rnd);
        if (m){ bids++; G.bid(g, id, g.lot.n, g.lot.price, m.step) || G.pass(g, id); } else G.pass(g, id);
      }
      check('bid');
    } else if (g.phase === 'free'){
      const id = Object.keys(g.offers).find(x => !(o.idle || []).includes(x));
      if (id) G.choose(g, id, g.offers[id][0]); else G.timeUp(g);
      check('free');
    } else G.timeUp(g);
  }
  return g;
}
const count = (team, pos) => team.filter(x => G.posOf(x.id) === pos).length;
function sound(g, what){
  const shape = G.RULES.shape[g.size], used = g.ids.flatMap(id => g.managers[id].team.map(x => x.id));
  ok(g.ids.every(id => G.POS.every(pos => count(g.managers[id].team, pos) === shape[pos])), what + ': every team is complete');
  ok(new Set(used).size === used.length, what + ': nobody plays for two teams');
  ok(Object.values(G.standings(g)).sort((a, b) => a - b).join() === g.ids.map((_, i) => i + 1).join(), what + ': everyone has a different place');
  ok(G.table(g).every(r => r.p === g.ids.length - 1), what + ': everyone plays everyone once');
}
const RUNS = Number(process.env.RUNS) || 40;
for (const [n, size] of [[2, 5], [3, 11], [4, 5], [4, 7], [4, 11], [5, 7], [6, 7], [7, 5], [8, 5], [8, 11]]){
  for (let s = 1; s <= RUNS; s++){
    try {
      sound(play(n, size, s), `${n} managers, team of ${size}, game ${s}`);
      sound(play(n, size, s, { idle: names(n) }), `${n} idle managers`);
      sound(play(n, size, s, { mad: names(n) }), `${n} mad managers`);
      sound(play(n, size, s, { idle: ['p1'], mad: ['p2'] }), `${n} mixed managers`);
    } catch (e){ ok(false, `${n} managers, team of ${size}, game ${s}: ${e.message}`); }
  }
}
ok(G.sizeFor(8, 11) === 5 && G.sizeFor(6, 11) === 7 && G.sizeFor(4, 11) === 11 && G.sizeFor(8, 5) === 5, 'big groups get smaller teams');

/* ---------- One sale, step by step ---------- */
{
  const rnd = rng(7), g = G.create(names(4), { size: 5 }, taker(rnd), rnd), lot = g.lot, start = lot.price, n = lot.n;
  ok(g.phase === 'look' && G.delay(g) === 3 && G.bid(g, 'p1', n, start, 1) === null && G.pass(g, 'p1') === null, 'nobody can bid while everyone looks at the footballer');
  ok(G.timeUp(g).kind === 'open' && g.phase === 'bid' && g.lot === lot, 'then the bidding opens');
  ok(G.bid(g, 'p1', n, start + 1, 1).stale && lot.by === null, 'a bid at a price that moved is refused');
  ok(G.bid(g, 'p1', n + 1, start, 1).stale, 'a bid for another footballer is refused');
  ok(G.bid(g, 'nobody', n, start, 1) === null && G.bid(g, 'p1', n, start, 50) === null && G.bid(g, 'p1', n, start, -5) === null, 'strange bids are refused');
  ok(G.bid(g, 'p1', n, start, 1).price === start, 'the first bid is the starting price');
  ok(G.bid(g, 'p1', n, start, 1) === null && G.pass(g, 'p1') === null, 'the highest bidder can neither raise nor leave');
  ok(G.bid(g, 'p2', n, start, 3).price === start + 3 && G.bid(g, 'p3', n, start, 3).stale, 'two bids at once: only the first counts');
  G.pass(g, 'p1'); ok(G.bid(g, 'p1', n, lot.price, 1) === null, 'out means out');
  G.pass(g, 'p3'); const e = G.pass(g, 'p4');
  ok(e.kind === 'sold' && e.by === 'p2' && g.managers.p2.money === 100 - lot.price && g.managers.p2.team[0].id === lot.id, 'sold as soon as the others are out');
  ok(G.bid(g, 'p3', n, lot.price, 1) === null, 'no bids after the sale');
  G.timeUp(g); ok(g.phase === 'look' && g.lot.n > n, 'then the next footballer'); G.timeUp(g);
  names(4).forEach(id => G.pass(g, id)); ok(g.phase === 'sold' && !g.lot.by, 'nobody wants him: he leaves');
  g.managers.p1.money = 6; g.phase = 'bid'; g.lot = { n: 99, id: 'messi', pos: 'FW', price: 2, by: null, outs: {} };
  g.managers.p1.left = { GK: 1, DF: 1, MF: 2, FW: 1 };
  ok(G.spendable(g.managers.p1) === 2 && G.bid(g, 'p1', 99, 2, 3) === null && G.bid(g, 'p1', 99, 2, 1).price === 2, 'one million is kept for every other empty place');
}

/* ---------- Cup ---------- */
for (let n = 2; n <= 8; n++){
  const seen = new Set(), f = G.fixtures(names(n));
  f.forEach(r => { const ids = r.flat(); ok(new Set(ids).size === ids.length, n + ' teams: one match each in a round'); r.forEach(m => seen.add(m.slice().sort().join())); });
  ok(seen.size === n * (n - 1) / 2, n + ' teams: all pairs meet');
}
{ const rnd = rng(3); let bad = 0; for (let i = 0; i < 3000; i++){ const s = G.shootOut(rnd); if (s[0] === s[1] || Math.min(...s) < 0) bad++; } ok(!bad, 'penalties always have a winner'); }
/* A real cup with the winner checked by hand from its goals. */
for (let s = 1; s <= 60; s++){
  const g = play(4, 5, 500 + s), f = g.cup.final, t = G.table(g);
  ok([f.a, f.b].sort().join() === [t[0].id, t[1].id].sort().join(), 'the best two play the final');
  ok((f.ga === f.gb) === !!f.pens, 'penalties only after a draw');
  ok(f.goals.filter(x => !x.side).length === f.ga && f.goals.every(x => g.managers[x.side ? f.b : f.a].team.some(q => q.id === x.id)), 'goals are scored by the right team');
}

/* What the phones show around the goals never disagrees with the score. */
{
  let shootOuts = 0, bad = 0, kicksBad = 0;
  for (let i = 1; i <= 300; i++){
    const g = play(4, 5, 3000 + i), f = g.cup.final;
    g.cup.played.concat(f).forEach(m => { if (!m.chances.length || m.chances.some(c => c.min < 1 || c.min > 90 || !g.managers[c.side ? m.b : m.a].team.some(x => x.id === c.id) || m.goals.some(x => Math.abs(x.min - c.min) < 5))) bad++; });
    if (f.kicks){ shootOuts++; if ([0, 1].some(side => f.kicks.filter((k, n) => n % 2 === side && k).length !== f.pens[side])) kicksBad++; }
    const top = G.topScorers(g), all = g.cup.played.concat(f).flatMap(m => m.goals);
    if (top.some(x => all.filter(q => q.id === x.id).length !== x.n)) bad++;
  }
  ok(!bad, 'missed chances and top scorers fit the matches');
  ok(shootOuts > 10 && !kicksBad, 'the penalty kicks add up to the result');
  const s = G.RULES.seconds;
  ok(s.intro + s.play + 3 < s.round && s.intro + s.playFinal + 3 < s.final, 'there is time to see the result after the 90 minutes');
}

/* The football between the goals (public/js/mercato-play.js). */
{
  const Play = require('../public/js/mercato-play.js'), { findPlayer } = require('../public/js/mystery-data.js');
  let close = 0, wrong = 0, away = 0, far = 0, share = 0, n = 0;
  for (let i = 1; i <= 120; i++){
    const g = play(4, 5, 7000 + i);
    g.cup.played.forEach(m => {
      if (m.goals.some((x, k) => k && x.min - m.goals[k - 1].min < 3)) close++;
      const teams = [m.a, m.b].map(id => g.managers[id].team.map(x => ({ id: x.id, pos: findPlayer(x.id).pos })));
      const events = m.goals.map(x => Object.assign({ goal: true }, x)).concat(m.chances, { min: 45.5, half: true }).sort((x, y) => x.min - y.min);
      const make = () => Play.create({ key: 'k' + i + m.a, teams, events, step: 5 }), p = make();
      if (JSON.stringify(p.touches) !== JSON.stringify(make().touches)) wrong++;
      events.filter(e => !e.half).forEach(e => {
        const t = p.touches.find(x => x.shot && x.min === e.min && x.side === e.side), at = t && p.spot(e.side, t.i, e.min);
        if (!t || p.dots[t.side][t.i].id !== e.id) wrong++;
        else if (e.side ? at[0] > 32 : at[0] < 68) far++;
      });
      for (let min = 0; min <= 90; min += 0.7){ const b = p.ball(min).at; if (!b.every(v => v >= 0 && v <= 100)) away++; }
      const q = p.numbers(90, events.length);
      if (q.ball[0] + q.ball[1] !== 100 || q.target.some((v, k) => v > q.shots[k]) || q.shots[0] + q.shots[1] !== events.length - 1 || m.ga > q.target[0] || m.gb > q.target[1]) wrong++;
      share += q.ball[0]; n++;
    });
  }
  ok(!close, 'there is always time between two goals');
  ok(!wrong, 'the passes lead to the right footballer, and the match numbers fit the score');
  ok(!far, 'every shot is taken near the goal');
  ok(!away, 'the ball never leaves the pitch');
  ok(share / n > 40 && share / n < 60, 'no side is given more of the ball than the other');
  const goal = (side, id) => ({ side, id });
  ok(['first', 'level', 'lead', 'more', 'hat'].join() === [[goal(0, 'a')], [goal(0, 'a'), goal(1, 'b')], [goal(0, 'a'), goal(1, 'b'), goal(1, 'c')], [goal(0, 'a'), goal(0, 'b')], [goal(0, 'a'), goal(0, 'a'), goal(0, 'a')]].map(Play.meaning).join(), 'a goal is announced for what it is');
}

/* ---------- Fairness, only a rough guard: exact numbers move with the ratings ---------- */
{
  let best = 0; const N = 600;
  for (let s = 1; s <= N; s++){
    const g = play(4, 5, 9000 + s), top = g.ids.slice().sort((a, b) => G.strength(g.managers[b].team).total - G.strength(g.managers[a].team).total)[0];
    if (top === g.winnerId) best++;
  }
  ok(best / N > 0.36 && best / N < 0.62, `the strongest team wins often but not always: ${(best / N * 100).toFixed(0)}%`);
  if (process.env.VERBOSE) console.log('strongest team wins', (best / N * 100).toFixed(0) + '%');
}
/* New footballers first: two games in a row in the same room share almost nobody. */
{ const mem = Fresh.create(), a = play(4, 5, 1, { mem }).lots, b = play(4, 5, 2, { mem }).lots; ok(!b.some(id => a.includes(id)), 'the next game brings other footballers'); }

/* ---------- Records on the phone ---------- */
{
  const R = require('../public/js/mercato-records.js');
  const cup = (id, won, total, own, other, perfect) => ({ id, won, perfect: !!perfect, team: { total, size: 5, stars: [] }, matches: [{ own, other, name: 'Bot' }] });
  let r = R.add(null, cup('a', true, 88, 2, 0));
  ok(r.best.cups === 1 && r.best.streak === 1 && !r.broken.length, 'the first cup sets the records and breaks none');
  ok(R.add(r.best, cup('a', true, 99, 9, 0)).best.cups === 1, 'the same cup is never counted twice');
  r = R.add(r.best, cup('b', true, 90, 3, 0, true));
  ok(r.best.bestStreak === 2 && r.best.perfect === 1 && r.broken.join() === 'streak,team,win', 'better numbers break the records');
  r = R.add(r.best, cup('c', false, 80, 0, 1));
  ok(r.ended === 2 && r.best.streak === 0 && r.best.bestStreak === 2 && r.best.win.own === 3 && r.best.team.total === 90, 'losing ends the run and keeps the records');
  const old = R.read({ cups: 4, perfect: 1, streak: 3, last: 'x' });
  ok(old.bestStreak === 3 && old.played === 4 && !old.team, 'cups won before the records existed still count');
}

console.log(`Mercato: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
