'use strict';
/* Tests for El Maestro: every challenge has one right answer, the goals follow the rules and the IQ is fair. */
const assert = require('assert'), fs = require('fs');
const E = require('../public/js/maestro-engine.js'), D = require('../public/js/maestro-data.js'), X = require('../public/js/maestro-text.js');
const P = require('../public/js/maestro-play.js'), G = require('../public/js/maestro-logic.js'), SCENES = require('../public/js/maestro-scenes.js');
const MOMENTS = require('../public/js/maestro-coach.js'), M = require('../public/js/mystery-data.js');
const { build, FILE } = require('./build-maestro-data.js');

let s = 7;
const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const all = Object.keys(D.people), info = id => M.findPlayer(id);

assert.strictEqual(fs.readFileSync(FILE, 'utf8'), build(), 'maestro-data.js is old: run node tools/build-maestro-data.js');

/* the saved scenes: the best pass works, tapping anywhere at any time does not, and a build-up has one short way */
for (const d of [0, 1, 2]){
  assert(SCENES.killer[d].length >= 50 && SCENES.plan[d].length >= 50);
  let lucky = 0, tries = 0;
  SCENES.killer[d].forEach((row, i) => {
    const k = P.scene('killer', d, row, i % 2 === 1);
    assert(P.pass(k, k.best.t, k.best).ok, 'killer ' + d + ' ' + row);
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
  assert.strictEqual(s1.shirts.length, 6);
  const o = G.makeOrder(r, d), n = o.teams.length, fits = G.orders(n).filter(p => o.clues.every(c => G.SAYS[c.say](p, c.a, c.b, n)));
  assert(fits.length && fits.every(p => p.indexOf(o.ask) === o.right));
  const tb = G.makeTable(r, d), found = new Set(), key = JSON.stringify(tb.table);
  if (i < 12) for (let c = 0; c < 4096; c++){ const g = [c & 3, c >> 2 & 3, c >> 4 & 3, c >> 6 & 3, c >> 8 & 3, c >> 10 & 3]; if (JSON.stringify(G.tableOf(g.slice(0, 2), g.slice(2, 4), g.slice(4))) === key) found.add(g.slice(0, 2).join()); }
  if (i < 12) assert.deepStrictEqual([...found], [tb.scores[tb.right].join()]);
  const li = G.makeLiars(r, d), who = li.men.map((x, j) => j).filter(j => li.says.filter((q2, me) => G.TELLS[q2.say](j, me, q2.x)).length === li.truths);
  assert.deepStrictEqual(who, [li.right]);
  const bo = G.makeBoth(r, d, D.people, d < 2 ? D.famous : all, new Set());
  assert.deepStrictEqual(bo.options.filter(id => bo.clubs.every(c => D.people[id].includes(c))), [bo.right]);
  assert.strictEqual(new Set(bo.options).size, 4);
}
G.ELEVENS.forEach(t => {
  const men = [].concat(...t.lines);
  assert(men.length === 11 && new Set(men).size === 11 && t.can.length >= 4 && t.bench.length >= 3 && !t.bench.some(x => men.includes(x)) && t.can.every(x => men.includes(x)), t.id);
  men.concat(t.bench).forEach(x => assert(G.ARABIC[x], x));
});
assert.strictEqual(new Set(G.LAWS.map(x => x.id)).size, G.LAWS.length);
G.LAWS.forEach(x => ['en', 'ar'].forEach(l => assert(x[l].s && x[l].f && new Set(x[l].o).size === 3, x.id)));
for (let i = 0; i < 300; i++) for (const d of [0, 1, 2]){
  const pool = d < 2 ? D.famous : all, o = E.makeOdd(r, d, D.people, pool, new Set());
  const clubs = new Set([].concat(...o.options.map(id => D.people[id])));
  const answers = new Set([...clubs].filter(c => o.options.filter(id => D.people[id].includes(c)).length === 3).map(c => o.options.find(id => !D.people[id].includes(c))));
  assert.deepStrictEqual([...answers], [o.right], 'one odd one out');
  const n = E.makeName(r, d, D.people, pool, info, new Set());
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
[...screen.matchAll(/\bT\('(\w+)'/g)].forEach(x => { if (!/^([ahk]|[cs]_|why_|place|aLiars)$/.test(x[1])) assert(X.UI[x[1]], 'no words for ' + x[1]); });

/* whole matches */
function play(skill){
  const mates = E.newMates(r), m = E.newMatch(r, mates);
  assert(m.plan.length === 13 && Object.keys(m.shouts).length === 3);
  assert.deepStrictEqual(mates.map(x => x.kind).sort(), ['guess', 'smart', 'wrong']);
  let guard = 0;
  while (!m.over){
    assert(guard++ < 15);
    if (E.part(m) === 'last' && m.us > m.them){ E.keep(m); continue; }
    const c = { kind: m.plan[m.at] === 'last' || m.pens ? 'killer' : m.plan[m.at], d: E.difficulty(m), options: [0, 1, 2], right: 1 };
    const before = [m.us, m.them], said = E.shout(r, m, c, mates), ok = r() < skill;
    const out = E.answer(m, c, ok, 0.5, said && Object.assign(said, { followed: false }), mates);
    assert.strictEqual(m.us + m.them - before[0] - before[1], out.goal ? 1 : 0);
  }
  assert(m.us !== m.them);
  E.scout(m).forEach(n => assert(X.SCOUT[n.key], n.key));
  return Object.assign(E.result(m), { goals: m.us + m.them });
}
const many = skill => { const list = Array.from({ length: 3000 }, () => play(skill)), mean = f => list.reduce((a, x) => a + f(x), 0) / list.length; return { win: mean(x => +x.won), iq: mean(x => x.iq), goals: mean(x => x.goals) }; };
const guess = many(0.33), half = many(0.5), good = many(0.75), best = many(1);
assert(half.win > 0.4 && half.win < 0.6, 'half right wins about half the matches');
assert(guess.iq < 85 && half.iq > 84 && half.iq < 105 && good.iq > 108 && good.iq < 130 && best.iq > 140, JSON.stringify({ guess, half, good, best }));
/* two right in a row is a goal, and the count starts again */
const m = E.newMatch(r, E.newMates(r)), c = { kind: 'killer', d: 0 };
assert.deepStrictEqual([1, 1, 1, 0, 0].map(ok => E.answer(m, c, !!ok, 1, null, []).goal), [null, 'us', null, null, 'them']);
console.log('El Maestro: all good.', 'IQ when guessing, half right, three in four, all right:', [guess, half, good, best].map(x => Math.round(x.iq)).join(', '));
