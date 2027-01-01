/* "What's new": opens by itself once after each update (js/news-data.js), and any time from the home page.
   It never opens over a match, or for someone who came with a room code or to one game. */
(function(){
'use strict';
const TB = window.TB, UPDATES = window.TB_NEWS;
const { $, esc, loadJSON, saveJSON, Sound } = TB;
const { t, L, getLang, onLangChange } = window.TB_I18N;
const STORE = 'rakcha_news_v1', SHOWN = 3;
const busy = /[?&](?:code|play|mercato)=/.test(location.search);         // read before the address is tidied
const isNew = () => loadJSON(STORE, '') !== UPDATES[0].id;

function dateText(d){
  return new Date(d + 'T00:00:00Z').toLocaleDateString(getLang() === 'ar' ? 'ar-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}
const allHTML = groups => `<details class="set-how nw-all"><summary>${esc(t('nw.all'))}</summary>${groups.map(([head, names]) => `<p><b>${esc(head)}</b> ${esc(names)}</p>`).join('')}</details>`;
function render(){
  $('btn-news').classList.toggle('fresh', isNew());
  $('nw-list').innerHTML = UPDATES.slice(0, SHOWN).map(u => `<section class="nw-update"><h4>${esc(dateText(u.date))}</h4><ul>${u.items.map(i => {
    const [title, text] = L(i);
    return `<li><span class="nw-ico" aria-hidden="true">${i.ico}</span><div><b>${esc(title)}</b><p>${esc(text)}</p>${i.all ? allHTML(L(i.all)) : ''}</div></li>`;
  }).join('')}</ul></section>`).join('');
}
function open(){
  TB.showSheet($('news-sheet'));
  $('news-sheet').querySelector('.sheet-body').scrollTop = 0;
  saveJSON(STORE, UPDATES[0].id);
  render();
}
function openIfNew(){
  if (isNew() && TB.screen() === 'screen-home' && $('net-overlay').hidden && !document.querySelector('dialog[open]')) open();
}
function init(){
  $('btn-news').addEventListener('click', () => { Sound.pop(); open(); });
  $('btn-news-idea').addEventListener('click', () => { TB.hideSheet($('news-sheet')); TB.openReport('what’s new', 'idea'); });
  TB.onShow(id => { if (id === 'screen-home') openIfNew(); });
  onLangChange(render);
  render();
  if (!busy) openIfNew();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
