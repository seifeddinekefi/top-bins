'use strict';
/* MERCATO computer managers. They bid by the same rules as people and only use what everyone can see:
   the footballer, their own money and their own team. No timers here: the server decides when they act. */
const G = require('./mercato-game.js');

/* off: how wrong they can be about what a footballer is worth. links: how much they care about the team bonus. */
const LEVELS = {
  easy:   { off: 0.45, links: 0 },
  normal: { off: 0.25, links: 0.02 },
  hard:   { off: 0.1,  links: 0.04 }
};
const levelOf = level => LEVELS[level] || LEVELS.normal;

/* The most this manager will pay for the footballer on the table. Decided once for each one. */
function worth(g, id, level, random){
  const rnd = random || Math.random, m = g.managers[id], lot = g.lot, skill = levelOf(level);
  if (!G.needs(g, id, lot.pos)) return 0;
  const fair = m.money / G.places(m) * Math.pow(1.13, G.PLAYERS[lot.id].r - 87);
  const taste = 1 + skill.off * (rnd() + rnd() - 1) * 1.6 + skill.links * G.fit(m.team, lot.id);
  return Math.min(G.spendable(m), Math.max(1, Math.round(fair * taste)));
}
/* { step } to raise, null to give up. */
function move(g, max, random){
  const rnd = random || Math.random, room = max - G.nextPrice(g.lot, 1);
  if (room < 0) return null;
  const step = room >= 14 && rnd() < 0.5 ? 5 : room >= 6 && rnd() < 0.45 ? 3 : 1;
  return { step };
}
module.exports = { LEVELS, levelOf, worth, move };
