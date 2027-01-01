'use strict';
/* El Último: card connections, rules engine and full simulated matches. Run: node tools/test-cards.js */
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
 ['player:mane', 'club:bayern', 'player_club'], ['player:donnarumma', 'club:milan', 'player_club'], ['player:pele', 'player:neymar', 'both_club'], ['player:pele', 'player:kaka', 'both_nation'],
 ['player:xavi', 'player:messi', 'both_club'], ['league:pl', 'league:laliga', null], ['wild', 'player:pele', 'any'], ['red', 'club:city', 'any'],
 ['pen', 'club:city', 'any'], ['swap', 'player:pele', 'any'], ['coach:ancelotti', 'club:real', 'coach_club'], ['coach:ancelotti', 'nation:BR', 'coach_team'],
 ['coach:ancelotti', 'nation:IT', 'coach_nation'], ['coach:guardiola', 'player:messi', 'player_coach_club'], ['coach:simeone', 'player:messi', 'player_coach_nation'],
 ['coach:klopp', 'coach:tuchel', 'both_coached'], ['coach:wenger', 'honour:ucl', null], ['coach:ferguson', 'league:pl', 'coach_league'], ['coach:scaloni', 'honour:wc', 'coach_honour'],
 ['club:ajax', 'nation:NL', 'club_nation'], ['club:ajax', 'club:porto', null], ['club:porto', 'league:laliga', null], ['player:salah', 'club:roma', 'player_club'], ['player:casillas', 'club:porto', 'player_club'],
 /* found missing in a real match: a shared club without a card, and a squad place without a league match */
 ['player:kane', 'coach:conte', 'player_coach_club'], ['player:bounou', 'club:atletico', 'player_club'], ['player:chiellini', 'club:roma', 'player_club'],
 ['player:modric', 'player:bale', 'both_club'], ['player:kane', 'player:bale', 'both_club'], ['player:pele', 'player:beckenbauer', 'both_club'],
 ['coach:mourinho', 'player:dias', 'player_coach_club'], ['coach:deschamps', 'coach:wenger', 'both_coached'],
 ['coach:ancelotti', 'player:pele', 'player_coach_team'], ['coach:tuchel', 'player:gerrard', 'player_coach_team'], ['coach:conte', 'player:pele', null],
 /* January 2027: 62 footballers, 11 coaches, 8 clubs and 2 countries */
 ['club:tottenham', 'player:kane', 'player_club'], ['club:tottenham', 'coach:pochettino', 'coach_club'], ['club:monaco', 'player:mbappe', 'player_club'], ['club:sporting', 'player:ronaldo', 'player_club'],
 ['club:benfica', 'club:porto', null], ['club:benfica', 'honour:ucl', 'club_honour'], ['club:sevilla', 'honour:ucl', null], ['club:leverkusen', 'league:bundesliga', 'club_league'],
 ['nation:MA', 'player:ziyech', 'player_nation'], ['nation:MA', 'coach:regragui', 'coach_nation'], ['nation:MA', 'honour:afcon', 'nation_honour'], ['player:hakimi', 'honour:afcon', null],
 ['nation:UY', 'honour:copa', 'nation_honour'], ['player:valverde', 'honour:copa', null], ['coach:delafuente', 'honour:wc', 'coach_honour'], ['coach:lippi', 'player:totti', 'player_coach_nation'],
 ['player:carvajal', 'honour:ucl3', 'player_honour'], ['player:son', 'player:lloris', 'both_club'], ['player:lukaku', 'player:hazard', 'both_club'], ['player:puskas', 'honour:bdor', null]
].forEach(([a, b, want]) => {
  ok(how(a, b) === want, `${a} + ${b} should be ${want}, got ${how(a, b)}`);
  ok(how(b, a) === want, `${b} + ${a} works the same both ways`);
});

const deck = D.deckList(), ids = Object.keys(D.CARDS);
ids.forEach(id => {
  const c = D.CARDS[id];
  ok(c.en && /[\u0600-\u06FF]/.test(c.ar), 'card has both names: ' + id);
  if (['club', 'nation', 'player'].includes(c.kind)) ok(c.kit && c.kit.length >= 3, 'card has its colours: ' + id);
  const n = deck.filter(x => x !== id && D.link(id, x)).length;
  ok(n >= deck.length * 0.12, `card is not a dead end: ${id} (${n})`);
});

/* Clubs without a card: named in both languages, shared by at least two people, and never a second name for a club that has one */
const CAREERS = require('../public/js/cards-careers.js');
Object.keys(CAREERS).forEach(key => {
  const [en, ar, who] = CAREERS[key], people = who.split(' ').map(id => D.CARDS['player:' + id] || D.CARDS['coach:' + id]);
  ok(en && /[\u0600-\u06FF]/.test(ar) && D.cardName('other:' + key, 'en') === en && D.cardName('other:' + key, 'ar') === ar, 'club has both names: ' + key);
  ok(people.length > 1 && people.every(Boolean) && new Set(people).size === people.length, 'club is shared by people on cards: ' + key);
  ok(!ids.some(id => D.CARDS[id].kind === 'club' && (D.CARDS[id].en === en || D.CARDS[id].key === key)), 'club has no card: ' + key);
  people.forEach((a, i) => people.slice(i + 1).forEach(b => ok(D.link(a.id, b.id), `${a.id} + ${b.id} connect through ${en}`)));
});
/* Every reason has a text, and the club or country it names is known */
const I18N = require('fs').readFileSync(require('path').join(__dirname, '../public/js/i18n.js'), 'utf8');
ids.forEach((a, i) => ids.slice(i).forEach(b => {
  const k = D.link(a, b);
  if (k && (!I18N.includes(`'cd.how_${k.how}'`) && k.how !== 'any' || k.x && !D.cardName(k.x, 'ar'))) ok(false, `reason is explained: ${a} + ${b}`);
}));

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

/* Penalty cards */
g = rig(P3, { a: ['pen', 'club:real'], b: spare, c: spare }, 'club:barca');
ev = G.play(g, 'a', g.hands.a[0].uid);
ok(ev.took.id === 'b' && ev.took.n === 2 && g.hands.b.length === 4 && g.turnId === 'c' && g.match === 'club:barca' && !g.owed, 'penalty: the next player takes 2 and loses the turn');
g = rig(P3, { a: ['pen', 'club:real'], b: ['pen', 'club:real', 'club:real'], c: spare }, 'club:barca');
ev = G.play(g, 'a', g.hands.a[0].uid);
ok(!ev.took && g.turnId === 'b' && g.owed === 2 && G.play(g, 'b', g.hands.b[1].uid) === null, 'holding a penalty card: answer it or take the cards');
ev = G.play(g, 'b', g.hands.b[0].uid);
ok(ev.took.id === 'c' && ev.took.n === 4 && g.turnId === 'a', 'answered penalties add up');
g = rig(P3, { a: ['pen', 'club:real'], b: ['pen', 'club:real'], c: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid); ev = G.draw(g, 'b');
ok(ev.kind === 'penalty' && ev.drawn === 2 && g.hands.b.length === 4 && g.turnId === 'c', 'a player may take the penalty instead');
g = rig(P3, { a: ['pen', 'club:real'], b: ['pen', 'club:real'], c: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid); ev = G.timeUp(g);
ok(ev.kind === 'penalty' && ev.missed === 1 && g.hands.b.length === 4 && !g.owed, 'running out of time takes the penalty');
g = rig(P3, { a: ['pen', 'club:real'], b: ['pen', 'club:real'], c: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid); G.remove(g, 'b');
ok(!g.owed && g.turnId === 'c', 'a penalty goes away with the player who leaves');
g = rig(P3, { a: ['pen'], b: spare, c: spare }, 'club:barca');
ok(G.play(g, 'a', g.hands.a[0].uid) === null && !g.winnerId, 'a penalty cannot be the winning card');
g = rig(['a', 'b'], { a: ['pen', 'club:real', 'club:real'], b: spare }, 'club:barca');
G.play(g, 'a', g.hands.a[0].uid, id => id === 'a');
ok(g.hands.a.length === 2 && g.hands.b.length === 4 && g.turnId === 'a', 'a player is never hit by their own penalty');

/* Transfer card */
g = rig(P3, { a: ['swap', 'club:real', 'club:city'], b: spare, c: ['wild'] }, 'club:barca');
ok(G.play(g, 'a', g.hands.a[0].uid) === null && G.play(g, 'a', g.hands.a[0].uid, null, 'a') === null && G.play(g, 'a', g.hands.a[0].uid, null, 'zz') === null, 'a transfer needs another player');
ev = G.play(g, 'a', g.hands.a[0].uid, null, 'c');
ok(ev.target === 'c' && g.hands.a.length === 1 && g.hands.a[0].id === 'wild' && g.hands.c.length === 2 && g.turnId === 'b', 'hands are swapped');
ok(g.last.a === 'open' && !g.last.c, 'a one-card hand from a transfer must be called too');
g = rig(P3, { a: ['swap'], b: spare, c: spare }, 'club:barca');
ok(G.play(g, 'a', g.hands.a[0].uid, null, 'b') === null && !g.winnerId, 'a transfer cannot be the winning card');
['wild', 'red', 'sub'].forEach(id => [true, false].forEach(hints => {
  g = rig(P3, { a: [id], b: spare, c: spare }, 'club:barca'); g.hints = hints;
  ok(G.play(g, 'a', g.hands.a[0].uid) === null && !g.winnerId && g.hands.a.length === 1, id + ' cannot be the winning card');
}));
g = rig(P3, { a: ['wild'], b: spare, c: spare }, 'club:barca');
g.deck.push({ uid: 5000, id: 'player:pele' });
G.draw(g, 'a'); ok(g.turnId === 'a' && G.play(g, 'a', g.hands.a[0].uid) && g.turnId === 'b' && !g.winnerId, 'after drawing, the special card can be played');
g = rig(P3, { a: ['pen', 'club:real'], b: ['pen'], c: spare }, 'club:barca');
ev = G.play(g, 'a', g.hands.a[0].uid);
ok(ev.took && ev.took.id === 'b' && g.hands.b.length === 3, 'a lone penalty card cannot answer a penalty');

/* Last card! */
let clock = 1000;
const lastRig = () => { const x = rig(P3, { a: ['club:real', 'club:real'], b: spare, c: spare }, 'club:barca'); x.now = () => clock; G.play(x, 'a', x.hands.a[0].uid); return x; };
g = lastRig();
ok(g.last.a === 'open' && G.catchLast(g, 'b', 'a') === null, 'down to one card: a short head start to say it');
clock += D.RULES.catchAfterMs;
ok(G.catchLast(g, 'a', 'a') === null && G.catchLast(g, 'b', 'c') === null, 'only a silent player can be caught, by someone else');
ev = G.catchLast(g, 'c', 'a');
ok(ev.drawn === 2 && g.hands.a.length === 3 && !g.last.a && g.turnId === 'b', 'caught: 2 extra cards, and the turn does not change');
ok(G.catchLast(g, 'b', 'a') === null, 'only caught once');
g = lastRig(); clock += D.RULES.catchAfterMs;
ok(G.sayLast(g, 'b') === null && G.sayLast(g, 'a').kind === 'last' && G.catchLast(g, 'b', 'a') === null, 'said it in time: safe');

/* Whole matches: always finish, never lose or duplicate a card */
for (let k = 0; k < 300; k++){
  const n = 2 + k % 7, ps = Array.from({ length: n }, (_, i) => 'p' + i);
  g = G.create(ps, { handSize: D.RULES.handSizes[k % 3], hints: k % 2 === 0 });
  let turns = 0;
  while (!g.winnerId && ++turns < 5000){
    const me = g.turnId, fit = () => g.hands[me].find(c => D.playable(c.id, g.hands[me].length, g.match, g.owed));
    if (!fit()) G.draw(g, me);
    if (g.turnId !== me) continue;
    const other = ps.find(p => p !== me && !g.out[p]);
    if (k % 2 && !g.owed && turns % 11 === 0) G.play(g, me, g.hands[me][0].uid, null, other);
    else if (fit()) G.play(g, me, fit().uid, null, other);
    else G.pass(g, me);
    if (k % 10 === 0 && turns === 12 && n > 3) G.remove(g, ps[1]);
  }
  if (g.reason === 'empty' && D.isSpecial(g.pile[g.pile.length - 1].id)) ok(false, 'match won with a special card');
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
/* ---- the big moments: every penalty, skip and swap says who it hits ---- */
{
  const vm = require('vm'), fs = require('fs'), path = require('path');
  const window = { TB_I18N: { t: (k, v) => k + ' ' + Object.values(v || {}).join(' ') }, TB: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/js/cards-fx.js'), 'utf8'), { window });
  const say = (ev, more) => window.TB_CARDS_FX.momentFor(ev, Object.assign({ you: 'a', turnId: 'b', owed: 0, name: id => id.toUpperCase() }, more));
  const pen = say({ kind: 'play', by: 'a' }, { kind: 'pen', owed: 4 });
  ok(pen.big === '+4' && pen.hit === 'b' && /fx\.owed B/.test(pen.small), 'a penalty that can still be answered');
  ok(/fx\.owedYou 4/.test(say({ kind: 'play', by: 'b' }, { kind: 'pen', owed: 4, turnId: 'a' }).small), 'a penalty on me tells me what to do');
  const took = say({ kind: 'play', by: 'b', took: { id: 'a', n: 2 } }, { kind: 'pen' });
  ok(took.big === '+2' && took.hit === 'a' && /takeYou 2/.test(took.small), 'a penalty I have to take');
  ok(say({ kind: 'play', by: 'a', skipped: 'b' }, { kind: 'red' }).hit === 'b', 'a skip names the player');
  ok(/fx\.reverse/.test(say({ kind: 'play', by: 'a' }, { kind: 'sub' }).small), 'a change of direction');
  ok(say({ kind: 'play', by: 'b', target: 'a' }, { kind: 'swap' }).small === 'B ⇄ A', 'a swap names both players');
  ok(say({ kind: 'caught', by: 'b', target: 'a', drawn: 2 }).hit === 'a', 'being caught');
  ok(say({ kind: 'caught', by: 'b', target: 'a', drawn: 2 }).strip && say({ kind: 'last', by: 'b' }).strip && !say({ kind: 'play', by: 'b', target: 'a' }, { kind: 'swap' }).strip,
    'calls that can come during someone else\'s turn never cover the card in the middle');
  /* ---- the line under the table speaks to me as "You", in both languages ---- */
  const read = f => fs.readFileSync(path.join(__dirname, '../public/js', f), 'utf8'), words = read('i18n.js');
  const calls = read('online.js').split('\n').filter(l => !l.startsWith('function cdSay')).join('\n').match(/cdSay\([^;]*?e\.by|cdSay\([^;]*?(?:skipped|took\.id|target|winnerId)/g) || [];
  const said = [...new Set(calls.join(' ').match(/cd\.\w+/g))].filter(k => words.includes(`'${k}':`) && !/You$/.test(k));
  ok(said.length >= 12 && said.every(k => words.includes(`'${k}You':`)), 'every sentence about a player has a "You" form');
  /* ---- the round table: me at the bottom, everyone else clockwise in playing order ---- */
  const { around, nextOf } = window.TB_CARDS_FX;
  const people = 'abcdefgh'.split('').map(id => ({ id, connected: true }));
  for (let n = 2; n <= 8; n++){
    const seats = around(people.slice(0, n), 'b');
    ok(seats.length === n && seats[0].p.id === 'b' && Number(seats[0].x) === 0 && Number(seats[0].y) === 1, `${n} players: I sit at the bottom`);
    ok(new Set(seats.map(s => s.x + s.y)).size === n, `${n} players: every seat is different`);
    ok(seats[1].p.id === people[2 % n].id && Number(seats[1].x) <= 0, `${n} players: the next one sits to the left`);
  }
  const four = people.slice(0, 4);
  ok(nextOf(four, 'd', 1) === 'a' && nextOf(four, 'a', -1) === 'd', 'next player in both directions');
  ok(nextOf([four[0], { id: 'b', out: true, connected: true }, { id: 'c', connected: false }, four[3]], 'a', 1) === 'd', 'players who left or lost connection are passed over');
  ok(around([four[0], { id: 'b', out: true }, four[2]], 'b').length === 2, 'someone who was removed still sees the table');
  ok(['player', 'wild'].every(kind => say({ kind: 'play', by: 'a' }, { kind }) === null) && say({ kind: 'draw', by: 'a', drawn: 1 }) === null, 'ordinary moves stay quiet');
}
console.log(`El Último cards: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
