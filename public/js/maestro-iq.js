/* EL MAESTRO, the football IQ: worked out the way computer IQ tests do it (item response theory, three-parameter model).
   Every challenge has a difficulty and a chance of being right by luck. For each possible level of ability we ask how
   likely the player's answers are, and take the average of those levels. 100 is the middle of the scale, 15 is one step.
   Speed does not count: the clock is part of the challenge. tools/test-maestro.js checks it with invented players.
   The difficulties below are our estimates. lib/maestro-learn.js corrects them from real players' answers, and tune() puts the
   corrections in. BOUNDARY: 100 means the average player of this game, not the average person. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TB_MAESTRO_IQ = factory();
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';
const SLOPE = 1.3;                                                  // how sharply a challenge tells strong from weak
/* difficulty at easy, normal and hard, in steps from the average player: at 0 the average player knows it half the time */
const HARD = { killer: [-0.8, 0.1, 0.5], track: [-0.6, 0.1, 0.8], var: [-0.6, 0.2, 0.9], plan: [-0.7, 0, 0.9], blind: [-0.4, 0.2, 0.8],
  shirts: [-0.9, 0, 0.9], order: [-0.8, 0, 0.9], table: [-0.4, 0.4, 1.1], liars: [-0.7, 0.2, 0.9],
  eleven: [-0.3, 0.4, 1], both: [-0.5, 0.3, 1], next: [-0.5, 0.3, 1], law: [-0.7, 0.1, 0.9], name: [-0.8, 0, 0.8], odd: [-0.6, 0.2, 0.9], coach: [-0.5, 0.2, 0.9],
  goal: [-0.5, 0.3, 1] };                                           // new ones at the end: saved answers count on this order
const LUCK = { killer: 0.03, track: 0.02, plan: 0.18, blind: 0.08 };            // the others: one in the number of answers
const CLUE = 0.3;                                                   // name him: harder with each clue not seen yet
const KEEP = 6;                                                     // matches that count: old ones drop out, so that getting better shows
const GRID = Array.from({ length: 81 }, (x, i) => -4 + i * 0.1);

/* One answer, as it is kept: [kind, d, ok (1, 0 or a share), answers to choose from, clues not seen] */
let moved = {};                                                     // kind -> how much harder (or easier, below 0) it turned out to be
const hard = a => HARD[a[0]][a[1]] + (moved[a[0]] || 0) + CLUE * (a[4] || 0);
const luck = a => LUCK[a[0]] || 1 / (a[3] || 4);
const chance = (a, level) => { const g = luck(a); return g + (1 - g) / (1 + Math.exp(-SLOPE * (level - hard(a)))); };
/* for each level of ability: the logs of being right and of being wrong, worked out once for each sort of challenge */
let known = {};
function tune(shift){ moved = Object.assign({}, shift); known = {}; }
function odds(a){
  const key = a[0] + a[1] + '/' + luck(a).toFixed(3) + '/' + (a[4] || 0);
  return known[key] || (known[key] = GRID.map(t => { const p = chance(a, t); return [Math.log(p), Math.log(1 - p)]; }));
}
function weigh(answers, mean, spread){
  const m = mean || 0, sd = spread || 1;
  const logs = GRID.map(t => -((t - m) * (t - m)) / (2 * sd * sd));
  answers.forEach(a => odds(a).forEach((o, i) => { logs[i] += a[2] * o[0] + (1 - a[2]) * o[1]; }));
  const top = Math.max(...logs), w = logs.map(x => Math.exp(x - top)), sum = w.reduce((a, b) => a + b, 0);
  return w.map(x => x / sum);
}
const iq = t => Math.round(100 + 15 * t);
/* How able, and how sure we are. Before the first answer everybody is average. */
function ability(answers, mean, spread){
  const w = weigh(answers, mean, spread), at = GRID.reduce((s, t, i) => s + t * w[i], 0);
  return { at, sd: Math.sqrt(GRID.reduce((s, t, i) => s + (t - at) * (t - at) * w[i], 0)) };
}
/* For learning: how strongly each answer says that its challenge is harder (above 0) or easier than we think. */
function pushes(answers){
  const w = weigh(answers);
  return answers.map(a => GRID.reduce((s, t, i) => {
    const g = luck(a), p = chance(a, t), q = (p - g) / (1 - g);
    return s - w[i] * (a[2] - p) / (p * (1 - p)) * SLOPE * (1 - g) * q * (1 - q);
  }, 0));
}
/* matches: lists of answers, oldest first. low to high: the real value is in there four times out of five.
   Each skill starts from the whole result and moves as far as its own answers allow. */
function report(matches, skills, skillOf){
  const all = [].concat(...matches.slice(-KEEP)), a = ability(all), now = ability(matches[matches.length - 1] || []), out = { iq: iq(a.at), low: iq(a.at - 1.28 * a.sd), high: iq(a.at + 1.28 * a.sd), match: iq(now.at), n: all.length, matches: Math.min(KEEP, matches.length) };
  skills.forEach(k => { out[k] = iq(ability(all.filter(x => skillOf[x[0]] === k), a.at, 0.6).at); });
  return out;
}
/* The level that tells us most about this player: the one nearest to what we know of them. */
function level(kind, answers){
  const t = ability(answers).at, list = HARD[kind].map(h => Math.abs(h + (moved[kind] || 0) - t));
  return list.indexOf(Math.min(...list));
}
return { HARD, KINDS: Object.keys(HARD), KEEP, tune, shift: () => moved, pushes, chance, ability, iq, report, level };
});
