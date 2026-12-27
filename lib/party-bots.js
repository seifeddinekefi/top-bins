'use strict';
/* Computer players for Career Path and Numbers Quiz. They are not told the answer and then "try hard": they roll
   a die for what they know. No sockets or timers here: the server asks once and decides when to play it. */
const { CAREERS } = require('./career-data.js');
const Career = require('./career-game.js');

const LEVELS = {
  easy:   { knows: 0.06, slips: 0.15, spread: 0.55 },     // knows: chance once every club is shown. slips: wrong names. spread: how far off a number is
  normal: { knows: 0.18, slips: 0.1, spread: 0.3 },
  hard:   { knows: 0.42, slips: 0.05, spread: 0.14 }
};
const skillOf = level => LEVELS[level] || LEVELS.normal;

/* What a computer does with the clubs on the table now: { pid, when } (when: 0 to 1, how far into the wait), or null. */
function career(g, level, random){
  const rnd = random || Math.random, skill = skillOf(level), path = Career.path(g), star = Career.star(g);
  if (g.phase !== 'play') return null;
  const share = g.shown / path.length, when = 0.45 + rnd() * 0.45, roll = rnd();
  if (roll < skill.knows * share * share) return { pid: star, when };
  if (rnd() >= skill.slips) return null;
  const last = path[g.shown - 1].key;                     // someone who did play for the club just shown
  const others = Object.keys(CAREERS).filter(id => id !== star && CAREERS[id].some(c => c.key === last));
  return others.length ? { pid: others[Math.floor(rnd() * others.length)], when } : null;
}
/* A guess at a number, spread around the right one like people's guesses are. */
function number(answer, level, random){
  const rnd = random || Math.random, bell = (rnd() + rnd() + rnd() - 1.5) / 0.75;      // about -2 to 2, mostly near 0
  return Math.max(0, Math.round(answer + bell * skillOf(level).spread * Math.max(answer, 4)));
}
module.exports = { career, number, LEVELS };
