'use strict';
/* Tournament points and finishing places. Run: node tools/test-cup.js */
const Cup = require('../lib/cup.js');
const CARDS = require('../public/js/cards-data.js');
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } };
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)}`);

same([1, 2, 3, 4, 8].map(Cup.pointsFor), [5, 3, 2, 1, 1], 'points per place');
same(Cup.places(['a', 'b', 'c', 'd'], id => ({ a: 1, b: 7, c: 7, d: 0 })[id]), { a: 3, b: 1, c: 1, d: 4 }, 'equal scores share a place');
same(CARDS.places([{ id: 'a', cards: 4 }, { id: 'b', cards: 0 }, { id: 'c', cards: 1, out: true }, { id: 'd', cards: 2 }], 'b'), { a: 3, b: 1, c: 4, d: 2 }, 'Link-Up: fewest cards first, people who left last');
same(CARDS.places([{ id: 'a', cards: 4 }, { id: 'b', cards: 2, out: true }], 'a'), { a: 1, b: 2 }, 'Link-Up: the last one left wins with cards in hand');

const cup = Cup.create(3), row = (key, place) => ({ key, place, name: key });
Cup.record(cup, [row('a', 1), row('b', 2), row('c', 3)]);
Cup.record(cup, [row('b', 1), row('a', 2)]);
same(Cup.table(cup).map(r => [r.key, r.points, r.last]), [['a', 8, 3], ['b', 8, 5], ['c', 2, 0]], 'points add up, missing a match scores nothing');
same(Cup.champions(cup), [], 'no champion before the end');
Cup.record(cup, [row('c', 1), row('a', 2), row('b', 2)]);
same(Cup.champions(cup), ['a', 'b'], 'level on points and wins: both are champions');
Cup.record(cup, [row('c', 1)]);
ok(cup.played === 3, 'nothing counts after the last match');
const tie = Cup.create(3);
[[['a', 1], ['b', 2]], [['b', 3], ['a', 4]], [['b', 4], ['a', 4]]].forEach(m => Cup.record(tie, m.map(x => row(...x))));
same(Cup.table(tie).map(r => r.points), [7, 6], 'most points first');
console.log(`Tournament: ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
