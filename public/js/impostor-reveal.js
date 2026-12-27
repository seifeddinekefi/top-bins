/* FOOTBALL IMPOSTOR, the reveal: who the group voted for and what they really are, then the impostor's last guess.
   It only covers the screen for a few seconds. The page under it is already the right one, so a tap closes it. */
(function(){
'use strict';
const { t } = window.TB_I18N;
const TB = window.TB;
const { esc, crestHTML, Sound } = TB;
const VOTE = { tell: 2700, lasts: 5600 }, GUESS = { tell: 1900, lasts: 4400 };
let box = null, timers = [];

function clear(){ timers.forEach(clearTimeout); timers = []; if (box) box.remove(); box = null; }
/* tell: when the truth comes out. Before that only the question is on screen. */
function open(time, html, good, done){
  clear();
  box = document.createElement('div');
  box.className = `im-show ${good ? 'good' : 'bad'}`;
  box.setAttribute('role', 'status');
  box.style.setProperty('--tell', time.tell + 'ms');
  box.innerHTML = html + `<small class="im-show-skip">${esc(t('im.showSkip'))}</small>`;
  document.body.appendChild(box);
  const end = () => { if (!box) return; clear(); done(); };
  box.addEventListener('click', end);
  Sound.riser();
  timers = [setTimeout(() => (good ? Sound.lock() : Sound.ooh()), time.tell), setTimeout(end, time.lasts)];
}
/* m: the server's state right after the last vote. */
function votes(m, nameOf, done){
  const player = id => m.players.find(p => p.id === id) || { id, name: '?', color: 0 }, count = {};
  Object.values(m.votes || {}).forEach(id => { count[id] = (count[id] || 0) + 1; });
  const row = Object.keys(count).sort((a, b) => count[b] - count[a]).map((id, i) => `<span style="--i:${i}">${crestHTML(player(id), 'crest-sm')}<b>${count[id]}</b></span>`).join('');
  const caught = !!m.accused && m.accused === m.impostorId;
  const verdict = !m.accused ? t('im.showTie') : t(caught ? 'im.showYes' : 'im.showNo');
  open(VOTE, `<p class="kicker">${esc(t('im.showVotes'))}</p><div class="im-show-votes">${row}</div>
    <div class="im-show-who">${m.accused ? crestHTML(player(m.accused)) : '<span class="im-show-ico" aria-hidden="true">🤷</span>'}<strong dir="auto">${esc(m.accused ? nameOf(m.accused) : t('im.showNobody'))}</strong></div>
    <div class="im-show-tell"><b>${esc(verdict)}</b>${caught ? '' : `<span>${crestHTML(player(m.impostorId), 'crest-sm')} ${esc(t('im.showWas', { name: nameOf(m.impostorId) }))}</span>`}</div>`, caught, done);
}
function guess(m, nameOf, footballer, done){
  const right = m.reason === 'guessed';
  open(GUESS, `<p class="kicker">${esc(t('im.showSays', { name: nameOf(m.impostorId) }))}</p>
    <div class="im-show-who"><span class="im-show-ico" aria-hidden="true">🕵️</span><strong>${esc(footballer(m.guess))}</strong></div>
    <div class="im-show-tell"><b>${esc(t(right ? 'im.showRight' : 'im.showWrong'))}</b><span>${esc(t(right ? 'im.showSteal' : 'im.crewWins'))}</span></div>`, !right, done);
}
TB.onShow(id => { if (id !== 'screen-online-game') clear(); });
window.TB_IMPOSTOR_REVEAL = { votes, guess, clear };
})();
