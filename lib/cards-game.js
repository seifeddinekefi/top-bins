'use strict';
/* LINK-UP rules engine. Pure game state: no sockets and no timers, so it is easy to test and change.
   A hand holds { uid, id }: uid is unique in the match, id says which card it is. */
const { RULES, CARDS, link, isSpecial, deckList } = require('../public/js/cards-data.js');

function shuffle(a, rnd){
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function create(playerIds, opts){
  const o = opts || {}, rnd = o.random || Math.random;
  const g = {
    order: playerIds.slice(), hands: {}, out: {}, dir: 1, turnId: null, drew: false, missed: {},
    deck: shuffle(deckList().map((id, uid) => ({ uid, id })), rnd), pile: [],
    match: null,            // card id the next card must connect to
    hints: o.hints !== false, winnerId: null, reason: null, rnd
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
function endTurn(g, canPlay){ g.turnId = nextId(g, g.turnId, canPlay); g.drew = false; }

function play(g, pid, uid, canPlay){
  if (g.winnerId || g.turnId !== pid) return null;
  const hand = g.hands[pid], i = hand.findIndex(c => c.uid === uid);
  if (i < 0) return null;
  g.missed[pid] = 0;
  const card = hand[i], how = link(g.match, card.id);
  if (!how){
    if (g.hints) return null;                       // the phone already greys these out
    const drawn = drawInto(g, pid, RULES.wrongCardPenalty);
    const against = g.match;
    endTurn(g, canPlay);
    return { kind: 'wrong', by: pid, card: card.id, against, drawn };
  }
  const against = g.match, kind = CARDS[card.id].kind;
  hand.splice(i, 1);
  g.pile.push(card);
  const ev = { kind: 'play', by: pid, card: card.id, against, link: how, left: hand.length };
  if (kind !== 'red' && kind !== 'sub') g.match = card.id;   // these two leave the card to match unchanged
  if (!hand.length){ g.winnerId = pid; g.reason = 'empty'; return ev; }
  const duel = g.order.filter(p => !g.out[p]).length === 2;
  if (kind === 'sub') g.dir = -g.dir;
  if (kind === 'red' || (kind === 'sub' && duel)){  // with two players a substitution also skips
    ev.skipped = nextId(g, pid, canPlay);
    g.turnId = ev.skipped;
  }
  endTurn(g, canPlay);
  return ev;
}
/* Take one card from the deck. If it still leaves nothing to play, the turn passes by itself
   (with hints off the player has to work that out, so they end the turn themselves). */
function draw(g, pid, canPlay){
  if (g.winnerId || g.turnId !== pid || g.drew) return null;
  g.missed[pid] = 0;
  const ev = { kind: 'draw', by: pid, drawn: drawInto(g, pid, 1) };
  g.drew = true;
  if (g.hints && !g.hands[pid].some(c => link(g.match, c.id))){ ev.passed = true; endTurn(g, canPlay); }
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
  const by = g.turnId, missed = g.missed[by] = g.drew ? 0 : (g.missed[by] || 0) + 1, drawn = g.drew ? 0 : drawInto(g, by, 1);
  endTurn(g, canPlay);
  return { kind: 'pass', by, drawn, timeUp: true, missed };
}
/* Player is gone for good: their cards go back in the deck. */
function remove(g, pid, canPlay){
  if (g.out[pid] || g.winnerId) return;
  if (g.turnId === pid) endTurn(g, canPlay);
  g.out[pid] = true;
  g.deck = shuffle(g.deck.concat(g.hands[pid]), g.rnd);
  g.hands[pid] = [];
  const left = g.order.filter(p => !g.out[p]);
  if (left.length === 1){ g.winnerId = left[0]; g.reason = 'left'; }
}
module.exports = { create, play, draw, pass, timeUp, remove };
