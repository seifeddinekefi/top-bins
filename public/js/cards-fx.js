/* El Último: what happened, shown on the table. Cards slide from a hand or the deck to where they go,
   and penalties, skips, swaps and "Last card!" get a short moment of their own.
   The page is already up to date when this runs: it only animates, so skipping it never changes the game. */
(function(){
'use strict';
const { t } = window.TB_I18N;
const { $, esc, Sound } = window.TB;
const SLIDE_MS = 340, DEAL_GAP_MS = 55, LAND_MS = 240, MOMENT_MS = 1450;
const EASE = 'cubic-bezier(.2,.75,.3,1)';
const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || !Element.prototype.animate;
const all = sel => Array.from($('og-root').querySelectorAll(sel));
const seat = id => all('.tb-seat').find(el => el.dataset.seat === String(id));
const face = id => { const el = seat(id); return el && el.querySelector('.tb-face'); };
const rectOf = el => (el ? el.getBoundingClientRect() : null);

/* Seats around the table, clockwise in playing order from the bottom. x and y go from -1 to 1;
   the corners are pushed outwards so that the seats keep clear of the cards in the middle. */
function around(players, you){
  const ring = players.filter(p => !p.out), first = Math.max(0, ring.findIndex(p => p.id === you)), n = ring.length;
  const out = v => (Math.abs(v) < 1e-9 ? 0 : Math.sign(v) * Math.pow(Math.abs(v), 0.45)).toFixed(3);
  return ring.map((_, i) => {
    const turn = i / n * 2 * Math.PI;
    return { p: ring[(first + i) % n], x: out(-Math.sin(turn)), y: out(Math.cos(turn)) };
  });
}
/* Who plays after `id`, unless a card changes it. */
function nextOf(players, id, dir){
  const at = players.findIndex(p => p.id === id), n = players.length, ring = [];
  for (let k = 1; k < n; k++){ const p = players[(((at + k * dir) % n) + n) % n]; if (!p.out) ring.push(p); }
  const p = ring.find(q => q.connected) || ring[0];
  return at >= 0 && p ? p.id : null;
}

/* Where everything was before the new state is drawn. */
function before(){
  const deck = $('og-root').querySelector('.fc-deck');
  if (!deck || document.hidden) return null;
  const hand = new Map(all('.cd-hand .fcard').map(el => [el.dataset.uid, rectOf(el)]));
  const table = $('og-root').querySelector('.cd-top .fcard');
  return { hand, played: rectOf($('og-root').querySelector('.cd-hand .fcard.sel')), under: table.outerHTML };
}

/* Move an element that is already in place, starting from another spot. */
function slideFrom(el, from, delay, turn){
  if (!el || !from) return;
  const to = rectOf(el), scale = Math.max(0.2, Math.min(1.2, from.width / to.width));
  const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2;
  el.animate([
    { transform: `translate(${x}px,${y}px) scale(${scale}) rotate(${turn || 0}deg)`, opacity: scale < 0.5 ? 0.3 : 1, zIndex: 5 },
    { transform: 'none', opacity: 1, zIndex: 5 }
  ], { duration: SLIDE_MS, delay: delay || 0, easing: EASE, fill: 'backwards' });
}
/* Face-down cards going from the deck to another player's name. */
function sendCards(id, n){
  const from = rectOf($('og-root').querySelector('.fc-deck')), to = rectOf(face(id));
  if (!from || !to) return;
  for (let i = 0; i < Math.min(n, 6); i++){
    const el = document.createElement('i');
    el.className = 'fx-back';
    el.style.left = from.left + from.width / 2 - 22 + 'px'; el.style.top = from.top + from.height / 2 - 30 + 'px';
    $('fx-layer').appendChild(el);
    const x = to.left + to.width / 2 - from.left - from.width / 2, y = to.top + to.height / 2 - from.top - from.height / 2;
    el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(.3) rotate(${i % 2 ? 40 : -40}deg)`, opacity: 0.4 }],
      { duration: SLIDE_MS + 60, delay: i * 90, easing: 'ease-in', fill: 'both' }).onfinish = () => el.remove();
  }
}

/* The big word over the table. Taps go through it, and the text under the table says the same for screen readers. */
let shown = null, timer = null;
function clear(){ clearTimeout(timer); if (shown) shown.remove(); shown = null; }
function moment(m, me, wait){
  clear();
  const table = rectOf($('og-root').querySelector(m.strip ? '.cd-last' : '.tb-mid'));
  if (!table) return;
  shown = document.createElement('div');
  shown.className = `fx-moment fx-${m.tone}${m.strip ? ' fx-strip' : ''}${me ? ' me' : ''}`;
  const tall = m.strip ? Math.max(34, table.height) : table.height;         // one line of text is too thin for a strip
  shown.style.cssText = `left:${table.left}px;top:${table.top - (tall - table.height) / 2}px;width:${table.width}px;height:${tall}px;--wait:${wait}ms`;
  shown.innerHTML = `<b dir="auto">${esc(m.big)}</b><span dir="auto">${esc(m.small)}</span>`;
  $('fx-layer').appendChild(shown);
  timer = setTimeout(clear, wait + MOMENT_MS);
  if (!me || calm()) return;
  $('og-root').animate([0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 330, delay: wait, easing: 'ease-out' });
}
/* Which events deserve one. strip: it can happen in the middle of someone's turn, so it goes on the line of text
   under the table and never hides the card they have to connect to. `you` is this phone's player; `name` turns an id into a name ("You" for yourself). */
function momentFor(ev, s){
  const takes = (id, n) => (id === s.you ? t('fx.takeYou', { n }) : t('fx.take', { name: s.name(id), n }));
  if (ev.kind === 'play'){
    if (s.kind === 'pen') return ev.took ? { tone: 'hit', big: '+' + ev.took.n, small: takes(ev.took.id, ev.took.n), hit: ev.took.id }
      : { tone: 'hit', big: '+' + s.owed, small: s.turnId === s.you ? t('fx.owedYou', { n: s.owed }) : t('fx.owed', { name: s.name(s.turnId) }), hit: s.turnId };
    if (ev.skipped) return { tone: 'skip', big: s.kind === 'sub' ? '🔄' : '🟥', small: ev.skipped === s.you ? t('fx.skipYou') : t('fx.skip', { name: s.name(ev.skipped) }), hit: ev.skipped };
    if (s.kind === 'sub') return { tone: 'turn', big: '🔄', small: t('fx.reverse') };
    if (ev.target) return { tone: 'swap', big: '🔀', small: `${s.name(ev.by)} ⇄ ${s.name(ev.target)}`, hit: ev.target };
    return null;
  }
  if (ev.kind === 'penalty') return { tone: 'hit', big: '+' + ev.drawn, small: takes(ev.by, ev.drawn), hit: ev.by };
  if (ev.kind === 'caught') return { tone: 'hit', strip: true, big: t('fx.caught'), small: takes(ev.target, ev.drawn), hit: ev.target };
  if (ev.kind === 'wrong') return { tone: 'skip', big: t('fx.wrong'), small: takes(ev.by, ev.drawn), hit: ev.by };
  if (ev.kind === 'last') return { tone: 'last', strip: true, big: t('cd.sayLast'), small: s.name(ev.by) };
  return null;
}
function sounds(ev, s, m){
  if (ev.kind === 'start'){ Sound.whistle('double'); return; }
  if (ev.kind === 'play') Sound.card(calm() ? 0 : LAND_MS / 1000);
  if (m && m.tone === 'hit') Sound.hit(ev.kind === 'play' ? LAND_MS / 1000 : 0, m.hit === s.you);
  else if (m && m.tone === 'swap') Sound.swoosh(0.2);
  else if (ev.kind === 'last') Sound.riser();
  else if (ev.kind === 'wrong') Sound.ooh();
  else if (ev.skipped) Sound.whistle();
  else if (ev.kind === 'draw' || (ev.kind === 'pass' && ev.drawn)) Sound.swoosh(0);
  else if (ev.kind !== 'play') Sound.tick();
}

/* s: { you, turnId, wasTurn, owed, kind, over, name } */
function after(was, ev, s){
  const m = ev.kind && !s.over ? momentFor(ev, s) : null;
  if (ev.kind) sounds(ev, s, m);
  if (s.over){ clear(); return; }
  if (!ev.kind || document.hidden) return;
  if (m) moment(m, m.hit === s.you, ev.kind === 'play' && !calm() ? LAND_MS : 0);       // let the card land first
  if (calm()) return;
  const struck = m && m.hit != null && face(m.hit);
  if (struck) struck.animate([0, -14, 12, -8, 5, 0].map(r => ({ transform: `rotate(${r}deg)` })), { duration: 450, delay: ev.kind === 'play' ? LAND_MS : 0 });
  const root = $('og-root'), deck = rectOf(root.querySelector('.fc-deck')), top = all('.cd-top > .fcard:not(.fc-deck)');
  if (!deck) return;
  if (ev.kind === 'start') all('.cd-hand .fcard').forEach((el, i) => slideFrom(el, deck, i * DEAL_GAP_MS, -12));
  if (!was) return;
  if (ev.kind === 'play'){
    const card = top[top.length - 1], from = (ev.by === s.you && was.played) || rectOf(face(ev.by));
    if (top.length === 1){                       // keep the old card on the table until the new one lands on it
      const old = document.createElement('div');
      old.className = 'fx-under'; old.innerHTML = was.under;
      card.parentNode.insertBefore(old, card);
      old.style.left = card.offsetLeft + 'px'; old.style.top = card.offsetTop + 'px';
      setTimeout(() => old.remove(), SLIDE_MS);
    }
    slideFrom(card, from, 0, ev.by === s.you ? 6 : -14);
  }
  /* New cards in my hand come from the deck, or from the player I swapped with. */
  const swapped = ev.target && ev.kind === 'play' && (ev.by === s.you || ev.target === s.you);
  const source = swapped ? rectOf(face(ev.by === s.you ? ev.target : ev.by)) : deck, wait = ev.kind === 'play' ? LAND_MS : 0;
  all('.cd-hand .fcard').filter(el => swapped || !was.hand.has(el.dataset.uid)).forEach((el, i) => slideFrom(el, source, wait + i * DEAL_GAP_MS, -10));
  const got = ev.took ? [ev.took.id, ev.took.n] : ev.kind === 'caught' ? [ev.target, ev.drawn] : ev.drawn ? [ev.by, ev.drawn] : null;
  if (got && got[0] !== s.you) sendCards(got[0], got[1]);
  if (s.turnId === s.you && s.wasTurn !== s.you){
    const bar = root.querySelector('.turn-banner');
    if (bar) bar.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
  }
}
window.TB_CARDS_FX = { seatRect: id => rectOf(face(id)), around, nextOf, before, after, clear, momentFor };
})();
