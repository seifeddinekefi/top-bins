/* VISITOR COUNTER: how many people come, which games they open, and how many matches start and finish.
   GoatCounter adds up the numbers. It gets no cookie, name, room code or ID from here, only the short words below.
   Nothing is sent while CODE is empty, from any address but the real site, or when the browser asks not to be tracked. */
(function(){
'use strict';
const CODE = 'rakchakoura';                                             // the owner's code: https://CODE.goatcounter.com
const SITES = ['rakchakoura.tech', 'www.rakchakoura.tech', 'top-bins.onrender.com'];
const SCREENS = {
  'screen-daily': 'open: daily games', 'screen-mind': 'open: mind reader', 'screen-online': 'open: online games', 'screen-stats': 'open: my stats',
  'screen-ms-setup': 'open: mystery star, one phone', 'screen-quiz-setup': 'open: numbers quiz, one phone',
  'screen-ms-over': 'finish: mystery star, one phone', 'screen-quiz-final': 'finish: numbers quiz, one phone'
};
const NAMES = { cards: 'link-up', mystery: 'mystery star', quiz: 'numbers quiz', impostor: 'football impostor', career: 'career path' };
const TB = window.TB;

const allowed = () => CODE && SITES.includes(location.hostname) && navigator.sendBeacon && navigator.onLine !== false
  && !navigator.webdriver && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
function send(path, event, from){
  if (!allowed()) return;
  const q = new URLSearchParams({ p: path, t: path, rnd: Math.random().toString(36).slice(2, 8) });
  if (event) q.set('e', 'true');
  if (from) q.set('r', from);
  try { navigator.sendBeacon(`https://${CODE}.goatcounter.com/count?${q}`); } catch (e) { /* counting must never disturb a game */ }
}

/* One start and one finish for each match, however often the screen is drawn. */
let playing = null;
function start(game, alone){
  if (playing) return;
  playing = NAMES[game] + (alone ? ' vs computer' : '');
  send('start: ' + playing, true);
}
function finish(){
  if (playing) send('finish: ' + playing, true);
  playing = null;
}
if (TB) TB.count = { start, finish };          // the pages about the games only count the visit

if (TB) TB.onShow(id => {
  if (id !== 'screen-online-game') playing = null;
  if (SCREENS[id]) send(SCREENS[id], true);
});
/* Only the other site's address, never the page or search on it. */
let from = '';
try { const u = new URL(document.referrer); if (!SITES.includes(u.hostname)) from = u.origin; } catch (e) { /* opened directly */ }
send(/[?&]code=/.test(location.search) ? '/invited' : location.pathname, false, from);
})();
