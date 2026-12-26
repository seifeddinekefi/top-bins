'use strict';
/* Career Path data and rules. Run: node tools/test-career.js */
const G = require('../lib/career-game.js');
const { CLUBS, CAREERS } = require('../lib/career-data.js');
const M = require('../public/js/mystery-data.js');
const D = require('../public/js/cards-data.js');
let pass = 0, fail = 0;
function ok(cond, msg){ if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } }

/* ---- data ---- */
/* Link-Up also counts a squad place without a league match; Career Path doesn't show it. */
const SQUAD_ONLY = { chiellini: ['roma'] };
const seen = new Map(), used = new Set();
const BIG = Object.keys(D.CARDS).filter(id => id.startsWith('club:')).map(id => id.slice(5));
Object.keys(CAREERS).forEach(id => {
  const p = M.findPlayer(id), path = CAREERS[id], keys = path.map(c => c.key);
  ok(p, 'footballer is in the roster: ' + id);
  ok(path.length >= 3 && path.every(c => c.en && c.ar), 'three or more known clubs: ' + id);
  ok(keys.every((k, i) => k !== keys[i - 1]), 'no club twice in a row: ' + id);
  keys.forEach(k => used.add(k));
  const sig = keys.join();
  ok(!seen.has(sig), 'path is unique: ' + id); seen.set(sig, id);
  /* must agree with the clubs used by Mystery Star and Link-Up */
  const known = M.MYSTERY_PLAYERS.includes(p) ? BIG : BIG.filter(k => M.FLAGS.includes('club_' + k));     // the long list only knows the twelve biggest clubs
  ok(known.filter(k => !(SQUAD_ONLY[id] || []).includes(k)).every(k => keys.includes(k) === (p.clubs.includes(k) || ((D.CARDS['player:' + id] || {}).more || []).includes(k))), 'big clubs match the roster: ' + id + ' ' + keys + ' / ' + p.clubs);
});
Object.keys(CLUBS).forEach(k => ok(used.has(k) && /[\u0600-\u06FF]/.test(CLUBS[k][1]), 'club is used and has an Arabic name: ' + k));
ok(G.STARS.length >= 40, 'plenty of footballers');

/* ---- rules ---- */
const fresh = n => G.create(['a', 'b', 'c'].slice(0, n || 3), ['zidane', 'figo']);
let g = fresh();
ok(G.clubs(g).length === 1 && G.delay(g) === G.RULES.clubSeconds, 'starts with one club');
ok(G.guess(g, 'x', 'zidane') === null, 'strangers cannot guess');
ok(G.guess(g, 'a', 'messi').kind === 'wrong' && G.guess(g, 'a', 'zidane') === null, 'one guess for each club');
ok(G.step(g).kind === 'club' && G.clubs(g).length === 2 && !g.locked.a, 'the next club gives a new guess');
ok(G.guess(g, 'a', 'zidane').kind === 'right' && g.phase === 'reveal' && g.scores.a === 1 && g.winnerId === 'a', 'first right answer scores');
ok(G.guess(g, 'b', 'zidane') === null && G.clubs(g).length === 4, 'too late for the others, and the whole path is shown');
ok(G.step(g).kind === 'round' && g.round === 2 && G.clubs(g).length === 1 && g.winnerId === null, 'then the next footballer');
G.guess(g, 'a', 'messi'); G.guess(g, 'b', 'messi');
ok(g.shown === 1, 'waits while someone can still guess');
G.guess(g, 'c', 'messi');
ok(g.shown === 2 && !Object.keys(g.locked).length, 'everyone wrong: straight to the next club');
G.guess(g, 'a', 'messi'); G.guess(g, 'b', 'messi'); G.skipIfAllLocked(g, id => id !== 'c');
ok(g.shown === 3, 'does not wait for someone who dropped');
G.step(g);
ok(g.shown === 4 && G.delay(g) === G.RULES.lastSeconds, 'longer clock on the last club');
ok(G.step(g).kind === 'nobody' && g.phase === 'reveal' && g.winnerId === null, 'nobody knew');
ok(G.step(g).kind === 'over' && G.winners(g).join() === 'a', 'most points wins');
ok(G.step(g) === null, 'over is over');
g = fresh(); G.guess(g, 'a', 'zidane'); G.step(g); G.guess(g, 'b', 'figo'); G.step(g);
ok(G.winners(g).join() === 'a,b', 'level at the top share the win');
g = fresh(); while (g.phase !== 'over') G.step(g);
ok(G.winners(g).length === 0, 'no points, no winner');
g = fresh(); G.guess(g, 'a', 'zidane'); G.remove(g, 'a');
ok(g.phase === 'reveal' && !G.winners(g).includes('a'), 'a player who left cannot win');
G.remove(g, 'b');
ok(g.phase === 'over' && G.winners(g).join() === 'c', 'last one left wins');
console.log(`Career Path: ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
