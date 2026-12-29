'use strict';
/* The weekly leaderboard. Run: node tools/test-weekly.js */
const Weekly = require('../lib/weekly.js');
let pass = 0, fail = 0;
const same = (a, b, msg) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.log(`  ✗ ${msg}: ${JSON.stringify(a)}`); } };
const DAY = 86400000, TUE = Date.UTC(2026, 11, 29, 17), A = 'a'.repeat(32), B = 'b'.repeat(32), C = 'c'.repeat(32);
let time = TUE;
const make = more => Weekly.create(Object.assign({ key: 'k', now: () => time, byHand: {}, hidden: [] }, more));
const list = (w, d) => w.view(d).rows.map(r => [r.place, r.name, r.wins, r.cups]);

same([TUE, Date.UTC(2026, 11, 28), Date.UTC(2026, 11, 28) - 1, Date.UTC(2027, 0, 3, 23, 59)].map(Weekly.weekOf), ['2026-12-28', '2026-12-28', '2026-12-21', '2026-12-28'], 'a week runs from Monday to Sunday');

const w = make();
same(list(w), [], 'empty at first');
w.add(A, 'Ana', 1, { wins: 1 }); w.add(B, 'Ben', 2, { wins: 1 }); w.add(B, 'Ben', 2, { wins: 1 }); w.add(C, 'Cam', 3, { wins: 1 });
same(list(w), [[1, 'Ben', 2, 0], [2, 'Ana', 1, 0], [2, 'Cam', 1, 0]], 'most wins first, equal wins share a place');
w.add(C, 'Cami', 3, { cups: 1 });
same(list(w), [[1, 'Ben', 2, 0], [2, 'Cami', 1, 1], [3, 'Ana', 1, 0]], 'a tournament breaks a tie, and the newest name shows');
same(w.view(A).rows.map(r => r.me), [false, false, true], 'a phone sees its own line marked');
const old = w.view().copy;
same([old, Buffer.from(old.split('.')[0], 'base64url').toString()].some(x => x.includes(A)), false, 'the copy does not contain a phone\'s id');

const again = make();                                    // the server restarted
again.add(B, 'Benny', 2, { wins: 1 });
same(again.restore(old), true, 'a signed copy is taken back after a restart');
same(list(again), [[1, 'Benny', 2, 0], [2, 'Cami', 1, 1], [3, 'Ana', 1, 0]], 'the bigger number counts');
again.restore(old);
same(list(again)[0], [1, 'Benny', 2, 0], 'the same copy twice changes nothing');
const [body, sign] = old.split('.'), forged = Buffer.from(Buffer.from(body, 'base64url').toString().replace('"Ana",1,1', '"Ana",1,99')).toString('base64url') + '.' + sign;
const clean = make();
same([forged, body, '', '.', 'x.y', null, 5, 'z'.repeat(99999), old + 'x'].map(x => clean.restore(x)), Array(9).fill(false), 'a changed copy is refused');
same(make({ key: 'other' }).restore(old), false, 'a copy signed with another key is refused');
same(list(clean), [], 'refused copies add nothing');

time = TUE + 6 * DAY;
same([list(w), w.restore(old)], [[], false], 'a new week starts empty and refuses last week\'s copy');
time = TUE;

const hand = make({ byHand: { '2026-12-28': [{ name: 'ana', wins: 3 }, { name: 'Zed', wins: 1 }], '2026-12-21': [{ name: 'Old', wins: 9 }] }, hidden: ['Rude'] });
hand.add(A, 'Ana', 1, { wins: 1 }); hand.add(B, 'RUDE', 2, { wins: 9 });
same(list(hand), [[1, 'Ana', 4, 0], [2, 'Zed', 1, 0]], 'wins added by hand join the player\'s own, and hidden names stay out');
same(make().restore(hand.view().copy), true, 'the copy is still good');

const big = make();
for (let i = 0; i < 260; i++) big.add(String(i).padStart(32, '0'), 'محمد الطويل ' + (i % 100), 1, { wins: 1 + (i % 7) });
const v = big.view('3'.padStart(32, '0'));
same([v.copy.length < Weekly.MAX_COPY, make().restore(v.copy), v.rows.length <= 51], [true, true, true], 'a full board still fits in a copy');
console.log(`Weekly leaderboard: ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
