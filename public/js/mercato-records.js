/* MERCATO RECORDS: what this phone remembers about cups played alone against the computers.
   Pure bookkeeping, no screen: mercato.js draws it and tools/test-mercato.js checks it. */
(function(root, make){
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.TB_MERCATO_RECORDS = make();
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';
const empty = () => ({ played: 0, cups: 0, perfect: 0, streak: 0, bestStreak: 0, last: '', team: null, win: null });

/* Phones that played before the records existed only have cups, perfect and streak. */
function read(saved){
  const b = Object.assign(empty(), saved);
  b.bestStreak = Math.max(b.bestStreak, b.streak);
  b.played = Math.max(b.played, b.cups);
  return b;
}
const beats = (a, b) => !b || a.own - a.other > b.own - b.other || (a.own - a.other === b.own - b.other && a.own > b.own);

/* game: { id, won, perfect, team: { total, size, stars }, matches: [{ own, other, name }] }
   Returns the new records, which ones were broken, and the streak that just ended.
   A first cup breaks nothing: there was no record yet. */
function add(before, game){
  const b = read(before);
  if (b.last === game.id) return { best: b, broken: [], ended: 0 };
  const first = !b.played, broken = [], old = b.streak;
  b.last = game.id; b.played++;
  if (game.won) { b.cups++; b.streak++; } else b.streak = 0;
  if (game.perfect) b.perfect++;
  if (b.streak > b.bestStreak){ b.bestStreak = b.streak; if (b.streak > 1) broken.push('streak'); }
  if (game.team && game.team.total != null && (!b.team || game.team.total > b.team.total)){ if (b.team) broken.push('team'); b.team = game.team; }
  const top = game.matches.filter(m => m.own > m.other).reduce((x, m) => (beats(m, x) ? m : x), null);
  if (top && beats(top, b.win)){ if (b.win) broken.push('win'); b.win = top; }
  return { best: b, broken: first ? [] : broken, ended: game.won ? 0 : old };
}
return { read, add };
});
