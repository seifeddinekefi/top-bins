'use strict';
/* El Maestro: does the game find out how hard its challenges really are? Invented players answer challenges whose real difficulty
   only this test knows. Run: node tools/test-maestro-learn.js */
const assert = require('assert'), E = require('../public/js/maestro-engine.js'), IQ = require('../public/js/maestro-iq.js'), Learn = require('../lib/maestro-learn.js');
let seed = 20270101;
const r = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const mean = l => l.reduce((a, x) => a + x, 0) / l.length, off = l => Math.sqrt(mean(l.map(x => x * x)));

/* real: how much harder each kind really is than our estimate */
function play(level, past, real){
  const mates = E.newMates(r), m = E.newMatch(r, mates, past), learned = IQ.shift();
  while (!m.over){
    if (E.part(m) === 'last' && m.us > m.them){ E.keep(m); continue; }
    const kind = m.plan[m.at] === 'last' || m.pens ? 'killer' : m.plan[m.at], c = { kind, d: E.difficulty(m, kind), options: [0, 1, 2, 3], right: 1 };
    E.answer(m, c, r() < IQ.chance([kind, c.d, 0, 4, (real[kind] - (learned[kind] || 0)) / 0.3], level), null, mates);
  }
  return m.answers;
}
/* How far the IQ after one match is from the truth, and how far off everybody is together. */
function exam(real){
  const miss = Array.from({ length: 700 }, () => { const t = normal(); return 15 * (IQ.ability(play(t, [], real)).at - t); });
  return [off(miss), mean(miss)];
}
const lines = [];
for (const [name, common, each] of [['our estimates are right', 0, 0], ['everything is harder than we think', 0.5, 0.3], ['everything is easier than we think', -0.4, 0.3]]){
  const real = Object.fromEntries(IQ.KINDS.map(k => [k, common + each * normal()]));
  const server = Learn.create({ key: 'k', perMinute: 1e9 }), before = exam(real), wrong = () => off(IQ.KINDS.map(k => real[k] - IQ.shift()[k])), steps = [wrong()];
  let n = 0;
  for (const until of [100, 400, 1500]){
    while (n < until){ const t = normal(), past = []; for (let i = 1 + Math.floor(r() * 4); i > 0 && n < until; i--, n++){ const a = play(t, past, real); assert(server.add(a, past)); past.push(a); } }
    steps.push(wrong());
  }
  const after = exam(real);
  lines.push(`${name}: difficulty off by ${steps.map(x => x.toFixed(2)).join(' -> ')} after 0, 100, 400, 1500 matches. IQ shifted by ${before[1].toFixed(1)} -> ${after[1].toFixed(1)}, off by ${before[0].toFixed(1)} -> ${after[0].toFixed(1)}`);
  if (process.env.SHOW) console.log(lines[lines.length - 1]);
  assert(steps[3] < 0.22, name + ' ' + steps);
  if (common) assert(steps[1] < steps[0] && steps[3] < steps[0] / 2 && Math.abs(after[1]) < 2.5 && Math.abs(after[1]) < Math.abs(before[1]) / 2, name);
}

/* copies on phones bring the totals back, and nobody can write their own */
const make = more => Learn.create(Object.assign({ key: 'k', perMinute: 1e9 }, more)), none = Object.fromEntries(IQ.KINDS.map(k => [k, 0]));
const a = make(), feed = (s, n) => { for (let i = 0; i < n; i++) assert(s.add(play(1, [], none), [])); };
feed(a, 30); const early = a.view().copy; feed(a, 30); const late = a.view();
assert(late.matches === 60 && late.copy.length < Learn.MAX_COPY / 2);
assert(!a.restore(early) && a.view().matches === 60, 'its own copies change nothing');
const b = make(); feed(b, 2);
assert(b.restore(early) && b.view().matches === 32 && b.restore(late.copy) && b.view().matches === 62 && !b.restore(early) && !b.restore(late.copy), 'the fullest copy wins, and is counted once');
const c = make(); c.restore(late.copy);
IQ.KINDS.forEach(k => assert(Math.abs(c.view().shift[k] - late.shift[k]) < 0.01, 'the same difficulties after a restart'));
const d = make({ key: 'other' }), [body, mark] = late.copy.split('.');
assert(!d.restore(late.copy), 'another key');
const forged = Buffer.from(Buffer.from(body, 'base64url').toString().replace('"n":60', '"n":99')).toString('base64url') + '.' + mark;
[forged, body, '', '.', 'x.y', null, 5, {}, 'z'.repeat(99999), late.copy + 'x'].forEach(x => assert(!make().restore(x), 'refused: ' + String(x).slice(0, 20)));
const good = ['killer', 1, 1, 0, 0];
[[], null, 'x', {}, [1], [['nobody', 1, 1, 4, 0]], [['__proto__', 1, 1, 4, 0]], [['killer', 3, 1, 4, 0]], [['killer', 1, 2, 4, 0]], [['killer', 1, NaN, 4, 0]], [['killer', 1, 1, 4, 99]], [['killer', 1, 1, 4]], Array(17).fill(good)]
  .forEach(x => assert(!d.add(x, []), 'refused: ' + JSON.stringify(x)));
assert(!d.add([good], [[['killer', 9, 1, 0, 0]]]) && !d.add([good], Array(6).fill([good])) && !d.add([good]) && d.view().matches === 0);
let time = 0; const e = Learn.create({ now: () => time }); let taken = 0; for (let i = 0; i < 99; i++) taken += e.add([good], []);
time = 60000; assert(taken === 40 && e.add([good], []), 'a flood is cut off');
console.log('El Maestro learns: all good.\n' + lines.join('\n'));

/* a copy from before a kind was added still counts: the old kinds keep what they learned, the new one starts at nothing */
{
  const crypto = require('crypto'), key = 'k', n = IQ.KINDS.length - 1;
  const body = Buffer.from(JSON.stringify({ v: 2, boot: 'old', n: 50, info: Array.from({ length: n }, (x, i) => Array.from({ length: i + 1 }, (y, j) => (i === j ? 20 : 0))), pull: Array.from({ length: n }, (x, i) => (i ? 0 : 10)) })).toString('base64url');
  const keeper = Learn.create({ key });
  assert(keeper.restore(body + '.' + crypto.createHmac('sha256', key).update('maestro:' + body).digest('base64url')));
  const v = keeper.view();
  assert(v.matches === 50 && v.shift[IQ.KINDS[0]] > 0.3 && v.shift[IQ.KINDS[n]] === 0);
  const again = Learn.create({ key }); assert(again.restore(v.copy) && again.view().matches === 50, 'and it can be saved again');
}
