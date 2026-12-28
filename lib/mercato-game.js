'use strict';
/* MERCATO — the auction game. Footballers come up one at a time and the highest bid gets him; then the
   teams play a cup. No sockets or timers here: the server calls timeUp() when delay() has passed.
   Phases: look (nobody can bid yet) -> bid -> sold -> look ... -> free (last empty places) -> teams -> round ... -> final -> over. */
const MYSTERY = require('../public/js/mystery-data.js');
const { PLAYERS, CLUBS } = require('./mercato-players.js');

const RULES = {
  sizes: [5, 7, 11], defaultSize: 5,
  shape: { 5: { GK: 1, DF: 1, MF: 2, FW: 1 }, 7: { GK: 1, DF: 2, MF: 2, FW: 2 }, 11: { GK: 1, DF: 4, MF: 3, FW: 3 } },
  moneyPerPlace: 20,                     // millions
  minManagers: 4,                        // computers fill up to this
  steps: [1, 3, 5],
  freePrice: 1, freeChoices: 3,
  spare: 1.25,                           // footballers in the auction for each place in the teams
  maxBonus: 3,
  seconds: { look: 3, first: 10, bid: 8, sold: 4, free: 15, teams: 13, round: 26, final: 34, intro: 2, play: 19, playFinal: 25, kick: 1.7 }
};
/* Levels by rating: the starting price, and how much of the auction they make up. */
const LEVELS = [
  { key: 'legend', from: 94, price: 10, share: 0.15 },
  { key: 'star', from: 89, price: 6, share: 0.25 },
  { key: 'great', from: 84, price: 3, share: 0.3 },
  { key: 'good', from: 80, price: 1, share: 0.3 },
  { key: 'simple', from: 0, price: 1, share: 0 }        // only for the last empty places
];
const POS = ['GK', 'DF', 'MF', 'FW'];
const levelOf = r => LEVELS.find(l => r >= l.from);
const natOf = id => MYSTERY.findPlayer(id).nat;
const posOf = id => MYSTERY.findPlayer(id).pos;

/* The biggest team this many managers can build without the auction taking all night. */
function sizeFor(managers, wanted){ return Math.min(wanted, managers > 6 ? 5 : managers > 4 ? 7 : 11); }

/* ---------------- Which footballers come up ----------------
   take(kind, ids, n): n of these ids, the ones this room has not seen first (lib/fresh.js). */
function drawLots(managers, size, take, rnd){
  const lots = [];
  POS.forEach(pos => {
    const n = Math.ceil(managers * RULES.shape[size][pos] * RULES.spare), count = LEVELS.map(() => 0);
    for (let i = 0; i < n; i++){                        // spread evenly over the levels, with a little luck
      let x = (i + rnd()) / n, k = 0;
      while (k < 3 && x > LEVELS[k].share){ x -= LEVELS[k].share; k++; }
      count[k]++;
    }
    LEVELS.forEach((level, k) => {
      const ids = Object.keys(PLAYERS).filter(id => posOf(id) === pos && levelOf(PLAYERS[id].r) === level);
      lots.push(...take('mercato', ids, count[k]));
    });
  });
  return shuffle(lots, rnd);
}
function shuffle(a, rnd){
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function create(ids, options, take, random){
  const rnd = random || Math.random, size = sizeFor(ids.length, options.size), managers = {};
  ids.forEach(id => { managers[id] = { money: size * RULES.moneyPerPlace, left: Object.assign({}, RULES.shape[size]), team: [], asleep: false }; });
  const g = { ids: ids.slice(), size, managers, lots: drawLots(ids.length, size, take, rnd), at: -1, lot: null, phase: 'look', offers: {}, freeRound: 0, cup: null, winnerId: null, rnd };
  nextLot(g);
  return g;
}

/* ---------------- Teams ---------------- */
const places = m => POS.reduce((n, pos) => n + m.left[pos], 0);
/* Always keeps enough aside to fill every other empty place. */
const spendable = m => m.money - (places(m) - 1) * RULES.freePrice;
const linked = (a, b) => natOf(a) === natOf(b) || PLAYERS[a].clubs.some(c => PLAYERS[b].clubs.includes(c));
/* How many of the team this footballer shares a club or country with. */
const fit = (team, id) => team.filter(x => x.id !== id && linked(x.id, id)).length;
function strength(team){
  const avg = pos => { const l = team.filter(x => posOf(x.id) === pos); return l.length ? l.reduce((s, x) => s + PLAYERS[x.id].r, 0) / l.length : 0; };
  const links = team.reduce((s, x) => s + fit(team, x.id), 0) / 2, bonus = team.length ? RULES.maxBonus * Math.min(1, links / team.length) : 0;
  const rating = team.length ? team.reduce((s, x) => s + PLAYERS[x.id].r, 0) / team.length : 0;
  return {
    rating, links, bonus, total: rating + bonus,
    attack: (2 * avg('FW') + avg('MF')) / 3 + bonus, defence: (avg('GK') + 2 * avg('DF') + avg('MF')) / 4 + bonus
  };
}
function give(m, id, paid){ m.money -= paid; m.left[posOf(id)]--; m.team.push({ id, paid }); }

/* ---------------- The auction ---------------- */
const needs = (g, id, pos) => g.managers[id].left[pos] > 0;
/* What the next bid would be with this step. The first bid is the starting price itself. */
const nextPrice = (lot, step) => (lot.by ? lot.price + step : lot.price + (step === 1 ? 0 : step));
/* Can this manager still raise the price? */
function canBid(g, id){
  const lot = g.lot, m = g.managers[id];
  return g.phase === 'bid' && !!m && !lot.outs[id] && needs(g, id, lot.pos) && spendable(m) >= nextPrice(lot, 1);
}
function nextLot(g){
  for (g.at++; g.at < g.lots.length; g.at++){
    const id = g.lots[g.at], pos = posOf(id), price = levelOf(PLAYERS[id].r).price;
    if (g.ids.filter(x => needs(g, x, pos)).length < 2) continue;      // nobody to bid against: a free place at the end
    g.lot = { n: g.at, id, pos, price, by: null, outs: {} };
    g.phase = 'bid';
    if (g.ids.some(x => canBid(g, x))){ g.phase = 'look'; return; }
  }
  g.lot = null;
  startFree(g);
}
/* step: 1, 3 or 5. n and seen: the footballer and price on the phone when it was pressed, so nobody pays
   more than they saw. Returns null when the bid does not count, or { stale } when the price had moved. */
function bid(g, id, n, seen, step){
  const lot = g.lot;
  if (g.phase !== 'bid' || !g.managers[id] || lot.by === id || !RULES.steps.includes(step)) return null;
  if (lot.n !== n || lot.price !== seen) return { stale: true };
  const price = nextPrice(lot, step);
  if (!canBid(g, id) || price > spendable(g.managers[id])) return null;
  lot.price = price; lot.by = id;
  if (settled(g)) return sell(g);
  return { kind: 'bid', by: id, price };
}
function pass(g, id){
  const lot = g.lot;
  if (g.phase !== 'bid' || !g.managers[id] || lot.by === id || lot.outs[id] || !needs(g, id, lot.pos)) return null;
  lot.outs[id] = true;
  if (settled(g)) return sell(g);
  return { kind: 'out', by: id };
}
/* Nobody is left who could raise the price. */
const settled = g => !g.ids.some(id => id !== g.lot.by && canBid(g, id));
function sell(g){
  const lot = g.lot;
  g.phase = 'sold';
  if (lot.by) give(g.managers[lot.by], lot.id, lot.price);
  return { kind: lot.by ? 'sold' : 'unsold', by: lot.by, id: lot.id, price: lot.price };
}

/* ---------------- The last empty places: choose one of three for 1 million ---------------- */
function startFree(g){
  g.phase = 'free';
  g.offers = {}; g.freeRound++;
  const open = g.ids.filter(id => places(g.managers[id]) > 0);
  if (!open.length){ g.phase = 'teams'; return; }
  const taken = new Set(g.ids.flatMap(id => g.managers[id].team.map(x => x.id)).concat(g.lots));
  for (let k = 0; k < RULES.freeChoices; k++) open.forEach(id => {      // one each, then a second, so nobody gets none
    const pos = POS.find(p => g.managers[id].left[p] > 0);
    const ids = shuffle(Object.keys(PLAYERS).filter(x => !taken.has(x) && posOf(x) === pos), g.rnd);
    const pick = ids.find(x => PLAYERS[x].r < 80) || ids.sort((a, b) => PLAYERS[a].r - PLAYERS[b].r)[0];
    if (!pick) return;
    taken.add(pick);
    (g.offers[id] = g.offers[id] || []).push(pick);
  });
  open.filter(id => g.managers[id].asleep).forEach(id => { if (g.offers[id]) choose(g, id, best(g.offers[id])); });
}
const best = ids => ids.slice().sort((a, b) => PLAYERS[b].r - PLAYERS[a].r)[0];
function choose(g, id, footballer){
  if (g.phase !== 'free' || !g.offers[id] || !g.offers[id].includes(footballer)) return null;
  delete g.offers[id];
  give(g.managers[id], footballer, RULES.freePrice);
  if (!Object.keys(g.offers).length) startFree(g);
  return { kind: 'free', by: id, id: footballer };
}

/* ---------------- The cup ---------------- */
function poisson(mean, rnd){
  let n = 0, p = Math.exp(-mean), sum = p;
  const u = rnd();
  while (u > sum && n < 9){ n++; p *= mean / n; sum += p; }
  return n;
}
const SCORES = { GK: 0, DF: 1, MF: 3, FW: 7 };
function scorer(team, rnd){
  const w = team.map(x => SCORES[posOf(x.id)] * Math.pow(1.05, PLAYERS[x.id].r - 80));
  let u = rnd() * w.reduce((a, b) => a + b, 0);
  return team[w.findIndex(x => (u -= x) < 0)] || team[team.length - 1];
}
/* a and b: manager ids. Goals come from one team's attack against the other's defence. */
function playMatch(g, a, b, decide){
  const A = strength(g.managers[a].team), B = strength(g.managers[b].team), goals = [];
  const score = (x, y, side, id) => {
    for (let n = poisson(1.4 * Math.exp(0.09 * (x.attack - y.defence)), g.rnd); n > 0; n--)
      goals.push({ min: 1 + Math.floor(g.rnd() * 90), side, id: scorer(g.managers[id].team, g.rnd).id });
  };
  score(A, B, 0, a); score(B, A, 1, b);
  goals.sort((x, y) => x.min - y.min);
  /* At least 3 minutes between two goals, so the phones can show each one. */
  goals.forEach((x, i) => { if (i) x.min = Math.max(x.min, goals[i - 1].min + 3); });
  for (let i = goals.length - 1, top = 90; i >= 0; i--, top = goals[i + 1].min - 3) goals[i].min = Math.max(1, Math.min(goals[i].min, top));
  const m = { a, b, goals, ga: goals.filter(x => !x.side).length, gb: goals.filter(x => x.side).length, pens: null };
  m.chances = missedChances(g, m, A, B);
  if (decide && m.ga === m.gb){ m.kicks = []; m.pens = shootOut(g.rnd, m.kicks); }
  return m;
}
/* What else the phones show between the goals. Never changes the score. */
const MISSES = ['save', 'save', 'wide', 'post'];
function missedChances(g, m, A, B){
  const list = [], share = Math.exp(0.09 * (A.attack - B.defence)) / (Math.exp(0.09 * (A.attack - B.defence)) + Math.exp(0.09 * (B.attack - A.defence)));
  for (let n = Math.max(1, 5 - m.goals.length), tries = 0; list.length < n && tries < 30; tries++){
    const min = 3 + Math.floor(g.rnd() * 86), side = g.rnd() < share ? 0 : 1;
    if (m.goals.concat(list).some(x => Math.abs(x.min - min) < 5)) continue;
    list.push({ min, side, id: scorer(g.managers[side ? m.b : m.a].team, g.rnd).id, how: MISSES[Math.floor(g.rnd() * MISSES.length)] });
  }
  return list.sort((x, y) => x.min - y.min);
}
/* Five each, then one each until somebody misses. Stops as soon as it is decided.
   kicks, when given, is filled with 1 (scored) or 0 for each kick in turn. */
function shootOut(rnd, kicks){
  const s = [0, 0];
  for (let n = 1; ; n++) for (let side = 0; side < 2; side++){
    const scored = rnd() < 0.76;
    if (scored) s[side]++;
    if (kicks) kicks.push(scored ? 1 : 0);
    const left = [Math.max(0, 5 - n), Math.max(0, 5 - n + (side ? 0 : 1))];
    if (n <= 5 ? s[0] > s[1] + left[1] || s[1] > s[0] + left[0] : side && s[0] !== s[1]) return s;
  }
}
/* Everyone against everyone: a list of rounds, each a list of [a, b]. */
function fixtures(ids){
  const ring = ids.slice(), rounds = [];
  if (ring.length % 2) ring.push(null);
  for (let r = 1; r < ring.length; r++){
    const round = [];
    for (let i = 0; i < ring.length / 2; i++) if (ring[i] && ring[ring.length - 1 - i]) round.push([ring[i], ring[ring.length - 1 - i]]);
    rounds.push(round);
    ring.splice(1, 0, ring.pop());
  }
  return rounds;
}
function startCup(g){
  g.cup = { fixtures: fixtures(shuffle(g.ids.slice(), g.rnd)), round: 0, played: [], now: [], final: null };
  playRound(g);
}
function playRound(g){
  g.phase = 'round';
  g.cup.now = g.cup.fixtures[g.cup.round].map(([a, b]) => playMatch(g, a, b));
  g.cup.played.push(...g.cup.now);
  g.cup.round++;
}
const spent = m => m.team.reduce((s, x) => s + x.paid, 0);
/* Points, goal difference, goals, the match between them, then who spent less. */
function table(g, played){
  const list = played || g.cup.played, row = Object.fromEntries(g.ids.map(id => [id, { id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
  const add = (r, f, a) => { r.p++; r.gf += f; r.ga += a; if (f > a){ r.w++; r.pts += 3; } else if (f === a){ r.d++; r.pts++; } else r.l++; };
  list.forEach(m => { add(row[m.a], m.ga, m.gb); add(row[m.b], m.gb, m.ga); });
  const between = (x, y) => { const m = list.find(q => (q.a === x.id && q.b === y.id) || (q.a === y.id && q.b === x.id)); return !m ? 0 : (m.gb - m.ga) * (m.a === x.id ? 1 : -1); };
  return Object.values(row).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || between(x, y)
    || spent(g.managers[x.id]) - spent(g.managers[y.id]) || g.ids.indexOf(x.id) - g.ids.indexOf(y.id));
}
function finish(g){
  const f = g.cup.final, homeWon = f.pens ? f.pens[0] > f.pens[1] : f.ga > f.gb;
  g.phase = 'over';
  g.winnerId = homeWon ? f.a : f.b;
}
/* Everyone's finishing place: the final decides 1 and 2, the table the rest. */
function standings(g){
  const order = table(g).map(r => r.id), f = g.cup.final, second = g.winnerId === f.a ? f.b : f.a;
  const list = [g.winnerId, second].concat(order.filter(id => id !== g.winnerId && id !== second));
  return Object.fromEntries(list.map((id, i) => [id, i + 1]));
}
/* Won every match, the final included, without penalties. */
function perfect(g, id){
  return g.winnerId === id && !g.cup.final.pens && g.cup.played.every(m => (m.a !== id && m.b !== id) || (m.ga > m.gb) === (m.a === id) && m.ga !== m.gb);
}
/* The top scorers of the whole cup, the final included. */
function topScorers(g){
  const n = {}, by = {};
  g.cup.played.concat(g.cup.final || []).forEach(m => m.goals.forEach(x => { n[x.id] = (n[x.id] || 0) + 1; by[x.id] = x.side ? m.b : m.a; }));
  return Object.keys(n).sort((a, b) => n[b] - n[a] || PLAYERS[b].r - PLAYERS[a].r).slice(0, 3).map(id => ({ id, by: by[id], n: n[id] }));
}
/* The best and the worst deal of the auction, against what a footballer like him usually costs. */
const usual = r => RULES.moneyPerPlace * Math.pow(1.1, r - 87);
function deals(g){
  const all = g.ids.flatMap(id => g.managers[id].team.filter(x => x.paid > RULES.freePrice || PLAYERS[x.id].r >= 80).map(x => ({ by: id, id: x.id, paid: x.paid, gain: usual(PLAYERS[x.id].r) - x.paid }))).sort((a, b) => b.gain - a.gain);
  const worst = all[all.length - 1];
  return all.length ? { best: all[0], worst: worst.gain < 0 && worst !== all[0] ? worst : null } : null;
}

/* ---------------- The clock ---------------- */
const stage = g => [g.phase, g.at, g.phase === 'bid' ? g.lot.price + ':' + g.lot.by : '', g.cup ? g.cup.round : '', g.freeRound].join('|');
/* Penalties make the final longer, with one kick at a time. */
const pensTime = g => (g.phase === 'final' && g.cup.final.kicks ? Math.min(18, 2 + g.cup.final.kicks.length * RULES.seconds.kick) : 0);
function delay(g){ return RULES.seconds[g.phase === 'bid' ? (g.lot.by ? 'bid' : 'first') : g.phase] + pensTime(g); }
/* How the phones divide a match, in seconds: the line-ups, the 90 minutes, the penalties. The rest is for the result. */
function matchTimes(g){
  const t = RULES.seconds;
  return g.phase === 'round' ? { intro: t.intro, play: t.play, pens: 0 } : g.phase === 'final' ? { intro: t.intro, play: t.playFinal, pens: pensTime(g) } : null;
}
function timeUp(g){
  switch (g.phase){
    case 'look': g.phase = 'bid'; return { kind: 'open' };
    case 'bid': return sell(g);
    case 'sold': nextLot(g); return { kind: g.phase === 'look' ? 'lot' : g.phase };
    case 'free': {
      const late = Object.keys(g.offers);
      late.forEach(id => { g.managers[id].asleep = true; });           // from now on the game chooses for them
      late.forEach(id => { if (g.offers[id]) choose(g, id, best(g.offers[id])); });
      return { kind: g.phase };
    }
    case 'teams': startCup(g); return { kind: 'round' };
    case 'round':
      if (g.cup.round < g.cup.fixtures.length){ playRound(g); return { kind: 'round' }; }
      { const [x, y] = table(g); g.phase = 'final'; g.cup.final = playMatch(g, x.id, y.id, true); g.cup.now = [g.cup.final]; }
      return { kind: 'final' };
    case 'final': finish(g); return { kind: 'over' };
    default: return null;
  }
}
module.exports = {
  RULES, LEVELS, PLAYERS, CLUBS, POS, levelOf, posOf, natOf, sizeFor, create, places, spendable, fit, strength, nextPrice, canBid, bid, pass, choose,
  table, standings, perfect, deals, topScorers, matchTimes, fixtures, shootOut, stage, delay, timeUp, needs
};
