/* DAILY GAMES — Daily Star and Daily Career: one phone, the same footballer for everyone, new each
   day. Today's puzzles come from the server and are kept on the phone, so they work with no signal. */
(function(){
'use strict';
const { t, L, getLang } = window.TB_I18N;
const TB = window.TB, M = window.TB_MYSTERY;
const { $, esc, toast, loadJSON, saveJSON, Sound, Confetti } = TB;

const STORE_TODAY = 'rakcha_today_v1', STORE_PLAY = 'rakcha_daily_v1';
const STAR_TRIES = 6;
const MARK = { yes: '🟩', part: '🟨', no: '🟥' };

let today = null;                 // { day, endsAt, star, career, clubs, transfers }
let mode = 'star', query = '', picked = null, loading = false;

const isAr = () => getLang() === 'ar';
const nameOf = id => { const p = M.findPlayer(id); return p ? M.playerName(p, getLang()) : ''; };
const play = () => loadJSON(STORE_PLAY, null) || {};

/* ---------------- Today's puzzles ---------------- */
function use(data){
  if (!data || !data.day || !M.findPlayer(data.star) || !M.findPlayer(data.career)) return false;
  M.MYSTERY_PLAYERS.forEach(p => M.setNewClubs(p.id, (data.transfers || {})[p.id] || []));
  if (Date.now() >= data.endsAt) return false;
  today = data;
  return true;
}
function load(){
  if (loading) return;
  loading = true;
  fetch('/daily.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    d.endsAt = Date.now() + d.endsIn;
    if (use(d)) saveJSON(STORE_TODAY, d);
  }).catch(() => {}).then(() => { loading = false; refresh(); });
}
function refresh(){
  if (today && Date.now() >= today.endsAt){ today = null; picked = null; load(); }
  renderHome();
  if (TB.screen() === 'screen-daily') render();
}

/* ---------------- Progress and streaks ---------------- */
/* A game: { day, tries: [footballer id, or null for "next club"], won, streak, best, last } */
function gameOf(kind){
  const saved = play()[kind] || {};
  if (today && saved.day !== today.day) return { day: today.day, tries: [], won: null, streak: saved.streak || 0, best: saved.best || 0, last: saved.last || 0 };
  return saved;
}
const triesFor = kind => (kind === 'star' ? STAR_TRIES : today.clubs.length);
function streakNow(g){ return today && g.last >= today.day - 1 ? g.streak : 0; }
function attempt(id){
  const g = gameOf(mode), answer = today[mode];
  if (g.won !== null) return;
  g.tries.push(id);
  if (id === answer){
    g.won = true;
    g.streak = g.last === today.day - 1 ? g.streak + 1 : 1;
    g.best = Math.max(g.best, g.streak); g.last = today.day;
  } else if (g.tries.length >= triesFor(mode)) g.won = false;
  const all = play(); all[mode] = g; saveJSON(STORE_PLAY, all);
  if (g.won !== null) TB.seen.add(mode, answer);
  picked = null; query = ''; $('dy-search').value = '';
  if (g.won){ Sound.win(); Confetti.burst({ count: 110, x: 0.5, y: 0.34, power: 13, life: 2.5 }); }
  else if (g.won === false) Sound.ooh();
  else Sound.lock();
  render(); renderHome();
  try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
}

/* ---------------- Daily Star: how close was a guess? ---------------- */
function compare(guess, answer){
  const word = (row) => (isAr() ? row.ar : row.en);
  const group = (mine, theirs, label) => {
    const both = mine.filter(x => theirs.includes(x));
    const same = both.length === mine.length && mine.length === theirs.length;
    return { mark: same ? 'yes' : both.length ? 'part' : 'no', text: (both.length ? both : mine).map(label).join(isAr() ? '، ' : ', ') || t('dy.none') };
  };
  const q = (id) => window.TB_CARDS.CARDS[id];
  return [
    { label: t('dy.country'), mark: guess.nat === answer.nat ? 'yes' : 'no', text: word(M.NATIONS[guess.nat]) },
    { label: t('dy.position'), mark: guess.pos === answer.pos ? 'yes' : 'no', text: word(M.POSITIONS[guess.pos]) },
    Object.assign({ label: t('dy.clubs') }, group(guess.clubs, answer.clubs, k => word(q('club:' + k)))),
    Object.assign({ label: t('dy.leagues') }, group(guess.leagues, answer.leagues, leagueName)),
    Object.assign({ label: t('dy.trophies') }, group(guess.honors, answer.honors, k => word(q('honour:' + k)).replace(/ winner$/, '')))
  ];
}
function leagueName(k){
  const c = window.TB_CARDS.CARDS['league:' + k];
  return c ? L(c) : t(k === 'mls' ? 'dy.mls' : 'dy.saudi');
}
function guessHTML(id, n){
  return `<li class="panel dy-guess"><b class="dy-name">${n}. ${esc(nameOf(id))}</b><div class="dy-cells">${compare(M.findPlayer(id), M.findPlayer(today.star)).map(c =>
    `<div class="dy-cell ${c.mark}"><small>${esc(c.label)} <span aria-label="${esc(t(c.mark === 'yes' ? 'dy.yes' : c.mark === 'part' ? 'dy.part' : 'dy.no'))}">${c.mark === 'yes' ? '✓' : c.mark === 'part' ? '≈' : '✕'}</span></small><span>${esc(c.text)}</span></div>`).join('')}</div></li>`;
}

/* ---------------- Screen ---------------- */
function clubsHTML(shown){
  return `<ol class="cp-path">${today.clubs.map((c, i) => (i < shown
    ? `<li class="cp-club${i === shown - 1 && shown < today.clubs.length ? ' new' : ''}">${esc(L(c))}${c.loan ? ` <small>${esc(t('cp.loan'))}</small>` : ''}</li>`
    : '<li class="cp-club hid" aria-hidden="true">?</li>')).join('')}</ol>`;
}
function timeLeft(){
  const min = Math.max(1, Math.ceil((today.endsAt - Date.now()) / 60000));
  return t('dy.next', { h: Math.floor(min / 60), m: min % 60 });
}
function render(){
  $('dy-title').textContent = t(mode === 'star' ? 'dy.starTitle' : 'dy.careerTitle');
  const box = $('dy-root'), form = $('dy-form');
  if (!today){
    form.hidden = true;
    box.innerHTML = `<div class="panel cp-panel"><p class="ms-note" role="status">${esc(t(loading ? 'dy.loading' : 'dy.offline'))}</p>${loading ? '' : `<button class="btn btn-gold" type="button" data-dy="retry">${esc(t('dy.retry'))}</button>`}</div>`;
    return;
  }
  const g = gameOf(mode), total = triesFor(mode), done = g.won !== null, left = total - g.tries.length;
  const head = `<div class="chip-row"><span class="chip chip-main">${esc(t('dy.day', { n: today.day }))}</span><span class="chip">${esc(done ? timeLeft() : t(left === 1 ? 'dy.lastTry' : 'dy.triesLeft', { n: left }))}</span></div>`;
  const result = done ? `<div class="panel cp-panel dy-result" role="status">
      <p class="kicker">${esc(t(g.won ? 'dy.won' : 'dy.lost'))}</p>
      <h2 class="ms-title">${esc(nameOf(today[mode]))}</h2>
      <p class="ms-note">${esc(g.won ? t('dy.wonIn', { n: g.tries.length, total }) : t('dy.lostNote'))}</p>
      ${streakNow(g) ? `<p class="ms-note"><b>${esc(t('dy.streak', { n: streakNow(g), best: g.best }))}</b></p>` : ''}
      <div class="dy-actions"><button class="btn btn-gold" type="button" data-dy="share">${esc(t('dy.share'))}</button>
      ${gameOf(mode === 'star' ? 'career' : 'star').won === null ? `<button class="btn btn-ghost" type="button" data-dy="other">${esc(t(mode === 'star' ? 'dy.toCareer' : 'dy.toStar'))}</button>` : ''}</div>
    </div>` : '';
  if (mode === 'star'){
    box.innerHTML = head + result + (g.tries.length
      ? `<ol class="dy-guesses">${g.tries.map((id, i) => guessHTML(id, i + 1)).reverse().join('')}</ol>`
      : `<div class="panel cp-panel"><p class="ms-note">${esc(t('dy.starHow'))}</p></div>`);
  } else {
    const wrong = g.tries.filter(id => id && id !== today.career);
    box.innerHTML = head + result + `<div class="panel cp-panel">${done || g.tries.length ? '' : `<p class="ms-note">${esc(t('dy.careerHow'))}</p>`}${clubsHTML(done ? today.clubs.length : g.tries.length + 1)}
      ${wrong.length ? `<p class="ms-note">✕ ${wrong.map(id => esc(nameOf(id))).join(' · ')}</p>` : ''}</div>`;
  }
  form.hidden = done;
  if (!done){ $('btn-dy-skip').hidden = mode === 'star' || left === 1; renderRoster(); }
}
function renderRoster(){
  const g = gameOf(mode), q = query.trim().toLowerCase();
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const list = M.MYSTERY_PLAYERS.filter(p => !g.tries.includes(p.id) && (!q || plain(p.name.en).includes(plain(q)) || p.name.ar.includes(q)));
  $('dy-roster').innerHTML = list.map(p => `<button type="button" class="ms-pick${picked === p.id ? ' sel' : ''}" data-pid="${p.id}"><span class="mp-main"><span class="mp-name">${esc(nameOf(p.id))}</span></span></button>`).join('')
    || `<p class="ms-empty">${esc(t('ms.noResults'))}</p>`;
  const btn = $('btn-dy-guess');
  btn.disabled = !picked;
  btn.textContent = picked ? t('dy.guess', { name: nameOf(picked) }) : t('dy.pick');
}
function renderHome(){
  ['star', 'career'].forEach(kind => {
    const g = today ? gameOf(kind) : null, el = $('dy-state-' + kind);
    el.textContent = !g ? t('dy.newDaily') : g.won ? t('dy.homeWon', { n: g.tries.length, total: triesFor(kind) })
      : g.won === false ? t('dy.homeLost') : g.tries.length ? t('dy.homeGoing') : streakNow(g) ? t('dy.streakShort', { n: streakNow(g) }) : t('dy.newDaily');
    $('btn-dy-' + kind).textContent = t(g && g.won !== null ? 'dy.see' : 'dy.play');
  });
  $('dy-next').textContent = today ? timeLeft() : '';
}
function open(kind){
  mode = kind; picked = null; query = ''; $('dy-search').value = '';
  if (!today) load();
  TB.show('screen-daily'); render();
}

/* ---------------- Share: shows how it went without giving the answer away ---------------- */
function shareText(){
  const g = gameOf(mode), total = triesFor(mode);
  const rows = mode === 'star'
    ? g.tries.map(id => compare(M.findPlayer(id), M.findPlayer(today.star)).map(c => MARK[c.mark]).join(''))
    : [g.tries.map(id => (id === today.career ? MARK.yes : id ? MARK.no : '⬜')).join('')];
  return [`RAKCHA KOURAA · ${t(mode === 'star' ? 'dy.starTitle' : 'dy.careerTitle')} #${today.day} · ${g.won ? g.tries.length : 'X'}/${total}`, ...rows, location.origin].join('\n');
}
function share(){
  const text = shareText();
  const copy = () => navigator.clipboard.writeText(text).then(() => toast(t('dy.copied')), () => toast(t('dy.noCopy')));
  if (navigator.share) navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') copy(); });
  else if (navigator.clipboard) copy();
  else toast(t('dy.noCopy'));
}

function init(){
  $('btn-dy-star').addEventListener('click', () => { Sound.unlock(); Sound.pop(); open('star'); });
  $('btn-dy-career').addEventListener('click', () => { Sound.unlock(); Sound.pop(); open('career'); });
  $('btn-dy-back').addEventListener('click', () => TB.show('screen-home'));
  $('btn-dy-guess').addEventListener('click', () => { if (picked && today) attempt(picked); });
  $('btn-dy-skip').addEventListener('click', () => { if (today) attempt(null); });
  $('dy-search').addEventListener('input', e => { query = e.target.value; renderRoster(); });
  $('dy-roster').addEventListener('click', e => {
    const b = e.target.closest('[data-pid]');
    if (b){ picked = b.dataset.pid; Sound.pop(); renderRoster(); }
  });
  $('dy-root').addEventListener('click', e => {
    const b = e.target.closest('[data-dy]'); if (!b) return;
    if (b.dataset.dy === 'share') share();
    else if (b.dataset.dy === 'other') open(mode === 'star' ? 'career' : 'star');
    else { load(); render(); }
  });
  use(loadJSON(STORE_TODAY, null));
  renderHome(); load();
  setInterval(refresh, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.TB_DAILY = { rerender(){ renderHome(); if (TB.screen() === 'screen-daily') render(); } };
})();
