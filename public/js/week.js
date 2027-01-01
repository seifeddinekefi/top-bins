/* THE WEEKLY LEADERBOARD on the home page. The server counts the wins; this phone keeps a signed copy of
   the board and hands it back on every visit, because the server forgets it when it restarts. */
(function(){
'use strict';
const TB = window.TB;
const { $, esc, crestHTML, loadJSON, saveJSON } = TB;
const { t } = window.TB_I18N;
const STORE = 'rakcha_week_v1', TOP = 3, EVERY_MS = 30000;
let board = loadJSON(STORE, null), failed = false, asked = 0, askedAt = 0;
if (board && !(board.until > Date.now() && Array.isArray(board.rows))) board = null;      // last week's

function sync(){
  const mine = ++asked;
  askedAt = Date.now();
  if (board && board.until <= askedAt) board = null;                                       // the week ended with the page open
  return fetch('/week.json', { method: 'POST', body: JSON.stringify({ copy: board ? board.copy : undefined, device: TB.night.id() }) })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(w => {
      if (mine !== asked) return;
      board = { until: Date.now() + w.endsIn, rows: w.rows, copy: w.copy }; failed = false;
      saveJSON(STORE, board);
    }, () => { failed = true; })
    .then(render);
}
/* A page left open, often on a computer, must show the same table as every other screen. */
function keepFresh(wait){
  if (!document.hidden && TB.screen() === 'screen-home' && Date.now() - askedAt >= wait) sync();
}
function leftText(){
  const h = Math.max(1, Math.ceil((board.until - Date.now()) / 3600000));
  return h > 24 ? t('wk.days', { n: Math.ceil(h / 24) }) : t('wk.hours', { n: h });
}
const winsText = n => `<b class="wk-n">${n}</b> <small>${esc(t(n === 1 ? 'quiz.win' : 'quiz.wins'))}</small>`;
function render(){
  const rows = board ? board.rows : [], top = $('wk-top');
  $('wk-left').textContent = board ? leftText() : '';
  $('btn-week').disabled = !rows.length;
  $('wk-more').hidden = !rows.length;
  top.innerHTML = rows.length
    ? rows.slice(0, TOP).map(r => `<span class="wk-one p${Math.min(r.place, 3)}"><i class="wk-place">${r.place}</i>${crestHTML(r, 'crest-sm')}<span class="wk-name"><bdi>${esc(r.name)}</bdi></span><span class="wk-wins">${winsText(r.wins)}</span></span>`).join('')
    : `<span class="wk-empty">${esc(t(board ? 'wk.empty' : failed ? 'wk.off' : 'wk.wait'))}</span>`;
  $('wk-list').innerHTML = rows.map(r => `<div class="lobby-player${r.me ? ' me' : ''}"><b class="cup-rank">${r.place}</b>${crestHTML(r, 'crest-sm')}
      <span class="lp-name"><bdi>${esc(r.name)}</bdi>${r.cups ? `<small>🏆 ${esc(t('wk.cups', { n: r.cups }))}</small>` : ''}</span>${r.me ? `<span class="lp-badge you">${esc(t('on.you'))}</span>` : ''}<span class="wk-wins">${winsText(r.wins)}</span></div>`).join('');
}
TB.week = { sync };

function init(){
  $('btn-week').addEventListener('click', () => { TB.Sound.pop(); TB.showSheet($('week-sheet')); });
  TB.onShow(id => { if (id === 'screen-home') sync(); });
  setInterval(() => keepFresh(EVERY_MS), 5000);
  const back = () => keepFresh(1000);                     // coming back to the page, or the signal is back
  document.addEventListener('visibilitychange', back);
  ['focus', 'online', 'pageshow'].forEach(e => window.addEventListener(e, back));
  window.TB_I18N.onLangChange(render);
  render();
  sync();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
