'use strict';
/* Link-Up: card connections, rules engine and full simulated matches. Run: node tools/test-cards.js */
const D = require('../public/js/cards-data.js');
const G = require('../lib/cards-game.js');
let pass = 0, fail = 0;
function ok(cond, msg){ if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } }
const how = (a, b) => (D.link(a, b) || {}).how || null;

/* Connections people will try */
[['player:ronaldo', 'club:real', 'player_club'], ['player:messi', 'club:real', null], ['club:real', 'honour:ucl3', 'club_honour'],
 ['club:arsenal', 'honour:ucl', null], ['club:chelsea', 'honour:ucl3', null], ['honour:ucl3', 'player:modric', 'player_honour'],
 ['honour:ucl3', 'player:kaka', null], ['nation:PT', 'player:figo', 'player_nation'], ['nation:PT', 'honour:wc', null],
 ['nation:EN', 'league:pl', 'nation_league'], ['club:milan', 'club:inter', 'both_league'], ['club:milan', 'club:psg', null],
 ['player:mane', 'club:bayern', 'player_club'], ['player:donnarumma', 'club:milan', 'player_club'], ['player:pele', 'player:neymar', 'both_nation'],
 ['player:xavi', 'player:messi', 'both_club'], ['league:pl', 'league:laliga', null], ['wild', 'player:pele', 'any'], ['red', 'club:city', 'any']
].forEach(([a, b, want]) => {
  ok(how(a, b) === want, `${a} + ${b} should be ${want}, got ${how(a, b)}`);
  ok(how(b, a) === want, `${b} + ${a} works the same both ways`);
});

const deck = D.deckList(), ids = Object.keys(D.CARDS);
ids.forEach(id => {
  const c = D.CARDS[id];
  ok(c.en && /[\u0600-\u06FF]/.test(c.ar), 'card has both names: ' + id);
  const n = deck.filter(x => x !== id && D.link(id, x)).length;
  ok(n >= deck.length * 0.12, `card is not a dead end: ${id} (${n})`);
});

/* Rules, on a rigged table */
function rig(players, hands, match){
  const g = G.create(players, { hints: true });
  let uid = 1000;
  players.forEach(p => { g.hands[p] = hands[p].map(id => ({ uid: uid++, id })); });
  g.match = match; g.pile = [{ uid: uid++, id: match }]; g.turnId = players[0];
  return g;
}
const P3 = ['a', 'b', 'c'];
const spare = ['club:real', 'club:real'];
let g = rig(P3, { a: ['red', 'club:real'], b: spare, c: spare }, 'club:barca');
let ev = G.play(g, 'a', g.hands.a[0].uid);
ok(ev.skipped === 'b' && g.turnId === 'c' && g.match === 'club:barca', 'red card skips the next player and keeps the card to match');
g = rig(P3, { a: ['sub', 'club:real'], b: spare, c: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid);
ok(g.dir === -1 && g.turnId === 'c', 'substitution changes direction');
g = rig(['a', 'b'], { a: ['sub', 'club:real'], b: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid);
ok(g.turnId === 'a', 'with two players a substitution gives another turn');
g = rig(P3, { a: ['wild', 'club:real'], b: ['honour:afcon', 'red'], c: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid);
ok(G.play(g, 'b', g.hands.b[0].uid) !== null, 'anything goes on a wild card');
g = rig(P3, { a: ['club:psg', 'club:real'], b: spare, c: spare }, 'club:barca');
ok(G.play(g, 'a', g.hands.a[0].uid) === null && g.hands.a.length === 2, 'with hints on a card that does not fit is refused');
ok(G.play(g, 'b', g.hands.b[0].uid) === null, 'cannot play out of turn');
ok(G.pass(g, 'a') === null, 'cannot end the turn before drawing');
g.deck.push({ uid: 5000, id: 'player:messi' });
ok(G.draw(g, 'a').drawn === 1 && g.turnId === 'a' && G.draw(g, 'a') === null, 'a drawn card that connects can be played; one draw per turn');
ok(G.pass(g, 'a').kind === 'pass' && g.turnId === 'b', 'turn can end after drawing');
g = rig(P3, { a: ['club:psg'], b: spare, c: spare }, 'club:barca');
g.deck.push({ uid: 5000, id: 'player:pele' });
ev = G.draw(g, 'a');
ok(ev.passed && g.turnId === 'b' && g.hands.a.length === 2, 'no card connects even after drawing: the turn passes by itself');
g = rig(P3, { a: ['club:psg', 'club:real'], b: spare, c: spare }, 'club:barca'); g.hints = false;
ev = G.play(g, 'a', g.hands.a[0].uid);
ok(ev.kind === 'wrong' && g.hands.a.length === 3 && g.turnId === 'b', 'with hints off a wrong card costs a card and the turn');
g = rig(P3, { a: ['club:real'], b: spare, c: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid);
ok(g.winnerId === 'a' && g.reason === 'empty', 'empty hand wins');
g = rig(P3, { a: spare, b: spare, c: spare }, 'club:barca');
G.remove(g, 'a'); ok(g.turnId === 'b' && !g.winnerId, 'leaving passes the turn');
G.remove(g, 'c'); ok(g.winnerId === 'b' && g.reason === 'left', 'last player left wins');

/* Whole matches: always finish, never lose or duplicate a card */
for (let k = 0; k < 300; k++){
  const n = 2 + k % 7, ps = Array.from({ length: n }, (_, i) => 'p' + i);
  g = G.create(ps, { handSize: D.RULES.handSizes[k % 3], hints: k % 2 === 0 });
  let turns = 0;
  while (!g.winnerId && ++turns < 5000){
    const me = g.turnId, fit = () => g.hands[me].find(c => D.link(g.match, c.id));
    if (!fit()) G.draw(g, me);
    if (g.turnId !== me) continue;
    if (k % 2 && turns % 11 === 0) G.play(g, me, g.hands[me][0].uid);
    else if (fit()) G.play(g, me, fit().uid);
    else G.pass(g, me);
    if (k % 10 === 0 && turns === 12 && n > 3) G.remove(g, ps[1]);
  }
  const uids = g.deck.concat(g.pile, ...ps.map(p => g.hands[p])).map(c => c.uid);
  if (!g.winnerId || g.out[g.winnerId] || uids.length !== deck.length || new Set(uids).size !== deck.length){ ok(false, `match ${k} with ${n} players broke`); break; }
  pass++;
}
/* ---- missed turns: three in a row with no sign of life ---- */
{
  const g = G.create(['a', 'b'], { hints: false }), miss = id => { g.turnId = id; g.drew = false; return G.timeUp(g).missed; };
  ok(miss('a') === 1 && miss('b') === 1 && miss('a') === 2, 'missed turns are counted per player');
  g.turnId = 'a'; g.drew = false; G.draw(g, 'a');
  ok(G.timeUp(g).missed === 0 && miss('a') === 1, 'any move starts the count again');
}
console.log(`Link-Up cards: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
