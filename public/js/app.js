/* RAKCHA KOURAA — app shell: navigation, language, sound, home screen wiring. */
(function(){
'use strict';
const I18N = window.TB_I18N;
const { t, getLang, setLang, onLangChange } = I18N;
const TB = window.TB;
const { $, $$, toast, loadJSON, saveJSON, Sound } = TB;
const STORE_SOUND = 'rakcha_sound_v1';
const STORE_PNAME = 'rakcha_player_name_v1';

let currentScreen = 'screen-home', homeScroll = 0;
let soundOn = true;
let hooks = [];

const QUIZ_MATCH_SCREENS = ['screen-quiz-handoff', 'screen-quiz-question', 'screen-quiz-ready', 'screen-quiz-reveal', 'screen-quiz-final'];

function showScreen(id){
  const prev = currentScreen;
  if (prev === id){ return; }
  if (prev === 'screen-home') homeScroll = window.scrollY;
  currentScreen = id;
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  document.body.classList.toggle('q-active', id === 'screen-quiz-question');
  if (QUIZ_MATCH_SCREENS.indexOf(id) === -1 && TB.quizHideMatchbar) TB.quizHideMatchbar();
  if (id === 'screen-home') TB.renderHallOfFame();
  try { window.scrollTo(0, id === 'screen-home' ? homeScroll : 0); } catch (e) {}      // home opens where it was left
  if ((id === 'screen-home' || id === 'screen-online') && $('ask-sheet').open) hideSheet($('ask-sheet'));      // the match it asked about has ended
  hooks.forEach(fn => { try { fn(id, prev); } catch (e) { console.error(e); } });
  syncHistory();
  keepAwake();
  requestAnimationFrame(TB.placeToast);      // a message still showing must not cover a button here
}
function onShow(fn){ hooks.push(fn); }

/* ---------------- The phone's Back button ----------------
   Away from the home screen there is one extra step in the browser's history, so Back goes to the
   screen before (and asks first during a match) instead of closing the site. */
const BACK_BUTTONS = {
  'screen-mind': 'btn-mr-back', 'screen-maestro': 'btn-em-back', 'screen-stats': 'btn-st-back', 'screen-daily': 'btn-dy-back', 'screen-quiz-setup': 'btn-qs-back', 'screen-ms-setup': 'btn-mss-back',
  'screen-ms-guess': 'btn-ms-guess-back', 'screen-online': 'btn-online-back', 'screen-online-game': 'btn-og-leave'
};
const FINISHED = ['screen-quiz-final', 'screen-ms-over'];
if ('scrollRestoration' in history){        // showScreen does it, but a refresh still keeps its place
  history.scrollRestoration = 'manual';
  window.addEventListener('pagehide', () => { history.scrollRestoration = 'auto'; });
  window.addEventListener('pageshow', () => { setTimeout(() => { history.scrollRestoration = 'manual'; }, 500); });
}
let backStep = !!(history.state && history.state.rakcha), closing = false;
const openSheet = () => document.querySelector('dialog[open]');
function syncHistory(){
  if (closing) return;                       // the answer to history.back() is still on its way
  const home = currentScreen === 'screen-home' && !openSheet();
  if (!home && !backStep){ history.pushState({ rakcha: true }, ''); backStep = true; }
  else if (home && backStep){ closing = true; history.back(); }
}
function quitLocal(){
  const home = () => showScreen('screen-home');
  if (FINISHED.indexOf(currentScreen) !== -1) home(); else ask('g.quitConfirm', 'g.quit', home);
}
window.addEventListener('popstate', () => {
  backStep = !!(history.state && history.state.rakcha);
  const ours = closing;
  closing = false;
  const sheet = openSheet();
  if (!ours && !backStep && sheet) hideSheet(sheet);                 // Back closes an open sheet first
  else if (!ours && !backStep && currentScreen !== 'screen-home'){
    const btn = $(BACK_BUTTONS[currentScreen]);
    if (btn) btn.click(); else quitLocal();
  }
  syncHistory();
});

/* ---------------- Sheets: small windows over the page ---------------- */
function showSheet(d){
  if (d.hasAttribute('open')) return;
  if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  const head = $$('.sheet-head h3', d).find(h => h.offsetHeight);
  if (head && d.contains(document.activeElement)){ head.tabIndex = -1; head.focus({ preventScroll: true }); }      // not the close button: a ring around it looks like the thing to press
  syncHistory();
}
function hideSheet(d){
  if (!d.hasAttribute('open')) return;
  if (d.close) d.close(); else d.removeAttribute('open');
  syncHistory();
}
/* "Leave the match?": yes runs only if they say so. Closing the window any other way means stay. */
let onYes = null;
function ask(question, yesLabel, yes){
  onYes = yes;
  $('ask-title').textContent = t(question);
  $('btn-ask-yes').textContent = t(yesLabel);
  showSheet($('ask-sheet'));
  $('btn-ask-no').focus({ preventScroll: true });
}
function openGame(card){
  Sound.unlock(); Sound.pop();
  $$('#game-sheet .game-info').forEach(c => { c.hidden = c.id !== card; });
  showSheet($('game-sheet'));
}
function bindSheets(){
  /* The strip of pictures at the top: the big games are on this page, the others open at once. */
  $$('.gs-one[data-tap]').forEach(b => b.addEventListener('click', () => $(b.dataset.tap).click()));
  $$('.gs-one[data-to]').forEach(b => b.addEventListener('click', () => {
    const card = $(b.dataset.to), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    Sound.unlock(); Sound.pop();
    card.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    card.querySelector('.gc-now').focus({ preventScroll: true });
    card.classList.remove('lit'); void card.offsetWidth; card.classList.add('lit');
  }));
  $$('[data-game]').forEach(b => b.addEventListener('click', () => openGame(b.dataset.game)));
  ['game-sheet', 'report-sheet', 'week-sheet', 'cup-sheet', 'news-sheet', 'ask-sheet'].forEach(id => {
    const d = $(id);
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-sheet-close]')) hideSheet(d); });
    d.addEventListener('close', syncHistory);                        // also closed by the Escape key
  });
  $('btn-ask-yes').addEventListener('click', () => { const yes = onYes; onYes = null; hideSheet($('ask-sheet')); if (yes) yes(); });
  $$('#game-sheet .gc-actions .btn').forEach(b => b.addEventListener('click', () => hideSheet($('game-sheet'))));
}

/* ---------------- Keep the screen on while people play ---------------- */
let awake = null, asking = false;
async function keepAwake(){
  const wanted = currentScreen !== 'screen-home' && !document.hidden;
  if (!wanted){ if (awake){ awake.release().catch(() => {}); awake = null; } return; }
  if (awake || asking || !navigator.wakeLock) return;
  asking = true;
  try {
    const lock = awake = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { if (awake === lock) awake = null; });
  } catch (e) { /* low battery or not allowed: the phone decides */ }
  asking = false;
  if (awake && (currentScreen === 'screen-home' || document.hidden)) keepAwake();
}

/* ---------------- "Your turn": a short buzz, and the tab's name when the site is in the background ---------------- */
let myTurn = false;
function setMyTurn(on){
  if (on && !myTurn && soundOn && navigator.vibrate){ try { navigator.vibrate(document.hidden ? [90, 70, 90] : 70); } catch (e) {} }
  myTurn = on;
  showTitle();
}
function showTitle(){ document.title = myTurn && document.hidden ? '⚽ ' + t('g.yourTurnTitle') : t('app.title'); }
document.addEventListener('visibilitychange', () => { keepAwake(); showTitle(); });

/* ---------------- Sound ---------------- */
function updateSoundUI(){
  const label = soundOn ? t('sound.onAria') : t('sound.offAria');
  const glyph = soundOn ? '🔊' : '🔇';
  $$('.snd-btn,#btn-sound-match').forEach(b => {
    b.textContent = b.closest('#og-more') ? glyph + ' ' + t(soundOn ? 'sound.isOn' : 'sound.isOff') : glyph;
    b.setAttribute('aria-label', label);
    b.setAttribute('title', label);
  });
}
function toggleSound(){
  soundOn = !soundOn;
  saveJSON(STORE_SOUND, soundOn);
  Sound.setEnabled(soundOn);
  updateSoundUI();
  if (soundOn){ Sound.unlock(); Sound.pop(); }
}

/* ---------------- Language ---------------- */
function toggleLang(){
  Sound.unlock();
  setLang(getLang() === 'ar' ? 'en' : 'ar');
}
function rerenderDynamic(){
  if (window.TB_QUIZ) TB_QUIZ.rerender();
  if (window.TB_MYSTERY_LOCAL) TB_MYSTERY_LOCAL.rerender();
  if (window.TB_ONLINE && TB_ONLINE.rerender) TB_ONLINE.rerender();
  if (window.TB_DAILY) TB_DAILY.rerender();
  if (window.TB_MIND_SCREEN) TB_MIND_SCREEN.rerender();
  if (window.TB_MAESTRO_SCREEN) TB_MAESTRO_SCREEN.rerender();
  TB.renderHallOfFame();
  updateSoundUI();
  showTitle();
  $('btn-install').hidden = false;
  renderInstall();
  $('games-strip').scrollLeft = 0;              // the other language starts at the other end
  linkGuides();
}

/* ---------------- Home: join form ---------------- */
function savedPlayerName(){ return String(loadJSON(STORE_PNAME, '') || '').slice(0, 14); }
function savePlayerName(name){ saveJSON(STORE_PNAME, String(name || '').trim().slice(0, 14)); }

function homeJoin(){
  const nameIn = $('home-join-name');
  const codeIn = $('home-join-code');
  const err = $('home-join-err');
  err.hidden = true;
  const name = nameIn.value.trim().slice(0, 14);
  const code = codeIn.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!name){ err.textContent = t('home.needName'); err.hidden = false; nameIn.focus(); return; }
  if (!code){ err.textContent = t('home.needCode'); err.hidden = false; codeIn.focus(); return; }
  savePlayerName(name);
  if (window.TB_ONLINE) TB_ONLINE.joinFromHome(name, code);
}

/* ---------------- Install as an app ---------------- */
const STORE_INSTALL = 'rakcha_install_hidden_v1';
let installPrompt = null;                   // Android and desktop browsers hand us their own install question
const isApp = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function renderInstall(){
  const phone = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  $('install-panel').hidden = isApp() || loadJSON(STORE_INSTALL, false) || !(installPrompt || phone);
  $('btn-install').textContent = t(installPrompt ? 'ins.install' : 'ins.show');
}
function onInstall(){
  Sound.pop();
  if (!installPrompt){                      // iPhones and some browsers only allow it from their own menu
    $('install-how').textContent = t(isIos() ? 'ins.ios' : 'ins.other');
    $('btn-install').hidden = true;
    return;
  }
  const ask = installPrompt;
  installPrompt = null;                     // it can only be used once
  ask.prompt();
  ask.userChoice.then(renderInstall, renderInstall);
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; renderInstall(); });
window.addEventListener('appinstalled', () => { installPrompt = null; $('install-panel').hidden = true; toast(t('ins.done')); });

/* ---------------- Pages about the games ---------------- */
function linkGuides(){                       // each language has its own pages
  $$('[data-guide]').forEach(a => a.setAttribute('href', (getLang() === 'ar' ? '/ar/' : '/') + a.getAttribute('href').split('/').pop()));
}
/* Their Play button comes here as /?play=<page>, and opens that game. link-up: the old name of El Último, for links people already have. */
const PLAY = {
  'el-maestro': 'btn-em-play',
  'mercato': 'btn-mk-bots', 'el-ultimo': 'btn-cd-bots', 'link-up': 'btn-cd-bots', 'mind-reader': 'btn-mr-play', 'daily-football-games': 'btn-dy-star', 'mystery-star': 'btn-ms-online',
  'football-impostor': 'btn-im-online', 'career-path': 'btn-cp-bots', 'football-quiz': 'btn-tb-bots'
};
function openFromGuide(){
  const q = new URLSearchParams(location.search), game = q.get('play') || (q.get('mercato') === '1' ? '-' : '');      // ?mercato=1: the link from before the launch
  if (!game) return;
  history.replaceState(history.state, '', location.pathname);      // so Back and refresh don't start it again
  if (Object.prototype.hasOwnProperty.call(PLAY, game) && currentScreen === 'screen-home') $(PLAY[game]).click();
}

/* ---------------- Bindings ---------------- */
function bind(){
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };

  on('btn-lang', 'click', toggleLang);
  $$('.lang-btn').forEach(b => b.addEventListener('click', toggleLang));
  $$('.snd-btn').forEach(b => b.addEventListener('click', toggleSound));
  on('btn-sound-match', 'click', toggleSound);

  const unlockAudio = () => { Sound.unlock(); };
  document.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });

  on('btn-ms-local', 'click', () => { Sound.unlock(); Sound.whistle('double'); TB_MYSTERY_LOCAL.openSetup(); });
  on('btn-ms-online', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'mystery' }); });
  on('btn-tb-local', 'click', () => { Sound.unlock(); Sound.whistle('double'); TB_QUIZ.openSetup(); });
  on('btn-tb-online', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'quiz' }); });
  on('btn-cd-online', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'cards' }); });
  on('btn-cd-bots', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'cards', bots: 2 }); });
  on('btn-im-online', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'impostor' }); });
  on('btn-mk-bots', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'mercato', bots: 3 }); });
  on('btn-mk-online', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'mercato' }); });
  on('btn-cp-bots', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'career', bots: 2 }); });
  on('btn-tb-bots', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'quiz', bots: 2 }); });
  on('btn-cp-online', 'click', () => { Sound.unlock(); Sound.pop(); TB_ONLINE.open({ game: 'career' }); });
  on('btn-install', 'click', onInstall);
  on('btn-install-close', 'click', () => { saveJSON(STORE_INSTALL, true); renderInstall(); });
  $$('[data-quit]').forEach(b => b.addEventListener('click', quitLocal));
  on('btn-home-join', 'click', homeJoin);
  on('btn-home-code', 'click', () => { Sound.pop(); $('home-join').scrollIntoView({ block: 'center' }); $('home-join-code').focus({ preventScroll: true }); });
  on('home-join-name', 'keydown', (e) => { if (e.key === 'Enter'){ e.preventDefault(); homeJoin(); } });
  on('home-join-code', 'keydown', (e) => { if (e.key === 'Enter'){ e.preventDefault(); homeJoin(); } });
  on('home-join-code', 'input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); });
}

/* ---------------- The newest version of the site ----------------
   Phones keep a page open for days, and show the saved one while the server wakes up, so a page can be older
   than the site. When a newer version has been saved, the home page opens it by itself, but never during a
   game or a room, over an open window, or while someone is typing. */
const CHECK_MS = 10 * 60 * 1000;
function keepNewest(){
  const sw = navigator.serviceWorker;
  let first = !sw.controller, newer = false, askedAt = Date.now();
  const typing = () => { const el = document.activeElement; return !!(el && /^(INPUT|TEXTAREA)$/.test(el.tagName)) || !!$('home-join-code').value; };
  const openIt = () => {
    if (!newer || currentScreen !== 'screen-home' || openSheet() || typing() || !$('net-overlay').hidden) return;
    newer = false;
    location.reload();
  };
  sw.addEventListener('controllerchange', () => { if (first) first = false; else { newer = true; openIt(); } });      // the first one is this version
  sw.register('/sw.js').then(reg => {
    const check = () => {
      if (!document.hidden && Date.now() - askedAt >= CHECK_MS){ askedAt = Date.now(); reg.update().catch(() => {}); }
      openIt();
    };
    setInterval(check, 5000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
  }).catch(() => {});
}

function init(){
  soundOn = loadJSON(STORE_SOUND, true) !== false;
  Sound.setEnabled(soundOn);
  bind();
  bindSheets();
  onLangChange(() => { rerenderDynamic(); updateSoundUI(); });
  setLang(getLang(), true);       // apply saved language to <html> and static strings
  updateSoundUI();
  const nameIn = $('home-join-name');
  if (nameIn) nameIn.value = savedPlayerName();
  renderInstall();
  linkGuides();
  TB.renderHallOfFame();
  currentScreen = 'screen-home';
  document.addEventListener('DOMContentLoaded', openFromGuide);      // when every game is ready
  if ('serviceWorker' in navigator && window.isSecureContext) window.addEventListener('load', keepNewest);
}

TB.show = showScreen;
TB.showSheet = showSheet;
TB.hideSheet = hideSheet;
TB.ask = ask;
TB.sheetOpen = () => !!openSheet();
TB.screen = () => currentScreen;
TB.onShow = onShow;
TB.setMyTurn = setMyTurn;
TB.savedPlayerName = savedPlayerName;
TB.savePlayerName = savePlayerName;

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.TB_APP = { toggleLang, toggleSound, showScreen };
})();
