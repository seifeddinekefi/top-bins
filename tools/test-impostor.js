'use strict';
/* Football Impostor rules engine. Run: node tools/test-impostor.js */
const G = require('../lib/impostor-game.js');
const M = require('../public/js/mystery-data.js');
let pass = 0, fail = 0;
function ok(cond, msg){ if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } }
const P = ['a', 'b', 'c', 'd'];
const fresh = (n, rounds, star) => G.create(P.slice(0, n || 4), { star: star || 'messi', rounds: rounds || 1 });
let word = 0;
const allClues = g => { while (g.phase === 'clue') G.clue(g, g.turnId, 'clue number ' + (++word)); };
const crewOf = g => g.order.filter(p => p !== g.impostor);

for (let i = 0; i < 200; i++){ const g = fresh(3 + i % 2); if (g.order[0] === g.impostor){ ok(false, 'impostor never speaks first'); break; } pass++; }

/* The name must not slip out */
[['Messi', 'messi', true], ['leo messi goat', 'messi', true], ['MÉSSI', 'messi', true], ['ميسي', 'messi', true], ['m e s s i lionelmessi', 'messi', true],
 ['Modric', 'modric', true], ['left foot', 'messi', false], ['messy hair', 'messi', false], ['van', 'vandijk', true], ['calm', 'vandijk', false], ['de', 'debruyne', false]
].forEach(([text, star, want]) => ok(G.namesStar(text, star) === want, `"${text}" for ${star} should ${want ? '' : 'not '}count as naming him`));
M.MYSTERY_PLAYERS.forEach(p => ok(G.namesStar(p.name.en, p.id) && G.namesStar(p.name.ar, p.id), 'full name is caught: ' + p.id));

let g = fresh(4, 2);
const first = g.turnId;
ok(G.clue(g, g.order[1], 'early') === null, 'clue out of turn is ignored');
ok(G.clue(g, first, '  <> ').error === 'CLUE_EMPTY', 'empty clue refused');
ok(G.clue(g, first, 'Lionel').error === 'CLUE_NAME', 'crew cannot name the footballer');
ok(G.clue(g, first, 'x'.repeat(80)).kind === 'clue' && g.clues[0].text.length === G.RULES.clueLength, 'clue is trimmed to length');
ok(G.clue(g, g.turnId, 'X'.repeat(30)).error === 'CLUE_USED', 'repeated clue refused');
allClues(g);
ok(g.clues.length === 8 && g.phase === 'vote', 'everyone speaks once a round, then the vote');

g = fresh(4); allClues(g);
let crew = crewOf(g);
ok(G.vote(g, crew[0], crew[0]) === null && G.vote(g, crew[0], 'zz') === null, 'cannot vote for yourself or a stranger');
crew.forEach(p => G.vote(g, p, g.impostor));
ok(G.vote(g, crew[0], crew[1]) === null, 'one vote each');
ok(g.phase === 'vote', 'waits for every vote');
G.vote(g, g.impostor, crew[0]);
ok(g.phase === 'guess' && g.accused === g.impostor, 'impostor voted out gets a last guess');
ok(G.guess(g, crew[0], 'messi') === null, 'only the impostor guesses');
G.guess(g, g.impostor, 'messi');
ok(g.winner === 'impostor' && g.reason === 'guessed' && G.winners(g).join() === g.impostor, 'right guess steals the win');

g = fresh(4); allClues(g); crew = crewOf(g);
crew.forEach(p => G.vote(g, p, g.impostor)); G.vote(g, g.impostor, crew[0]); G.guess(g, g.impostor, 'pele');
ok(g.winner === 'crew' && G.winners(g).sort().join() === crew.sort().join(), 'wrong guess: the whole crew wins');

g = fresh(4); allClues(g); crew = crewOf(g);
G.vote(g, crew[0], g.impostor); G.vote(g, crew[1], g.impostor); G.vote(g, crew[2], crew[0]); G.vote(g, g.impostor, crew[0]);
ok(g.winner === 'impostor' && g.reason === 'tie', 'a tied vote lets the impostor escape');

g = fresh(3); allClues(g); crew = crewOf(g);
G.vote(g, crew[0], g.impostor); G.vote(g, crew[1], crew[0]); G.vote(g, g.impostor, crew[0]);
ok(g.winner === 'impostor' && g.reason === 'wrongVote' && g.accused === crew[0], 'voting out the wrong player: impostor wins');

g = fresh(4); while (g.phase === 'clue') G.timeUp(g);
ok(g.clues.length === 4 && g.clues.every(c => c.text === null), 'running out of time leaves an empty clue');
G.timeUp(g); ok(g.winner === 'impostor', 'nobody votes: impostor escapes');

g = fresh(4); G.remove(g, g.impostor); ok(g.winner === 'crew' && g.reason === 'impostorLeft', 'impostor leaving hands the crew the win');
g = fresh(4); let t = g.turnId; G.remove(g, t); ok(g.phase === 'clue' && g.turnId !== t, 'crew leaving on their turn passes it on');
G.remove(g, crewOf(g).find(p => !g.out[p])); ok(g.reason === 'crewLeft', 'too few players ends the match');
g = fresh(4); allClues(g); crew = crewOf(g);
G.vote(g, crew[0], crew[1]); G.remove(g, crew[1]);
ok(!g.votes[crew[0]] && g.phase === 'vote' && G.vote(g, crew[0], g.impostor), 'if the player you voted for leaves, you vote again');
g = fresh(4); allClues(g); crew = crewOf(g);
[crew[0], crew[1], g.impostor].forEach(p => G.vote(g, p, p === crew[0] ? g.impostor : crew[0], id => id !== crew[2]));
ok(g.phase !== 'vote', 'the vote does not wait for someone who lost connection');
console.log(`Football Impostor: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
