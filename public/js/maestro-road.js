/* EL MAESTRO, what you play for: the five matches to the final. Pure logic, no screen. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TB_MAESTRO_ROAD = factory();
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';
/* time: the share of the normal time to answer. punish: in the second half one mistake is enough for a goal.
   behind: goals they start with. live: the challenges of the first half. nero: how much better he plays than you, in steps. */
const ROUNDS = [
  { nero: -0.4 },
  { nero: -0.2, time: 0.8 },
  { nero: 0, punish: true },
  { nero: 0.1, live: ['killer', 'var', 'killer', 'var', 'blind'] },
  { nero: 0.25, behind: 1 }
];
const DUEL = 12;                                                  // the last minute is not part of the duel: not everybody takes it
/* After a match on the road: one step up with a win, the same match again after a defeat. */
function walk(road, won){
  const r = { round: road.round + (won ? 1 : 0), matches: road.matches + 1, lost: won ? 0 : (road.lost || 0) + 1 };
  return r.round === ROUNDS.length ? { road: { round: 0, matches: 0, lost: 0 }, champion: r.matches } : { road: r, champion: 0 };
}
/* Nobody gets stuck: after two defeats in a row the coach has an answer to their trick, after three you also start a goal up. */
function rules(road){
  const q = ROUNDS[road.round], lost = road.lost || 0;
  return lost < 2 ? q : { nero: q.nero, live: q.live, solved: true, ahead: lost > 2 ? 1 : 0 };
}
return { ROUNDS, DUEL, rules, walk };
});
