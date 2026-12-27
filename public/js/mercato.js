/* MERCATO, the auction game: everything the phone draws. The rules live on the server (lib/mercato-game.js).
   online.js owns the connection and the page around it, and hands both over in setup(). */
(function(){
'use strict';
const { t, L, getLang } = window.TB_I18N;
const TB = window.TB;
const KITS = window.TB_CARDS.NATION_KITS;
const { esc, crestHTML, initials, Sound, Confetti, loadJSON, saveJSON } = TB;
const STEPS = [1, 3, 5], POS = ['GK', 'DF', 'MF', 'FW'];
const SHAPE = { 5: { GK: 1, DF: 1, MF: 2, FW: 1 }, 7: { GK: 1, DF: 2, MF: 2, FW: 2 }, 11: { GK: 1, DF: 4, MF: 3, FW: 3 } };
const PLAY_MS = 8000, FINAL_MS = 11000;              // how long the 90 minutes take on screen
const GUARD_MS = 220;                                // a tap this soon after the price moved was meant for the old price
const BEST = 'rakcha_mercato_best_v1', OPEN = 'rakcha_mercato_open_v1';

let net, send, api;                                  // from online.js
const fresh = () => ({ players: [], phase: null, cards: {}, lot: null, cup: null, offset: 0, sent: null, movedAt: 0, trail: [], note: '', half: '', heard: 0, overKey: '' });
let s = fresh();

const money = n => t('mk.m', { n });
const nameOf = id => { const c = s.cards[id]; return c ? (getLang() === 'ar' ? c.ar : c.en) : ''; };
const who = id => { const p = s.players.find(x => x.id === id); return !p ? '' : id === net.you ? t('g.you') : '\u2068' + p.name + '\u2069'; };      // the marks keep mixed Arabic and English in order
const me = () => s.players.find(p => p.id === net.you);
const now = () => Date.now() + s.offset;
const posName = pos => t(`mk.pos${pos}`);
const el = id => document.getElementById(id);

/* ============================================================
   MESSAGES
   ============================================================ */
function onState(m){
  const ev = m.event || {}, was = s.phase, lotWas = s.lot && s.lot.n;
  (m.cards || []).forEach(c => { s.cards[c.id] = c; });
  delete m.cards;
  Object.assign(s, m, { offset: m.now - Date.now(), sent: null });
  if (!s.lot || s.lot.n !== lotWas || s.phase !== 'bid') s.note = '';
  if (s.lot && s.phase === 'bid' && was !== 'bid') s.movedAt = 0;
  if (s.lot && s.lot.n !== lotWas) s.trail = s.lot.by ? [[s.lot.by, s.lot.price]] : [];
  if (s.phase !== was || ev.kind === 'round') s.heard = 0;
  document.querySelectorAll('.mk-fly').forEach(e => e.remove());
  if (ev.kind === 'start') Sound.whistle('double');
  else if (ev.kind === 'open') Sound.pop();
  else if (ev.kind === 'sold'){ Sound.hammer(); if (ev.by === net.you) setTimeout(() => Sound.lock(), 260); }
  else if (ev.kind === 'unsold') Sound.tick();
  else if (ev.kind === 'round' || ev.kind === 'final') Sound.whistle('double');
  else if (ev.kind === 'free' && ev.by === net.you) Sound.lock();
  if (s.lot) TB.seen.add('mercato', s.lot.id);
}
/* A bid only changes the price, so only that part of the page changes: buttons stay where the finger is. */
function onBid(m){
  if (!s.lot || s.lot.n !== m.n || s.phase !== 'bid') return;
  const before = s.lot.by;
  Object.assign(s.lot, { price: m.price, by: m.by, outs: m.outs });
  Object.assign(s, { endsAt: m.endsAt, lasts: m.lasts, offset: m.now - Date.now(), sent: null });
  if (m.event.kind === 'bid'){
    s.movedAt = Date.now(); s.trail.push([m.by, m.price]);
    s.note = before === net.you ? t('mk.outbid', { name: who(m.by) }) : '';
    if (m.by === net.you) Sound.pop(); else if (before === net.you) Sound.ooh(); else Sound.key();
  }
  drawBid(m.event.kind === 'bid');
}
function onNo(m){
  s.sent = null;
  if (m.stale) s.note = t('mk.moved');
  if (s.phase === 'bid') drawBid(false); else api.render();
}
function onSkip(m){ s.skips = m.n; const b = el('mk-skip'); if (b && b.disabled) b.textContent = t('mk.skipWait'); }

/* ============================================================
   SMALL PIECES
   ============================================================ */
function clockHTML(){ return '<div class="mk-clock" aria-hidden="true"><i id="mk-clock"></i></div>'; }
function rateHTML(c){ return `<span class="mk-rate lv-${c.level || 'hid'}">${c.r == null ? '?' : c.r}</span>`; }
function clubsHTML(c, most){
  return c.clubs.slice(0, most).map(x => `<span>${esc(x[getLang() === 'ar' ? 1 : 0])}</span>`).join('') + (c.clubs.length > most ? `<span>+${c.clubs.length - most}</span>` : '');
}
/* One of the three to choose from for a last empty place. */
function footballerHTML(id){
  const c = s.cards[id]; if (!c) return '';
  return `${rateHTML(c)}<div class="mk-who"><b class="mk-name" dir="auto">${esc(nameOf(id))}</b>
      <span class="mk-from">${esc(posName(c.pos))} · ${esc(c.nat[getLang() === 'ar' ? 1 : 0])}</span></div>
    <div class="mk-clubs">${clubsHTML(c, 5)}</div>`;
}
/* A manager's places: the footballers they have, then the empty ones. */
function squadHTML(p, prices){
  return POS.map(pos => {
    const have = p.team.filter(x => s.cards[x[0]] && s.cards[x[0]].pos === pos), rows = have.map(([id, paid]) =>
      `<li class="mk-slot"><small>${esc(t(`mk.${pos}`))}</small><b dir="auto">${esc(nameOf(id))}</b>${prices ? `<i>${esc(money(paid))}</i>` : ''}</li>`);
    for (let i = 0; i < p.left[pos]; i++) rows.push(`<li class="mk-slot empty${(s.phase === 'bid' || s.phase === 'look') && s.lot.pos === pos ? ' now' : ''}"><small>${esc(t(`mk.${pos}`))}</small><b>${esc(t('mk.empty'))}</b></li>`);
    return rows.join('');
  }).join('');
}
const empty = p => POS.reduce((n, pos) => n + p.left[pos], 0);
function stateOf(p){
  const lot = s.lot;
  if (s.phase === 'free') return s.players.some(x => empty(x)) && empty(p) ? 'choosing' : 'full';
  if (!lot || !p.left[lot.pos]) return lot && lot.by === p.id ? 'top' : 'full';
  if (lot.by === p.id) return 'top';
  return lot.outs.includes(p.id) || p.max <= lot.price - (lot.by ? 0 : 1) ? 'out' : '';
}
function managersHTML(){
  const others = s.players.filter(p => p.id !== net.you);
  return `<div class="mk-managers${others.length > 3 ? ' many' : ''}" id="mk-managers">${others.map(managerHTML).join('')}</div>`;
}
function managerHTML(p){
  const st = stateOf(p), all = s.size, have = all - empty(p);
  return `<div class="mk-man ${st}${p.connected || p.bot ? '' : ' away'}">${crestHTML(p, 'crest-sm')}<div><b dir="auto">${p.bot || p.auto ? '🤖 ' : ''}${esc(p.name)}</b>
      <small>${esc(money(p.money))} · ${have}/${all}</small></div>${st ? `<em>${esc(t(`mk.st_${st}`))}</em>` : ''}</div>`;
}

/* ============================================================
   THE AUCTION
   ============================================================ */
const nextPrice = step => (s.lot.by ? s.lot.price + step : s.lot.price + (step === 1 ? 0 : step));
function shirtHTML(id){
  const c = s.cards[id], k = KITS[c.kit] || ['trim', '#ffffff', '#1d5c3b', '#1d5c3b'];
  return `<span class="art shirt" aria-hidden="true"><i class="k-${k[0]}" style="--a:${k[1]};--b:${k[2]};--ink:${k[3]}">${esc(initials(c.en))}</i></span>`;
}
/* The other managers sit in an arc around the stage. The one with the highest bid holds up the price. */
function seatsHTML(){
  const others = s.players.filter(p => p.id !== net.you), mid = (others.length - 1) / 2;
  return others.map((p, i) => {
    const st = stateOf(p), top = st === 'top', drop = mid ? Math.pow((i - mid) / mid, 2) : 0;
    return `<div class="mk-seat ${st}${p.connected || p.bot ? '' : ' away'}" data-seat="${p.id}" style="--drop:${drop.toFixed(2)}">
      <span class="mk-paddle">${top ? esc(money(s.lot.price)) : st === 'out' ? '✋' : st === 'full' ? '✓' : ''}</span>
      ${crestHTML(p, 'crest-sm')}<b dir="auto">${esc(p.name)}</b><small>${esc(money(p.money))}</small>${st ? `<span class="sr">${esc(t(`mk.st_${st}`))}</span>` : ''}</div>`;
  }).join('');
}
function leadHTML(){
  const lot = s.lot, p = lot.by && s.players.find(x => x.id === lot.by);
  if (!p) return `<b>${esc(t(s.phase === 'look' ? 'mk.getReady' : s.phase === 'sold' ? 'mk.unsoldSub' : 'mk.nobody'))}</b>`;
  return `<small>${esc(t('mk.topBid'))}</small><b class="mk-leader">${crestHTML(p, 'crest-sm')}<span dir="auto">${esc(who(p.id))}</span></b>
    <span class="mk-trail">${s.trail.slice(-4, -1).reverse().map(([id, n]) => `<i>${esc(who(id))} ${esc(money(n))}</i>`).join('')}</span>`;
}
/* Why I can't bid now, or '' when I can. */
function blocked(){
  const p = me(), lot = s.lot;
  if (!p) return t('mk.watching');
  if (!p.left[lot.pos]) return t('mk.havePos', { pos: posName(lot.pos) });
  if (lot.by === net.you) return t('mk.youLead');
  if (lot.outs.includes(net.you)) return t('mk.youOut');
  if (p.max < nextPrice(1)) return t('mk.tooDear', { n: money(p.max) });
  return '';
}
function auctionHTML(){
  const p = me(), lot = s.lot, c = s.cards[lot.id], sold = s.phase === 'sold', fit = s.fit;
  const stamp = !sold ? '' : `<div class="mk-stamp${lot.by === net.you ? ' mine' : ''}" role="status"><span class="mk-hammer" aria-hidden="true">🔨</span><b>${esc(t(lot.by ? 'mk.sold' : 'mk.unsold'))}</b><span>${esc(lot.by ? t(lot.by === net.you ? 'mk.soldYou' : 'mk.soldTo', { name: who(lot.by), n: money(lot.price) }) : t('mk.unsoldSub'))}</span></div>`;
  return `<div class="mk-room">
    <div class="mk-seats" id="mk-managers">${seatsHTML()}</div>
    <div class="mk-stage lv-${c.level || 'hid'} ${s.phase}">
      <div class="mk-stage-top"><span>${esc(t('mk.lot', { n: lot.n + 1, total: s.total }))}</span>${fit ? `<span class="mk-fit">🔗 ${esc(t(fit === 1 ? 'mk.fit1' : 'mk.fit', { n: fit }))}</span>` : ''}</div>
      <div class="mk-star" id="mk-star">
        <div class="mk-podium">${shirtHTML(lot.id)}${rateHTML(c)}</div>
        <div class="mk-who"><b class="mk-name" dir="auto">${esc(nameOf(lot.id))}</b><span class="mk-from">${esc(posName(c.pos))} · ${esc(c.nat[getLang() === 'ar' ? 1 : 0])}</span>
          <div class="mk-clubs">${clubsHTML(c, 4)}</div></div>
      </div>
      <div class="mk-block" id="mk-block"><div class="mk-ring" id="mk-ring"><b id="mk-price" aria-live="polite"></b><small id="mk-secs"></small></div><div class="mk-lead" id="mk-lead"></div></div>
      ${stamp}
    </div></div>
    <p class="mk-note" id="mk-note" role="status"></p>
    ${p ? `<div class="mk-acts" id="mk-acts">${STEPS.map(n => `<button class="btn ${n === 1 ? 'btn-gold' : 'btn-ghost'}" type="button" data-act="mk-bid" data-step="${n}"><b></b><small></small></button>`).join('')}
      <button class="btn btn-ghost mk-out" type="button" data-act="mk-pass"><b aria-hidden="true">✋</b><small>${esc(t('mk.out'))}</small></button></div>
    <div class="panel mk-mine"><ul class="mk-squad" id="mk-squad">${squadHTML(p)}</ul></div>` : ''}`;
}
/* The buttons stay the same elements while the price moves; only their words change. */
function drawBid(pop){
  const ring = el('mk-ring'), acts = el('mk-acts'); if (!ring) return;
  const why = s.phase === 'sold' ? '' : blocked(), p = me(), live = s.phase === 'bid';
  el('mk-price').textContent = money(s.lot.price);
  el('mk-lead').innerHTML = leadHTML();
  el('mk-block').classList.toggle('mine', s.lot.by === net.you);
  if (pop){ ring.classList.remove('pop'); void ring.offsetWidth; ring.classList.add('pop'); }
  if (acts){
    acts.querySelectorAll('[data-step]').forEach(b => {
      const step = Number(b.dataset.step), n = nextPrice(step);
      b.children[0].textContent = money(n);
      b.children[1].textContent = s.lot.by || step > 1 ? '+' + step : t('mk.open');
      b.disabled = !live || !!why || !!s.sent || n > p.max;
    });
    acts.querySelector('.mk-out').disabled = !live || !p.left[s.lot.pos] || s.lot.by === net.you || s.lot.outs.includes(net.you) || !!s.sent;
  }
  el('mk-note').textContent = s.note || why || (p ? (empty(p) ? t('mk.money', { n: money(p.money), max: money(p.max) }) : t('mk.teamFull')) : '');
  el('mk-note').classList.toggle('hot', !!s.note);
  el('mk-managers').innerHTML = seatsHTML();
}
/* The ring around the price: it fills during the first look, then empties while people can bid. */
function ringTick(){
  const ring = el('mk-ring'); if (!ring || s.phase === 'sold') return;
  const left = Math.max(0, s.endsAt - now()), part = Math.min(1, left / s.lasts), secs = Math.ceil(left / 1000), look = s.phase === 'look';
  const calm = s.lasts > 2500, call = !look && s.lot.by && calm && left < 3600 ? (left < 1800 ? 'mk.twice' : 'mk.once') : '';
  ring.style.setProperty('--p', (look ? 1 - part : part).toFixed(3));
  ring.classList.toggle('late', !look && left < 3600);
  const key = secs + call + look;
  if (s.half === key) return;
  s.half = key;
  el('mk-secs').textContent = look ? t('mk.opens') + ' ' + secs : call ? t(call) : TB.secs(secs);
  if (calm && left > 0 && (look || secs <= 3) && me()) Sound.tick();
}
/* The shirt flies to whoever bought him. */
function flyToBuyer(){
  const shirt = document.querySelector('.mk-stage.sold .art'), buyer = s.lot.by === net.you ? el('mk-squad') : document.querySelector(`[data-seat="${s.lot.by}"]`);
  if (!s.lot.by || s.flown === s.lot.n || !shirt || !buyer || !shirt.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  s.flown = s.lot.n;
  const a = shirt.getBoundingClientRect(), b = buyer.getBoundingClientRect(), copy = shirt.cloneNode(true);
  copy.classList.add('mk-fly');
  Object.assign(copy.style, { left: a.left + 'px', top: a.top + 'px' });
  copy.style.setProperty('--art', a.width + 'px');
  document.body.appendChild(copy);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
  copy.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 40}px) scale(1.1)` }, { transform: `translate(${dx}px,${dy}px) scale(.3)`, opacity: 0.4 }], { duration: 800, delay: 650, easing: 'ease-in', fill: 'both' });
  setTimeout(() => copy.remove(), 1500);
}

/* ---------------- The last empty places ---------------- */
function freeHTML(){
  const p = me(), left = s.players.filter(x => empty(x)), names = left.filter(x => x.id !== net.you).map(x => x.name).join(getLang() === 'ar' ? '، ' : ', ');
  return `<div class="mk-top"><span class="chip chip-main">${esc(t('mk.freeChip'))}</span></div>${clockHTML()}
    ${s.offer ? `<h2 class="ms-title">${esc(t('mk.freeTitle', { pos: posName(s.cards[s.offer[0]].pos) }))}</h2><p class="mk-note">${esc(t('mk.freeSub'))}</p>
      <div class="mk-offers">${s.offer.map(id => `<button type="button" class="panel mk-lot lv-${s.cards[id].level || 'hid'}" data-act="mk-pick" data-pid="${id}" ${s.sent ? 'disabled' : ''}>${footballerHTML(id)}</button>`).join('')}</div>`
    : `<div class="panel wait-panel"><p class="wait-note">${esc(t('mk.freeWait', { names }))}</p></div>`}
    ${p ? `<div class="panel mk-mine"><ul class="mk-squad">${squadHTML(p)}</ul></div>` : ''}${managersHTML()}`;
}

/* ============================================================
   THE CUP
   ============================================================ */
function teamHTML(p, i){
  return `<div class="panel mk-team${p.id === net.you ? ' you' : ''}"><div class="mk-team-head">${i ? `<b class="cup-rank">${i}</b>` : ''}${crestHTML(p, 'crest-sm')}<b dir="auto">${esc(who(p.id))}</b><span class="mk-total">${p.total == null ? '' : p.total}</span></div>
      <small class="mk-from">${esc(t('mk.made', { r: p.rating, b: p.bonus }))}</small><ul class="mk-squad">${squadHTML(p, true)}</ul></div>`;
}
const strongest = () => s.players.slice().sort((a, b) => b.total - a.total);
function teamsHTML(){
  return `<div class="mk-top"><span class="chip chip-main">${esc(t('mk.teams'))}</span></div>${clockHTML()}
    <p class="mk-note">${esc(t('mk.teamsSub'))}</p>${skipHTML()}<div class="mk-teams">${strongest().map(p => teamHTML(p)).join('')}</div>`;
}
/* The stage goes along, so a late tap never skips the next round. */
const stageKey = () => s.phase + (s.cup ? s.cup.round : 0);
function skipHTML(){
  if (!me()) return '';
  return `<button class="btn btn-ghost mk-skip" id="mk-skip" type="button" data-act="mk-skip" ${s.skipped === stageKey() ? 'disabled' : ''}>${esc(t(s.skipped === stageKey() ? 'mk.skipWait' : 'mk.skip'))}</button>`;
}
/* The minute on screen: 0 to 90, then 91 when the match is over and 92 once the penalties are shown. */
function minute(){
  const ran = s.lasts - (s.endsAt - now()), length = (s.phase === 'final' ? FINAL_MS : PLAY_MS) * Math.min(1, s.lasts / (s.phase === 'final' ? 17000 : 12000));
  if (ran >= length + (s.lasts - length) / 3) return 92;
  return ran >= length ? 91 : Math.max(0, Math.floor(ran / length * 90));
}
function matchHTML(m, min, big){
  const goals = m.goals.filter(g => g.min <= min), side = k => goals.filter(g => g.side === k), p = id => s.players.find(x => x.id === id) || { name: '?', color: 0 };
  const list = k => `<ul>${side(k).map(g => `<li><span dir="auto">${esc(nameOf(g.id))}</span> ${g.min}′</li>`).join('')}</ul>`;
  const last = goals[goals.length - 1], hot = last && min <= 90 && min - last.min < 6;
  return `<div class="mk-match${big ? ' big' : ''}${m.a === net.you || m.b === net.you ? ' you' : ''}${hot ? ' goal' : ''}">
      <div class="mk-side">${crestHTML(p(m.a), 'crest-sm')}<b dir="auto">${esc(who(m.a))}</b></div>
      <span class="mk-score" dir="ltr">${isRTL() ? side(1).length : side(0).length} – ${isRTL() ? side(0).length : side(1).length}</span>
      <div class="mk-side away">${crestHTML(p(m.b), 'crest-sm')}<b dir="auto">${esc(who(m.b))}</b></div>
      ${big ? `${list(0)}${list(1)}` : ''}${m.pens && min >= 92 ? `<p class="mk-pens">${esc(t('mk.pens', { a: Math.max(...m.pens), b: Math.min(...m.pens), name: who(m.pens[0] > m.pens[1] ? m.a : m.b) }))}</p>` : m.pens && min === 91 ? `<p class="mk-pens">${esc(t('mk.pensNow'))}</p>` : ''}
    </div>`;
}
const isRTL = () => window.TB_I18N.isRTL();
const mine = m => m.a === net.you || m.b === net.you;
function liveHTML(min){
  const list = s.cup.now.slice().sort((a, b) => mine(b) - mine(a));
  return `<div class="mk-min">${min > 90 ? esc(t('mk.fullTime')) : min + '′'}</div>${list.map((m, i) => matchHTML(m, min, i === 0 && (mine(m) || list.length === 1))).join('')}`;
}
function tableHTML(rows, top){
  return `<div class="panel mk-table"><table><thead><tr><th></th><th class="n">${esc(t('mk.thTeam'))}</th><th>${esc(t('mk.thP'))}</th><th>${esc(t('mk.thGD'))}</th><th>${esc(t('mk.thPts'))}</th></tr></thead><tbody>${rows.map((r, i) => {
    const p = s.players.find(x => x.id === r.id) || {}, gd = r.gf - r.ga;
    return `<tr class="${r.id === net.you ? 'you' : ''}${top && i < 2 ? ' up' : ''}"><td>${i + 1}</td><td class="n" dir="auto">${p.bot ? '🤖 ' : ''}${esc(who(r.id))}</td><td>${r.p}</td><td dir="ltr">${gd > 0 ? '+' + gd : gd}</td><td><b>${r.pts}</b></td></tr>`;
  }).join('')}</tbody></table>${top ? `<small>${esc(t('mk.topTwo'))}</small>` : ''}</div>`;
}
function cupViewHTML(){
  const final = s.phase === 'final', min = minute();
  return `<div class="mk-top"><span class="chip chip-main">${esc(final ? t('mk.final') : t('mk.round', { n: s.cup.round, total: s.cup.rounds }))}</span></div>
    <div class="panel mk-live${final ? ' final' : ''}" id="mk-live">${liveHTML(min)}</div>${skipHTML()}
    ${final ? '' : `<div id="mk-table">${tableHTML(min > 90 ? s.cup.table : s.cup.before, true)}</div>`}`;
}

/* ============================================================
   THE END
   ============================================================ */
/* What nearly happened, from this phone's side. */
function nearLine(){
  const f = s.cup.now[0], my = s.cup.table.find(r => r.id === net.you);
  if (!my) return '';
  if (mine(f)){
    const own = f.a === net.you ? [f.ga, f.gb] : [f.gb, f.ga], won = s.winnerId === net.you;
    if (s.perfect.includes(net.you)) return t('mk.perfect', { n: s.cup.rounds + 1 });
    if (f.pens) return t(won ? 'mk.wonPens' : 'mk.lostPens', { a: Math.max(...f.pens), b: Math.min(...f.pens) });
    return t(won ? 'mk.wonFinal' : 'mk.lostFinal', { a: Math.max(...own), b: Math.min(...own) });
  }
  const gap = s.cup.table[1].pts - my.pts;
  return gap === 0 ? t('mk.missGoals') : t(gap === 1 ? 'mk.miss1' : 'mk.miss', { n: gap });
}
function overHTML(){
  const w = s.players.find(p => p.id === s.winnerId) || { name: '?' }, alone = s.players.filter(p => !p.bot).length === 1, best = loadBest();
  const deal = (k, d) => `<li><small>${esc(t(k))}</small><b dir="auto">${esc(nameOf(d.id))}</b><span>${esc(t('mk.dealBy', { name: who(d.by), n: money(d.paid) }))}</span></li>`;
  return `<div class="final-hero">
      <p class="kicker">${esc(t('home.mkTitle'))}</p><div class="trophy" aria-hidden="true">🏆</div>
      <h1 class="final-name">${esc(s.winnerId === net.you ? t('mk.youWin') : t('cd.wins', { name: w.name }))}</h1>
      <p class="final-quip">${esc(nearLine())}</p>
      ${alone && me() ? `<p class="mk-best">${esc(t('mk.best', { n: best.cups, p: best.perfect, s: best.streak }))}</p>` : ''}
    </div>
    ${net.cup && net.cup.table.some(r => r.champion) ? '' : api.podium()}
    <div class="panel mk-live final">${matchHTML(s.cup.now[0], 92, true)}</div>
    ${s.deals ? `<div class="panel"><h3 class="panel-title">${esc(t('mk.deals'))}</h3><ul class="mk-deals">${deal('mk.dealBest', s.deals.best)}${s.deals.worst ? deal('mk.dealWorst', s.deals.worst) : ''}</ul></div>` : ''}
    ${tableHTML(s.cup.table)}
    ${api.after(s.players)}
    <details class="set-how"><summary>${esc(t('mk.teams'))}</summary><div class="mk-teams">${strongest().map(p => teamHTML(p)).join('')}</div></details>`;
}
/* Against computers only: cups won, perfect runs and the winning streak, kept on this phone. */
function loadBest(){ return Object.assign({ cups: 0, perfect: 0, streak: 0, last: '' }, loadJSON(BEST, null)); }
function remember(){
  const r = net.result, b = loadBest();
  if (!r || r.people > 1 || net.watching || b.last === r.id) return;
  b.last = r.id;
  if (s.winnerId === net.you){ b.cups++; b.streak++; } else b.streak = 0;
  if (s.perfect.includes(net.you)) b.perfect++;
  saveJSON(BEST, b);
}
function celebrate(){
  const key = (net.result && net.result.id) || 'over';
  if (s.overKey === key) return;
  s.overKey = key; remember();
  if (s.winnerId === net.you){ Sound.win(); Confetti.burst({ count: 130, x: 0.5, y: 0.3, power: 14, life: 2.6 }); } else Sound.ooh();
}

/* ============================================================
   DRAWING, CLOCK, TAPS
   ============================================================ */
function html(){
  switch (s.phase){
    case 'look': case 'bid': case 'sold': return auctionHTML();
    case 'free': return freeHTML();
    case 'teams': return teamsHTML();
    case 'round': case 'final': return cupViewHTML();
    case 'over': celebrate(); return overHTML();
    default: return '';
  }
}
function drawn(){ s.half = ''; if (['look', 'bid', 'sold'].includes(s.phase)) drawBid(false); if (s.phase === 'sold') flyToBuyer(); tick(); }
function tick(){
  const bar = el('mk-clock');
  if (bar && s.endsAt){
    const left = Math.max(0, s.endsAt - now());
    bar.style.transform = `scaleX(${Math.min(1, left / s.lasts).toFixed(3)})`;
    bar.classList.toggle('late', left < 2500);
  }
  if (s.phase === 'look' || s.phase === 'bid') ringTick();
  if (s.phase !== 'round' && s.phase !== 'final') return;
  const min = minute(), live = el('mk-live');
  if (!live || s.half === min) return;
  s.half = min;
  live.innerHTML = liveHTML(min);
  const goals = s.cup.now.filter(m => mine(m) || s.phase === 'final').flatMap(m => m.goals.filter(g => g.min <= min).map(g => ({ g, m })));
  if (goals.length > s.heard){
    const { g, m } = goals[goals.length - 1];
    if (min <= 90){ if (mine(m) && (g.side ? m.b : m.a) !== net.you) Sound.ooh(); else Sound.lock(); }
    s.heard = goals.length;
  }
  if (min > 90 && el('mk-table')) el('mk-table').innerHTML = tableHTML(s.cup.table, true);
}
function click(act, b){
  if (act === 'mk-bid'){
    if (s.phase !== 'bid' || s.sent) return true;
    if (Date.now() - s.movedAt < GUARD_MS){ s.note = t('mk.moved'); drawBid(false); return true; }
    s.sent = send({ type: 'mkBid', n: s.lot.n, seen: s.lot.price, step: Number(b.dataset.step) });
    s.note = ''; drawBid(false);
  } else if (act === 'mk-pass'){
    if (s.sent) return true;
    Sound.key(); s.sent = send({ type: 'mkPass', n: s.lot.n }); s.note = ''; drawBid(false);
  } else if (act === 'mk-pick'){
    if (s.sent) return true;
    s.sent = send({ type: 'mkPick', pid: b.dataset.pid }); Sound.pop(); api.render();
  } else if (act === 'mk-skip'){
    s.skipped = stageKey(); Sound.pop(); b.disabled = true; b.textContent = t('mk.skipWait');
    send({ type: 'mkSkip', stage: s.skipped });
  } else return false;
  return true;
}

/* ============================================================
   PRIVATE UNTIL THE OWNER SAYS SO
   ?mercato=1 opens the game once and keeps its tile on this phone's home page. To launch it for everybody,
   make isOpen() return true.
   ============================================================ */
function isOpen(){ return loadJSON(OPEN, false) === true; }
function unlock(){
  const q = new URLSearchParams(location.search), asked = q.get('mercato') === '1';
  if (asked){ saveJSON(OPEN, true); history.replaceState(history.state, '', location.pathname); }
  const show = isOpen();
  el('tile-mercato').hidden = !show; el('on-game-mercato').hidden = el('on-game-mercato').disabled = !show;
  if (asked && TB.screen() === 'screen-home') el('tile-mercato').click();
}
document.addEventListener('DOMContentLoaded', unlock);

window.TB_MERCATO = {
  SHAPE, isOpen, onState, onBid, onNo, onSkip, html, drawn, tick, click,
  setup(o){ net = o.net; send = o.send; api = o; },
  reset(){ s = fresh(); },
  players: () => s.players,
  going: () => !!s.phase && s.phase !== 'over',
  note: p => t('mk.strength', { n: p.total })
};
})();
