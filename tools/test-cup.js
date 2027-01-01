'use strict';
/* Tournament points and finishing places. Run: node tools/test-cup.js */
const Cup = require('../lib/cup.js');
const CARDS = require('../public/js/cards-data.js');
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } };
const same = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)}`);

same([1, 2, 3, 4, 7, 8].map(p => Cup.pointsFor(p, 8)), [5, 3, 2, 1, 1, 0], 'points per place, none for the last');
same([Cup.pointsFor(2, 2), Cup.pointsFor(3, 3), Cup.pointsFor(1, 1)], [0, 0, 5], 'last place gets nothing in small matches too, and a full draw gives everyone 5');
same(Cup.places(['a', 'b', 'c', 'd'], id => ({ a: 1, b: 7, c: 7, d: 0 })[id]), { a: 3, b: 1, c: 1, d: 4 }, 'equal scores share a place');
same(CARDS.places([{ id: 'a', cards: 4 }, { id: 'b', cards: 0 }, { id: 'c', cards: 1, out: true }, { id: 'd', cards: 2 }], 'b'), { a: 3, b: 1, c: 4, d: 2 }, 'El Último: fewest cards first, people who left last');
same(CARDS.places([{ id: 'a', cards: 4 }, { id: 'b', cards: 2, out: true }], 'a'), { a: 1, b: 2 }, 'El Último: the last one left wins with cards in hand');

const cup = Cup.create(3), row = (key, place) => ({ key, place, name: key });
Cup.record(cup, [row('a', 1), row('b', 2), row('c', 3)]);
Cup.record(cup, [row('b', 1), row('a', 2)]);
same(Cup.table(cup).map(r => [r.key, r.points, r.last]), [['b', 8, 5], ['a', 5, 0], ['c', 0, 0]], 'points add up, last place and a missed match score nothing');
same(Cup.champions(cup), [], 'no champion before the end');
Cup.record(cup, [row('c', 1), row('a', 2), row('b', 2)]);
same(Cup.table(cup).map(r => r.points), [8, 5, 5], 'sharing last place scores nothing');
same(Cup.champions(cup), ['b'], 'one champion');
Cup.record(cup, [row('c', 1)]);
ok(cup.played === 3, 'nothing counts after the last match');
const tie = Cup.create(3);
[[['a', 1], ['b', 2]], [['b', 3], ['a', 4]], [['b', 4], ['a', 4]]].forEach(m => Cup.record(tie, m.map(x => row(...x))));
same(Cup.table(tie).map(r => [r.key, r.points]), [['a', 5], ['b', 2]], 'most points first');
const level = Cup.create(3);
[[['a', 1], ['b', 2]], [['b', 1], ['a', 2]], [['a', 1], ['b', 1]]].forEach(m => Cup.record(level, m.map(x => row(...x))));
same(Cup.champions(level), ['a', 'b'], 'level on points and wins: both are champions');
const seated = Cup.create(3);
Cup.join(seated, ['a', 'b', 'c'].map(key => ({ key, name: key })));
same(Cup.table(seated).map(r => r.points), [0, 0, 0], 'everyone is in the table before the first match ends');
Cup.record(seated, [row('a', 1), row('b', 2)], 3);
Cup.join(seated, [{ key: 'a', name: 'a' }, { key: 'd', name: 'd' }]);
same(Cup.table(seated).map(r => [r.key, r.points]), [['a', 5], ['b', 3], ['c', 0], ['d', 0]], 'when the last one left early, the others keep their points');
console.log(`Tournament: ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
