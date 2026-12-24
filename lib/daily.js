'use strict';
/* DAILY GAMES — the same two puzzles for everyone, new at midnight UTC.
   A footballer only comes back once every other one has had a day, and never appears in both
   games within a week. Adding footballers to the data changes the order of the coming days. */
const DAY_MS = 86400000;
const FIRST_DAY = Date.UTC(2026, 11, 24);
const APART = 7;                                    // days between the same footballer in the two games

const dayOf = ms => Math.max(1, Math.floor((ms - FIRST_DAY) / DAY_MS) + 1);
const endOf = day => FIRST_DAY + day * DAY_MS;

function mixed(ids, seed){                          // the same shuffle on every start
  const out = ids.slice().sort();
  let s = seed;
  for (let i = out.length - 1; i > 0; i--){
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(s / 4294967296 * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function createDaily(starIds, careerIds){
  const stars = mixed(starIds, 2026), order = mixed(careerIds, 1224);
  const careers = [];                               // careers[day - 1], worked out once
  let queue = order.slice();                        // whoever has waited longest is first
  const starOn = day => stars[(((day - 1) % stars.length) + stars.length) % stars.length];
  function careerOn(day){
    while (careers.length < day){
      const today = careers.length + 1, busy = new Set();
      for (let d = today - APART; d <= today + APART; d++) busy.add(starOn(d));
      const at = Math.max(0, queue.findIndex(id => !busy.has(id)));
      const id = queue.splice(at, 1)[0];
      careers.push(id); queue.push(id);
    }
    return careers[day - 1];
  }
  return { starOn, careerOn };
}
module.exports = { createDaily, dayOf, endOf, DAY_MS, APART };
