/* MY STATS — matches, wins, streaks and badges, saved on this phone only.
   The server announces the end of each online match once (type 'result'); see finishMatch in server.js. */
(function(){
'use strict';
const TB = window.TB;
const { $, esc, toast, loadJSON, saveJSON } = TB;
const { t } = window.TB_I18N;
const STORE = 'rakcha_stats_v1', KEEP_IDS = 8;
const GAMES = { cards: 'home.cdTitle', mystery: 'home.msTitle', quiz: 'home.tbTitle', impostor: 'home.imTitle', career: 'home.cpTitle', mercato: 'home.mkTitle' };

/* played, won, streak and games count matches with friends; matches against only computers are separate. */
const read = () => Object.assign({ played: 0, won: 0, streak: 0, best: 0, games: {}, botPlayed: 0, botWon: 0, hardWon: 0, cups: 0, badges: [], ids: [] }, loadJSON(STORE, null));
const wins = (s, g) => (s.games[g] || { won: 0 }).won;
const dailyBest = () => { const d = loadJSON('rakcha_daily_v1', null) || {}; return Math.max(0, ...Object.values(d).map(g => (g && g.best) || 0)); };
const BADGES = [
  { id: 'first', ico: '⚽', key: 'bd.first', need: 1, has: s => s.won },
  { id: 'cards10', ico: '🃏', key: 'bd.cards10', need: 10, has: s => wins(s, 'cards') },
  { id: 'streak3', ico: '🔥', key: 'bd.streak3', need: 3, has: s => s.best },
  { id: 'all5', ico: '🎩', key: 'bd.all5', need: 5, has: s => Object.keys(GAMES).filter(g => wins(s, g)).length },
  { id: 'cup', ico: '🏆', key: 'bd.cup', need: 1, has: s => s.cups },
  { id: 'played25', ico: '🎮', key: 'bd.played25', need: 25, has: s => s.played },
  { id: 'won50', ico: '👑', key: 'bd.won50', need: 50, has: s => s.won },
  { id: 'hard', ico: '🤖', key: 'bd.hard', need: 1, has: s => s.hardWon },
  { id: 'daily7', ico: '📅', key: 'bd.daily7', need: 7, has: dailyBest },
  { id: 'mind', ico: '🧠', key: 'bd.mind', need: 1, has: () => (loadJSON('rakcha_mind_v1', null) || {}).you || 0 }
];
/* A badge stays once earned. Returns the new ones. */
function collect(s){
  const fresh = BADGES.filter(b => !s.badges.includes(b.id) && b.has(s) >= b.need);
  fresh.forEach(b => s.badges.push(b.id));
  return fresh;
}

/* r: the server's result message, you: this phone's player id in that match. */
function record(r, you){
  const s = read();
  if (!r.place[you] || s.ids.includes(r.id)) return;       // only watched, or already counted before a refresh
  s.ids = s.ids.concat(r.id).slice(-KEEP_IDS);
  const won = r.winners.includes(you);
  if (r.people > 1){
    const g = s.games[r.game] = s.games[r.game] || { played: 0, won: 0 };
    s.played++; g.played++;
    if (won){ s.won++; g.won++; s.streak++; s.best = Math.max(s.best, s.streak); } else s.streak = 0;
    if (r.cup && r.cup.table.some(x => x.champion && x.id === you)) s.cups++;
  } else {
    s.botPlayed++;
    if (won){ s.botWon++; if (r.level === 'hard') s.hardWon++; }
  }
  const fresh = collect(s);
  saveJSON(STORE, s);
  if (fresh.length) setTimeout(() => toast(t('st.newBadge', { badge: fresh.map(b => b.ico + ' ' + t(b.key)).join(', ') })), 2600);
}

function render(){
  const s = read();
  if (collect(s).length) saveJSON(STORE, s);
  const tile = (n, label) => `<div class="st-tile"><b>${n}</b><span>${esc(label)}</span></div>`;
  const played = Object.keys(GAMES).filter(g => s.games[g]);
  const fresh = !s.played && !s.botPlayed && !s.badges.length;
  const next = BADGES[0];
  $('stats-root').innerHTML = `${fresh ? `
    <div class="panel st-first"><span class="st-first-ico" aria-hidden="true">${next.ico}</span>
      <p class="kicker">${esc(t('st.nextBadge'))}</p><h3 class="gc-title">${esc(t(next.key))}</h3><p>${esc(t('st.firstHow'))}</p>
      <button class="btn btn-gold" type="button" data-play="btn-cd-online">${esc(t('home.withFriends'))}</button>
      <button class="btn btn-ghost" type="button" data-play="btn-cd-bots">${esc(t('st.practise'))}</button></div>` : `
    <div class="st-tiles">${tile(s.won, t('st.won'))}${tile(s.played, t('st.played'))}${tile(s.streak, t('st.streak'))}${tile(s.best, t('st.best'))}</div>`}
    <div class="panel"><h3 class="panel-title">${esc(t('st.badges'))} <span class="count-pill">${s.badges.length}/${BADGES.length}</span></h3>
      <div class="st-badges">${BADGES.map(b => {
        const got = s.badges.includes(b.id), n = Math.min(b.has(s), b.need);
        return `<div class="st-badge${got ? ' got' : ''}"><span class="st-ico" aria-hidden="true">${b.ico}</span><b>${esc(t(b.key))}</b><small>${esc(got ? t('st.got') : `${n}/${b.need}`)}</small></div>`;
      }).join('')}</div></div>
    ${fresh ? '' : `<div class="panel"><h3 class="panel-title">${esc(t('st.byGame'))}</h3>
      ${played.length || s.botPlayed ? `<div class="lobby-players">${played.map(g => `<div class="lobby-player"><span class="lp-name">${esc(t(GAMES[g]))}</span><span>${esc(t('st.of', { won: s.games[g].won, n: s.games[g].played }))}</span></div>`).join('')}
      ${s.botPlayed ? `<div class="lobby-player"><span class="lp-name">🤖 ${esc(t('st.bots'))}</span><span>${esc(t('st.of', { won: s.botWon, n: s.botPlayed }))}</span></div>` : ''}</div>` : `<p class="lobby-options-note">${esc(t('st.none'))}</p>`}</div>`}
    ${window.TB_MERCATO.recordsHTML()}
    <p class="lobby-options-note">${esc(t('st.saved'))}</p>`;
}
function renderHome(){
  const s = read();
  $('st-home-sub').textContent = s.played || s.botPlayed || s.badges.length ? t('st.homeLine', { won: s.won, n: s.badges.length, all: BADGES.length }) : t('st.homeEmpty');
  const line = window.TB_MERCATO.homeLine();
  $('mk-home-line').hidden = !line; $('mk-home-line').textContent = line;
}
function open(){ render(); TB.show('screen-stats'); }
TB.stats = { record, render, renderHome };

function init(){
  $('btn-stats').addEventListener('click', () => { TB.Sound.pop(); open(); });
  $('stats-root').addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) $(b.dataset.play).click(); });
  $('btn-st-back').addEventListener('click', () => TB.show('screen-home'));
  TB.onShow(id => { if (id === 'screen-home') renderHome(); });
  window.TB_I18N.onLangChange(() => { renderHome(); if (TB.screen() === 'screen-stats') render(); });
  renderHome();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
