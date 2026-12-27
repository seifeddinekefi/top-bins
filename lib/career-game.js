'use strict';
/* CAREER PATH — rules. Clubs appear one by one; the first player to name the footballer scores.
   No sockets or timers here: the server calls step() whenever delay() has passed. */
const { CAREERS } = require('./career-data.js');

const RULES = {
  clubSeconds: 7,       // until the next club appears
  lastSeconds: 15,      // to guess once every club is on the table
  revealSeconds: 7      // the answer is shown before the next footballer
};

function create(ids, stars){
  return {
    ids: ids.slice(), stars, round: 1, phase: 'play', shown: 1,
    locked: {}, out: {}, scores: Object.fromEntries(ids.map(id => [id, 0])),
    winnerId: null, reason: null,
    log: []               // how each footballer went: { star, by, clubs }
  };
}
const star = g => g.stars[g.round - 1];
const path = g => CAREERS[star(g)];
const clubs = g => (g.phase === 'play' ? path(g).slice(0, g.shown) : path(g));
const inGame = g => g.ids.filter(id => !g.out[id]);
const delay = g => (g.phase === 'reveal' ? RULES.revealSeconds : g.shown < path(g).length ? RULES.clubSeconds : RULES.lastSeconds);
const stage = g => [g.round, g.phase, g.shown].join(':');       // changes whenever the clock must restart

function reveal(g, winnerId){ g.log.push({ star: star(g), by: winnerId, clubs: g.shown }); g.phase = 'reveal'; g.winnerId = winnerId; }

/* The clock ran out: next club, then the answer, then the next footballer. */
function step(g){
  if (g.phase === 'play'){
    if (g.shown < path(g).length){ g.shown++; g.locked = {}; return { kind: 'club' }; }
    reveal(g, null);
    return { kind: 'nobody' };
  }
  if (g.phase !== 'reveal') return null;
  if (g.round >= g.stars.length){ g.phase = 'over'; g.reason = 'done'; return { kind: 'over' }; }
  g.round++; g.phase = 'play'; g.shown = 1; g.locked = {}; g.winnerId = null;
  return { kind: 'round' };
}
/* No need to wait when everyone here has used their guess. */
function skipIfAllLocked(g, can){
  if (g.phase !== 'play') return;
  const here = inGame(g).filter(id => !can || can(id));
  if (here.length && here.every(id => g.locked[id])) step(g);
}
/* One guess for each club shown. */
function guess(g, pid, fpid, can){
  if (g.phase !== 'play' || !(pid in g.scores) || g.out[pid] || g.locked[pid]) return null;
  if (fpid === star(g)){
    g.scores[pid]++; reveal(g, pid);
    return { kind: 'right', by: pid };
  }
  g.locked[pid] = true;
  skipIfAllLocked(g, can);
  return { kind: 'wrong', by: pid, pid: fpid };
}
/* Player is gone for good. */
function remove(g, pid, can){
  if (g.phase === 'over' || !(pid in g.scores) || g.out[pid]) return;
  g.out[pid] = true;
  if (inGame(g).length < 2){ g.phase = 'over'; g.reason = 'left'; return; }
  skipIfAllLocked(g, can);
}
/* Level at the top: they share the win. Nobody scored: nobody wins. */
function winners(g){
  const left = inGame(g);
  if (g.reason === 'left') return left;
  const top = Math.max(0, ...left.map(id => g.scores[id]));
  return top ? left.filter(id => g.scores[id] === top) : [];
}
module.exports = { RULES, STARS: Object.keys(CAREERS), create, star, clubs, path, delay, stage, step, skipIfAllLocked, guess, remove, winners };
