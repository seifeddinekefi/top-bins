'use strict';
/* EL ÚLTIMO computer players. They follow the same rules as everyone and only use what a person in their
   seat can see: their own hand, the table, and how many cards the others hold.
   No sockets or timers here: the server asks for a move and decides when to play it. */
const { CARDS, link, playable, isSpecial } = require('../public/js/cards-data.js');

const LEVELS = {
  easy:   { catches: 0.25, forgets: 0.4 },      // catches: notices a rival who forgot "Last card!". forgets: says its own late
  normal: { catches: 0.55, forgets: 0.2 },
  hard:   { catches: 0.9,  forgets: 0.05 }
};
const NEVER = -100;
const levelOf = level => LEVELS[level] || LEVELS.normal;
const pickOne = (list, rnd) => list[Math.floor(rnd() * list.length)];

function rivals(g, me){ return g.order.filter(p => p !== me && !g.out[p]); }
/* The rival with the fewest cards. */
function leader(g, me){ return rivals(g, me).sort((a, b) => g.hands[a].length - g.hands[b].length)[0]; }
function nextRival(g, me){
  const n = g.order.length, at = g.order.indexOf(me);
  for (let k = 1; k < n; k++){ const id = g.order[(((at + k * g.dir) % n) + n) % n]; if (!g.out[id]) return id; }
  return null;
}

/* How easily each card connects, 0 to 1. Tuned with thousands of simulated matches: getting rid of the cards
   that hardly connect to anything matters far more than anything else (70% of duels against random play). */
const PLAIN = Object.keys(CARDS).filter(id => !isSpecial(id));
const ease = {};
PLAIN.forEach(id => { ease[id] = PLAIN.filter(x => link(id, x)).length / PLAIN.length; });

/* How good it is to play this card now: higher is better. */
function worth(g, me, card, hand){
  const kind = CARDS[card.id].kind, rest = hand.filter(c => c !== card);
  if (kind === 'swap'){
    const gain = rest.length - g.hands[leader(g, me)].length;
    return gain > 0 ? gain * 20 : NEVER;
  }
  const plain = rest.filter(c => !isSpecial(c.id));
  if (kind === 'wild') return plain.length ? 5 : -15;
  if (isSpecial(card.id)) return g.hands[nextRival(g, me)].length <= 2 ? 55 : 15;      // stop a rival who is close
  const follow = plain.filter(c => link(card.id, c.id)).length / Math.max(1, rest.length);
  return 100 * (0.5 - ease[card.id]) + 20 * follow - (rest.length && !plain.length ? 40 : 0);   // can't finish on specials
}

/* { type: 'play', uid, target } | { type: 'draw' } | { type: 'pass' } */
function move(g, me, level, random){
  const rnd = random || Math.random, hand = g.hands[me];
  const options = hand.filter(c => playable(c.id, hand.length, g.match, g.owed));
  if (!options.length) return { type: g.drew ? 'pass' : 'draw' };
  let card = null;
  if (level === 'easy') card = pickOne(options, rnd);
  else {
    const noise = level === 'hard' ? 1 : 60;
    const ranked = options.map(c => ({ c, w: worth(g, me, c, hand) + rnd() * noise })).sort((a, b) => b.w - a.w);
    card = ranked[0].c;
    if (ranked[0].w < -60 && !g.drew && CARDS[card.id].kind === 'swap') return { type: 'draw' };   // it would only help a rival
  }
  const target = CARDS[card.id].kind !== 'swap' ? undefined : level === 'easy' ? pickOne(rivals(g, me), rnd) : leader(g, me);
  return { type: 'play', uid: card.uid, target };
}
module.exports = { move, levelOf, LEVELS };
