'use strict';
/* Tests for El Maestro: every challenge has one right answer, the goals follow the rules and the IQ is fair. */
const assert = require('assert'), fs = require('fs');
const E = require('../public/js/maestro-engine.js'), D = require('../public/js/maestro-data.js'), X = require('../public/js/maestro-text.js');
const IQ = require('../public/js/maestro-iq.js'), P = require('../public/js/maestro-play.js'), G = require('../public/js/maestro-logic.js'), SCENES = require('../public/js/maestro-scenes.js');
const MOMENTS = require('../public/js/maestro-coach.js'), M = require('../public/js/mystery-data.js');
const { build, FILE } = require('./build-maestro-data.js');

let s = 7;
const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MOVES = G.moves(D.people, D.famous), PAIRS = G.pairs(D.people, D.famous);
const all = Object.keys(D.people), info = id => M.findPlayer(id);

assert.strictEqual(fs.readFileSync(FILE, 'utf8'), build(), 'maestro-data.js is old: run node tools/build-maestro-data.js');

/* the saved scenes: the best pass works, tapping anywhere at any time does not, and a build-up has one short way */
for (const d of [0, 1, 2]){
  assert(SCENES.killer[d].length >= 50 && SCENES.plan[d].length >= 50);
  let lucky = 0, tries = 0;
  SCENES.killer[d].forEach((row, i) => {
    const k = P.scene('killer', d, row, i % 2 === 1);
    assert(P.pass(k, k.best.t, k.best).ok && k.mates.some(x => x.run), 'killer ' + d + ' ' + row);
    for (let j = 0; j < 12; j++){ tries++; if (P.pass(k, 0.3 + r() * (k.T - 0.4), { x: 8 + r() * 52, y: 5 + r() * 22 }).ok) lucky++; }
  });
  assert(lucky / tries < 0.04, 'a blind tap rarely works');
  SCENES.plan[d].forEach((row, i) => {
    const k = P.scene('plan', d, row, i % 2 === 1);
    assert(k.way.length === k.steps + 1 && k.way[0] === 0 && k.way[k.steps] === k.goal, 'plan ' + d + ' ' + row);
    k.way.slice(1).forEach((n, j) => assert.strictEqual(P.cutBy(k, k.way[j], n), -1));
    let reach = new Set([0]);
    for (let j = 1; j < k.steps; j++){ const next = new Set(reach); reach.forEach(a2 => k.nodes.forEach((q, n) => { if (n !== a2 && P.cutBy(k, a2, n) < 0) next.add(n); })); reach = next; }
    assert(!reach.has(k.goal), 'no shorter way');
  });
}
for (let i = 0; i < 120; i++) for (const d of [0, 1, 2]){
  const t = P.makeTrack(r, d), end = t.men.map(x => P.at(x, t.T));
  assert(new Set(t.mine).size === [3, 3, 4][d] && end.every((q, j) => q.x > 5 && q.x < 63 && end.every((o, l) => l <= j || P.gap(q, o) > 2)));
  const v = P.makeVar(r, d), line = P.lineOf(v.foes.map(f => P.at(f, v.kick))), offs = v.mates.map((q, j) => (P.at(q, v.kick).y < line ? j : -1)).filter(j => j >= 0);
  assert(Math.abs(line - v.line) < 1e-6);
  assert.deepStrictEqual(offs, v.right < 0 ? [] : [v.right], 'one offside or none');
  const b = P.makeBlind(r, d), q = P.at(b.mates[b.ask], b.T);
  assert(b.mates.every((o, j) => j === b.ask || P.gap(P.at(o, b.T), q) > b.near), 'the place of another teammate is never right');
  /* IQ puzzles, solved here in another way */
  const s1 = G.makeShirts(r, d), rows = [0, 3].map(x => s1.cells.slice(x, x + 3)), two = s1.cells.slice(6), sum = s1.rules[2] === 'sum';
  rows.forEach(w3 => assert(sum ? w3[0][2] + w3[1][2] === w3[2][2] : w3[2][2] - w3[1][2] === w3[1][2] - w3[0][2]));
  const last = k => (rows[0].every(x => x[k] === rows[0][0][k]) ? two[0][k] : rows[0].map(x => x[k]).find(x => !two.some(y => y[k] === x)));
  const want = [last(0), last(1), sum ? two[0][2] + two[1][2] : 2 * two[1][2] - two[0][2]].join();
  assert.deepStrictEqual(s1.shirts.map((x, j) => (x.join() === want ? j : -1)).filter(j => j >= 0), [s1.right]);
  assert.strictEqual(s1.shirts.length, 8);
  [0, 1, 2].forEach(k => assert(s1.shirts.every(x => s1.shirts.filter(y => y[k] === x[k]).length === 4), 'the answers alone give nothing away'));
  const o = G.makeOrder(r, d), n = o.teams.length, fits = G.orders(n).filter(p => o.clues.every(c => G.SAYS[c.say](p, c.a, c.b, n)));
  assert(fits.length && fits.every(p => p.indexOf(o.ask) === o.right));
  const tb = G.makeTable(r, d), found = new Set(), key = JSON.stringify(tb.table);
  if (i < 12) for (let c = 0; c < 4096; c++){ const g = [c & 3, c >> 2 & 3, c >> 4 & 3, c >> 6 & 3, c >> 8 & 3, c >> 10 & 3]; if (JSON.stringify(G.tableOf(g.slice(0, 2), g.slice(2, 4), g.slice(4))) === key) found.add(g.slice(0, 2).join()); }
  if (i < 12) assert.deepStrictEqual([...found], [tb.scores[tb.right].join()]);
  const li = G.makeLiars(r, d), who = li.men.map((x, j) => j).filter(j => li.says.filter((q2, me) => G.TELLS[q2.say](j, me, q2.x)).length === li.truths);
  assert.deepStrictEqual(who, [li.right]);
  const nx = G.makeNext(r, E.pick(r, MOVES), D.people), path = D.people[nx.who];
  assert(path[path.indexOf(nx.from) + 1] === nx.right && path.indexOf(nx.from) === path.lastIndexOf(nx.from) && new Set(nx.options).size === 4 && !nx.options.includes(nx.from));
  const bo = G.makeBoth(r, E.pick(r, PAIRS), D.people);
  assert.deepStrictEqual(bo.options.filter(id => bo.clubs.every(c => D.people[id].includes(c))), [bo.right]);
  assert.strictEqual(new Set(bo.options).size, 4);
}
/* the finals: eleven different men, nobody on both lists, and never more goals than the score says */
G.ELEVENS.forEach(t => {
  const men = [].concat(...t.lines), bench = t.bench.map(x => x.name);
  assert(men.length === 11 && new Set(men).size === 11 && men.includes(t.right) && bench.length >= 3 && new Set(bench).size === bench.length && !bench.some(x => men.includes(x)), t.id);
  assert(t.bench.filter(x => x.plays === t.plays).length >= 2, 'two others could have played there: ' + t.id);
  men.concat(bench).forEach(x => assert(/^[\u0600-\u06ff .-]+$/.test(G.ARABIC[x]), x));
  const e = G.makeEleven(r, t); assert(new Set(e.options).size === 4 && e.options.filter(x => men.includes(x)).join() === t.right);
});
G.GOALS.forEach(q => {
  const names = q.scored.map(x => x.who), g = G.makeGoal(r, q);
  assert(names.includes(q.right) && !q.others.some(x => names.includes(x)) && q.scored.reduce((n, x) => n + x.at.length, 0) <= q.match.score[q.match.side], q.id);
  assert(q.scored.every(x => x.at.length && x.at.every(t => /^\d+(\+\d+)?$/.test(t))), q.id);
  assert(new Set(g.options).size === 4 && g.options.filter(x => names.includes(x)).length === 1);
  names.concat(q.others).forEach(x => assert(G.ARABIC[x], x));
});
/* no question is in a list twice, and there are enough of them */
Object.entries({ eleven: [G.ELEVENS, 600], goal: [G.GOALS, 200], law: [G.LAWS, 70], coach: [MOMENTS, 60], next: [MOVES, 1000], both: [PAIRS, 2000] }).forEach(([kind, [items, least]]) => {
  assert(items.length >= least && new Set(items.map(x => x.id)).size === items.length && [0, 1, 2].every(d => items.some(x => x.d === d)), kind);
  /* nobody sees a question again before all the others: played right through once, and then the oldest comes back first */
  const few = items.slice(0, 250), seen = [];
  few.forEach((x, i) => { const q = G.fresh(r, few, seen, i % 3); assert(!seen.includes(q.id), kind + ' repeats'); seen.push(q.id); });
  assert.strictEqual(G.fresh(r, few, seen, 1).id, seen[0]);
});
[G.LAWS.map(x => x.en.s), G.LAWS.map(x => x.ar.s), MOMENTS.map(x => x.en.s + x.en.q), MOMENTS.map(x => x.ar.s + x.ar.q)].forEach(l => assert.strictEqual(new Set(l).size, l.length, 'the same words twice'));
assert.strictEqual(new Set(G.LAWS.map(x => x.id)).size, G.LAWS.length);
G.LAWS.forEach(x => ['en', 'ar'].forEach(l => assert(x[l].s && x[l].f && new Set(x[l].o).size === 3, x.id)));
for (let i = 0; i < 300; i++) for (const d of [0, 1, 2]){
  const pool = d < 2 ? D.famous : all, o = E.makeOdd(r, d, D.people, pool, new Set());
  const clubs = new Set([].concat(...o.options.map(id => D.people[id])));
  const answers = new Set([...clubs].filter(c => o.options.filter(id => D.people[id].includes(c)).length === 3).map(c => o.options.find(id => !D.people[id].includes(c))));
  assert.deepStrictEqual([...answers], [o.right], 'one odd one out');
  const n = E.makeName(r, d, D.people, pool, info, E.pick(r, pool));
  assert(new Set(n.options).size === 4 && n.options.filter(id => n.clubs.every(c => D.people[id].includes(c))).length === 1, 'one footballer fits every club');
}
assert(all.every(id => info(id)), 'every footballer has a name');

/* words: both languages everywhere */
assert.strictEqual(new Set(MOMENTS.map(x => x.id)).size, MOMENTS.length);
MOMENTS.forEach(x => ['en', 'ar'].forEach(l => assert(['m', 's', 'q', 'f'].every(k => x[l][k]) && new Set(x[l].o).size === 3, x.id + ' ' + l)));
Object.entries(X.UI).concat(Object.entries(X.SCOUT)).forEach(([k, v]) => {
  assert(v.length === 2 && v[0] && v[1], k);
});
const screen = fs.readFileSync(require.resolve('../public/js/maestro.js'), 'utf8');
[...screen.matchAll(/\bT\('(\w+)'/g)].forEach(x => { if (!/^([ahk]|[cs]_|why_|place|aLiars|duel_)$/.test(x[1])) assert(X.UI[x[1]], 'no words for ' + x[1]); });

/* the killer pass is for people: a normal reaction and a rough tap in front of the runner, or on him, often work, and blind tapping doesn't */
for (const d of [0, 1, 2]){
  const won = { person: 0, runner: 0, random: 0 }, N = 800;
  for (let i = 0; i < N; i++){
    const s = P.scene('killer', d, SCENES.killer[d][i % SCENES.killer[d].length], i % 2 === 1), runs = s.mates.filter(x => x.run), c = P.clock(s), a = P.person(r, s, c, runs[Math.floor(r() * runs.length)]), him = runs[Math.floor(r() * runs.length)], t = c.play(c.wall(him.p[1][0]) + 0.8);
    won.person += P.helped(s, a.t, a.aim).ok; won.runner += P.helped(s, t, P.at(him, t)).ok; won.random += P.helped(s, 0.3 + r() * (s.T - 0.5), { x: r() * 68, y: 3 + r() * 32 }).ok;
  }
  const share = k => won[k] / N;
  assert(share('person') > [0.6, 0.4, 0.24][d] && share('person') < [0.85, 0.65, 0.5][d] && share('runner') > [0.6, 0.35, 0.25][d] && share('random') < 0.07, 'killer pass ' + d + ' ' + JSON.stringify(won));
}

/* shortcuts that need no thinking must not work: one try in four is luck */
for (const d of [0, 1, 2]){
  let last = 0, seen = 0, mid = 0; const N = 1500;
  for (let i = 0; i < N; i++){
    const v = P.makeVar(r, d), y = v.mates.map(q => P.at(q, v.T).y); if (y.indexOf(Math.min(...y)) === v.right) last++;
    const b = P.makeBlind(r, d), q = b.mates[b.ask]; if (P.gap(P.at(q, b.look), P.at(q, b.T)) <= b.near) seen++;
    const t = G.makeTable(r, d), far = t.scores.map(x => t.scores.reduce((n, z) => n + Math.abs(x[0] - z[0]) + Math.abs(x[1] - z[1]), 0)), best = far.map((x, j) => (x === Math.min(...far) ? j : -1)).filter(j => j >= 0);
    if (best[Math.floor(r() * best.length)] === t.right) mid++;
  }
  assert(last / N < 0.35 && seen === 0 && mid / N < 0.33, [d, last / N, seen, mid / N].join());
}

/* whole matches, played by invented players. level: how able he really is, in steps from the average */
const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
function play(level, past, p){
  const mates = E.newMates(r), m = E.newMatch(r, mates, past);
  assert(m.plan.length === 13 && Object.keys(m.shouts).length === 3);
  assert.deepStrictEqual(mates.map(x => x.kind).sort(), ['guess', 'smart', 'wrong']);
  let guard = 0;
  while (!m.over){
    assert(guard++ < 15);
    if (E.part(m) === 'last' && m.us > m.them){ E.keep(m); continue; }
    const kind = m.plan[m.at] === 'last' || m.pens ? 'killer' : m.plan[m.at], c = { kind, d: E.difficulty(m, kind), options: [0, 1, 2, 3], right: 1 };
    const before = [m.us, m.them], ok = r() < (p === undefined ? IQ.chance([kind, c.d, 0, 4, 0], level) : p);
    const out = E.answer(m, c, ok, null, mates);
    assert.strictEqual(m.us + m.them - before[0] - before[1], out.goal ? 1 : 0);
  }
  assert(m.us !== m.them);
  E.scout(m).forEach(n => assert(X.SCOUT[n.key], n.key));
  return { m, r: E.result(m, past) };
}
const mean = l => l.reduce((a, x) => a + x, 0) / l.length, spread = l => { const k = mean(l); return Math.sqrt(mean(l.map(x => (x - k) * (x - k)))); };
const alike = (a, b) => { const x = mean(a), y = mean(b); return mean(a.map((v, i) => (v - x) * (b[i] - y))) / spread(a) / spread(b); };
const N = 1500, real = Array.from({ length: N }, normal), truth = real.map(t => 100 + 15 * t), pasts = real.map(() => []), lines = [];
let won = 0;
for (let match = 1; match <= 6; match++){
  const got = real.map((t, i) => { const g = play(t, pasts[i]); pasts[i].push(g.m.answers); if (match === 1 && g.r.won) won++; return g.r; });
  const iqs = got.map(x => x.iq), miss = Math.sqrt(mean(iqs.map((x, i) => (x - truth[i]) ** 2))), inside = mean(got.map((x, i) => +(truth[i] >= x.low - 0.5 && truth[i] <= x.high + 0.5)));
  assert(Math.abs(mean(iqs) - 100) < 1.5, 'the average player gets 100');
  assert(inside > 0.76 && inside < 0.88, 'four out of five inside the range: ' + inside);
  if (match === 1) assert(miss < 10 && alike(iqs, truth) > 0.75);
  if (match === 6) assert(miss < 6 && alike(iqs, truth) > 0.92, miss + ' ' + alike(iqs, truth));
  lines.push(`match ${match}: off by ${miss.toFixed(1)}, agreement ${alike(iqs, truth).toFixed(2)}, in range ${Math.round(inside * 100)}%, width ${mean(got.map(x => x.high - x.low)).toFixed(0)}`);
}
assert(won / N > 0.45 && won / N < 0.75, 'the average player wins about as often as he loses: ' + won / N);
const fixed = (p, n) => { const past = []; let g; for (let i = 0; i < n; i++){ g = play(0, past, p); past.push(g.m.answers); } return g.r.iq; }, many = (p, n) => Math.round(mean(Array.from({ length: 200 }, () => fixed(p, n))));
const first = [0, 0.25, 0.5, 0.75, 1].map(p => many(p, 1)), sixth = [0, 0.25, 0.5, 0.75, 1].map(p => many(p, 6));
assert(first.every((x, i) => !i || x > first[i - 1]) && sixth[0] < first[0] && sixth[4] > 130);
/* the road: invented players go all the way, and Nero is a fair rival */
const W = require('../public/js/maestro-road.js'), table = W.ROUNDS.map(() => [0, 0, 0, 0]), trips = [];
assert(X.ROUNDS.length === W.ROUNDS.length && X.ROUNDS.every(q => [q.name, q.text, q.trick, q.trickText].concat(q.teams).every(x => x.length === 2 && x[0] && x[1])));
for (let i = 0; i < 300; i++){
  const level = normal(), past = []; let road = { round: 0, matches: 0 }, champion = 0;
  while (!champion && road.matches < 60){
    const rules = W.rules(road), mates = E.newMates(r), m2 = E.newMatch(r, mates, past, rules), foe = IQ.ability([].concat(...past.slice(-6))).at + rules.nero; let you = 0, nero = 0;
    assert(m2.plan.length === 13 && m2.them === (rules.behind || 0) && m2.us === (rules.ahead || 0));
    while (!m2.over){
      if (E.part(m2) === 'last' && m2.us > m2.them){ E.keep(m2); continue; }
      const kind = m2.plan[m2.at] === 'last' || m2.pens ? 'killer' : m2.plan[m2.at], c2 = { kind, d: E.difficulty(m2, kind), options: [0, 1, 2, 3], right: 1 }, duel = m2.at < W.DUEL, item = [kind, c2.d, 0, 4, 0];
      const ok = r() < IQ.chance(item.slice(0, 4).concat(rules.time && kind !== 'killer' ? 0.5 : 0), level); if (duel){ you += ok; nero += r() < IQ.chance(item, foe); }
      E.answer(m2, c2, ok, null, mates);
    }
    const row = table[road.round]; row[0]++; if (m2.us > m2.them) row[1]++; if (you > nero) row[2]++; if (you < nero) row[3]++;
    past.push(m2.answers); const next = W.walk(road, m2.us > m2.them); champion = next.champion; road = next.road;
  }
  trips.push(champion || 60);
}
const share100 = (row, i) => Math.round(100 * row[i] / row[0]);
if (process.env.SHOW) console.log(table.map((x, i) => [1, 2, 3].map(k => share100(x, k)).join('/')).join(', '), trips.slice().sort((a, b) => a - b).filter((x, i) => i % 30 === 0).join());
table.forEach((row, i) => assert(share100(row, 1) > 28 && share100(row, 1) < 75 && share100(row, 2) > 20 && share100(row, 3) > 20, 'round ' + (i + 1) + ': ' + row));
trips.sort((a, b) => a - b); assert(trips[0] >= 5 && trips[270] < 25, 'nobody gets stuck');
/* two right in a row is a goal, and the count starts again */
const m = E.newMatch(r, E.newMates(r)), c = { kind: 'killer', d: 0 };
assert.deepStrictEqual([1, 1, 1, 0, 0].map(ok => E.answer(m, c, !!ok, null, []).goal), [null, 'us', null, null, 'them']);
console.log('El Maestro: all good.\n' + lines.join('\n') + `\nIQ with 0, 25, 50, 75, 100% right: first match ${first.join(', ')}; after six ${sixth.join(', ')}. Matches won: ${Math.round(100 * won / N)}%\nThe road, won / Nero beaten / Nero better: ${table.map(x => [1, 2, 3].map(i => share100(x, i)).join('/')).join(', ')}. Matches to the cup: usually ${trips[150]}, fastest tenth ${trips[30]}, slowest tenth ${trips[270]}`);
