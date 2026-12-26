'use strict';
/* Tournament night: several matches in a row, points for each finishing place, one champion.
   Pure state, no sockets. A player's key is their phone's id when there is one, so they keep their
   points after leaving and coming back. Keys are never sent to other players. */
const LENGTHS = [3, 5, 7];
const POINTS = [5, 3, 2, 1];              // 1st, 2nd, 3rd, then 1 each for everyone else who finished

const pointsFor = place => POINTS[Math.min(place, POINTS.length) - 1];
/* Finishing places from a score, best first. Equal scores share a place: 1, 2, 2, 4. */
function places(ids, scoreOf){
  const out = {};
  ids.forEach(id => { out[id] = 1 + ids.filter(x => scoreOf(x) > scoreOf(id)).length; });
  return out;
}
function create(total){ return { total, played: 0, rows: new Map() }; }
const isOver = cup => cup.played >= cup.total;
/* finishers: [{ key, place, ...what to show }]. Anyone missing scores nothing this time. */
function record(cup, finishers){
  if (isOver(cup)) return;
  cup.played++;
  cup.rows.forEach(r => { r.last = 0; });
  finishers.forEach(f => {
    const old = cup.rows.get(f.key), last = pointsFor(f.place);
    cup.rows.set(f.key, Object.assign({}, f, { points: (old ? old.points : 0) + last, last, wins: (old ? old.wins : 0) + (f.place === 1 ? 1 : 0) }));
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
module.exports = { LENGTHS, POINTS, pointsFor, places, create, record, table, champions, isOver };
