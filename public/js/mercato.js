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
const GUARD_MS = 220;                                // a tap this soon after the price moved was meant for the old price
const BEST = 'rakcha_mercato_best_v1', RECORDS = window.TB_MERCATO_RECORDS;

let net, send, api;                                  // from online.js
const fresh = () => ({ players: [], phase: null, cards: {}, lot: null, cup: null, offset: 0, sent: null, movedAt: 0, trail: [], note: '', half: '', overKey: '' });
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
  document.querySelectorAll('.mk-fly').forEach(e => e.remove());
  if (ev.kind === 'start') Sound.whistle('double');
  else if (ev.kind === 'open') Sound.pop();
  else if (ev.kind === 'sold'){ Sound.hammer(); if (ev.by === net.you) setTimeout(() => Sound.lock(), 260); }
  else if (ev.kind === 'unsold') Sound.tick();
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
  return c.clubs.slice(0, most).map(x => `<span>${esc(x[getLang() === 'ar' ? 1 : 0])}</span>`).join('') + (c.clubs.length > most ? `<span dir="ltr">+${c.clubs.length - most}</span>` : '');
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
const shirtHTML = id => shirtOf(s.cards[id]);
function shirtOf(c){
  const k = KITS[c.kit] || ['trim', '#ffffff', '#1d5c3b', '#1d5c3b'];
  return window.TB_ART.shirt(k, initials(c.en));
}
/* The other managers sit in an arc around the stage. The one with the highest bid holds up the price. */
function seatsHTML(){
  const others = s.players.filter(p => p.id !== net.you), mid = (others.length - 1) / 2;
  return others.map((p, i) => {
    const st = stateOf(p), top = st === 'top', drop = mid ? Math.pow((i - mid) / mid, 2) : 0;
    return `<div class="mk-seat ${st}${p.connected || p.bot ? '' : ' away'}" data-seat="${p.id}" style="--drop:${drop.toFixed(2)}">
      <span class="mk-paddle">${top ? esc(money(s.lot.price)) : st === 'out' ? '✋' : st === 'full' ? '✓' : ''}</span>
      ${crestHTML(p, 'crest-sm')}<b dir="auto">${esc(p.name)}</b><small class="mk-cash">${esc(money(p.money))}</small>${st ? `<span class="sr">${esc(t(`mk.st_${st}`))}</span>` : ''}</div>`;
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
    ${p ? `<div class="mk-dock"><div class="mk-wallet" id="mk-wallet"></div><div class="mk-acts" id="mk-acts">${STEPS.map(n => `<button class="btn ${n === 1 ? 'btn-gold' : 'btn-ghost'}" type="button" data-act="mk-bid" data-step="${n}"><b></b><small></small></button>`).join('')}
      <button class="btn btn-ghost mk-out" type="button" data-act="mk-pass"><b aria-hidden="true">✋</b><small>${esc(t('mk.out'))}</small></button></div></div>` : ''}
    <p class="mk-note" id="mk-note" role="status"></p>
    ${p ? `<div class="panel mk-mine"><ul class="mk-squad" id="mk-squad">${squadHTML(p)}</ul></div>` : ''}`;
}
/* My money is always on screen, right above the buttons: what I have, and how far I can go for this footballer. */
function walletHTML(p){
  const lot = s.lot, lead = lot.by === net.you && s.phase !== 'sold', paid = s.phase === 'sold' && lot.by === net.you;
  const side = !empty(p) ? ['', t('mk.teamFull')] : lead ? [t('mk.ifYours'), money(p.money - lot.price)] : [t('mk.upTo'), money(p.max)];
  return `<span class="mk-purse"><i aria-hidden="true">💰</i><span><small>${esc(t('mk.yours'))}</small><b>${esc(money(p.money))}</b></span>${paid ? `<em>${esc('\u2066−\u2069' + money(lot.price))}</em>` : ''}</span>
    <span class="mk-upto"><small>${esc(side[0])}</small><b>${esc(side[1])}</b></span>`;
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
      b.children[1].textContent = s.lot.by || step > 1 ? '\u2066+' + step + '\u2069' : t('mk.open');
      b.disabled = !live || !!why || !!s.sent || n > p.max;
    });
    acts.querySelector('.mk-out').disabled = !live || !p.left[s.lot.pos] || s.lot.by === net.you || s.lot.outs.includes(net.you) || !!s.sent;
  }
  el('mk-note').textContent = s.note || why;
  if (p){
    const box = el('mk-wallet'), html = walletHTML(p);
    if (s.wallet !== html || !box.firstChild) box.innerHTML = s.wallet = html;
  }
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
   THE CUP (drawn by mercato-cup.js)
   ============================================================ */
const show = window.TB_MERCATO_CUP.create({ state: () => s, net: () => net, now, nameOf, who, money, shirtHTML, squadHTML, clockHTML, skipHTML });
/* The stage goes along, so a late tap never skips the next round. */
const stageKey = () => s.phase + (s.cup ? s.cup.round : 0);
function skipHTML(){
  if (!me()) return '';
  return `<button class="btn btn-ghost mk-skip" id="mk-skip" type="button" data-act="mk-skip" ${s.skipped === stageKey() ? 'disabled' : ''}>${esc(t(s.skipped === stageKey() ? 'mk.skipWait' : 'mk.skip'))}</button>`;
}

/* ============================================================
   THE END
   ============================================================ */
/* What nearly happened, from this phone's side. */
function nearLine(){
  const f = s.cup.now[0], my = s.cup.table.find(r => r.id === net.you);
  if (!my) return '';
  if (show.mine(f)){
    const own = f.a === net.you ? [f.ga, f.gb] : [f.gb, f.ga], won = s.winnerId === net.you;
    if (s.perfect.includes(net.you)) return t('mk.perfect', { n: s.cup.rounds + 1 });
    if (f.pens) return t(won ? 'mk.wonPens' : 'mk.lostPens', { a: Math.max(...f.pens), b: Math.min(...f.pens) });
    return t(won ? 'mk.wonFinal' : 'mk.lostFinal', { a: Math.max(...own), b: Math.min(...own) });
  }
  const gap = s.cup.table[1].pts - my.pts;
  return gap === 0 ? t('mk.missGoals') : t(gap === 1 ? 'mk.miss1' : 'mk.miss', { n: gap });
}
function overHTML(){
  const w = s.players.find(p => p.id === s.winnerId) || { name: '?' }, tab = s.tab || 'result', alone = !!net.result && net.result.people === 1 && !!me();
  const deal = (k, d) => `<li><small>${esc(t(k))}</small><b dir="auto">${esc(nameOf(d.id))}</b><span>${esc(t('mk.dealBy', { name: who(d.by), n: money(d.paid) }))}</span></li>`;
  return `<div class="final-hero">
      <p class="kicker">${esc(t('home.mkTitle'))}</p><div class="trophy" aria-hidden="true">🏆</div>
      <h1 class="final-name">${esc(s.winnerId === net.you ? t('mk.youWin') : t('mk.winsCup', { name: w.name }))}</h1>
      <p class="final-quip">${esc(nearLine())}</p>
      ${alone && streakLine() ? `<p class="mk-best">${esc(streakLine())}</p>` : ''}
    </div>
    ${alone && !net.cup && net.hostId === net.you ? `<button class="btn btn-gold btn-xl mk-again" type="button" data-act="again">${esc(t('on.playAgain'))}</button>` : ''}
    <div class="seg mk-tabs" role="tablist">${['result', 'teams', 'stats'].map(k => `<button type="button" role="tab" data-act="mk-tab" data-tab="${k}" aria-selected="${k === tab}" class="${k === tab ? 'active' : ''}">${esc(t(`mk.tab_${k}`))}</button>`).join('')}</div>
    ${{ result: () => `${net.cup && net.cup.table.some(r => r.champion) ? '' : api.podium()}
    ${show.resultHTML()}
    ${show.runHTML()}
    ${alone ? recordsHTML(s.broken) : ''}`,
    teams: () => `${show.championsHTML()}
    <div class="panel"><h3 class="panel-title">${esc(t('mk.strongest'))}</h3>${show.powerHTML()}</div>`,
    stats: () => `${show.bootHTML()}
    ${s.deals ? `<div class="panel"><h3 class="panel-title">${esc(t('mk.deals'))}</h3><ul class="mk-deals">${deal('mk.dealBest', s.deals.best)}${s.deals.worst ? deal('mk.dealWorst', s.deals.worst) : ''}</ul></div>` : ''}
    ${show.tableHTML(s.cup.table)}` }[tab]()}
    ${api.after(s.players)}`;
}
/* Against computers only, kept on this phone. The rules are in mercato-records.js. */
const loadBest = () => RECORDS.read(loadJSON(BEST, null));
function remember(){
  const r = net.result, my = me();
  if (!r || r.people > 1 || net.watching || !my) return;
  const stars = my.team.map(x => s.cards[x[0]]).sort((a, b) => b.r - a.r).slice(0, 5).map(c => ({ en: c.en, ar: c.ar, kit: c.kit }));
  const out = RECORDS.add(loadJSON(BEST, null), {
    id: r.id, won: s.winnerId === net.you, perfect: s.perfect.includes(net.you), team: { total: my.total, size: s.size, stars },
    matches: show.myMatches().map(m => ({ own: m.own, other: m.other, name: (s.players.find(p => p.id === m.id) || { name: '' }).name }))
  });
  s.broken = out.broken; s.ended = out.ended;
  saveJSON(BEST, out.best);
}
function streakLine(){
  const b = loadBest();
  if ((s.broken || []).includes('streak')) return t('mk.newRun', { n: b.streak });
  if (b.streak > 1) return t('mk.run', { n: b.streak });
  return s.ended > 1 ? t('mk.runOver', { n: s.ended }) : '';
}
/* broken: the records this cup has just beaten. My stats shows the same box without it. */
function recordsHTML(broken){
  const b = loadBest(), isNew = k => (broken || []).includes(k);
  if (!b.played) return '';
  const box = (k, value, label, more) => `<div class="mk-rec${isNew(k) ? ' new' : ''}">${isNew(k) ? `<em>${esc(t('mk.recNew'))}</em>` : ''}<b dir="ltr">${value}</b><span>${esc(label)}</span>${more || ''}</div>`;
  const lang = getLang() === 'ar' ? 'ar' : 'en';
  return `<div class="panel"><h3 class="panel-title">${esc(t('mk.records'))}</h3><div class="mk-recs">
      ${box('cups', b.cups, t('mk.recCups'))}${box('streak', b.bestStreak, t('mk.recStreak'))}${box('perfect', b.perfect, t('mk.recPerfect'))}
      ${b.win ? box('win', b.win.own + ':' + b.win.other, t('mk.recWin'), `<small dir="auto">${esc(t('mk.recVs', { name: b.win.name }))}</small>`) : ''}
      ${b.team ? `<div class="mk-rec wide${isNew('team') ? ' new' : ''}">${isNew('team') ? `<em>${esc(t('mk.recNew'))}</em>` : ''}<b>${b.team.total}</b><span>${esc(t('mk.recTeam', { n: b.team.size }))}</span>
        <div class="mk-rec-team">${b.team.stars.map(c => `<span>${shirtOf(c)}<small dir="auto">${esc(c[lang].split(' ').pop())}</small></span>`).join('')}</div></div>` : ''}
    </div><small class="mk-rec-note">${esc(t('mk.recNote'))}</small></div>`;
}
/* One line on the home page: the run to keep, or the record to beat. */
function homeLine(){
  const b = loadBest();
  return b.streak > 0 ? t(b.streak === 1 ? 'mk.home1' : 'mk.homeRun', { n: b.streak }) : b.bestStreak > 1 ? t('mk.homeBeat', { n: b.bestStreak }) : '';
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
    case 'teams': return show.teamsHTML();
    case 'round': case 'final': return show.viewHTML();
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
  show.tick();
}
function click(act, b){
  if (act === 'mk-tab'){
    const y = scrollY; s.tab = b.dataset.tab; Sound.key(); api.render(); scrollTo(0, y);
  } else if (act === 'mk-bid'){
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

window.TB_MERCATO = {
  SHAPE, onState, onBid, onNo, onSkip, html, drawn, tick, click,
  setup(o){ net = o.net; send = o.send; api = o; },
  reset(){ s = fresh(); },
  players: () => s.players,
  going: () => !!s.phase && s.phase !== 'over',
  recordsHTML, homeLine,
  note: p => t('mk.strength', { n: p.total })
};
})();
