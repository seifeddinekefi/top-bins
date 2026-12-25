'use strict';
/* NO REPEATS — hands out questions and footballers so a group sees new ones first.
   Every phone remembers what it has seen and says so when it joins; the room adds what it uses. */
const LIMIT = 400;

function create(){ return { tick: 0, last: {} }; }          // last[kind][id] = when anyone here last saw it
/* seen: { kind: [oldest … newest] } from a phone. valid: { kind: Set of known ids }. */
function learn(mem, seen, valid){
  if (!seen || typeof seen !== 'object') return;
  Object.keys(valid).forEach(kind => {
    const list = Array.isArray(seen[kind]) ? seen[kind].slice(-LIMIT).filter(id => valid[kind].has(id)) : [];
    const last = mem.last[kind] = mem.last[kind] || {};
    list.forEach((id, i) => { const when = i - list.length; if (!(last[id] >= when)) last[id] = when; });
  });
}
/* n different ids: never seen first (in random order), then the ones seen longest ago. */
function take(mem, kind, ids, n, random = Math.random){
  const last = mem.last[kind] = mem.last[kind] || {};
  const age = id => (id in last ? last[id] : -Infinity);
  const picked = ids.map(id => ({ id, age: age(id), r: random() }))
    .sort((a, b) => (a.age === b.age ? a.r - b.r : a.age - b.age)).slice(0, n).map(x => x.id);
  for (let i = picked.length - 1; i > 0; i--){ const j = Math.floor(random() * (i + 1)); [picked[i], picked[j]] = [picked[j], picked[i]]; }
  mem.tick++;
  picked.forEach(id => { last[id] = mem.tick; });
  return picked;
}
module.exports = { create, learn, take };
