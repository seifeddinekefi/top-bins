'use strict';
/* Tournament night: several matches in a row, points for each finishing place, one champion.
   Pure state, no sockets. A player's key is their phone's id when there is one, so they keep their
   points after leaving and coming back. Keys are never sent to other players. */
const LENGTHS = [3, 5, 7];
const POINTS = [5, 3, 2, 1];              // 1st, 2nd, 3rd, then 1 each for the rest; last place always gets 0

/* last: the lowest place in that match. Everyone who shares it gets nothing, unless everyone shares first. */
const pointsFor = (place, last) => (place > 1 && place === last ? 0 : POINTS[Math.min(place, POINTS.length) - 1]);
/* Finishing places from a score, best first. Equal scores share a place: 1, 2, 2, 4. */
function places(ids, scoreOf){
  const out = {};
  ids.forEach(id => { out[id] = 1 + ids.filter(x => scoreOf(x) > scoreOf(id)).length; });
  return out;
}
function create(total){ return { total, played: 0, rows: new Map() }; }
const isOver = cup => cup.played >= cup.total;
/* Everyone at the table is in the list from the first match, with no points yet. */
function join(cup, players){
  players.forEach(p => { if (!cup.rows.has(p.key)) cup.rows.set(p.key, Object.assign({}, p, { points: 0, last: 0, wins: 0 })); });
}
/* finishers: [{ key, place, ...what to show }]. Anyone missing scores nothing this time.
   last: the lowest place in the match, when somebody who left holds it. */
function record(cup, finishers, last){
  const lowest = last || Math.max(...finishers.map(f => f.place));
  if (isOver(cup)) return;
  cup.played++;
  cup.rows.forEach(r => { r.last = 0; });
  finishers.forEach(f => {
    const old = cup.rows.get(f.key), won = pointsFor(f.place, lowest);
    cup.rows.set(f.key, Object.assign({}, f, { points: (old ? old.points : 0) + won, last: won, wins: (old ? old.wins : 0) + (f.place === 1 ? 1 : 0) }));
  });
}
/* Most points first; more matches won breaks a tie. */
const better = (a, b) => b.points - a.points || b.wins - a.wins;
function table(cup){ return [...cup.rows.values()].sort(better); }
/* Keys of the champions once the last match is over: more than one only if points and wins are level. */
function champions(cup){
  const t = table(cup);
  return isOver(cup) && t.length ? t.filter(r => better(t[0], r) === 0).map(r => r.key) : [];
}
module.exports = { LENGTHS, POINTS, pointsFor, places, create, join, record, table, champions, isOver };
