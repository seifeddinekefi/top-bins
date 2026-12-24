'use strict';
/* FOOTBALL IMPOSTOR rules engine. Pure game state: no sockets and no timers.
   Everyone knows the secret footballer except the impostor. Players give one short clue in turn,
   then vote. If the impostor is voted out they get one guess at the footballer to steal the win. */
const { findPlayer } = require('../public/js/mystery-data.js');

/* Change the game here. */
const RULES = {
  minPlayers: 3,
  clueRounds: [1, 2, 3], defaultClueRounds: 2,
  clueLength: 30,
  seconds: { clue: 45, vote: 90, guess: 45 },
  trophies: { crew: 1, impostor: 2 }       // fooling the whole group is worth more
};

const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '').toLowerCase()
  .replace(/[أإآ]/g, 'ا').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/* Does a clue give the name away? Compares whole words of three letters or more, in both languages. */
function namesStar(text, star){
  const p = findPlayer(star), words = new Set(fold(text).split(' '));
  const joined = fold(text).replace(/ /g, '');
  return [p.name.en, p.name.ar].some(n => joined.includes(fold(n).replace(/ /g, ''))
    || fold(n).split(' ').some(w => w.length > 2 && words.has(w)));
}

function create(ids, opts){
  const o = opts || {}, rnd = o.random || Math.random;
  const order = ids.slice();
  for (let i = order.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const impostor = order[1 + Math.floor(rnd() * (order.length - 1))];   // never first: they need something to go on
  return {
    order, impostor, star: o.star, rounds: o.rounds || RULES.defaultClueRounds,
    phase: 'clue', round: 1, pos: 0, turnId: order[0],
    clues: [], votes: {}, out: {}, accused: null, guess: null, winner: null, reason: null
  };
}
const inGame = g => g.order.filter(p => !g.out[p]);
function finish(g, winner, reason){ g.phase = 'over'; g.winner = winner; g.reason = reason; g.turnId = null; }

/* Move to the next person who can give a clue; after the last round, the vote. */
function advance(g, can){
  for (;;){
    if (++g.pos >= g.order.length){ g.pos = 0; g.round++; }
    if (g.round > g.rounds){ g.phase = 'vote'; g.turnId = null; return; }
    const id = g.order[g.pos];
    if (!g.out[id] && (!can || can(id))){ g.turnId = id; return; }
  }
}
function clue(g, pid, raw, can){
  if (g.phase !== 'clue' || g.turnId !== pid) return null;
  const text = String(raw == null ? '' : raw).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, RULES.clueLength);
  if (!fold(text)) return { error: 'CLUE_EMPTY' };
  if (g.clues.some(c => c.text && fold(c.text) === fold(text))) return { error: 'CLUE_USED' };
  if (pid !== g.impostor && namesStar(text, g.star)) return { error: 'CLUE_NAME' };
  g.clues.push({ by: pid, round: g.round, text });
  advance(g, can);
  return { kind: 'clue', by: pid };
}
function closeVote(g){
  const tally = {};
  Object.values(g.votes).forEach(id => { tally[id] = (tally[id] || 0) + 1; });
  const top = Math.max(0, ...Object.values(tally));
  const most = Object.keys(tally).filter(id => tally[id] === top);
  g.accused = most.length === 1 ? most[0] : null;            // a tie lets the impostor slip away
  if (g.accused === g.impostor){ g.phase = 'guess'; g.turnId = g.impostor; }
  else finish(g, 'impostor', g.accused ? 'wrongVote' : 'tie');
}
function closeVoteIfDone(g, can){
  if (g.phase !== 'vote') return false;
  const waiting = inGame(g).filter(p => !g.votes[p] && (!can || can(p)));
  if (waiting.length || !Object.keys(g.votes).length) return false;
  closeVote(g);
  return true;
}
function vote(g, pid, target, can){
  if (g.phase !== 'vote' || g.out[pid] || g.votes[pid] || target === pid || !g.order.includes(target) || g.out[target]) return null;
  g.votes[pid] = target;
  closeVoteIfDone(g, can);
  return { kind: 'vote', by: pid };
}
function guess(g, pid, fpid){
  if (g.phase !== 'guess' || pid !== g.impostor || !findPlayer(fpid)) return null;
  g.guess = fpid;
  if (fpid === g.star) finish(g, 'impostor', 'guessed'); else finish(g, 'crew', 'caught');
  return { kind: 'guess', by: pid };
}
function timeUp(g, can){
  const by = g.turnId;
  if (g.phase === 'clue'){ g.clues.push({ by, round: g.round, text: null }); advance(g, can); }
  else if (g.phase === 'vote') closeVote(g);
  else if (g.phase === 'guess') finish(g, 'crew', 'caught');
  return { kind: 'timeUp', by };
}
/* Player is gone for good. */
function remove(g, pid, can){
  if (g.phase === 'over' || g.out[pid]) return;
  g.out[pid] = true;
  if (pid === g.impostor){ finish(g, 'crew', 'impostorLeft'); return; }
  if (inGame(g).length < RULES.minPlayers && g.phase !== 'guess'){ finish(g, 'impostor', 'crewLeft'); return; }
  Object.keys(g.votes).forEach(v => { if (g.votes[v] === pid) delete g.votes[v]; });   // vote again
  delete g.votes[pid];
  if (g.phase === 'clue' && g.turnId === pid) advance(g, can);
  closeVoteIfDone(g, can);
}
function winners(g){
  return g.winner === 'impostor' ? [g.impostor] : inGame(g).filter(p => p !== g.impostor);
}
module.exports = { RULES, create, clue, vote, guess, timeUp, remove, closeVoteIfDone, winners, namesStar };
