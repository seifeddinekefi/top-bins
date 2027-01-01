'use strict';
/* EL ÚLTIMO rules engine. Pure game state: no sockets and no timers, so it is easy to test and change.
   A hand holds { uid, id }: uid is unique in the match, id says which card it is. */
const { RULES, CARDS, link, playable, isSpecial, deckList } = require('../public/js/cards-data.js');

/* Action cards that leave the card to match unchanged. */
const KEEPS_MATCH = new Set(['red', 'sub', 'pen', 'swap']);

function shuffle(a, rnd){
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function create(playerIds, opts){
  const o = opts || {}, rnd = o.random || Math.random;
  const g = {
    order: playerIds.slice(), hands: {}, out: {}, dir: 1, turnId: null, drew: false, missed: {},
    owed: 0,                // cards waiting for the current player: penalty cards pile up until someone takes them
    last: {}, lastAt: {},   // who is down to one card: 'open' until they press "Last card!", then 'said'
    deck: shuffle(deckList().map((id, uid) => ({ uid, id })), rnd), pile: [],
    match: null,            // card id the next card must connect to
    hints: o.hints === true, winnerId: null, reason: null, rnd, now: o.now || Date.now
  };
  const size = o.handSize || RULES.handSize;
  playerIds.forEach(p => { g.hands[p] = g.deck.splice(0, size); });
  const first = g.deck.findIndex(c => !isSpecial(c.id));
  g.pile = g.deck.splice(first, 1);
  g.match = g.pile[0].id;
  g.turnId = playerIds[Math.floor(rnd() * playerIds.length)];
  return g;
}
function drawInto(g, pid, n){
  let got = 0;
  for (; got < n; got++){
    if (!g.deck.length){
      if (g.pile.length < 2) break;
      const top = g.pile.pop();
      g.deck = shuffle(g.pile, g.rnd);
      g.pile = [top];
    }
    g.hands[pid].push(g.deck.pop());
  }
  return got;
}
/* Next player still in, going round in the current direction. canPlay prefers people who are connected. */
function nextId(g, from, canPlay){
  const n = g.order.length, i = g.order.indexOf(from), ring = [];
  for (let k = 1; k <= n; k++){ const id = g.order[(((i + k * g.dir) % n) + n) % n]; if (!g.out[id]) ring.push(id); }
  return (canPlay && ring.find(canPlay)) || ring[0];
}
function canAct(g, pid){ return g.hands[pid].some(c => playable(c.id, g.hands[pid].length, g.match, g.owed)); }
function endTurn(g, canPlay){ g.turnId = nextId(g, g.turnId, canPlay); g.drew = false; }
/* Run after hands change: anyone newly down to one card has to say so. */
function watchLast(g){
  g.order.forEach(p => {
    if (g.hands[p].length !== 1){ delete g.last[p]; delete g.lastAt[p]; }
    else if (!g.last[p]){ g.last[p] = 'open'; g.lastAt[p] = g.now(); }
  });
}
function sayLast(g, pid){
  if (g.winnerId || g.last[pid] !== 'open') return null;
  g.missed[pid] = 0;
  g.last[pid] = 'said';
  return { kind: 'last', by: pid };
}
/* The first to notice a player who kept quiet. The player gets a short head start. */
function catchLast(g, pid, target){
  if (g.winnerId || g.out[pid] || !g.hands[pid] || pid === target || g.last[target] !== 'open' || g.now() - g.lastAt[target] < RULES.catchAfterMs) return null;
  const drawn = drawInto(g, target, RULES.caughtPenalty);
  watchLast(g);
  return { kind: 'caught', by: pid, target, drawn };
}
/* A penalty card was played: the next player may answer with their own, otherwise they take the lot. */
function passPenalty(g, ev, canPlay){
  g.owed += RULES.penaltyCards;
  endTurn(g, canPlay);
  if (g.turnId === ev.by) g.turnId = nextId(g, ev.by);       // nobody else is connected: never penalise yourself
  if (canAct(g, g.turnId)) return;
  ev.took = { id: g.turnId, n: takeOwed(g) };
  endTurn(g, canPlay);
}
function takeOwed(g){ const n = drawInto(g, g.turnId, g.owed); g.owed = 0; return n; }

function play(g, pid, uid, canPlay, target){
  if (g.winnerId || g.turnId !== pid) return null;
  const hand = g.hands[pid], i = hand.findIndex(c => c.uid === uid);
  if (i < 0) return null;
  const kind = CARDS[hand[i].id].kind;
  if (g.owed && kind !== 'pen') return null;      // answer the penalty or take it
  if (isSpecial(hand[i].id) && hand.length === 1) return null;   // nobody wins with a special card
  if (kind === 'swap' && (target === pid || g.out[target] || !g.order.includes(target))) return null;
  g.missed[pid] = 0;
  const card = hand[i], how = link(g.match, card.id);
  if (!how){
    if (g.hints) return null;                       // the phone already greys these out
    const drawn = drawInto(g, pid, RULES.wrongCardPenalty);
    const against = g.match;
    endTurn(g, canPlay);
    watchLast(g);
    return { kind: 'wrong', by: pid, card: card.id, against, drawn };
  }
  const against = g.match;
  hand.splice(i, 1);
  g.pile.push(card);
  const ev = { kind: 'play', by: pid, card: card.id, against, link: how, left: hand.length };
  if (!KEEPS_MATCH.has(kind)) g.match = card.id;
  if (!hand.length){ g.winnerId = pid; g.reason = 'empty'; return ev; }
  if (kind === 'pen'){ passPenalty(g, ev, canPlay); watchLast(g); return ev; }
  if (kind === 'swap'){
    [g.hands[pid], g.hands[target]] = [g.hands[target], g.hands[pid]];
    [pid, target].forEach(p => { delete g.last[p]; });          // new hand, new duty to say it
    ev.target = target; ev.left = g.hands[pid].length;
  }
  const duel = g.order.filter(p => !g.out[p]).length === 2;
  if (kind === 'sub') g.dir = -g.dir;
  if (kind === 'red' || (kind === 'sub' && duel)){  // with two players a substitution also skips
    ev.skipped = nextId(g, pid, canPlay);
    g.turnId = ev.skipped;
  }
  endTurn(g, canPlay);
  watchLast(g);
  return ev;
}
/* Take one card from the deck. If it still leaves nothing to play, the turn passes by itself
   (with hints off the player has to work that out, so they end the turn themselves). */
function draw(g, pid, canPlay){
  if (g.winnerId || g.turnId !== pid || g.drew) return null;
  g.missed[pid] = 0;
  if (g.owed){
    const took = { kind: 'penalty', by: pid, drawn: takeOwed(g) };
    endTurn(g, canPlay);
    watchLast(g);
    return took;
  }
  const ev = { kind: 'draw', by: pid, drawn: drawInto(g, pid, 1) };
  g.drew = true;
  watchLast(g);
  if (g.hints && !canAct(g, pid)){ ev.passed = true; endTurn(g, canPlay); }
  return ev;
}
function pass(g, pid, canPlay){
  if (g.winnerId || g.turnId !== pid || !g.drew) return null;
  g.missed[pid] = 0;
  endTurn(g, canPlay);
  return { kind: 'pass', by: pid };
}
/* Did nothing at all in this turn: it counts as missed. The server removes a player at RULES.missedTurns. */
function timeUp(g, canPlay){
  const by = g.turnId, missed = g.missed[by] = g.drew ? 0 : (g.missed[by] || 0) + 1, penalty = g.owed > 0,
    drawn = g.drew ? 0 : penalty ? takeOwed(g) : drawInto(g, by, 1);
  endTurn(g, canPlay);
  watchLast(g);
  return { kind: penalty ? 'penalty' : 'pass', by, drawn, timeUp: true, missed };
}
/* Player is gone for good: their cards go back in the deck. */
function remove(g, pid, canPlay){
  if (g.out[pid] || g.winnerId) return;
  if (g.turnId === pid){ g.owed = 0; endTurn(g, canPlay); }
  g.out[pid] = true;
  g.deck = shuffle(g.deck.concat(g.hands[pid]), g.rnd);
  g.hands[pid] = [];
  watchLast(g);
  const left = g.order.filter(p => !g.out[p]);
  if (left.length === 1){ g.winnerId = left[0]; g.reason = 'left'; }
}
module.exports = { create, play, draw, pass, timeUp, remove, sayLast, catchLast };
