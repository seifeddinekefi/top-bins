/* VISITOR COUNTER: how many people come, which games they open, and how many matches start and finish.
   GoatCounter adds up the numbers. It gets no cookie, name, room code or ID from here, only the short words below,
   and the text of a problem report when a player chooses to send one.
   Nothing is sent while CODE is empty, from any address but the real site, or when the browser asks not to be tracked. */
(function(){
'use strict';
const CODE = 'rakchakoura';                                             // the owner's code: https://CODE.goatcounter.com
const SITES = ['rakchakoura.tech', 'www.rakchakoura.tech', 'top-bins.onrender.com'];
const SCREENS = {
  'screen-daily': 'open: daily games', 'screen-mind': 'open: mind reader', 'screen-maestro': 'open: el maestro', 'screen-online': 'open: online games', 'screen-stats': 'open: my stats',
  'screen-ms-setup': 'open: mystery star, one phone', 'screen-quiz-setup': 'open: numbers quiz, one phone',
  'screen-ms-over': 'finish: mystery star, one phone', 'screen-quiz-final': 'finish: numbers quiz, one phone'
};
const NAMES = { cards: 'el ultimo', mystery: 'mystery star', quiz: 'numbers quiz', impostor: 'football impostor', career: 'career path', mercato: 'mercato', maestro: 'el maestro' };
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
/* A player's own report, sent only when they press Send. It shows on the owner's private page as an event.
   Settles only when it left the phone, so the player is told when an ad blocker or a lost signal stopped it. */
function report(kind, text, where){
  if (!SITES.includes(location.hostname) || !window.fetch) return Promise.reject(new Error('not the real site'));
  const ua = navigator.userAgent, os = (/iPhone OS [\d_]+|iPad|Android [\d.]+|Windows NT [\d.]+|Mac OS X [\d_]+|Linux/.exec(ua) || ['?'])[0].replace(/_/g, '.');
  const app = (/(?:Edg|SamsungBrowser|OPR|FxiOS|CriOS|Firefox|Chrome|Version)\/\d+/.exec(ua) || ['?'])[0].replace('Version', 'Safari');
  const facts = [where, `${window.innerWidth}x${window.innerHeight}`, document.documentElement.lang, os, app].join(' · ');
  const q = new URLSearchParams({ p: `report (${kind}): ${text}`, t: facts, e: 'true', rnd: Math.random().toString(36).slice(2, 8) });
  return fetch(`https://${CODE}.goatcounter.com/count?${q}`, { method: 'POST', mode: 'no-cors', credentials: 'omit' });
}
if (TB) TB.count = { start, finish, report };          // the pages about the games only count the visit

if (TB) TB.onShow(id => {
  if (id !== 'screen-online-game' && id !== 'screen-maestro') playing = null;
  if (SCREENS[id]) send(SCREENS[id], true);
});
/* Only the other site's address, never the page or search on it. */
let from = '';
try { const u = new URL(document.referrer); if (!SITES.includes(u.hostname)) from = u.origin; } catch (e) { /* opened directly */ }
send(/[?&]code=/.test(location.search) ? '/invited' : location.pathname, false, from);
})();
