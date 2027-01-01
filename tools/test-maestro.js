'use strict';
/* Tests for El Maestro: every challenge has one right answer, the goals follow the rules and the IQ is fair. */
const assert = require('assert'), fs = require('fs');
const E = require('../public/js/maestro-engine.js'), D = require('../public/js/maestro-data.js'), X = require('../public/js/maestro-text.js');
const MOMENTS = require('../public/js/maestro-coach.js'), M = require('../public/js/mystery-data.js'), { QUESTIONS } = require('../public/js/questions-more.js');
const { build, FILE } = require('./build-maestro-data.js');

let s = 7;
const r = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const all = Object.keys(D.people), info = id => M.findPlayer(id);
const inside = p => p.x >= 4 && p.x <= 96 && p.y >= 4 && p.y <= 116;

assert.strictEqual(fs.readFileSync(FILE, 'utf8'), build(), 'maestro-data.js is old: run node tools/build-maestro-data.js');

for (let i = 0; i < 400; i++) for (const d of [0, 1, 2]){
  const p = E.makePass(r, d);
  p.mates.forEach((m, k) => assert.strictEqual(E.cutter(p, k) < 0, k === p.right, 'only one pass gets through'));
  assert(p.foes.slice(0, -1).some(f => f.y < Math.min(...p.mates.map(m => m.y))), 'nobody is offside');
  const o = E.makeOffside(r, d), second = o.foes.map(f => f.y).sort((a, b) => a - b)[1];
  assert.strictEqual(second, o.line);
  assert.strictEqual(o.runner.y < second, o.right === 'off');
  assert(Math.abs(o.runner.y - second) >= 3.9 && o.passer.y > o.runner.y);
  const t = E.makeMemory(r, d);
  assert(E.isRight(t, t.team[t.missing]) && !E.isRight(t, null));
  assert(t.team.every((q, k) => k === t.missing || !E.isRight(t, q)), 'tapping on another player is never right');
  [p.me].concat(p.mates, p.foes, o.foes, [o.runner, o.passer], t.team).forEach(q => assert(inside(q), JSON.stringify(q)));
}
QUESTIONS.forEach(q => [0, 1, 2].forEach(d => {
  const c = E.makeQuick(r, d, q);
  assert(new Set(c.options).size === 3 && c.options.includes(q.a) && c.options.every(x => x >= 0 && Number.isInteger(x)), q.id + ' ' + c.options);
}));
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
[...screen.matchAll(/\bT\('(\w+)'/g)].forEach(x => { if (!/^[ahk]$/.test(x[1])) assert(X.UI[x[1]], 'no words for ' + x[1]); });

/* whole matches */
function play(skill){
  const mates = E.newMates(r), m = E.newMatch(r, mates);
  assert(m.plan.length === 12 && Object.keys(m.shouts).length === 3);
  assert.deepStrictEqual(mates.map(x => x.kind).sort(), ['guess', 'smart', 'wrong']);
  let guard = 0;
  while (!m.over){
    assert(guard++ < 14);
    if (E.part(m) === 'last' && m.us > m.them){ E.keep(m); continue; }
    const c = { kind: m.plan[m.at] === 'last' || m.pens ? 'pass' : m.plan[m.at], d: E.difficulty(m), options: [0, 1, 2], right: 1 };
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
const m = E.newMatch(r, E.newMates(r)), c = { kind: 'pass', d: 0 };
assert.deepStrictEqual([1, 1, 1, 0, 0].map(ok => E.answer(m, c, !!ok, 1, null, []).goal), [null, 'us', null, null, 'them']);
console.log('El Maestro: all good.', 'IQ when guessing, half right, three in four, all right:', [guess, half, good, best].map(x => Math.round(x.iq)).join(', '));
