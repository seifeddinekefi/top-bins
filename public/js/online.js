/* RAKCHA KOURAA — online multiplayer client (WebSocket): lobby + QR, online Mystery Star, online Numbers Quiz. */
(function(){
'use strict';
const I18N = window.TB_I18N;
const { t, L, getLang } = I18N;
const TB = window.TB;
const M = window.TB_MYSTERY;
const C = window.TB_CARDS;
const FX = window.TB_CARDS_FX;
const REVEAL = window.TB_IMPOSTOR_REVEAL;
const MK = window.TB_MERCATO;
const GAME_ICONS = { cards: '🃏', mystery: '⭐', quiz: '🎯', impostor: '🕵️', career: '🧭', mercato: '🔨' };
const GAME_TITLES = { cards: 'home.cdTitle', mystery: 'home.msTitle', quiz: 'home.tbTitle', impostor: 'home.imTitle', career: 'home.cpTitle', mercato: 'home.mkTitle' };
const gameList = () => Object.keys(GAME_TITLES);
/* The picture of each game, the same as on the home page (js/tile-art.js), and its colour. */
const GAME_SCENES = { cards: ['cards', '#b48cff'], mystery: ['hidden', '#ffd34d'], quiz: ['quiz', '#57b8ff'], impostor: ['impostor', '#ff7a6b'], career: ['journey', '#38d39f'], mercato: ['lots', '#ffd34d'] };
const sceneHTML = g => `<span class="scene sc-${GAME_SCENES[g][0]}" style="--a:${GAME_SCENES[g][1]}" aria-hidden="true">${TB.scene(GAME_SCENES[g][0])}</span>`;
const playersText = g => t(g === 'impostor' ? 'home.p3to8' : g === 'cards' || g === 'mystery' ? 'home.p2to8' : 'home.p1to8');
const gameTilesHTML = (now, attr) => gameList().map(g =>
  `<button type="button" ${attr}="${g}" class="${now === g ? 'active' : ''}" aria-pressed="${now === g}">${sceneHTML(g)}<b>${esc(t(GAME_TITLES[g]))}</b><small dir="ltr" aria-label="${esc(playersText(g))}">👥 ${playersText(g).match(/\d/g).join('–')}</small></button>`).join('');
let newGame = 'cards';                                       // the game chosen for a room that doesn't exist yet
function pickNewGame(g){
  newGame = g;
  const box = $('on-games'), had = box.contains(document.activeElement);
  box.innerHTML = gameTilesHTML(g, 'data-newgame');
  if (had) box.querySelector('.active').focus({ preventScroll: true });
}
const { $, $$, esc, toast, Sound, Confetti, initials, crestHTML, kitOf } = TB;
const { MYSTERY_QUESTIONS, POSITIONS, NATIONS } = M;

function isAr(){ return getLang() === 'ar'; }
function lang(){ return getLang() === 'ar' ? 'ar' : 'en'; }
function pName(fpid){ const p = fpid ? M.findPlayer(fpid) : null; return p ? M.playerName(p, lang()) : ''; }
function qTextOf(qid){ const q = M.findQuestion(qid); return q ? M.questionText(q, lang()) : ''; }
function goalWord(n){ return isAr() ? window.TB_AR_WORD(n, 'هدف') : (n === 1 ? 'goal' : 'goals'); }
function goalCount(n){ return isAr() ? n + ' ' + goalWord(n) : (n === 1 ? '1 goal' : n + ' goals'); }

/* ============================================================
   STATE
   ============================================================ */
function defaultMs(){
  return {
    players: [], phase: null, turnId: null, picked: [], order: [], pending: null,
    sel: null, pos: 'all', query: '', pickSent: false, askSent: false, turnCat: '', qQuery: '',
    guessOpen: false, guessSel: null, guessQuery: '', guessSent: false,
    over: null, overKey: '',
    mode: 'duel', out: [], misses: [], endsAt: null, offset: 0
  };
}
function defaultQz(){
  return {
    players: [], phase: null, round: null, submitted: [], reveal: null, ready: [], final: null,
    input: '', captainArmed: false, locked: false, lastSubmit: null, timeUpLocal: false,
    roundKey: '', fxKey: '', finalFxKey: '', readyLocal: false, lastWhole: null,
    endsAt: null, clock: 0, offset: 0
  };
}
function defaultCd(){ return { players: [], phase: null, hand: [], sel: null, target: null, calls: {}, callAt: {}, sent: false, last: null, endsAt: null, offset: 0, overKey: '' }; }
function defaultIm(){ return { players: [], clues: [], phase: null, text: '', peek: false, sel: null, sent: false, endsAt: null, offset: 0, overKey: '' }; }
function defaultCp(){ return { players: [], clubs: [], locked: [], winners: [], phase: null, round: 0, endsAt: null, offset: 0, overKey: '' }; }
const net = {
  ws: null, you: null, code: null, game: null, hostId: null, inRoom: false,
  lobby: null, ms: defaultMs(), qz: defaultQz(), cd: defaultCd(), im: defaultIm(), cp: defaultCp(), errorKey: null,
  watching: false, watch: null, waiting: [], cup: null, result: null, reactOpen: false,
  seat: null, reconn: null, resumed: false, resumedGuess: null, lastRx: 0
};
let tickTimer = null;

/* Our seat {code, token}: sessionStorage brings this tab back by itself after a refresh or a lost
   connection; the localStorage copy lets a closed tab get back in by typing the code again. */
const SEAT_KEY = 'rakcha_seat_v1';
function readSeat(store){
  try { const s = JSON.parse(store().getItem(SEAT_KEY)); return s && s.code && s.token ? s : null; } catch (e) { return null; }
}
const tabStore = () => window.sessionStorage, deviceStore = () => window.localStorage;
function saveSeat(seat){
  net.seat = seat;
  [tabStore, deviceStore].forEach(st => { try { st().setItem(SEAT_KEY, JSON.stringify(seat)); } catch (e) {} });
}
function clearSeat(tabOnly){
  net.seat = null;
  (tabOnly ? [tabStore] : [tabStore, deviceStore]).forEach(st => { try { st().removeItem(SEAT_KEY); } catch (e) {} });
}

/* ============================================================
   SOCKET
   ============================================================ */
const CONNECT_WAIT_MS = 15000;      // opening a connection takes several round trips, slow on a weak signal
const WAKE_FOR_MS = 90000;          // a sleeping server needs about a minute
/* Connect for a person who is waiting: keep trying while the server wakes up. */
function dial(){
  const id = net.dial = (net.dial || 0) + 1, since = Date.now();
  const note = $('on-waking'), say = setTimeout(() => { if (net.dial === id) note.hidden = false; }, 4000);
  const done = () => { clearTimeout(say); if (net.dial === id) note.hidden = true; };
  const attempt = () => ensureSocket().catch(e => {
    if (net.dial !== id) throw new Error('cancelled');
    if (navigator.onLine === false) throw new Error('offline');
    if (Date.now() - since > WAKE_FOR_MS) throw e;
    return new Promise(r => setTimeout(r, 2000)).then(attempt);
  });
  return attempt().then(() => { if (net.dial !== id) throw new Error('cancelled'); }).finally(done);
}
function dialFailed(e){
  if (e.message !== 'cancelled') showError(t(e.message === 'offline' ? 'on.offline' : 'on.noServer'));
}
/* A thin bar while the server has not answered yet, so a slow signal never looks like a dead button. */
let slowTimer = null;
function waitForReply(){
  clearTimeout(slowTimer);
  slowTimer = setTimeout(() => {
    $('net-bar').hidden = false;
    slowTimer = setTimeout(gotReply, 12000);
  }, 900);
}
function gotReply(){ clearTimeout(slowTimer); slowTimer = null; $('net-bar').hidden = true; }
function ensureSocket(){
  return new Promise((resolve, reject) => {
    if (net.ws && net.ws.readyState === 1) return resolve();
    if (net.ws && net.ws.readyState === 0){
      const ws0 = net.ws;
      const to = setTimeout(() => reject(new Error('timeout')), CONNECT_WAIT_MS);
      ws0.addEventListener('open', () => { clearTimeout(to); resolve(); }, { once: true });
      ws0.addEventListener('error', () => { clearTimeout(to); reject(new Error('connect')); }, { once: true });
      return;
    }
    let ws;
    try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host); }
    catch (e){ reject(e); return; }
    net.ws = ws;
    let settled = false;
    const to = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { ws.close(); } catch (e) {}
      reject(new Error('timeout'));
    }, CONNECT_WAIT_MS);
    ws.onopen = () => { if (settled) return; settled = true; clearTimeout(to); resolve(); };
    ws.onerror = () => { if (settled) return; settled = true; clearTimeout(to); reject(new Error('connect')); };
    ws.onmessage = (ev) => {
      if (net.ws !== ws) return;
      net.lastRx = Date.now();
      gotReply();
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m && typeof m.type === 'string') handleServer(m);
    };
    ws.onclose = () => {
      if (!settled){ settled = true; clearTimeout(to); reject(new Error('connect')); }
      if (net.ws === ws){ net.ws = null; onSocketClosed(); }
    };
  });
}
function sendMsg(obj){
  if (!net.ws || net.ws.readyState !== 1) return false;
  try { net.ws.send(JSON.stringify(obj)); if (obj.type !== 'hb' && obj.type !== 'leave') waitForReply(); return true; } catch (e) { return false; }
}
function onSocketClosed(){
  stopTick();
  gotReply();
  if (net.reconn) scheduleReconnect();
  else if (net.inRoom) startReconnect();
}

/* ---------------- Reconnecting ---------------- */
const RECONNECT_FOR_MS = 90000;
function showReconnecting(on){ const el = $('net-overlay'); if (el) el.hidden = !on; }
function startReconnect(){
  if (!net.seat){ giveUp('on.disconnected'); return; }
  net.reconn = { since: Date.now(), tries: 0, timer: null };
  showReconnecting(true);
  tryReconnect();
}
function stopReconnect(){
  if (net.reconn) clearTimeout(net.reconn.timer);
  net.reconn = null;
  showReconnecting(false);
}
function tryReconnect(){
  const rc = net.reconn; if (!rc) return;
  clearTimeout(rc.timer); rc.timer = null;
  ensureSocket().then(() => {
    if (net.reconn === rc && net.seat) sendMsg({ type: 'resume', code: net.seat.code, token: net.seat.token });
  }).catch(() => { if (net.reconn === rc) scheduleReconnect(); });
}
function scheduleReconnect(){
  const rc = net.reconn; if (!rc || rc.timer) return;
  if (Date.now() - rc.since > RECONNECT_FOR_MS){ giveUp('on.disconnected'); return; }
  rc.timer = setTimeout(tryReconnect, Math.min(5000, 500 * Math.pow(2, rc.tries++)));
}
function giveUp(key){
  resetRoomState();
  net.errorKey = key;
  if (TB.screen() === 'screen-home'){ toast(t(key)); return; }
  TB.show('screen-online');
  showSetupPane();
  showError(t(key));
}
/* A phone that slept or changed network can hold a dead socket that never reports closing. */
function checkAlive(waitMs){
  const ws = net.ws;
  if (!net.inRoom || net.reconn || !ws) return;
  const asked = Date.now();
  sendMsg({ type: 'hb' });
  setTimeout(() => {
    if (net.ws !== ws || net.lastRx >= asked) return;
    net.ws = null;
    try { ws.close(); } catch (e) {}
    onSocketClosed();
  }, waitMs);
}
function onWake(){
  if (document.visibilityState === 'hidden') return;
  if (net.reconn){ net.reconn.since = Date.now(); net.reconn.tries = 0; tryReconnect(); }
  else checkAlive(9000);
}

/* ============================================================
   ENTER / LEAVE
   ============================================================ */
function resetRoomState(){
  stopTick();
  stopReconnect();
  net.watching = false; net.watch = null; net.waiting = []; net.cup = null; net.result = null; net.reactOpen = false;
  net.errorAt = null; closeSettings(); TB.hideSheet($('cup-sheet'));
  net.dial = (net.dial || 0) + 1;          // stop any attempt still waiting to connect
  { const note = $('on-waking'); if (note) note.hidden = true; }
  net.resumed = false; net.resumedGuess = null; net.qr = null; net.peopleOpen = false; net.kickId = null;
  net.you = null; net.code = null; net.game = null; net.hostId = null; net.inRoom = false;
  MK.reset();
  net.lobby = null; net.ms = defaultMs(); net.qz = defaultQz(); net.cd = defaultCd(); net.im = defaultIm(); net.cp = defaultCp(); net.errorKey = null;
  const root = $('og-root'); if (root) root.innerHTML = '';
  TB.setMyTurn(false);
  FX.clear();
  const og = $('og-room-chip'); if (og) og.textContent = '';
  const ogc = $('og-game-chip'); if (ogc) ogc.textContent = '';
}
function leaveRoom(silent){
  if (net.inRoom && net.ws && net.ws.readyState === 1) sendMsg({ type: 'leave' });
  clearSeat();
  resetRoomState();
  if (!silent) TB.show('screen-home');
}
function open(opts){
  if (net.inRoom) leaveRoom(true);
  resetRoomState();
  TB.show('screen-online');
  showSetupPane();
  const nameIn = $('on-name'); if (nameIn) nameIn.value = TB.savedPlayerName();
  pickNewGame(opts && GAME_TITLES[opts.game] ? opts.game : 'cards');
  const code = $('on-code'); if (code) code.value = '';
  net.bots = (opts && opts.bots) || 0;
  if (!net.bots) return;
  /* Against the computer: straight to the table, no name or room page. */
  $('online-setup').hidden = true; $('online-quick').hidden = false;
  $('quick-ico').textContent = GAME_ICONS[newGame]; $('quick-title').textContent = t(newGame === 'cards' ? 'on.dealing' : 'on.gettingReady');
  createRoom(TB.savedPlayerName() || t('on.guest'), newGame).catch(e => {
    if (e.message === 'cancelled') return;
    showSetupPane(); dialFailed(e);
  });
}
function joinFromHome(name, code){
  if (net.inRoom) leaveRoom(true);
  resetRoomState();
  TB.show('screen-online');
  showSetupPane();
  const nameIn = $('on-name'); if (nameIn) nameIn.value = name;
  const codeIn = $('on-code'); if (codeIn) codeIn.value = code;
  doJoin(name, code);
}

function showSetupPane(){
  $('online-setup').hidden = false;
  $('online-lobby').hidden = true;
  $('online-quick').hidden = true;
  hideError();
  const btn = $('btn-join-room'); if (btn) btn.textContent = t('on.joinBtn');
  const cbtn = $('btn-create-room'); if (cbtn) cbtn.textContent = t('on.createBtn');
}
/* Errors appear right under the box or button they are about, or at the top when it is neither. */
function showError(msg, at){
  const el = $('on-error'), id = at || net.errorAt, near = id && $(id);
  if (near) (near.closest('.field, .join-inline') || near).after(el);
  else $('online-setup').prepend(el);
  el.textContent = msg; el.hidden = false;
  if (near && near.tagName === 'INPUT'){ near.setAttribute('aria-invalid', 'true'); near.focus({ preventScroll: true }); }
  el.scrollIntoView({ block: 'center' });
}
function hideError(){
  const el = $('on-error'); el.hidden = true; el.textContent = '';
  ['on-name', 'on-code'].forEach(id => $(id).removeAttribute('aria-invalid'));
}

function createRoom(name, game){
  return dial().then(() => {
    if (!sendMsg({ type: 'create', game, name, bots: net.bots || 0, quick: !!net.bots, seen: TB.seen.all(), ...TB.night.hello() })) throw new Error('send');
  });
}

function doCreate(){
  const name = ($('on-name').value || '').trim().slice(0, 14);
  const game = newGame;
  hideError();
  if (!name){ showError(t('on.badName'), 'on-name'); return; }
  net.errorAt = 'btn-create-room';
  TB.savePlayerName(name);
  const btn = $('btn-create-room'); btn.disabled = true; btn.textContent = t('on.connecting');
  createRoom(name, game).catch(dialFailed).finally(() => {
    btn.disabled = false; btn.textContent = t('on.createBtn');
  });
}
function doJoin(name, code){
  hideError();
  if (!name){ showError(t('on.badName'), 'on-name'); return; }
  if (!code){ showError(t('home.needCode'), 'on-code'); return; }
  net.errorAt = 'on-code';
  TB.savePlayerName(name);
  const btn = $('btn-join-room'); btn.disabled = true; btn.textContent = t('on.connecting');
  dial().then(() => {
    const seat = readSeat(deviceStore);
    if (!sendMsg({ type: 'join', code: code, name: name, token: seat && seat.code === code ? seat.token : undefined, seen: TB.seen.all(), ...TB.night.hello() })) throw new Error('send');
  }).catch(dialFailed).finally(() => {
    btn.disabled = false; btn.textContent = t('on.joinBtn');
  });
}

/* ============================================================
   SERVER MESSAGES
   ============================================================ */
function handleServer(m){
  (m.players || []).concat((m.cup && m.cup.table) || [], (m.final && m.final.standings) || []).forEach(p => { if (p.bot) p.name = t('bot.name', { n: p.bot }); });
  const mine = m.players && m.players.find(p => p.id === net.you);
  if (mine && mine.wins != null) TB.night.save(mine.wins);
  switch (m.type){
    case 'joined':
      net.you = m.you; net.code = m.code; net.game = m.game; net.hostId = m.hostId; net.inRoom = true;
      net.watching = !!m.watching;
      stopReconnect();
      saveSeat({ code: m.code, token: m.token });
      net.resumed = !!m.resumed; net.resumedGuess = m.guess || null;
      break;
    case 'lobby': handleLobby(m); break;
    case 'watch':
      net.watch = m; net.game = m.game; net.hostId = m.hostId; net.cup = m.cup;
      showGameScreen(); break;
    case 'waiting':
      net.waiting = m.names;
      if (m.joined){ Sound.pop(); toast(t('wt.joined', { name: m.joined })); }
      if (net.result) renderGame();
      break;
    case 'result': handleResult(m); break;
    case 'cup': net.cup = m.cup; renderCup(); break;
    case 'react': popReaction(m); break;
    case 'removed': toast(t(m.why === 'idle' ? 'on.kickedIdle' : 'on.kicked', { name: m.name })); break;
    case 'error': handleServerError(m); break;
    case 'mysteryState': handleMysteryState(m); break;
    case 'mysteryOver': handleMysteryOver(m); break;
    case 'quizState': handleQuizState(m); break;
    case 'cardsState': handleCardsState(m); break;
    case 'cardsHints': toast(t(m.on ? 'cd.hintsNowOn' : 'cd.hintsNowOff')); break;
    case 'impostorState': handleImpostorState(m); break;
    case 'careerState': handleCareerState(m); break;
    case 'mercatoState': handleMercatoState(m); break;
    case 'mercatoBid': MK.onBid(m); break;
    case 'mercatoNo': MK.onNo(m); break;
    case 'mercatoSkip': MK.onSkip(m); break;
    default: break;
  }
}
function handleServerError(m){
  if (m.code === 'SEAT_GONE'){ clearSeat(); giveUp('on.seatGone'); return; }
  if (m.code === 'REPLACED'){ clearSeat(true); giveUp('on.replaced'); return; }
  if (/^REMOVED/.test(m.code)){ clearSeat(true); giveUp(m.code === 'REMOVED' ? 'on.youKicked' : 'on.youIdle'); return; }
  const map = { ROOM_NOT_FOUND: 'on.errRoomNotFound', ROOM_FULL: 'on.errRoomFull', CLUE_EMPTY: 'im.errEmpty', CLUE_USED: 'im.errUsed', CLUE_NAME: 'im.errName' };
  const key = map[m.code] || 'on.errGeneric';
  net.errorKey = key;
  if (/^CLUE_/.test(m.code)){ net.im.sent = false; renderGame(); }
  const cb = $('btn-create-room'), jb = $('btn-join-room');
  if (cb) cb.disabled = false;
  if (jb) jb.disabled = false;
  if (TB.screen() === 'screen-online') showError(t(key));
  else toast(t(key));
}

/* The match just ended: the final screen itself comes in the next message. */
function handleResult(m){
  net.result = m; net.cup = m.cup;
  $('toast').classList.remove('show');                   // a message about the last turn must not cover the winner
  if (!net.watching){ TB.stats.record(m, net.you); TB.count.finish(); }
  if (m.people > 1) TB.week.sync();                      // save the newest leaderboard on this phone
  if (m.cup && m.cup.table.some(r => r.champion)) setTimeout(() => { if (net.result === m) Confetti.burst({ count: 150, x: 0.5, y: 0.3, power: 14, life: 2.8 }); }, 900);
}

/* ---------------- Quick reactions ---------------- */
const REACTIONS = ['😂', '🔥', '😡', '👏', '😱', '😭'];
function renderReactions(){
  const btn = $('btn-og-react'), bar = $('og-react');
  btn.hidden = net.watching || !gamePlayers().some(p => p.id !== net.you && !p.bot);
  if (btn.hidden) net.reactOpen = false;
  btn.setAttribute('aria-expanded', String(net.reactOpen));
  bar.hidden = !net.reactOpen;
  if (net.reactOpen && !bar.firstChild) bar.innerHTML = REACTIONS.map(e => `<button type="button" data-react="${e}">${e}</button>`).join('');
  if (net.reactOpen) $$('[data-react]', bar).forEach(b => b.setAttribute('aria-label', t('rx.send', { e: b.dataset.react })));
}
/* Pops up from the player's seat at the El Último table, or at the side with their name in the other games. */
function popReaction(m){
  if (!REACTIONS.includes(m.e) || document.hidden || TB.screen() !== 'screen-online-game') return;
  const p = gamePlayers().find(x => x.id === m.id); if (!p) return;
  const at = FX.seatRect(m.id), el = document.createElement('div');
  el.className = 'fx-react' + (at ? '' : ' side');
  if (at){ el.style.left = at.left + at.width / 2 + 'px'; el.style.top = at.top + at.height / 2 + 'px'; }
  el.innerHTML = `<b>${m.e}</b>${at ? '' : `<span dir="auto">${esc(p.name)}</span>`}`;
  $('fx-layer').appendChild(el);
  setTimeout(() => el.remove(), 1900);
  if (m.id !== net.you) Sound.pop();
}

/* Tell people when somebody drops or comes back. */
function notePresence(before, after){
  (after || []).forEach(p => {
    const old = (before || []).find(x => x.id === p.id);
    if (!old || p.id === net.you || old.connected === p.connected) return;
    toast(t(p.connected ? 'on.playerBack' : 'on.playerAway', { name: p.name }));
  });
}

function handleLobby(m){
  stopTick();
  net.inRoom = true;
  if (m.qr) net.qr = m.qr;
  net.lobby = m; net.game = m.game; net.code = m.code; net.hostId = m.hostId;
  net.ms = defaultMs(); net.qz = defaultQz(); net.cd = defaultCd(); net.im = defaultIm(); net.cp = defaultCp(); MK.reset();
  net.watching = false; net.watch = null; net.waiting = []; net.result = null; net.cup = m.cup; net.reactOpen = false;
  if (m.starting) return;                                // the match itself is the next message
  if (TB.screen() !== 'screen-online') TB.show('screen-online');
  showLobby();
}

/* ============================================================
   LOBBY RENDER
   ============================================================ */
/* One setting: its name, what the current choice means, and the choices. Guests see the choice as text. */
function setRow(title, note, control, wide){
  return `<div class="set-row${wide && control.includes("pills") ? " wide" : ""}"><div class="set-name"><b>${esc(title)}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>${control}</div>`;
}
/* choices: [value, label] pairs */
function pills(attr, title, choices, current, host){
  if (!host) return `<span class="set-val">${esc((choices.find(c => c[0] === current) || ['', ''])[1])}</span>`;
  return `<div class="pills" role="group" aria-label="${esc(title)}">${choices.map(([v, label]) =>
    `<button type="button" data-${attr}="${v}" class="${v === current ? 'active' : ''}" aria-pressed="${v === current}">${esc(label)}</button>`).join('')}</div>`;
}
function switchHTML(attr, title, on, host){
  if (!host) return `<span class="set-val">${esc(t(on ? 'set.on' : 'set.off'))}</span>`;
  return `<button type="button" class="switch" role="switch" data-${attr}="${on ? 0 : 1}" aria-checked="${!!on}" aria-label="${esc(title)}"><i></i></button>`;
}
const WITH_BOTS = ['cards', 'mercato', 'career', 'quiz'];       // the same list as on the server
const numbers = list => list.map(n => [n, String(n)]);
/* Difficulty: what the secret footballers or questions are like (kind 'Star' or 'Quiz'), or how well the computer plays. */
function levelRow(o, host, kind, lb){
  const title = t(kind ? 'lv.title' : 'bot.level');
  return setRow(title, t(kind ? `lv.${o.level}${kind}` : 'bot.note') + (lb && lb.players.some(p => p.bot) ? ' ' + t('lv.andBots') : ''), pills('llevel', title, ['easy', 'normal', 'hard'].map(l => [l, t(`lv.${l}`)]), o.level, host), true);
}
const SETTINGS = {
  cards: (o, host, lb) => setRow(t('cd.handSize'), '', pills('lhand', t('cd.handSize'), numbers(C.RULES.handSizes), o.hand, host))
    + setRow(t('cd.hints'), t(o.hints ? 'cd.hintsOnSub' : 'cd.hintsOffSub'), switchHTML('lhints', t('cd.hints'), o.hints, host))
    + (lb.players.some(p => p.bot) ? levelRow(o, host, null) : ''),
  quiz: (o, host, lb) => {
    const clocks = [[20, 'quiz.clockOn'], [45, 'quiz.clockRelaxed'], [0, 'quiz.clockOff']];
    return setRow(t('set.rounds'), '', pills('lrounds', t('set.rounds'), numbers([5, 7, 10]), o.rounds, host))
      + setRow(t('quiz.clock'), t(clocks.find(c => c[0] === o.clock)[1] + 'Sub'), pills('lclock', t('quiz.clock'), clocks.map(([v, k]) => [v, t(k)]), o.clock, host), true)
      + levelRow(o, host, 'Quiz', lb);
  },
  impostor: (o, host) => setRow(t('im.clueRounds'), '', pills('lclues', t('im.clueRounds'), numbers([1, 2, 3]), o.clues, host))
    + setRow(t('im.tip'), t(o.tip ? 'im.tipOnSub' : 'im.tipOffSub'), switchHTML('ltip', t('im.tip'), o.tip, host))
    + levelRow(o, host, 'Star'),
  career: (o, host, lb) => setRow(t('cp.howMany'), '', pills('lrounds', t('cp.howMany'), numbers([5, 7, 10]), o.rounds, host)) + levelRow(o, host, 'Star', lb),
  mercato: (o, host, lb) => {
    const most = lb.players.length > 6 ? 5 : lb.players.length > 4 ? 7 : 11, size = Math.min(o.size, most);
    return setRow(t('mk.size'), t(size < o.size ? 'mk.sizeCut' : 'mk.size' + size, { n: size }), pills('lsize', t('mk.size'), numbers(Object.keys(MK.SHAPE).map(Number)), o.size, host))
      + setRow(t('mk.ratings'), t(o.ratings ? 'mk.ratingsOn' : 'mk.ratingsOff'), switchHTML('lratings', t('mk.ratings'), o.ratings, host))
      + setRow(t('bot.level'), t('mk.botNote'), pills('llevel', t('bot.level'), ['easy', 'normal', 'hard'].map(l => [l, t(`lv.${l}`)]), o.level, host), true);
  },
  mystery: (o, host, lb) => (lb.players.length > 2 ? levelRow(o, host, 'Star') : '')
};
function rulesHTML(lb){
  if (lb.game === 'cards' || lb.game === 'mercato') return `<ul class="set-rules">${t(lb.game === 'cards' ? 'cd.rules' : 'mk.rules').split('\n').map(line => {
    const cut = line.indexOf(' ');
    return `<li><span aria-hidden="true">${esc(line.slice(0, cut))}</span>${esc(line.slice(cut + 1))}</li>`;
  }).join('')}</ul>`;
  const key = { quiz: 'home.tbHow', impostor: 'im.note', career: 'cp.note', mystery: lb.players.length > 2 ? 'on.huntNote' : 'on.duelNote' }[lb.game];
  return `<p>${esc(t(key))}</p>`;
}
/* The settings in a few short words, for the button that opens them. */
function settingsChips(lb){
  const o = lb.options, crowd = lb.players.length > 2, level = t(`lv.${o.level}`);
  const now = {
    cards: () => [t('cd.optSummary', { n: o.hand })],
    quiz: () => [t('on.optionsSummary', { rounds: o.rounds, clock: o.clock > 0 ? TB.secs(o.clock) : t('on.noClock') }), level],
    impostor: () => [t('im.optSummary', { n: o.clues }), level],
    career: () => [t('cp.optSummary', { n: o.rounds }), level],
    mystery: () => (crowd ? [level] : []),
    mercato: () => [t('mk.optSummary', { n: o.size })].concat(o.ratings ? [] : t('mk.ratingsHidden'))
  };
  return now[lb.game]().concat(o.cup ? t('cu.n', { n: o.cup }) : []);
}
/* El Último hints have their own switch, in the room and in the menu during a match. */
function hintsRow(on, host){ return setRow('💡 ' + t('cd.hints'), t(on ? 'cd.hintsOnSub' : 'cd.hintsOffSub'), switchHTML('lhints', t('cd.hints'), on, host)); }
function openSettings(){
  const d = $('lobby-set'); if (d.hasAttribute('open')) return;
  Sound.pop(); renderSettings();
  if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  $('set-body').scrollTop = 0;
  $('set-title').tabIndex = -1; $('set-title').focus({ preventScroll: true });
}
function closeSettings(){
  const d = $('lobby-set'); if (!d.hasAttribute('open')) return;
  if (d.close) d.close(); else d.removeAttribute('open');
}
function renderSettings(){
  const lb = net.lobby, host = net.you === lb.hostId, o = lb.options;
  /* Drawing again must not lose the keyboard's place. */
  const at = document.activeElement, attr = at && $('lobby-set').contains(at) && Array.from(at.attributes).find(a => /^data-l/.test(a.name));
  $('set-title').textContent = t(host ? 'set.title' : 'on.setGuest');
  $('lobby-games').innerHTML = host
    ? `<div class="set-games six" role="group" aria-label="${esc(t('on.nextGame'))}">${gameTilesHTML(lb.game, 'data-lgame')}</div>`
    : `<p class="set-game">${sceneHTML(lb.game)} ${esc(t(GAME_TITLES[lb.game]))}</p>`;
  $('lobby-options').innerHTML = SETTINGS[lb.game](o, host, lb)
    + setRow(t('cu.title'), t(o.cup ? 'cu.note' : 'cu.singleNote'), pills('lcup', t('cu.title'), numbers([1, 3, 5, 7]).map(([n, l]) => [n === 1 ? 0 : n, l]), o.cup, host), true);
  $('set-rules').innerHTML = rulesHTML(lb);
  if (attr){
    const same = $('lobby-set').querySelector(`[${attr.name}="${attr.value}"]`) || $('lobby-set').querySelector(`[${attr.name}]`);
    if (same) same.focus({ preventScroll: true });
  }
}
function showLobby(){
  const lb = net.lobby; if (!lb) return;
  $('online-setup').hidden = true;
  $('online-lobby').hidden = false;
  $('online-quick').hidden = true;
  const host = net.you === lb.hostId;
  $('lobby-code').textContent = lb.code;
  const crowd = (lb.players || []).length > 2;
  $('lobby-set-title').textContent = t(host ? 'set.edit' : 'set.see');
  $('lobby-set-gear').textContent = host ? '⚙️' : '📖';
  $('lobby-set-ico').innerHTML = sceneHTML(lb.game);
  $('lobby-set-now').textContent = t(GAME_TITLES[lb.game]);
  $('lobby-set-chips').innerHTML = settingsChips(lb).map(c => `<span>${esc(c)}</span>`).join('');
  const hintBox = $('lobby-hints'), hadFocus = hintBox.contains(document.activeElement);
  hintBox.hidden = lb.game !== 'cards';
  hintBox.innerHTML = lb.game === 'cards' ? hintsRow(lb.options.hints, host) : '';
  if (hadFocus && hintBox.querySelector('button')) hintBox.querySelector('button').focus({ preventScroll: true });
  if ($('lobby-set').hasAttribute('open')) renderSettings();
  const qr = $('lobby-qr');
  if (host && net.qr){ if (qr.getAttribute('src') !== net.qr) qr.src = net.qr; qr.hidden = false; } else { qr.hidden = true; qr.removeAttribute('src'); }
  $('lobby-scan').hidden = !host;
  $('lobby-scan').textContent = t('on.shareHintQuiz');
  $('lobby-url').textContent = lb.joinUrl || '';
  $('btn-copy-link').textContent = t('on.copyLink');

  const players = lb.players || [];
  $('lobby-count').textContent = String(players.length);
  $('lobby-players').innerHTML = players.map(p => {
    const k = kitOf({ color: p.color });
    return `<div class="lobby-player${p.connected ? '' : ' away'}">
      <span class="crest" style="--c:${k.c};--ci:${k.ci}">${esc(initials(p.name))}</span>
      <span class="lp-name">${p.bot ? '🤖 ' : ''}${esc(p.name)}</span>
      ${p.connected ? '' : `<span class="lp-badge">${esc(t('on.away'))}</span>`}
      ${p.id === lb.hostId ? `<span class="lp-badge">${esc(t('on.host'))}</span>` : ''}
      ${p.id === net.you ? `<span class="lp-badge you">${esc(t('on.you'))}</span>` : ''}
      ${p.wins ? `<span class="lp-wins">🏆 ${p.wins}</span>` : ''}
      ${kickButtonHTML(p)}
    </div>`;
  }).join('') + (host && WITH_BOTS.includes(lb.game) && players.length < lb.maxPlayers ? `<button type="button" class="btn btn-ghost add-bot" data-addbot="1">${esc(t('bot.add'))}</button>` : '');

  $('lobby-table').innerHTML = lb.cup && lb.cup.played ? cupHTML(lb.cup) : '';
  const startBtn = $('btn-lobby-start'), wait = $('lobby-wait');
  const min = lb.minPlayers || 2, ready = players.filter(p => p.connected).length;
  /* Too few players: the gold button is the invitation, not the start. */
  $('btn-copy-link').className = 'btn btn-sm ' + (host && ready < min && $('btn-share-link').hidden ? 'btn-gold' : 'btn-ghost');
  if (host){
    startBtn.hidden = false; wait.hidden = ready >= min;
    wait.textContent = t('on.needMore', { n: min });
    startBtn.disabled = ready < min;
    startBtn.textContent = t(lb.game !== 'mystery' ? 'on.startQuiz' : (crowd ? 'on.startHunt' : 'on.startDuel'));
  } else {
    startBtn.hidden = true; wait.hidden = false; wait.textContent = t('on.waitingHost');
  }
  $('btn-lobby-leave').textContent = t('on.leave');
  $('lobby-code').setAttribute('aria-label', t('on.roomCode') + ' ' + lb.code);
}

/* A choice shows at once, even on a slow connection. The server's answer then confirms or corrects it. */
function onLobbyOptionsClick(e){
  const el = e.target.closest('button'); if (!el || !net.lobby) return;
  const d = el.dataset, cur = net.lobby.options;
  if (d.lgame != null){
    if (d.lgame !== net.lobby.game){ Sound.pop(); sendMsg({ type: 'setGame', game: d.lgame }); }
    return;
  }
  const options =
    d.lcup != null ? { cup: Number(d.lcup) } :
    d.llevel != null ? { level: d.llevel } :
    d.lclues != null ? { clues: Number(d.lclues) } :
    d.ltip != null ? { tip: d.ltip === '1' } :
    d.lsize != null ? { size: Number(d.lsize) } :
    d.lratings != null ? { ratings: d.lratings === '1' } :
    d.lhand != null ? { hand: Number(d.lhand) } :
    d.lhints != null ? { hints: d.lhints === '1' } :
    d.lrounds != null ? { rounds: Number(d.lrounds), clock: cur.clock } :
    d.lclock != null ? { rounds: cur.rounds, clock: Number(d.lclock) } : null;
  if (!options) return;
  Sound.pop();
  Object.assign(cur, options); showLobby();
  sendMsg({ type: 'setOptions', options });
}

/* ============================================================
   GAME SCREEN SHELL
   ============================================================ */
/* ---------------- The host can remove a player, in the room and during a match ---------------- */
function kickButtonHTML(p){
  if (net.hostId !== net.you || p.id === net.you) return '';
  const sure = net.kickId === p.id;
  return `<button type="button" class="kick-btn${sure ? ' sure' : ''}" data-kick="${p.id}" aria-label="${esc(t('on.kickAria', { name: p.name }))}">${sure ? esc(t('on.kickSure')) : '✕'}</button>`;
}
/* The first tap asks, the second one removes. */
function onKickClick(e){
  if (e.target.closest('[data-addbot]')){ Sound.pop(); sendMsg({ type: 'addBot' }); return; }
  const b = e.target.closest('[data-kick]'); if (!b) return;
  clearTimeout(net.kickTimer);
  const redraw = () => { if (TB.screen() === 'screen-online') showLobby(); else renderPeople(); };
  if (net.kickId === b.dataset.kick){ net.kickId = null; sendMsg({ type: 'kick', id: b.dataset.kick }); return; }
  net.kickId = b.dataset.kick; Sound.pop(); redraw();
  net.kickTimer = setTimeout(() => { net.kickId = null; redraw(); }, 4000);
}
function gamePlayers(){ if (net.game === 'mercato') return MK.players(); return ({ mystery: net.ms, quiz: net.qz, cards: net.cd, impostor: net.im, career: net.cp }[net.game] || {}).players || []; }
function renderPeople(){
  const btn = $('btn-og-people'), box = $('og-people'), host = net.hostId === net.you;
  const others = gamePlayers().filter(p => p.id !== net.you && !(p.out && !p.connected));
  btn.hidden = !host || !others.length;
  if (!net.moreOpen) net.peopleOpen = false;
  $('btn-og-more').setAttribute('aria-expanded', String(!!net.moreOpen)); $('og-more').hidden = !net.moreOpen;
  if (btn.hidden) net.peopleOpen = false;
  const hints = $('og-hints'), key = net.game === 'cards' && net.cd.phase === 'turn' && !net.watching ? net.cd.hints + '|' + host + document.documentElement.lang : '';
  hints.hidden = !key;
  if (hints.dataset.key !== key){ hints.dataset.key = key; hints.innerHTML = key ? hintsRow(net.cd.hints, host) : ''; }
  btn.setAttribute('aria-expanded', String(!!net.peopleOpen));
  box.hidden = !net.peopleOpen;
  box.innerHTML = net.peopleOpen ? `<h3 class="panel-title">${esc(t('on.manage'))}</h3><div class="lobby-players">${others.map(p =>
    `<div class="lobby-player${p.connected ? '' : ' away'}">${crestHTML(p, 'crest-sm')}<span class="lp-name">${esc(p.name)}</span>${p.connected ? '' : `<span class="lp-badge">${esc(t('on.away'))}</span>`}${kickButtonHTML(p)}</div>`).join('')}</div>` : '';
}

/* Games where people name footballers need the long list, also to show names others typed. */
const NAMING = ['mystery', 'impostor', 'career'];
function listReady(){ if (NAMING.includes(net.game) && TB.screen() === 'screen-online-game') renderGame(); }
function showGameScreen(){
  if (NAMING.includes(net.game)) window.TB_SEARCH.load(listReady);
  closeSettings();                                       // a match starting closes the sheet for everyone
  TB.show('screen-online-game');
  if (!net.watching && !net.result) TB.count.start(net.game, !!net.lobby && net.lobby.players.filter(p => !p.bot).length === 1);
  $('og-room-chip').innerHTML = `<span>${esc(t('on.roomWord'))} </span>${esc(net.code || '----')}`;
  $('og-game-chip').textContent = t(GAME_TITLES[net.game]);
  renderCup();
  const lv = $('btn-og-leave'); if (lv) lv.setAttribute('aria-label', t('on.leave'));
  renderGame();
}

/* Career Path redraws at every new club, often while someone is typing. The name box itself stays where it
   is, so the phone's keyboard stays open; only what is around it, and the list, are replaced. */
function redrawAroundBox(root, html){
  const next = document.createElement('div'); next.innerHTML = html;
  const box = root.querySelector(':scope > .ms-pick-panel'), fresh = next.querySelector(':scope > .ms-pick-panel');
  if (!box || !fresh) return false;
  while (box.previousSibling) box.previousSibling.remove();
  while (box.nextSibling) box.nextSibling.remove();
  while (fresh.previousSibling) box.before(next.firstChild);
  while (fresh.nextSibling) root.append(fresh.nextSibling);
  const input = box.querySelector('input'), list = box.querySelector('.ms-roster'), names = fresh.querySelector('.ms-roster').innerHTML;
  const value = fresh.querySelector('input').value;
  if (input.value !== value) input.value = value;
  if (list.drawn !== names){ list.innerHTML = names; list.drawn = names; }      // a list that hasn't changed keeps a tap in progress
  return true;
}
function renderGame(){
  const root = $('og-root'); if (!root) return;
  const prevRoster = root.querySelector('.ms-roster');
  const rosterScroll = prevRoster ? prevRoster.scrollTop : 0;
  const typing = ['im-clue', 'om-search', 'om-qsearch'].find(id => document.activeElement && document.activeElement.id === id);
  let html = '';
  if (net.watching && net.game !== 'cards' && net.game !== 'mercato') html = watchHTML();
  else if (net.game === 'mystery'){
    const opp = msOpp();
    html = (net.ms.mode === 'duel' && opp.connected === false && !net.ms.over ? `<p class="away-note" role="status">${esc(t('on.waitingBack', { name: opp.name }))}</p>` : '') + mysteryViewHTML();
  }
  else if (net.game === 'quiz') html = quizViewHTML();
  else if (net.game === 'cards') html = cardsViewHTML();
  else if (net.game === 'impostor') html = impostorViewHTML();
  else if (net.game === 'career') html = careerViewHTML();
  else if (net.game === 'mercato') html = MK.html();
  if (net.game !== 'career' || !redrawAroundBox(root, html)) root.innerHTML = html;
  TB.setMyTurn(!!root.querySelector('.turn-banner:not(.opp)'));
  renderPeople(); renderReactions();
  const box = typing && $(typing);
  if (box && box !== document.activeElement){ box.focus({ preventScroll: true }); box.setSelectionRange(box.value.length, box.value.length); }
  TB.stopNaming();
  if (net.game === 'cards') huntTick();
  if (net.game === 'mercato') MK.drawn();
  const nextRoster = root.querySelector('.ms-roster');
  if (nextRoster && rosterScroll) nextRoster.scrollTop = rosterScroll;
  if (net.game === 'quiz'){
    const s = net.qz;
    if (s.phase === 'reveal' && s.reveal && s.round){
      const gl = $('oq-goalline');
      if (gl) TB.renderGoalLine(gl, s.reveal.answer, goalLineEntries(), revealIsNew());
    } else if (s.phase === 'question' && s.round && s.round.clock > 0){
      tick();
    }
  }
}

/* ============================================================
   ONLINE MYSTERY STAR
   ============================================================ */
function msPlayers(){ return net.ms.players || []; }
function msMe(){ return msPlayers().find(p => p.id === net.you) || { id: net.you, name: '', color: 0 }; }
function msOpp(){ return msPlayers().find(p => p.id !== net.you) || { id: null, name: '…', color: 1 }; }
function msName(id){ const p = msPlayers().find(x => x.id === id); return p ? p.name : ''; }

function handleMysteryState(m){
  stopTick();
  const ms = net.ms;
  const ev = m.event || {};
  notePresence(ms.players, m.players);
  ms.players = m.players || [];
  ms.mode = m.mode || 'duel'; ms.out = m.out || []; ms.misses = m.misses || [];
  ms.endsAt = m.endsAt || null; ms.offset = (m.now || Date.now()) - Date.now();
  if (ms.endsAt) ensureTick();
  ms.phase = m.phase; ms.turnId = m.turnId; ms.picked = m.picked || [];
  ms.order = m.order || []; ms.pending = m.pending || null; ms.over = null;
  if (ms.phase === 'pick') ms.overKey = ms.shownOver = '';
  ms.mine = m.mine || null;                                // our own secret footballer, in a duel
  ms.pickSent = false; ms.askSent = false; ms.guessSent = false;
  net.hostId = m.hostId; net.game = 'mystery'; net.code = m.code; net.inRoom = true;

  if (ev.kind){
    ms.guessOpen = false; ms.guessSel = null;
    if (ev.kind === 'start' || ev.kind === 'duelStart' || ev.kind === 'endTurn'){ ms.sel = null; }
    if (/start$/i.test(ev.kind)){ ms.query = ''; ms.turnCat = ''; ms.plan = null; }
    if (ev.by === net.you || /start$/i.test(ev.kind)) ms.qQuery = '';      // others' moves leave a search alone
  }
  if (ms.plan && ms.order.some(it => it.qid === ms.plan)){
    if (ev.kind === 'ask' && ev.by !== net.you) toast(t('oh.planGone', { name: msName(ev.by) }));
    ms.plan = null;
  }
  // sounds / toasts
  if (ev.kind === 'pick'){
    if (ev.by === net.you) Sound.lock(); else Sound.pop();
  } else if (ev.kind === 'duelStart'){
    Sound.whistle('double');
    toast(t('om.duelBegin', { name: msName(ev.first) }));
  } else if (ev.kind === 'ask'){
    if (ev.by === net.you) Sound.pop(); else Sound.key();
  } else if (ev.kind === 'endTurn'){
    if (ev.timeUp && ev.by === net.you) toast(t('oh.timeUp'));
    if (ev.by !== net.you) Sound.tick();
  } else if (ev.kind === 'huntStart'){
    Sound.whistle('double');
    toast(t('oh.begin', { name: msName(ev.first) }));
  } else if (ev.kind === 'miss'){
    Sound.ooh();
    toast(t('oh.missToast', { name: msName(ev.by), guess: pName(ev.pid) }));
  }
  showGameScreen();
}

function handleMysteryOver(m){
  stopTick();
  const ms = net.ms;
  TB.seen.add('star', m.star);
  ms.players = m.players || [];
  ms.order = m.order || [];
  ms.mode = m.mode || 'duel'; ms.out = m.out || []; ms.misses = m.misses || [];
  ms.over = m; ms.phase = 'over'; ms.pending = null; ms.guessOpen = false; ms.guessSent = false;
  net.hostId = m.hostId; net.game = 'mystery'; net.code = m.code; net.inRoom = true;
  const key = [m.winnerId, m.loserId, m.reason, m.guessId, ms.order.length].join(':'), ended = ms.overKey !== key;
  ms.overKey = key;
  showGameScreen();
  if (ended){
    if (ms.mode === 'group') Sound.riser();
    setTimeout(() => {
      if (TB.screen() !== 'screen-online-game' || !net.ms.over) return;
      if (m.winnerId === net.you){
        Sound.win();
        Confetti.burst({ count: 110, x: 0.5, y: 0.34, power: 13, life: 2.5 });
        setTimeout(() => { if (TB.screen() === 'screen-online-game') Confetti.burst({ count: 55, x: 0.08, y: 0.5, dir: -Math.PI / 3.1, cone: 0.9, power: 14, life: 2.2 }); }, 240);
      } else Sound.ooh();
    }, ms.mode === 'group' ? window.TB_JOURNEY.secondsToName * 1000 : 900);
  }
}

/* The name search: guess = naming someone's star, otherwise choosing your own. */
function mysteryRosterHTML(guess){
  const ms = net.ms;
  return TB.suggestHTML(guess ? ms.guessQuery : ms.query, guess ? ms.guessSel : ms.sel, { act: 'mpick', hint: net.game === 'career' ? 'pk.hintSend' : '' });
}
function pickBoxHTML(guess){
  const ms = net.ms;
  return `<div class="panel ms-pick-panel">
      <div class="ms-tools">
        <input id="om-search" data-ms-search="${guess ? 'guess' : 'pick'}" type="search" value="${esc(guess ? ms.guessQuery : ms.query)}" placeholder="${esc(t('pk.ph'))}" autocomplete="off" spellcheck="false" aria-label="${esc(t('ms.searchPlayer'))}">
      </div>
      <div class="ms-roster" id="om-roster">${mysteryRosterHTML(guess)}</div>
    </div>`;
}
function updateMysteryList(){
  const ms = net.ms;
  const roster = $('om-roster'); if (!roster) return;
  const guess = ms.guessOpen && ms.phase !== 'pick';
  roster.innerHTML = mysteryRosterHTML(guess); roster.drawn = null;
  const btn = $('btn-om-confirm'); if (!btn) return;
  if (guess){
    const sel = ms.guessSel ? M.findPlayer(ms.guessSel) : null;
    btn.disabled = !sel || !!ms.guessSent;
    btn.textContent = ms.guessSent ? t('om.guessWait') : (sel ? t('om.guessConfirm', { name: pName(sel.id) }) : t('om.guessNeedPick'));
  } else {
    const sel = ms.sel ? M.findPlayer(ms.sel) : null;
    btn.disabled = !sel || !!ms.pickSent;
    btn.textContent = sel ? t('ms.pickConfirm', { name: pName(sel.id) }) : t('ms.pickHint');
  }
}
function mysteryViewHTML(){
  const ms = net.ms;
  if (ms.over) return ms.mode === 'group' ? huntOverViewHTML() : mysteryOverViewHTML();
  if (ms.mode === 'group') return huntViewHTML();
  if (ms.phase === 'pick') return mysteryPickViewHTML();
  if (ms.phase === 'turn' || ms.phase === 'answer') return mysteryTurnViewHTML();
  return `<div class="panel wait-panel"><div class="wait-ico" aria-hidden="true">⏳</div><p class="wait-note">${esc(t('g.waiting'))}</p></div>`;
}

function mysteryPickViewHTML(){
  const ms = net.ms, me = msMe(), opp = msOpp();
  const picked = ms.picked.indexOf(net.you) !== -1 || ms.pickSent;
  if (picked){
    return `<div class="panel wait-panel">
      <div class="wait-ico" aria-hidden="true">🔒</div>
      <h2 class="wait-title">${esc(t('om.pickWaiting', { name: opp.name }))}</h2>
      <p class="wait-note">${esc(t('om.pickNote', { other: opp.name }))}</p>
    </div>`;
  }
  const sel = ms.sel ? M.findPlayer(ms.sel) : null;
  return `<div class="ms-pick-head">
      <p class="kicker">${esc(t('ms.secretPick'))}</p>
      <h2 class="ms-title">${esc(t('om.pickTitle', { name: me.name }))}</h2>
      <p class="ms-note">${esc(t('om.pickNote', { other: opp.name }))}</p>
    </div>
    ${pickBoxHTML(false)}
    <div class="ms-sticky">
      <button class="btn btn-primary btn-xl" id="btn-om-confirm" data-act="mpick-confirm" ${(sel && !ms.pickSent) ? '' : 'disabled'}>${esc(sel ? t('ms.pickConfirm', { name: pName(sel.id) }) : t('ms.pickHint'))}</button>
    </div>`;
}

function orderHTML(){
  const ms = net.ms;
  if (!ms.order.length) return `<p class="ms-notes-empty">${esc(t('om.noQuestions'))}</p>`;
  return ms.order.map(item => `
    <div class="note-row">
      <span class="note-ans ${item.yes ? 'yes' : 'no'}">${esc(item.yes ? t('ms.answerYes') : t('ms.answerNo'))}</span>
      <span class="note-main">
        <span class="note-q">${esc(qTextOf(item.qid))}</span>
        <span class="note-meta">${esc(item.by === net.you ? t('om.youAsked') : msName(item.by))}</span>
      </span>
    </div>`).join('');
}
function askBoxHTML(){
  return `<input id="om-qsearch" class="q-search" type="search" value="${esc(net.ms.qQuery)}" placeholder="${esc(t('ms.qSearch'))}" aria-label="${esc(t('ms.qSearch'))}" autocomplete="off" spellcheck="false">
        <div id="om-qlist">${askListHTML()}</div>`;
}
/* While others play: choose the next question now, ask it with one tap later. */
function planHTML(){
  const ms = net.ms;
  return `<div class="panel ms-ask-panel">
      <div class="ms-ask-head"><h3 class="panel-title">${esc(t('oh.planTitle'))}</h3>
        ${ms.plan ? `<p class="plan-pick"><b>${esc(qTextOf(ms.plan))}</b><button type="button" class="icon-btn" data-act="mplan-off" aria-label="${esc(t('g.remove'))}">✕</button></p>` : `<p class="ms-ask-sub">${esc(t('oh.planSub'))}</p>`}</div>
      ${askBoxHTML()}
    </div>`;
}
function plannedHTML(){
  const ms = net.ms;
  return ms.plan ? `<div class="panel plan-ready"><p class="kicker">${esc(t('oh.planned'))}</p><p class="ms-answer-q">${esc(qTextOf(ms.plan))}</p>
      <button class="btn btn-gold" data-act="mask" data-qid="${ms.plan}">${esc(t('oh.planAsk'))}</button></div>` : '';
}
function askListHTML(){
  const ms = net.ms, used = {};
  ms.order.forEach(it => { used[it.qid] = it; });
  return TB.questionsHTML(used, ms.turnCat, ms.qQuery);
}

function mysteryTurnViewHTML(){
  const ms = net.ms, you = net.you, me = msMe(), opp = msOpp();
  const yourTurn = ms.turnId === you;
  const pending = ms.pending;
  const usedMap = {};
  ms.order.forEach(it => { usedMap[it.qid] = it; });
  const showBanner = yourTurn || !!pending;
  const banner = showBanner
    ? `<div class="turn-banner${yourTurn ? '' : ' opp'}"><span class="turn-dot" aria-hidden="true"></span><span>${yourTurn ? esc(t('om.yourTurn')) + ' — ' + esc(t('om.yourTurnSub')) : esc(t('om.theirTurn', { name: opp.name })) + ' — ' + esc(t('om.theirTurnSub', { name: opp.name }))}</span></div>`
    : '';
  let body = '';

  if (yourTurn && ms.guessOpen){
    const sel = ms.guessSel ? M.findPlayer(ms.guessSel) : null;
    body = `<div class="ms-pick-head">
        <p class="kicker">${esc(t('ms.guessKicker'))}</p>
        <h2 class="ms-title">${esc(t('om.guessTitle', { name: opp.name }))}</h2>
        <p class="ms-warn">${esc(t('om.guessWarn'))}</p>
      </div>
      ${pickBoxHTML(true)}
      <div class="ms-sticky ms-sticky-pair">
        <button class="btn btn-ghost" data-act="mguess-back" ${ms.guessSent ? 'disabled' : ''}>${esc(t('om.guessBack'))}</button>
        <button class="btn btn-gold" id="btn-om-confirm" data-act="mguess-confirm" ${(sel && !ms.guessSent) ? '' : 'disabled'}>${esc(ms.guessSent ? t('om.guessWait') : (sel ? t('om.guessConfirm', { name: pName(sel.id) }) : t('om.guessNeedPick')))}</button>
      </div>`;
  } else if (yourTurn && pending){
    const u = usedMap[pending] || { yes: false };
    body = `<div class="panel ms-answer-panel">
        <p class="kicker">${esc(t('ms.answerTitle'))}</p>
        <p class="ms-answer-q">${esc(qTextOf(pending))}</p>
        <div class="ms-answer-badge ${u.yes ? 'yes' : 'no'}">${esc(u.yes ? t('ms.answerYes') : t('ms.answerNo'))}</div>
        <p class="ms-note">${esc(t('om.answerAbout', { name: opp.name }))}</p>
        <p class="ms-note">${esc(t('om.afterAskYou'))}</p>
        <div class="ms-answer-actions">
          <button class="btn btn-gold" data-act="mguess-open">${esc(t('om.makeGuess'))}</button>
          <button class="btn btn-ghost" data-act="mend-turn">${esc(t('om.endTurn'))}</button>
        </div>
      </div>`;
  } else if (yourTurn){
    body = `${plannedHTML()}<div class="panel ms-ask-panel">
        <div class="ms-ask-head">
          <h3 class="panel-title">${esc(t('om.askTitle'))}</h3>
          <p class="ms-ask-sub">${esc(t('om.askSub', { name: opp.name }))}</p>
        </div>
        ${askBoxHTML()}
      </div>
      <button class="btn btn-ghost btn-guess-early" data-act="mguess-open">${esc(t('om.makeGuess'))}</button>`;
  } else if (pending){
    const u = usedMap[pending] || { yes: false };
    body = `<div class="panel ms-answer-panel">
        <p class="kicker">${esc(t('ms.answerTitle'))}</p>
        <p class="ms-answer-q">${esc(qTextOf(pending))}</p>
        <div class="ms-answer-badge ${u.yes ? 'yes' : 'no'}">${esc(u.yes ? t('ms.answerYes') : t('ms.answerNo'))}</div>
        <p class="ms-note">${esc(t('om.answerAbout', { name: me.name }))}</p>
        <div class="wait-panel" style="padding:8px 0 0;gap:8px">
          <div class="wait-ico" aria-hidden="true">⏳</div>
          <p class="wait-note">${esc(t('om.waitingGuess', { name: opp.name }))}</p>
        </div>
      </div>`;
  } else {
    body = `<div class="panel wait-panel slim"><p class="wait-note"><span aria-hidden="true">⏳</span> ${esc(t('om.theirTurnSub', { name: opp.name }))}</p></div>${planHTML()}`;
  }

  const about = ms.order.filter(q => q.by === you), aboutMe = ms.order.filter(q => q.by !== you), fresh = pending || '';
  const mine = { owner: me, title: t('fo.yours'), order: aboutMe, star: ms.mine, note: ms.mine ? pName(ms.mine) : '', lit: !yourTurn };
  const theirs = { owner: opp, title: t('ms.secretOf', { name: opp.name }), order: about, lit: yourTurn };
  return banner + (yourTurn && ms.guessOpen ? body.replace('<div class="panel ms-pick-panel">', () => window.TB_FACE.clues(about) + '<div class="panel ms-pick-panel">') : window.TB_FACE.board([mine, theirs], { fresh }) + body);
}

/* ---- Group hunt: 3-8 players, one hidden star ---- */
/* Someone who came during a match, in the games that can't be watched without giving something away. */
function watchHTML(){
  const w = net.watch; if (!w) return '';
  const names = w.players.map(p => p.name).join(isAr() ? '، ' : ', ');
  return `<div class="panel wait-panel">
      <div class="wait-ico" aria-hidden="true">🎟️</div>
      <h2 class="wait-title">${esc(t('wt.title'))}</h2>
      <p class="wait-note">${esc(w.over ? t('wt.over') : t('wt.playing', { names, game: t(GAME_TITLES[w.game]) }))}</p>
    </div>
    ${scoreboardHTML(w.players)}`;
}
/* The tournament's button at the top of every match, and the table it opens. */
function renderCup(){
  const c = net.cup, btn = $('btn-og-cup');
  btn.hidden = !c;
  if (!c){ TB.hideSheet($('cup-sheet')); return; }
  btn.textContent = `🏆 ${Math.min(c.played + (net.result ? 0 : 1), c.total)}/${c.total}`;
  $('cup-table').innerHTML = cupHTML(c);
}
/* The tournament so far. After the last match it starts with the champion and the podium. */
function cupHTML(c){
  const best = c.table.filter(r => r.champion), names = best.map(r => r.name).join(isAr() ? ' و' : ' & ');
  const place = r => 1 + c.table.filter(x => x.points > r.points || (x.points === r.points && x.champion && !r.champion)).length;
  return `<div class="panel cup${best.length ? ' done' : ''}">
      <h3 class="panel-title">${esc(best.length ? t(best.length > 1 ? 'cu.champs' : 'cu.champ', { name: names }) : t('cu.after', { n: c.played, all: c.total }))}</h3>
      ${best.length ? podiumHTML(c.table.slice(0, 3).map(r => ({ name: r.name, color: r.color, place: place(r), note: t('cu.pts', { n: r.points }) }))) : ''}
      <div class="lobby-players">${c.table.map(r => `<div class="lobby-player${r.id && r.id === net.you ? ' me' : ''}"><b class="cup-rank">${c.played ? place(r) : '–'}</b>${crestHTML(r, 'crest-sm')}<span class="lp-name">${r.bot ? '🤖 ' : ''}${esc(r.name)}</span>${
        r.last ? `<span class="cup-last" dir="ltr">+${r.last}</span>` : ''}<span class="lp-wins">${esc(t('cu.pts', { n: r.points }))}</span></div>`).join('')}</div>
    </div>`;
}
/* list: up to three of { name, color, place, note }, best first. */
function podiumHTML(list){
  const step = (r, i) => (r ? `<div class="pod pod-${i + 1}">${crestHTML(r)}<b dir="auto">${esc(r.name)}</b><small>${esc(r.note)}</small><span class="pod-step">${r.place}</span></div>` : '');
  return `<div class="podium">${[1, 0, 2].map(i => step(list[i], i)).join('')}</div>`;
}
/* The best three of the match on screen, for the podium and the shared picture. */
function topThree(){
  if (net.cup && net.cup.table.some(r => r.champion)) return net.cup.table.slice(0, 3).map((r, i) => ({ name: r.name, color: r.color, place: r.champion ? 1 : i + 1, note: t('cu.pts', { n: r.points }) }));
  const place = (net.result && net.result.place) || {}, ps = gamePlayers().filter(p => place[p.id]).sort((a, b) => place[a.id] - place[b.id]);
  const note = p => (net.game === 'cards' ? (place[p.id] === 1 ? t('pd.winner') : t('pd.left', { n: p.cards }))
    : net.game === 'mercato' ? MK.note(p)
    : net.game === 'quiz' || net.game === 'career' ? t('cu.pts', { n: p.score }) : p.wins ? '🏆 ' + p.wins : '');
  return ps.slice(0, 3).map(p => ({ name: p.name, color: p.color, place: place[p.id], note: note(p) }));
}
function shareMatch(){
  const champs = net.cup ? net.cup.table.filter(r => r.champion) : [], name = $('og-root').querySelector('.final-name');
  const winners = gamePlayers().filter(p => net.result && net.result.winners.includes(p.id));
  /* "You win!" means nothing in a picture other people see, so it names the winner. */
  const title = champs.length ? t(champs.length > 1 ? 'cu.champs' : 'cu.champ', { name: champs.map(r => r.name).join(' & ') })
    : winners.length === 1 ? t('cd.wins', { name: winners[0].name }).replace(/🏆\s*/u, '') : name ? name.textContent : '';
  TB.shareResult({ game: t(GAME_TITLES[net.game]), title, rows: topThree().map(r => { const k = kitOf(r); return { place: r.place, name: r.name, note: r.note, color: k.c, ci: k.ci, letters: initials(r.name) }; }) });
}
function scoreboardHTML(players){
  if (net.cup && net.cup.played) return cupHTML(net.cup);
  const rows = (players || []).slice().sort((a, b) => (b.wins || 0) - (a.wins || 0)).map(p => `<div class="lobby-player">
      ${crestHTML(p, 'crest-sm')}<span class="lp-name">${esc(p.name)}</span><span class="lp-wins">🏆 ${p.wins || 0}</span></div>`).join('');
  return `<div class="panel"><h3 class="panel-title">${esc(t('on.scoreboard'))}</h3><div class="lobby-players">${rows}</div></div>`;
}
function huntPlayersHTML(){
  const ms = net.ms;
  return `<div class="who-row">${ms.players.map(p => {
    const out = ms.out.indexOf(p.id) !== -1, asked = ms.order.filter(it => it.by === p.id).length;
    return `<span class="who${p.id === ms.turnId ? ' now' : ''}${out || !p.connected ? ' gone' : ''}">${crestHTML(p)}<b class="${p.id === net.you ? '' : TB.longName(p.name)}" dir="auto">${esc(p.id === net.you ? t('g.you') : p.name)}</b><small>${esc(out ? t('oh.whoOut') : t('oh.whoAsked', { n: asked }))}</small></span>`;
  }).join('')}</div>`;
}
function missesHTML(){
  return net.ms.misses.map(x => `<div class="note-row"><span class="note-ans no">✕</span><span class="note-main">
      <span class="note-q">${esc(pName(x.pid))}</span> <span class="note-meta">${esc(t('oh.guessedBy', { name: x.by === net.you ? t('om.youAsked') : msName(x.by) }))}</span></span></div>`).join('');
}
function huntNotesHTML(){
  const ms = net.ms, n = ms.order.length + ms.misses.length;
  return n ? `<div class="panel ms-notes">
      <h3 class="panel-title"><span>${esc(t('oh.clues'))}</span> <span class="count-pill">${n}</span></h3>
      <div class="ms-notes-list">${missesHTML()}${ms.order.length ? orderHTML() : ''}</div>
    </div>` : '';
}
function huntViewHTML(){
  const ms = net.ms, mine = ms.turnId === net.you, out = ms.out.indexOf(net.you) !== -1;
  const who = msName(ms.turnId);
  const usedMap = {};
  ms.order.forEach(it => { usedMap[it.qid] = it; });
  const head = `${huntPlayersHTML()}
    <div class="turn-banner${mine ? '' : ' opp'}"><span class="turn-dot" aria-hidden="true"></span><span>${esc(mine ? t('om.yourTurn') + ' — ' + t('om.yourTurnSub') : t('om.theirTurn', { name: who }))}</span> <b id="om-clock"></b></div>`;
  if (mine && ms.guessOpen){
    const sel = ms.guessSel ? M.findPlayer(ms.guessSel) : null;
    return `${head}<div class="ms-pick-head">
        <p class="kicker">${esc(t('ms.guessKicker'))}</p>
        <h2 class="ms-title">${esc(t('oh.guessTitle'))}</h2>
        <p class="ms-warn">${esc(t('oh.guessWarn'))}</p>
      </div>
      ${window.TB_FACE.clues(ms.order)}${pickBoxHTML(true)}
      <div class="ms-sticky ms-sticky-pair">
        <button class="btn btn-ghost" data-act="mguess-back" ${ms.guessSent ? 'disabled' : ''}>${esc(t('om.guessBack'))}</button>
        <button class="btn btn-gold" id="btn-om-confirm" data-act="mguess-confirm" ${(sel && !ms.guessSent) ? '' : 'disabled'}>${esc(ms.guessSent ? t('om.guessWait') : (sel ? t('om.guessConfirm', { name: pName(sel.id) }) : t('om.guessNeedPick')))}</button>
      </div>`;
  }
  let body = '';
  if (ms.pending){
    const u = usedMap[ms.pending] || { yes: false };
    body = `<div class="panel ms-answer-panel">
        <p class="kicker">${esc(t('ms.answerTitle'))}</p>
        <p class="ms-answer-q">${esc(qTextOf(ms.pending))}</p>
        <div class="ms-answer-badge ${u.yes ? 'yes' : 'no'}">${esc(u.yes ? t('ms.answerYes') : t('ms.answerNo'))}</div>
        ${mine ? `<p class="ms-note">${esc(t('om.afterAskYou'))}</p>
        <div class="ms-answer-actions">
          <button class="btn btn-gold" data-act="mguess-open">${esc(t('om.makeGuess'))}</button>
          <button class="btn btn-ghost" data-act="mend-turn">${esc(t('om.endTurn'))}</button>
        </div>` : `<p class="wait-note">${esc(t('om.waitingGuess', { name: who }))}</p>`}
      </div>`;
  } else if (mine){
    body = `${plannedHTML()}<div class="panel ms-ask-panel">
        <div class="ms-ask-head">
          <h3 class="panel-title">${esc(t('om.askTitle'))}</h3>
          <p class="ms-ask-sub">${esc(t('oh.askSub'))}</p>
        </div>
        ${askBoxHTML()}
      </div>
      <div class="ms-answer-actions">
        <button class="btn btn-gold" data-act="mguess-open">${esc(t('om.makeGuess'))}</button>
        <button class="btn btn-ghost" data-act="mend-turn">${esc(t('om.endTurn'))}</button>
      </div>`;
  } else {
    body = out ? '' : planHTML();
  }
  const missed = ms.misses.length ? `<p class="fo-missed">${ms.misses.map(x => `<span>✕ ${esc(pName(x.pid))}</span>`).join('')}</p>` : '';
  const star = window.TB_FACE.board([{ title: t('oh.starWas'), order: ms.order, lit: true }], { fresh: ms.pending || '', extra: missed });
  return head + (out ? `<p class="away-note" role="status">${esc(t('oh.youAreOut'))}</p>` : '') + star + body;
}
/* True only the first time the end of a match is drawn, so its animation plays once. */
function overIsNew(){ const ms = net.ms, fresh = ms.shownOver !== ms.overKey; ms.shownOver = ms.overKey; return fresh; }
function huntOverViewHTML(){
  const ms = net.ms, o = ms.over;
  const winner = ms.players.find(p => p.id === o.winnerId) || { id: o.winnerId, name: '?', color: 0 };
  const fp = o.star ? M.findPlayer(o.star) : null;
  const nat = fp ? NATIONS[fp.nat] : null;
  const reason = t(o.reason === 'correct' ? 'oh.overCorrect' : (o.reason === 'last' ? 'oh.overLast' : 'oh.overLeft'), { name: winner.name, star: pName(o.star) });
  return `${window.TB_JOURNEY.html({ clubs: [], count: 0, fresh: overIsNew(), reveal: { name: pName(o.star), nat: fp ? fp.nat : '', title: t('oh.starWas'), note: esc(nat ? nat[lang()] : ''), good: true } })}
    <div class="final-hero">
      ${crestHTML(winner, 'crest-xl')}
      <h1 class="final-name">${esc(o.winnerId === net.you ? t('oh.youWin') : t('oh.wins', { name: winner.name }))}</h1>
      <p class="final-quip">${esc(reason)}</p>
    </div>
    ${scoreboardHTML(ms.players)}
    ${huntNotesHTML()}
    ${continueHTML()}`;
}
function continueHTML(){
  return `<div class="og-continue">
      ${net.waiting.length ? `<p class="lobby-wait">${esc(t('wt.list', { names: net.waiting.join(isAr() ? '، ' : ', ') }))}</p>` : ''}
      ${net.you === net.hostId ? `<button class="btn btn-primary btn-xl" data-act="again">${esc(!net.cup ? t('on.playAgain') : net.cup.played < net.cup.total ? t('cu.next', { n: net.cup.played + 1, all: net.cup.total }) : t('cu.again'))}</button>
      <button class="btn btn-ghost" data-act="rematch">${esc(t('on.nextMatch'))}</button>` : `<p class="lobby-wait">${esc(t('on.nextMatchWaiting'))}</p>`}
      <button class="btn btn-ghost" data-act="share">${esc(t('sh.btn'))}</button>
      <button class="foot-link" type="button" data-report="${net.lobby ? net.lobby.game : 'online'}">${esc(t('rp.open'))}</button>
    </div>`;
}

function mysteryOverViewHTML(){
  const ms = net.ms, o = ms.over, you = net.you;
  const players = ms.players || [];
  const winner = players.find(p => p.id === o.winnerId) || { id: o.winnerId, name: '?', color: 0 };
  const loser = players.find(p => p.id === o.loserId) || { id: o.loserId, name: '?', color: 1 };
  const iWon = o.winnerId === you;
  const secrets = o.secrets || {};
  let reason;
  if (o.reason === 'left') reason = t('om.overLeft', { winner: winner.name, loser: loser.name });
  else if (o.reason === 'correct') reason = t('om.overCorrect', { winner: winner.name, star: pName(secrets[loser.id]) });
  else reason = t('om.overWrong', { loser: loser.name, guess: pName(o.guessId), secret: pName(secrets[winner.id]) });

  const stars = window.TB_FACE.stars(players.map(p => ({ title: t('om.secretOf') + ' · ' + p.name + (p.id === you ? ' (' + t('g.you') + ')' : ''), star: secrets[p.id], won: p.id === o.winnerId })), overIsNew());

  return `<div class="final-hero">
      <p class="kicker">${esc(t('home.msTitle'))}</p>
      <div class="trophy" aria-hidden="true">🏆</div>
      ${crestHTML(winner, 'crest-xl')}
      <h1 class="final-name">${esc(iWon ? t('om.overYouWin') : t('om.overWin', { name: winner.name }))}</h1>
      <p class="final-quip">${esc(reason)}</p>
    </div>
    ${stars}
    ${scoreboardHTML(players)}
    <div class="panel">
      <h3 class="panel-title">${esc(t('om.notes'))} <span class="count-pill">${ms.order.length}</span></h3>
      <div class="ms-notes-list">${orderHTML()}</div>
    </div>
    ${continueHTML()}`;
}

/* ============================================================
   ONLINE NUMBERS QUIZ
   ============================================================ */
function ensureTick(){
  if (tickTimer) return;
  tickTimer = setInterval(tick, 100);
}
function stopTick(){
  if (tickTimer){ clearInterval(tickTimer); tickTimer = null; }
}
function handleQuizState(m){
  const s = net.qz;
  net.hostId = m.hostId; net.game = 'quiz'; net.code = m.code; net.inRoom = true;
  notePresence(s.players, m.players);
  s.players = m.players || []; s.phase = m.phase;
  const resumed = net.resumed; net.resumed = false;
  if (resumed) s.readyLocal = false;
  TB.seen.add('quiz', m.qid);                          // only known once the answer is out
  if (m.phase === 'question'){
    const r = m.round;
    const key = r.isET ? ('et' + r.etCount) : ('r' + r.no);
    if (s.roundKey !== key){
      s.roundKey = key; s.input = ''; s.captainArmed = false; s.locked = false; s.lastSubmit = null;
      s.timeUpLocal = false; s.lastWhole = null; s.fxKey = ''; s.readyLocal = false;
    }
    s.round = r; s.submitted = m.submitted || []; s.reveal = null; s.ready = []; s.final = null;
    if (resumed){                                     // trust the server about whether our guess arrived
      s.locked = s.submitted.indexOf(net.you) !== -1;
      s.lastSubmit = s.locked ? net.resumedGuess : null;
      s.timeUpLocal = false;
    }
    s.endsAt = r.endsAt; s.clock = r.clock; s.offset = (m.now || Date.now()) - Date.now();
    if (r.clock > 0) ensureTick(); else stopTick();
  } else if (m.phase === 'reveal'){
    stopTick();
    s.round = m.round; s.reveal = m.reveal; s.ready = m.ready || []; s.submitted = m.submitted || []; s.final = null;
    const key = s.roundKey + ':' + (m.round.isET ? 'et' + m.round.etCount : 'r' + m.round.no) + ':' + m.reveal.answer;
    if (s.fxKey !== key){ s.fxKey = key; s.revealAt = resumed ? 0 : Date.now(); queueRevealFx(key); }
  } else if (m.phase === 'final'){
    stopTick();
    s.round = null; s.reveal = null; s.final = m.final; s.phase = 'final';
    const fkey = 'final:' + m.final.championId + ':' + m.final.standings.map(x => x.score).join(',');
    if (s.finalFxKey !== fkey){ s.finalFxKey = fkey; queueFinalFx(fkey); }
  }
  showGameScreen();
}

function queueRevealFx(key){
  Sound.riser();
  setTimeout(() => {
    if (TB.screen() !== 'screen-online-game' || net.game !== 'quiz' || net.qz.phase !== 'reveal' || net.qz.fxKey !== key) return;
    const rv = net.qz.reveal;
    const mine = (rv.results || []).find(r => r.id === net.you) || {};
    const anyWin = (rv.results || []).some(r => r.win);
    const anyTop = (rv.results || []).some(r => r.top);
    if (anyWin){
      Sound.goal(anyTop || mine.top);
      if (mine.top) Confetti.burst({ count: 120, y: 0.32, power: 13, life: 2.2 });
      else if (mine.win) Confetti.burst({ count: 55, y: 0.42, power: 9.5, life: 1.4 });
    } else Sound.ooh();
  }, TB.LINE_SECONDS * 1000);
}
function queueFinalFx(key){
  setTimeout(() => {
    if (TB.screen() !== 'screen-online-game' || net.game !== 'quiz' || net.qz.phase !== 'final' || net.qz.finalFxKey !== key) return;
    Sound.win();
    Confetti.burst({ count: 130, x: 0.5, y: 0.36, power: 14, life: 2.7 });
    setTimeout(() => { if (TB.screen() === 'screen-online-game') Confetti.burst({ count: 70, x: 0.06, y: 0.5, dir: -Math.PI / 3.1, cone: 0.9, power: 15, life: 2.4 }); }, 280);
    setTimeout(() => { if (TB.screen() === 'screen-online-game') Confetti.burst({ count: 70, x: 0.94, y: 0.5, dir: -Math.PI + Math.PI / 3.1, cone: 0.9, power: 15, life: 2.4 }); }, 450);
  }, 200);
}

function captainUsedByMe(){
  const s = net.qz; const me = (s.players || []).find(p => p.id === net.you);
  return !!(me && me.captainUsed);
}
function huntTick(){
  const ms = ({ cards: net.cd, impostor: net.im, career: net.cp })[net.game] || net.ms, el = document.getElementById('om-clock');
  if (!el || !ms.endsAt) return;
  const left = Math.max(0, Math.ceil((ms.endsAt - (Date.now() + ms.offset)) / 1000));
  const say = TB.secs(left);
  if (el.textContent === say) return;
  el.textContent = say;
  const table = document.querySelector('.cd-table'), full = net.game === 'cards' ? C.RULES.turnSeconds : 45;
  if (table){ table.style.setProperty('--left', Math.min(1, left / full)); table.classList.toggle('late', left <= 10); }
}
function tick(){
  if (net.game === 'mercato'){ MK.tick(); return; }
  if (net.game !== 'quiz'){ huntTick(); return; }
  const s = net.qz;
  if (TB.screen() !== 'screen-online-game' || net.game !== 'quiz' || s.phase !== 'question' || !s.round || !s.round.endsAt) return;
  const left = Math.max(0, (s.round.endsAt - (Date.now() + s.offset)) / 1000);
  const fill = document.getElementById('oq-clock-fill');
  const num = document.getElementById('oq-clock-num');
  const wrap = document.getElementById('oq-clock');
  if (fill) fill.style.width = (left / s.clock * 100).toFixed(2) + '%';
  const whole = Math.ceil(left);
  if (num && whole !== s.lastWhole){
    s.lastWhole = whole;
    num.textContent = TB.secs(whole);
    if (whole <= 5 && whole > 0 && !s.locked) Sound.tick();
  }
  if (wrap) wrap.classList.toggle('low', left <= Math.min(6, s.clock * 0.3));
  if (left <= 0 && !s.timeUpLocal){
    s.timeUpLocal = true;
    Sound.timeUp();
    if (!s.locked && s.phase === 'question'){
      s.locked = true;
      const value = s.input === '' ? null : parseInt(s.input, 10);
      const captain = s.captainArmed && value !== null && !captainUsedByMe();
      s.lastSubmit = { value, captain };
      s.captainArmed = false;
      sendMsg({ type: 'quizSubmit', value, captain });
      renderGame();
    }
  }
}
function quizKey(key){
  const s = net.qz;
  if (s.phase !== 'question' || s.locked || s.timeUpLocal) return;
  if (key === 'back') s.input = s.input.slice(0, -1);
  else if (key === 'clear') s.input = '';
  else if (/^[0-9]$/.test(key)){
    if (s.input.length >= 5) return;
    if (s.input === '0') s.input = '';
    s.input += key;
  } else return;
  Sound.key();
  renderGame();
}
function quizLockIn(){
  const s = net.qz;
  if (s.phase !== 'question' || s.locked || s.timeUpLocal) return;
  s.locked = true;
  const value = s.input === '' ? null : parseInt(s.input, 10);
  const captain = s.captainArmed && value !== null && !captainUsedByMe();
  s.lastSubmit = { value, captain };
  s.captainArmed = false;
  Sound.lock();
  sendMsg({ type: 'quizSubmit', value, captain });
  renderGame();
}

function quizViewHTML(){
  const s = net.qz;
  if (s.phase === 'question' && s.round) return quizQuestionHTML();
  if (s.phase === 'reveal' && s.reveal && s.round) return quizRevealHTML();
  if (s.phase === 'final' && s.final) return quizFinalHTML();
  return `<div class="panel wait-panel"><div class="wait-ico" aria-hidden="true">⏳</div><p class="wait-note">${esc(t('oq.waitingStart'))}</p></div>`;
}

function quizQuestionHTML(){
  const s = net.qz, you = net.you, r = s.round;
  const cat = (window.CATEGORIES && CATEGORIES[r.q.cat]) || { emoji: '⚽', name: { en: r.q.cat, ar: r.q.cat } };
  const qTxt = isAr() ? r.q.qAr : r.q.qEn;
  const unit = isAr() ? r.q.unitAr : r.q.unitEn;
  const roundLabel = r.isET ? t('oq.et') : t('oq.roundOf', { n: r.no, total: r.total });
  const chips = `<div class="chip-row"><span class="chip chip-main">${esc(roundLabel)}</span><span class="chip chip-cat">${esc(cat.emoji + ' ' + L(cat.name))}</span>${r.double ? `<span class="chip chip-hot">${esc(t('oq.derby'))}</span>` : ''}</div>`;
  const me = (s.players || []).find(p => p.id === you) || { id: you, name: '', color: 0, captainUsed: false };
  const submitted = s.locked || s.submitted.indexOf(you) !== -1;
  const connected = (s.players || []).filter(p => p.connected);

  if (submitted){
    const done = (id) => s.submitted.indexOf(id) !== -1 || (id === you && s.locked);
    const cnt = connected.filter(p => done(p.id)).length;
    const dots = connected.map(p => `<span class="qp-dot${done(p.id) ? ' done' : ''}${p.id === you ? ' you' : ''}">${done(p.id) ? '✓ ' : ''}${esc(p.name)}</span>`).join('');
    const val = s.lastSubmit ? s.lastSubmit.value : null;
    const hasVal = s.lastSubmit && val !== null;
    const shown = s.lastSubmit ? (val === null ? '—' : String(val)) : '✓';
    return `<div class="q-head">${chips}</div>
      <div class="panel q-card">
        <p class="q-text">${esc(qTxt)}</p>
        <p class="q-unit">${esc(t('oq.yourGuess', { unit }))}</p>
        <div class="answer-display ${hasVal ? 'filled' : 'empty'}">${esc(shown)}</div>
        <div class="oq-waiting-panel">
          <div class="check-big" aria-hidden="true">🔒</div>
          <h3 class="ready-title">${esc(t('oq.submitted'))}</h3>
          <p class="oq-progress">${s.timeUpLocal ? esc(t('oq.timeUp')) + '<br>' : ''}${esc(t('oq.progress', { n: cnt, total: connected.length }))}</p>
          <div class="quiz-progress">${dots}</div>
        </div>
      </div>`;
  }

  const clock = r.clock;
  const input = s.input || '';
  const capUsed = !!me.captainUsed;
  const armed = s.captainArmed && !capUsed;
  const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-act="qkey" data-key="${n}">${n}</button>`).join('')
    + `<button type="button" data-act="qkey" data-key="clear" class="key-fn">C</button>`
    + `<button type="button" data-act="qkey" data-key="0">0</button>`
    + `<button type="button" data-act="qkey" data-key="back" class="key-fn" aria-label="Backspace">⌫</button>`;
  return `<div class="q-head">
      ${chips}
      <div class="q-player">${crestHTML(me, 'crest-sm')}<span>${esc(me.name)}</span></div>
    </div>
    <div class="panel q-card">
      <p class="q-text">${esc(qTxt)}</p>
      <p class="q-unit">${esc(t('oq.yourGuess', { unit }))}</p>
      <div class="answer-display ${input === '' ? 'empty' : 'filled'}" id="oq-answer">${input === '' ? '?' : esc(input)}</div>
      ${clock > 0 ? `<div class="clock" id="oq-clock"><div class="clock-bar"><div class="clock-fill" id="oq-clock-fill"></div></div><span class="clock-num" id="oq-clock-num">${esc(TB.secs(clock))}</span></div>` : ''}
      <div class="keypad" id="oq-keypad">${keys}</div>
      <button type="button" class="captain-toggle${capUsed ? ' used' : ''}" data-act="qcaptain" aria-pressed="${armed ? 'true' : 'false'}" ${capUsed ? 'disabled' : ''}>
        <span class="cap-icon" aria-hidden="true">🎖️</span>
        <span class="cap-text"><b>${esc(t('oq.captain'))}</b><small>${esc(capUsed ? t('oq.captainUsed') : t('oq.captainSub'))}</small></span>
        <span class="cap-state" id="oq-cap-state">${esc(capUsed ? t('oq.captainUsedTag') : (armed ? t('oq.captainOn') : t('oq.captainOff')))}</span>
      </button>
      <button type="button" class="btn btn-primary btn-xl" data-act="qlockin" id="btn-oq-lockin">${esc(t('oq.lockIn'))}</button>
    </div>`;
}

/* While the ball still rolls. A reveal that is drawn again after that shows its end at once. */
function revealIsNew(){ return Date.now() - (net.qz.revealAt || 0) < 400; }
function goalLineEntries(){
  const s = net.qz, rv = s.reveal;
  return (s.players || []).map(p => {
    const e = (rv.results || []).find(x => x.id === p.id) || { value: null, win: false };
    return { value: e.value, win: e.win, name: p.name, color: p.color };
  });
}

function quizRevealHTML(){
  const s = net.qz, you = net.you, r = s.round, rv = s.reveal;
  const cat = (window.CATEGORIES && CATEGORIES[r.q.cat]) || { emoji: '⚽', name: { en: r.q.cat, ar: r.q.cat } };
  const roundLabel = r.isET ? t('oq.et') : t('oq.roundOf', { n: r.no, total: r.total });
  const entries = (s.players || []).map(p => {
    const e = (rv.results || []).find(x => x.id === p.id) || { id: p.id, value: null, captain: false, dist: null, base: 0, pts: 0, win: false, top: false };
    return Object.assign({}, e, { name: p.name, color: p.color, connected: p.connected });
  });
  const sorted = entries.slice().sort((a, b) => {
    if ((a.value === null) !== (b.value === null)) return a.value === null ? 1 : -1;
    return (b.pts - a.pts) || ((a.dist == null ? 1e9 : a.dist) - (b.dist == null ? 1e9 : b.dist));
  });
  const rows = sorted.map((e, i) => {
    const tags = [];
    if (e.top) tags.push(`<span class="res-tag tag-top">${esc(t('quiz.exactTag'))}</span>`);
    else if (e.win) tags.push(`<span class="res-tag tag-win">${esc(t('quiz.closest'))}</span>`);
    if (e.captain) tags.push(`<span class="res-tag tag-cap">${e.win ? esc(t('quiz.captainTagWin')) : esc(t('quiz.captainTagUsed'))}</span>`);
    if (rv.double && e.win) tags.push(`<span class="res-tag tag-dbl">${esc(t('quiz.doubleTag'))}</span>`);
    const sub = e.value === null ? esc(t('quiz.noGuessShort')) : (e.top ? t('quiz.guessedExact', { v: e.value }) : t('quiz.guessedOff', { v: e.value, d: e.dist }));
    const pts = e.win ? `<bdi dir="ltr">+${e.pts}</bdi><small>${esc(goalWord(e.pts))}</small>` : '0';
    return `<div class="res-row${e.win ? ' win' : ''}${e.top ? ' exact' : ''}" style="--d:${(0.1 + i * 0.07).toFixed(2)}s">
      ${crestHTML(e, 'crest-sm')}
      <div class="res-main">
        <div class="res-line"><b>${esc(e.name)}${e.id === you ? ` <span class="res-tag tag-you">${esc(t('g.you'))}</span>` : ''}</b>${tags.join('')}</div>
        <div class="res-sub">${sub}</div>
        <div class="res-comment">“${esc(TB.commentFor(e, rv.answer))}”</div>
      </div>
      <div class="res-pts">${pts}</div>
    </div>`;
  }).join('');
  const standings = (s.players || []).slice().sort((a, b) => b.score - a.score).map(p =>
    `<span class="qp-dot${p.id === you ? ' you' : ''}">${esc(p.name)} · <b>${p.score}</b></span>`).join('');

  const connected = (s.players || []).filter(p => p.connected);
  const ready = s.ready || [];
  const isReady = (p) => ready.indexOf(p.id) !== -1 || (p.id === you && s.readyLocal);
  const iReady = ready.indexOf(you) !== -1 || s.readyLocal;
  const readyDots = connected.map(p => `<span class="qp-dot${isReady(p) ? ' done' : ''}${p.id === you ? ' you' : ''}">${isReady(p) ? '✓ ' : ''}${esc(p.name)}</span>`).join('');

  return `<div class="oq-reveal${revealIsNew() ? ' line-first' : ''}"><div class="reveal-head">
      <p class="kicker">${esc(roundLabel + ' · ' + cat.emoji + ' ' + L(cat.name) + (rv.double ? ' · ' + t('quiz.doubleGoals') : ''))}</p>
      <p class="reveal-q">${esc(isAr() ? r.q.qAr : r.q.qEn)}</p>
    </div>
    <div class="panel gl-panel"><div class="gl" id="oq-goalline"></div></div>
    <div class="reveal-head">
      <div class="reveal-answer">
        <span class="ans-num" id="oq-ans-num">${rv.answer}</span>
        <span class="ans-unit">${esc(isAr() ? window.TB_AR_WORD(rv.answer, r.q.unitAr) : r.q.unitEn)}</span>
      </div>
      <p class="reveal-fact">${esc(isAr() ? rv.factAr : rv.factEn)}</p>
    </div>
    <div class="results">${rows}</div>
    <div class="panel quiz-standings">
      <h3 class="panel-title">${esc(t('oq.liveTable'))}</h3>
      <div class="quiz-progress">${standings}</div>
    </div>
    <div class="og-continue">
      ${iReady ? `<p class="lobby-wait">${esc(t('oq.waitingReady'))}</p>` : `<button class="btn btn-primary btn-xl" data-act="qcontinue">${esc(t('oq.continue'))}</button>`}
      <div class="quiz-progress">${readyDots}</div>
    </div></div>`;
}

function awardCard(icon, label, names, sub){
  const val = isAr() ? names.join(' و ') : names.join(' & ');
  return `<div class="award-card"><span class="award-ico" aria-hidden="true">${icon}</span><div>
    <div class="award-label">${esc(label)}</div>
    <div class="award-value">${esc(val)}<small>${esc(sub)}</small></div>
  </div></div>`;
}

function quizFinalHTML(){
  const s = net.qz, f = s.final, you = net.you;
  const st = f.standings || [];
  const champ = st[0];
  const ck = kitOf({ color: champ.color });
  const rows = st.map((p, i) => {
    const avg = p.avgMiss == null ? '—' : Math.round(p.avgMiss);
    const shots = p.valid + ' ' + (p.valid === 1 ? t('quiz.shot') : t('quiz.shots'));
    const sub = t('quiz.tableStats', { exact: p.exact, shots, avg });
    return `<div class="ft-row${i === 0 ? ' first' : ''}">
      <span class="ft-rank">${i + 1}</span>
      ${crestHTML({ name: p.name, color: p.color }, 'crest-sm')}
      <div class="ft-main">
        <div class="ft-name">${esc(p.name)}${p.id === you ? ` <span class="res-tag tag-you">${esc(t('g.you'))}</span>` : ''}</div>
        <div class="ft-stats">${esc(sub)}</div>
      </div>
      <div class="ft-goals">${p.score}<small>${esc(goalWord(p.score))}</small></div>
    </div>`;
  }).join('');

  const cards = [];
  const bestExact = Math.max(0, ...st.map(p => p.exact || 0));
  if (bestExact > 0){
    const names = st.filter(p => p.exact === bestExact).map(p => p.name);
    cards.push(awardCard('🎯', t('quiz.awardSniper'), names, t('quiz.awardSniperSub', { n: bestExact })));
  }
  const bestCap = Math.max(0, ...st.map(p => p.capPts || 0));
  if (bestCap > 0){
    const names = st.filter(p => p.capPts === bestCap).map(p => p.name);
    cards.push(awardCard('🎖️', t('quiz.awardCaptain'), names, t('quiz.awardCaptainSub', { n: bestCap })));
  }
  const bestRU = Math.max(0, ...st.map(p => p.runnerUps || 0));
  if (bestRU > 0){
    const names = st.filter(p => p.runnerUps === bestRU).map(p => p.name);
    cards.push(awardCard('🥅', t('quiz.awardWoodwork'), names, t('quiz.awardWoodworkSub', { n: bestRU })));
  }
  const withValid = st.filter(p => p.valid > 0);
  if (withValid.length >= 2){
    const worst = Math.max(...withValid.map(p => p.avgMiss || 0));
    if (worst > 0){
      const names = withValid.filter(p => p.avgMiss === worst).map(p => p.name);
      cards.push(awardCard('💨', t('quiz.awardSpray'), names, t('quiz.awardSpraySub', { n: Math.round(worst) })));
    }
  }

  return `<div class="final-hero">
      <p class="kicker">${esc(f.wentET ? t('oq.finalKickerET') : t('oq.finalKicker'))}</p>
      <div class="trophy" aria-hidden="true">🏆</div>
      <p class="final-label">${esc(t('oq.championLabel'))}</p>
      <div class="crest crest-xl" style="--c:${ck.c};--ci:${ck.ci}">${esc(initials(champ.name))}</div>
      <h1 class="final-name">${esc(champ.name)}</h1>
      <p class="final-score">${esc(goalCount(champ.score))}</p>
      <p class="final-quip">${esc(champ.id === you ? t('oq.youAreChampion') : t('oq.championIs', { name: champ.name }))}</p>
    </div>
    <div class="panel">
      <h3 class="panel-title">${esc(t('quiz.finalTable'))}</h3>
      <div class="final-table">${rows}</div>
    </div>
    <div class="awards">${cards.join('')}</div>
    ${scoreboardHTML(s.players)}
    ${continueHTML()}`;
}

/* ============================================================
   EL ÚLTIMO, the card game
   ============================================================ */
function cName(id){ return C.cardName(id, lang()); }
const HOW_KEY = 'cd.how_', KIND_KEY = 'cd.kind_';
function linkText(k){ return k ? t(HOW_KEY + k.how, { a: cName(k.a), b: cName(k.b), x: cName(k.x) }) : ''; }
/* The sentence about a player, or its "You ..." form when it is about this phone's player. */
function cdSay(key, id, vars){ return t(id === net.you ? key + 'You' : key, Object.assign({ name: cdName(id) }, vars)); }
function cdName(id){ const p = net.cd.players.find(x => x.id === id); return p ? (id === net.you ? t('g.you') : p.name) : ''; }

function handleCardsState(m){
  const cd = net.cd, ev = m.event || {};
  notePresence(cd.players, m.players);
  net.hostId = m.hostId; net.game = 'cards'; net.code = m.code; net.inRoom = true; net.resumed = false;
  const before = cd.calls || {}, wasTurn = cd.turnId;
  Object.assign(cd, m, { sent: false, offset: (m.now || Date.now()) - Date.now() });
  if (!cd.hand.some(c => c.uid === cd.sel) || (ev.kind && ev.kind !== 'last' && ev.kind !== 'caught')){ cd.sel = null; cd.target = null; }
  noteLastCards(before);
  if (ev.kind && ev.kind !== 'start') cd.last = ev;
  if (ev.kind === 'start') cd.prev = null;
  else if (ev.kind && ev.kind !== 'last' && ev.kind !== 'caught' && !(ev.kind === 'draw' && !ev.passed)) cd.prev = { by: ev.by, did: ev.kind === 'play' ? 'played' : ev.drawn ? 'drew' : 'passed' };
  if (m.phase === 'turn') ensureTick(); else stopTick();
  if (cd.turnId !== net.you && wasTurn === net.you) TB.hideToast();         // "You can play now" is over
  if (ev.kind === 'draw' && ev.by === net.you && ev.drawn){              // only my phone knows which card it was
    ev.mine = cd.hand[cd.hand.length - 1].id;
    if (ev.passed) toast(t('cd.youDrewPass', { card: cName(ev.mine) }));    // the next move soon replaces the line under the table
  }
  const was = TB.screen() === 'screen-online-game' ? FX.before() : null;
  showGameScreen();
  FX.after(was, ev, { you: net.you, turnId: cd.turnId, wasTurn, owed: cd.owed, kind: ev.card && C.CARDS[ev.card].kind, over: m.phase === 'over', name: cdName });
  if (m.phase === 'over' && cd.overKey !== m.winnerId){
    cd.overKey = m.winnerId;
    if (m.winnerId === net.you){ Sound.win(); Confetti.burst({ count: 110, x: 0.5, y: 0.34, power: 13, life: 2.5 }); } else Sound.ooh();
  }
}

/* Someone is down to one card. They get a head start before the catch button appears for the others. */
function noteLastCards(before){
  const cd = net.cd, open = id => cd.calls[id] === 'open';
  Object.keys(cd.calls).forEach(id => {
    if (!open(id) || (before[id] === 'open' && cd.callAt[id])) return;
    cd.callAt[id] = Date.now();
    if (id !== net.you) setTimeout(() => { if (net.game === 'cards' && net.cd === cd && cd.phase === 'turn' && open(id)) renderGame(); }, C.RULES.catchAfterMs + 150);
  });
  Object.keys(cd.callAt).forEach(id => { if (!open(id)) delete cd.callAt[id]; });
}
function lastCardHTML(){
  const cd = net.cd, me = cd.players.find(p => p.id === net.you) || {};
  if (cd.calls[net.you] === 'open') return `<button type="button" class="btn btn-gold cd-call" data-act="clast">${esc(t('cd.sayLast'))}<small>${esc(t('cd.sayLastWhy'))}</small></button>`;
  if (me.out || net.watching) return '';
  return cd.players.filter(p => cd.calls[p.id] === 'open' && Date.now() - cd.callAt[p.id] >= C.RULES.catchAfterMs)
    .map(p => `<button type="button" class="btn cd-call cd-catch" data-act="ccatch" data-id="${p.id}">${esc(t('cd.catch', { name: p.name }))}</button>`).join('');
}
/* A transfer card needs someone to swap hands with. */
function swapTargetsHTML(){
  const cd = net.cd;
  return `<div class="panel cd-swap"><h3 class="panel-title">${esc(t('cd.swapWith'))}</h3><div class="lobby-players">${cd.players.filter(p => p.id !== net.you && !p.out).map(p =>
    `<button type="button" class="lobby-player im-pick${cd.target === p.id ? ' im-sel' : ''}" data-act="cswap" data-id="${p.id}" aria-pressed="${cd.target === p.id}">${crestHTML(p, 'crest-sm')}<span class="lp-name">${esc(p.name)}</span> <span class="lp-badge">🃏 ${p.cards}</span></button>`).join('')}</div></div>`;
}
function cardHTML(id, extra){
  const c = C.CARDS[id], o = extra || {};
  const kit = c.kind === 'club' ? ` style="--card:${c.c}"` : '';
  const art = c.kit ? (c.kind === 'club' ? window.TB_ART.club(c.kit, c.en) : window.TB_ART.shirt(c.kit, c.kind === 'player' ? initials(c.en) : ''))
    : `<span class="fc-ico${c.icon && c.kind !== 'pen' ? '' : ' fc-init'}" aria-hidden="true">${c.icon ? `<bdi dir="ltr">${c.icon}</bdi>` : esc(initials(c.en))}</span>`;
  const inner = `<span class="fc-kind">${esc(t(KIND_KEY + c.kind))}</span>${art}<span class="fc-name${TB.longWord(cName(id), 10)}${TB.longWord(cName(id), 13) && ' longest'}">${esc(cName(id))}</span>`;
  return o.uid == null ? `<div class="fcard fc-${c.kind}${o.cls || ''}"${kit}>${inner}</div>`
    : `<button type="button" class="fcard fc-${c.kind}${o.cls || ''}" data-act="cpick" data-uid="${o.uid}" aria-pressed="${!!o.sel}"${kit}${o.off ? ' disabled' : ''}>${inner}</button>`;
}
function lastMoveText(){
  const e = net.cd.last; if (!e) return t('cd.firstCard');
  if (e.kind === 'play'){
    const what = cdSay('cd.played', e.by, { card: cName(e.card) });
    const why = e.link.how === 'any' ? '' : ' ' + linkText(e.link);
    const skip = e.skipped ? ' ' + cdSay('cd.skipped', e.skipped) : (C.CARDS[e.card].kind === 'sub' ? ' ' + t('cd.reversed') : '');
    const more = e.took ? ' ' + cdSay('cd.took', e.took.id, { n: e.took.n })
      : e.target ? ' ' + (e.target === net.you ? t('cd.swappedWithYou', { name: cdName(e.by) }) : cdSay('cd.swapped', e.by, { other: cdName(e.target) }))
      : C.CARDS[e.card].kind === 'pen' && net.cd.owed && net.cd.turnId !== net.you ? ' ' + t('cd.owedOther', { name: cdName(net.cd.turnId), n: net.cd.owed }) : '';
    return what + why + skip + more;
  }
  if (e.kind === 'wrong') return cdSay('cd.wrong', e.by, { card: cName(e.card), top: cName(e.against) });
  if (e.mine) return t(e.passed ? 'cd.youDrewPass' : net.cd.hints ? 'cd.youDrew' : 'cd.youDrewAny', { card: cName(e.mine) });
  if (e.kind === 'draw') return cdSay(e.passed ? 'cd.drewPass' : 'cd.drew', e.by);
  if (e.kind === 'penalty') return cdSay('cd.took', e.by, { n: e.drawn });
  if (e.kind === 'last') return cdSay('cd.saidLast', e.by);
  if (e.kind === 'caught') return e.by === net.you ? t('cd.caughtByYou', { name: cdName(e.target), n: e.drawn }) : cdSay('cd.caught', e.target, { by: cdName(e.by), n: e.drawn });
  if (e.missed > 1) return cdSay(e.missed >= C.RULES.missedTurns ? 'cd.missedOut' : 'cd.missed', e.by, { n: e.missed, max: C.RULES.missedTurns });
  return cdSay(!e.timeUp ? 'cd.passed' : e.drawn ? 'cd.timeUpDrew' : 'cd.timeUp', e.by);
}
/* Everyone sits around the table in playing order, with this phone's player at the bottom. */
const WAY_SVG = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="1" y="1" width="98" height="98" rx="49" ry="49" pathLength="100"/></svg>';
const DID = { played: 'tb.played', drew: 'tb.drew', passed: 'tb.passed' };
/* Your own sign goes next to your name: above it would touch the cards. */
function seatNameHTML(p, tag){
  const you = p.id === net.you;
  return `<span class="tb-name${you || p.bot ? '' : TB.longName(p.name)}" dir="auto">${esc(you ? t('g.you') + (tag ? ' · ' + tag : '') : p.bot ? '🤖 ' + p.bot : p.name)}</span>${tag && !you ? `<span class="tb-tag">${esc(tag)}</span>` : ''}`;
}
function seatsHTML(){
  const cd = net.cd, next = FX.nextOf(cd.players, cd.turnId, cd.dir), was = cd.prev && cd.prev.by;
  return FX.around(cd.players, net.you).map(({ p, x, y }) => {
    const role = p.id === cd.turnId ? 'now' : p.id === next ? 'next' : p.id === was ? 'was' : '';
    const tag = role === 'now' ? cdSay('tb.now', p.id) : role === 'next' ? t('tb.next') : role ? cdSay(DID[cd.prev.did], p.id) : '';
    return `<div class="tb-seat ${role}${p.id === net.you ? ' you' : ''}${p.connected ? '' : ' gone'}" data-seat="${p.id}" style="--x:${x};--y:${y}">
      <span class="tb-face">${crestHTML(p)}<b class="tb-count${p.cards === 1 ? ' one' : ''}" aria-label="${esc(t('tb.cards', { n: p.cards }))}">${p.cards}</b></span>
      ${seatNameHTML(p, tag)}
    </div>`;
  }).join('');
}
function cardsViewHTML(){
  const cd = net.cd;
  if (!cd.phase) return '';
  if (cd.phase === 'over') return cardsOverHTML();
  const mine = cd.turnId === net.you, me = cd.players.find(p => p.id === net.you) || {};
  const special = C.isSpecial(cd.top) && cd.match !== cd.top;
  const owed = mine ? cd.owed : 0, size = cd.hand.length;
  const lastSpecial = size === 1 && C.isSpecial(cd.hand[0].id);          // can't win with it: draw instead
  const stuck = mine && !owed && !cd.drew && (cd.hints || lastSpecial) && !cd.hand.some(c => C.playable(c.id, size, cd.match, 0));
  const hand = cd.hand.slice().sort((a, b) => a.uid - b.uid).map(c => {
    const fits = C.playable(c.id, size, cd.match, owed);
    return cardHTML(c.id, { uid: c.uid, sel: cd.sel === c.uid, off: !mine || ((owed || cd.hints || lastSpecial) && !fits), cls: (cd.sel === c.uid ? ' sel' : '') + (mine && (owed || cd.hints) && fits ? ' fits' : '') });
  }).join('');
  const sel = cd.hand.find(c => c.uid === cd.sel);
  const swapping = mine && sel && C.CARDS[sel.id].kind === 'swap';
  const actions = !mine ? '' : stuck ? `<div class="ms-sticky cd-actions"><button class="btn btn-gold" data-act="cdraw">${esc(t('cd.draw'))}</button></div>` : `<div class="ms-sticky ms-sticky-pair cd-actions">
      ${cd.drew ? `<button class="btn btn-ghost" data-act="cpass">${esc(t('cd.pass'))}</button>` : `<button class="btn btn-ghost" data-act="cdraw">${esc(owed ? t('cd.take', { n: owed }) : t('cd.draw'))}</button>`}
      <button class="btn btn-gold" data-act="cplay" ${sel && (!swapping || cd.target) ? '' : 'disabled'}>${esc(!sel ? t('cd.pick') : swapping && !cd.target ? t('cd.pickPlayer') : t('cd.play', { card: cName(sel.id) }))}</button>
    </div>`;
  return `<div class="turn-banner${mine ? '' : ' opp'}"><span class="turn-dot" aria-hidden="true"></span><span>${esc(mine ? t('om.yourTurn') : t('om.theirTurn', { name: cdName(cd.turnId) }))}</span> <b id="om-clock"></b></div>
    <div class="cd-table">
      <div class="tb-felt" aria-hidden="true"></div>
      <div class="tb-way${cd.dir === 1 ? '' : ' back'}" aria-hidden="true">${WAY_SVG}</div>
      ${seatsHTML()}
      <div class="tb-mid">
        <p class="kicker">${esc(t('cd.connectTo'))}</p>
        <div class="cd-top${special ? ' three' : ''}">${cardHTML(cd.match, { cls: ' big' })}${special ? cardHTML(cd.top) : ''}
          <button type="button" class="fcard fc-deck${stuck ? ' must' : ''}" data-act="cdraw" ${mine && !cd.drew ? '' : 'disabled'}>
            <span class="fc-kind">${esc(t('cd.deck'))}</span><span class="fc-ico fc-init" aria-hidden="true">${cd.deck}</span><span class="fc-name">${esc(t('cd.draw'))}</span>
          </button></div>
      </div>
    </div>
    <p class="cd-last" role="status">${esc(lastMoveText())}</p>
    ${mine && me.missed === C.RULES.missedTurns - 1 ? `<p class="away-note" role="alert">${esc(t('cd.lastChance'))}</p>` : ''}
    ${owed ? `<p class="away-note" role="alert">${esc(t('cd.owed', { n: owed }))}</p>` : ''}
    ${lastCardHTML()}
    ${stuck ? `<p class="away-note" role="status">${esc(t(lastSpecial ? 'cd.lastSpecial' : 'cd.stuck'))}</p>` : ''}
    ${net.watching ? `<p class="away-note" role="status">🎟️ ${esc(t('wt.table'))}</p>` : me.out ? `<p class="away-note">${esc(t('cd.youLeft'))}</p>` : `<div class="cd-hand${mine ? '' : ' rest'}">${hand}</div>`}
    ${swapping ? swapTargetsHTML() : ''}
    ${actions}`;
}
function cardsOverHTML(){
  const cd = net.cd, w = cd.players.find(p => p.id === cd.winnerId) || { name: '?', color: 0 };
  const reason = cd.reason === 'empty' ? cdSay('cd.overEmpty', cd.winnerId) : t('cd.overLeft');
  return `<div class="final-hero">
      <p class="kicker">${esc(t('home.cdTitle'))}</p>
      ${cd.reason === 'empty' ? `<div class="win-card">${cardHTML(cd.top, { cls: ' big' })}</div>` : '<div class="trophy" aria-hidden="true">🏆</div>'}
      <h1 class="final-name">${esc(cd.winnerId === net.you ? t('cd.youWin') : t('cd.wins', { name: w.name }))}</h1>
      <p class="final-quip">${esc(reason)}</p>
      ${cd.reason === 'empty' ? `<p class="cd-last">${esc(lastMoveText())}</p>` : ''}
    </div>
    ${net.cup && net.cup.table.some(r => r.champion) ? '' : podiumHTML(topThree())}
    ${scoreboardHTML(cd.players)}
    ${continueHTML()}`;
}

/* ============================================================
   FOOTBALL IMPOSTOR
   ============================================================ */
function imName(id){ const p = net.im.players.find(x => x.id === id); return p ? (id === net.you ? t('g.you') : p.name) : ''; }
function sendClue(){
  const im = net.im;
  if (im.sent || im.phase !== 'clue' || im.turnId !== net.you) return;
  if (!im.text.trim()){ toast(t('im.errEmpty')); return; }
  im.sent = true; Sound.lock();
  sendMsg({ type: 'impClue', text: im.text });
}
function handleImpostorState(m){
  const im = net.im, ev = m.event || {}, was = im.phase, wasTurn = im.turnId;
  notePresence(im.players, m.players);
  net.hostId = m.hostId; net.game = 'impostor'; net.code = m.code; net.inRoom = true; net.resumed = false;
  im.star = null; im.tip = null;
  TB.seen.add('star', m.star);
  Object.assign(im, m, { sent: false, offset: (m.now || Date.now()) - Date.now() });
  if (ev.kind === 'start'){ Object.assign(im, { text: '', peek: false, sel: null, overKey: '' }); Sound.whistle('double'); }
  if (m.phase !== was || m.turnId !== wasTurn){
    if (wasTurn === net.you || m.phase !== 'clue') im.text = '';       // a clue prepared while waiting stays
    if (m.phase === 'clue' && m.turnId === net.you && ev.kind !== 'start') Sound.tick();
    if (m.phase === 'vote' && was === 'clue') Sound.whistle('double');
  }
  if (m.phase === 'guess' && was !== 'guess'){ Object.assign(net.ms, { guessOpen: true, guessSel: null, guessQuery: '', guessSent: false }); }
  if (m.phase === 'over') stopTick(); else ensureTick();
  showGameScreen();
  const ending = () => {
    if (net.im !== im || im.phase !== 'over') return;
    if ((m.winner === 'impostor') === (m.role === 'impostor') && m.role !== 'watcher'){ Sound.win(); Confetti.burst({ count: 110, x: 0.5, y: 0.34, power: 13, life: 2.5 }); } else Sound.ooh();
  };
  const voted = was === 'vote' && (m.phase === 'guess' || m.reason === 'wrongVote' || m.reason === 'tie');
  if (m.phase === 'clue') REVEAL.clear();
  if (voted) REVEAL.votes(m, imName, ending);
  if (m.phase === 'over' && !im.overKey){
    im.overKey = m.reason;
    if (was === 'guess' && m.guess) REVEAL.guess(m, imName, pName, ending); else if (!voted) ending();
  }
}
function secretCardHTML(){
  const im = net.im;
  if (im.role === 'watcher') return `<p class="away-note">${esc(t('im.watching'))}</p>`;
  if (!im.peek) return `<button type="button" class="im-card" data-act="ipeek"><b>${esc(t('im.showCard'))}</b><small>${esc(t('im.showCardSub'))}</small></button>`;
  const fp = im.star ? M.findPlayer(im.star) : null;
  const body = im.role === 'impostor'
    ? `<b>${esc(t('im.youAre'))}</b><small>${esc(im.tip ? t('im.tipText', { pos: POSITIONS[im.tip][lang()] }) : t('im.youAreSub'))}</small>`
    : `<b>${esc(pName(im.star))}</b><small>${esc(t('im.crewSub'))}</small>`;
  return `<button type="button" class="im-card open${im.role === 'impostor' ? ' bad' : ''}" data-act="ipeek">${body}<small>${esc(t('im.hideCard'))}</small></button>`;
}
/* Everyone around the table, in the order they speak. The middle is free for the secret card. */
function imTableHTML(middle){
  const im = net.im, ring = (im.order || []).map(id => im.players.find(p => p.id === id)).filter(p => p && !p.out), next = im.phase === 'clue' && FX.nextOf(ring, im.turnId, 1);
  const said = id => im.clues.filter(c => c.by === id).length;
  return `<div class="cd-table im-table${im.phase === 'guess' ? ' caught' : ''}"><div class="tb-felt" aria-hidden="true"></div>${FX.around(ring, net.you).map(({ p, x, y }) => {
    const now = p.id === im.turnId, soon = p.id === next && said(p.id) < im.rounds;
    return `<div class="tb-seat ${now ? 'now' : soon ? 'next' : ''}${p.connected ? '' : ' gone'}" data-seat="${p.id}" style="--x:${x};--y:${y}"><span class="tb-face">${crestHTML(p)}${im.phase === 'clue' && said(p.id) >= im.round ? '<b class="tb-count said" aria-hidden="true">✓</b>' : ''}</span>${seatNameHTML(p, im.phase === 'guess' ? '' : now ? t('im.speaking') : soon ? t('tb.next') : '')}</div>`;
  }).join('')}<div class="tb-mid">${middle}</div></div>`;
}
function cluesHTML(){
  const im = net.im;
  if (!im.clues.length) return '';
  const rows = [];
  im.players.forEach(p => {
    const mine = im.clues.filter(c => c.by === p.id);
    if (mine.length) rows.push(`<div class="note-row im-row">${crestHTML(p, 'crest-sm')}<span class="note-main"><span class="note-meta">${esc(imName(p.id))}</span>
      <span class="note-q">${mine.map(c => esc(c.text || t('im.noClue'))).join(' · ')}</span></span></div>`);
  });
  return `<div class="panel ms-notes"><h3 class="panel-title">${esc(t('im.clues'))}</h3><div class="im-clues">${rows.join('')}</div></div>`;
}
function impostorViewHTML(){
  const im = net.im, you = net.you, me = im.players.find(p => p.id === you) || {};
  if (!im.phase) return '';
  if (im.phase === 'over') return impostorOverHTML();
  const mine = im.turnId === you, plays = im.role !== 'watcher' && !me.out;
  const banner = (txt, on) => `<div class="turn-banner${on ? '' : ' opp'}"><span class="turn-dot" aria-hidden="true"></span><span>${esc(txt)}</span> <b id="om-clock"></b></div>`;
  if (im.phase === 'clue'){
    return `<div class="chip-row"><span class="chip chip-main">${esc(t('im.round', { n: im.round, total: im.rounds }))}</span></div>
      ${banner(mine ? t('im.yourClue') : t('im.theirClue', { name: imName(im.turnId) }), mine)}
      ${imTableHTML(secretCardHTML())}
      ${mine || (plays && im.clues.filter(c => c.by === you).length < im.rounds) ? `<div class="panel im-say"><label class="field"><span>${esc(t(im.role === 'impostor' ? 'im.sayImpostor' : 'im.sayCrew'))}</span>
          <input id="im-clue" type="text" maxlength="30" autocomplete="off" enterkeyhint="send" value="${esc(im.text)}" placeholder="${esc(t('im.cluePh'))}"></label>
        ${mine ? `<button class="btn btn-gold btn-xl" data-act="iclue">${esc(t('im.sendClue'))}</button>` : `<p class="lobby-options-note">${esc(t('im.prepare'))}</p>`}</div>` : ''}
      ${cluesHTML()}`;
  }
  if (im.phase === 'vote'){
    const done = im.voted.indexOf(you) !== -1;
    /* Everyone's clues stand under their name, right where people decide. */
    const said = (p, name) => `<span class="lp-name im-said">${esc(name)}<small>${im.clues.filter(c => c.by === p.id).map(c => esc(c.text || t('im.noClue'))).join(' · ')}</small></span>`;
    const list = im.players.filter(p => !p.out).map(p => {
      const status = im.voted.indexOf(p.id) !== -1 ? ` <span class="lp-badge">${esc(t('im.voted'))}</span>` : '';
      const picked = (done ? im.myVote : im.sel) === p.id;
      return p.id === you || !plays || done
        ? `<div class="lobby-player${picked ? ' im-sel' : ''}">${crestHTML(p, 'crest-sm')}${said(p, imName(p.id))}${status}</div>`
        : `<button type="button" class="lobby-player im-pick${picked ? ' im-sel' : ''}" data-act="ipick" data-id="${p.id}" aria-pressed="${picked}">${crestHTML(p, 'crest-sm')}${said(p, p.name)}${status}</button>`;
    }).join('');
    return `${banner(t('im.voteTitle'), plays && !done)}
      <div class="panel"><h3 class="panel-title">${esc(t('im.whoIsIt'))}</h3><div class="lobby-players">${list}</div></div>
      ${secretCardHTML()}
      ${!plays ? '' : done ? `<p class="lobby-wait">${esc(t('im.waitVotes'))}</p>` : `<div class="ms-sticky"><button class="btn btn-gold" data-act="ivote" ${im.sel ? '' : 'disabled'}>${esc(im.sel ? t('im.voteFor', { name: imName(im.sel) }) : t('im.pickSomeone'))}</button></div>`}`;
  }
  // guess: the impostor was voted out and gets one shot at the name
  if (!mine) return `${banner(t('im.caught', { name: imName(im.impostorId) }), false)}
      ${imTableHTML(`<div class="im-caught"><span aria-hidden="true">🕵️</span><b>${esc(t('im.lastChance', { name: imName(im.impostorId) }))}</b></div>`)}${cluesHTML()}`;
  const ms = net.ms, sel = ms.guessSel ? M.findPlayer(ms.guessSel) : null;
  return `${banner(t('im.youCaught'), true)}${cluesHTML()}
    ${pickBoxHTML(true)}
    <div class="ms-sticky"><button class="btn btn-gold" id="btn-om-confirm" data-act="mguess-confirm" ${(sel && !ms.guessSent) ? '' : 'disabled'}>${esc(ms.guessSent ? t('om.guessWait') : (sel ? t('om.guessConfirm', { name: pName(sel.id) }) : t('om.guessNeedPick')))}</button></div>`;
}
const IM_REASONS = { guessed: 'im.overGuessed', caught: 'im.overCaught', wrongVote: 'im.overWrongVote', tie: 'im.overTie', impostorLeft: 'im.overImpostorLeft', crewLeft: 'im.overCrewLeft' };
function impostorOverHTML(){
  const im = net.im, imp = im.players.find(p => p.id === im.impostorId) || { name: '?', color: 0 };
  const votes = Object.entries(im.votes || {}).map(([from, to]) => `<div class="note-row"><span class="note-main"><span class="note-q">${esc(t('im.votedFor', { a: imName(from), b: imName(to) }))}</span></span></div>`).join('');
  return `<div class="final-hero">
      <p class="kicker">${esc(t('home.imTitle'))}</p>
      <div class="trophy" aria-hidden="true">${im.winner === 'impostor' ? '🕵️' : '🏆'}</div>
      <h1 class="final-name">${esc(t(im.winner === 'impostor' ? 'im.impostorWins' : 'im.crewWins'))}</h1>
      <p class="final-quip">${esc(t(IM_REASONS[im.reason], { name: imName(im.accused) }))}</p>
    </div>
    <div class="ms-reveal-stars">
      <div class="ms-secret-card"><span class="msc-label">${esc(t('im.theImpostor'))}</span>${crestHTML(imp)}<span class="msc-name">${esc(imName(im.impostorId))}</span></div>
      <div class="ms-secret-card win"><span class="msc-label">${esc(t('im.thePlayer'))}</span><span class="msc-name">${esc(pName(im.star))}</span></div>
    </div>
    ${im.guess ? `<p class="cd-last im-center">${esc(t('im.guessedName', { x: pName(im.guess) }))}</p>` : ''}
    ${scoreboardHTML(im.players)}
    ${votes ? `<div class="panel ms-notes"><h3 class="panel-title">${esc(t('im.votes'))}</h3><div class="im-clues">${votes}</div></div>` : ''}
    ${cluesHTML()}
    ${continueHTML()}`;
}

/* ============================================================
   CAREER PATH
   ============================================================ */
function cpName(id){ const p = net.cp.players.find(x => x.id === id); return p ? (id === net.you ? t('g.you') : p.name) : ''; }
function handleCareerState(m){
  const cp = net.cp, ms = net.ms, ev = m.event || {}, newRound = m.round !== cp.round || !cp.phase;
  notePresence(cp.players, m.players);
  net.hostId = m.hostId; net.game = 'career'; net.code = m.code; net.inRoom = true; net.resumed = false;
  TB.seen.add('career', m.star);
  Object.assign(cp, m, { offset: (m.now || Date.now()) - Date.now() });
  ms.guessOpen = true; ms.guessSent = false;
  if (newRound){ ms.guessSel = null; ms.guessQuery = ''; }
  if (ev.kind === 'round') Sound.whistle('double');
  else if (ev.kind === 'club') Sound.pop();
  else if (ev.kind === 'nobody' || ev.kind === 'right'){
    const mine = ev.by === net.you, at = cp.round;
    Sound.riser();
    setTimeout(() => {
      if (TB.screen() !== 'screen-online-game' || net.cp !== cp || cp.round !== at || cp.phase !== 'reveal') return;
      if (!mine){ if (ev.by) Sound.lock(); else Sound.ooh(); return; }
      Sound.win(); Confetti.burst({ count: 90, x: 0.5, y: 0.3, power: 12, life: 2.2 });
    }, window.TB_JOURNEY.secondsToName * 1000);
  }
  else if (ev.kind === 'wrong'){
    if (ev.by === net.you){ ms.guessSel = null; ms.guessQuery = ''; Sound.ooh(); }
    else toast(t('cp.wrong', { name: cpName(ev.by), guess: pName(ev.pid) }));
  }
  if (m.phase === 'over') stopTick(); else ensureTick();
  showGameScreen();
  if (ev.kind === 'nobody' || ev.kind === 'right') window.scrollTo(0, 0);      // whoever was typing sees who it was
  if (m.phase === 'over' && !cp.overKey){
    cp.overKey = m.reason;
    if (m.winners.indexOf(net.you) !== -1){ Sound.win(); Confetti.burst({ count: 110, x: 0.5, y: 0.34, power: 13, life: 2.5 }); }
  }
}
/* The road, or the footballer stepping into the light. Each stop is animated once, however often the page is drawn. */
function careerJourneyHTML(){
  const cp = net.cp, key = [cp.round, cp.phase, cp.clubs.length].join(':'), fresh = cp.drawn !== key, round = t('cp.round', { n: cp.round, total: cp.total });
  cp.drawn = key;
  if (cp.phase !== 'reveal'){
    return window.TB_JOURNEY.html({ clubs: cp.clubs, count: cp.count, fresh, head: round,
      time: { left: Math.max(0, (cp.endsAt - Date.now() - cp.offset) / 1000), full: cp.seconds } });
  }
  const p = M.findPlayer(cp.star), by = cp.players.find(x => x.id === cp.scorerId);
  return window.TB_JOURNEY.html({ clubs: cp.clubs, count: cp.count, fresh, reveal: { name: pName(cp.star), nat: p ? p.nat : '', title: `${round} · ${t('cp.itWas')}`, good: !!by,
    note: by ? `${crestHTML(by, 'crest-sm')}<b>${esc(t(by.id === net.you ? 'cp.youGotIt' : 'cp.gotIt', { name: by.name }))}</b>` : `<b>${esc(t('cp.nobody'))}</b>` } });
}
function careerPointsHTML(){
  const cp = net.cp;
  return `<div class="jr-runners">${cp.players.slice().sort((a, b) => b.score - a.score).map(p => {
    const locked = cp.phase === 'play' && cp.locked.indexOf(p.id) !== -1, won = cp.phase === 'reveal' && cp.scorerId === p.id;
    return `<span class="jr-run${p.id === net.you ? ' you' : ''}${p.out || !p.connected ? ' gone' : ''}${locked ? ' locked' : ''}${won ? ' won' : ''}">${crestHTML(p, 'crest-sm')}<b class="${p.id === net.you ? '' : TB.longName(p.name)}" dir="auto">${esc(p.id === net.you ? t('g.you') : p.name)}</b><em>${locked ? '✕' : p.score}</em></span>`;
  }).join('')}</div>`;
}
function careerViewHTML(){
  const cp = net.cp, ms = net.ms, me = cp.players.find(p => p.id === net.you) || { out: true };
  if (!cp.phase) return '';
  if (cp.phase === 'over') return careerOverHTML();
  const banner = (txt, on) => `<div class="turn-banner${on ? '' : ' opp'}"><span class="turn-dot" aria-hidden="true"></span><span>${esc(txt)}</span> <b id="om-clock"></b></div>`;
  if (cp.phase === 'reveal') return `${banner(t(cp.round < cp.total ? 'cp.nextSoon' : 'cp.resultSoon'), false)}${careerJourneyHTML()}${careerPointsHTML()}`;
  const locked = cp.locked.indexOf(net.you) !== -1;
  const all = cp.clubs.length >= cp.count;
  const top = `${banner(t(all ? 'cp.lastCall' : 'cp.who'), !locked && !me.out)}${careerJourneyHTML()}${careerPointsHTML()}`;
  if (me.out) return `${top}<p class="away-note">${esc(t('im.watching'))}</p>`;
  if (locked) return `${top}<p class="away-note" role="status">${esc(t(all ? 'cp.lockedLast' : 'cp.locked'))}</p>`;
  return `${top}
    ${pickBoxHTML(true)}
    ${ms.guessSent ? `<p class="away-note" role="status">${esc(t('om.guessWait'))}</p>` : ''}`;
}
function careerOverHTML(){
  const cp = net.cp, names = cp.winners.map(cpName).join(isAr() ? ' و' : ' & ');
  const title = !cp.winners.length ? t('cp.noWinner') : cp.winners.length > 1 ? t('cp.shared', { names }) : cp.winners[0] === net.you ? t('cp.youWin') : t('cp.wins', { name: names });
  return `<div class="final-hero">
      <p class="kicker">${esc(t('home.cpTitle'))}</p>
      <div class="trophy" aria-hidden="true">${cp.winners.length ? '🏆' : '🤷'}</div>
      <h1 class="final-name">${esc(title)}</h1>
      ${cp.reason === 'left' ? `<p class="final-quip">${esc(t('cp.left'))}</p>` : ''}
    </div>
    ${net.cup && net.cup.table.some(r => r.champion) || !cp.winners.length ? '' : podiumHTML(topThree())}
    ${(cp.log || []).length ? `<div class="panel"><h3 class="panel-title">${esc(t('cp.recap'))}</h3><ol class="jr-log">${cp.log.map(x => {
      const p = M.findPlayer(x.star), by = cp.players.find(q => q.id === x.by);
      return `<li>${p ? window.TB_JOURNEY.footballerShirt(p) : ''}<span><b dir="auto">${esc(pName(x.star))}</b><small>${esc(by ? t('cp.recapBy', { name: by.id === net.you ? t('g.you') : by.name, n: x.clubs }) : t('cp.nobody'))}</small></span>${by ? crestHTML(by, 'crest-sm') : '<i aria-hidden="true">✕</i>'}</li>`;
    }).join('')}</ol></div>` : ''}
    ${scoreboardHTML(cp.players)}
    ${continueHTML()}`;
}

/* ============================================================
   MERCATO (drawn by mercato.js)
   ============================================================ */
function handleMercatoState(m){
  notePresence(MK.players(), m.players);
  net.hostId = m.hostId; net.game = 'mercato'; net.code = m.code; net.inRoom = true; net.resumed = false;
  MK.onState(m);
  if (m.phase === 'over') stopTick(); else ensureTick();
  showGameScreen();
}

/* ============================================================
   EVENT DELEGATION
   ============================================================ */
function sendGuess(){
  const ms = net.ms; if (ms.guessSent || !ms.guessSel) return;
  ms.guessSent = true; Sound.lock();
  const box = $('om-search');
  if (net.game === 'career' && box) box.blur();             // the keyboard closes, so the answer is in view
  sendMsg({ type: { impostor: 'impGuess', career: 'careerGuess' }[net.game] || 'mysteryGuess', pid: ms.guessSel });
  renderGame();
}
function onRootClick(e){
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (net.moreOpen){ net.moreOpen = false; renderPeople(); }
  if (MK.click(act, el)) return;

  if (act === 'mpick'){
    const ms = net.ms, pid = el.dataset.pid; if (!pid) return;
    const guess = ms.guessOpen && ms.phase !== 'pick';
    if (guess){ if (ms.guessSent) return; ms.guessSel = pid; ms.guessQuery = pName(pid); }
    else { if (ms.pickSent) return; ms.sel = pid; ms.query = pName(pid); }
    if (net.game === 'career'){ sendGuess(); return; }       // in a race, the tap on the name is the answer
    Sound.pop(); renderGame(); return;
  }
  if (act === 'mpick-confirm'){
    const ms = net.ms; if (ms.pickSent || !ms.sel) return;
    ms.pickSent = true; Sound.lock();
    sendMsg({ type: 'mysteryPick', pid: ms.sel });
    renderGame(); return;
  }
  if (act === 'mcat'){
    net.ms.turnCat = net.ms.turnCat === el.dataset.cat ? '' : el.dataset.cat; Sound.key(); $('om-qlist').innerHTML = askListHTML(); return;
  }
  if (act === 'mask'){
    const ms = net.ms, qid = el.dataset.qid;
    if (!qid || ms.askSent || ms.order.some(it => it.qid === qid)) return;
    if (ms.turnId !== net.you){ ms.plan = ms.plan === qid ? null : qid; Sound.pop(); renderGame(); return; }
    ms.askSent = true; Sound.key();
    sendMsg({ type: 'mysteryAsk', qid });
    return;
  }
  if (act === 'mplan-off'){ net.ms.plan = null; Sound.key(); renderGame(); return; }
  if (act === 'mguess-open'){
    const ms = net.ms;
    ms.guessOpen = true; ms.guessSel = null; ms.guessQuery = ''; ms.guessSent = false;
    Sound.pop(); renderGame(); return;
  }
  if (act === 'mguess-back'){
    const ms = net.ms; if (ms.guessSent) return;
    ms.guessOpen = false; ms.guessSel = null; Sound.pop(); renderGame(); return;
  }
  if (act === 'mguess-confirm'){ sendGuess(); return; }
  if (act === 'mend-turn'){ Sound.pop(); sendMsg({ type: 'mysteryEndTurn' }); return; }

  if (act === 'ipeek'){ net.im.peek = !net.im.peek; Sound.pop(); renderGame(); return; }
  if (act === 'iclue'){ sendClue(); return; }
  if (act === 'ipick'){ net.im.sel = el.dataset.id; Sound.pop(); renderGame(); return; }
  if (act === 'ivote'){
    const im = net.im; if (im.sent || !im.sel) return;
    im.sent = true; Sound.lock(); sendMsg({ type: 'impVote', target: im.sel }); return;
  }
  if (act === 'cpick'){
    const cd = net.cd, uid = Number(el.dataset.uid);
    const rivals = cd.players.filter(p => p.id !== net.you && !p.out);
    cd.sel = cd.sel === uid ? null : uid; cd.target = rivals.length === 1 ? rivals[0].id : null;
    Sound.pop(); renderGame();
    const who = document.querySelector('#og-root .cd-swap'); if (who) who.scrollIntoView({ block: 'center' });
    return;
  }
  if (act === 'cswap'){ net.cd.target = el.dataset.id; Sound.pop(); renderGame(); return; }
  if (act === 'clast'){ el.disabled = true; Sound.lock(); sendMsg({ type: 'cardLast' }); return; }
  if (act === 'ccatch'){ el.disabled = true; Sound.lock(); sendMsg({ type: 'cardCatch', id: el.dataset.id }); return; }
  if (act === 'cplay' || act === 'cdraw' || act === 'cpass'){
    const cd = net.cd;
    if (cd.sent || (act === 'cplay' && cd.sel == null)) return;
    cd.sent = true; Sound.lock();
    sendMsg(act === 'cplay' ? { type: 'cardPlay', uid: cd.sel, target: cd.target || undefined } : { type: act === 'cdraw' ? 'cardDraw' : 'cardPass' });
    return;
  }

  if (act === 'qkey'){ quizKey(el.dataset.key); return; }
  if (act === 'qcaptain'){
    const s = net.qz;
    if (s.phase !== 'question' || s.locked || s.timeUpLocal || captainUsedByMe()) return;
    s.captainArmed = !s.captainArmed; Sound.pop(); renderGame(); return;
  }
  if (act === 'qlockin'){ quizLockIn(); return; }
  if (act === 'qcontinue'){
    const s = net.qz; if (s.readyLocal) return;
    s.readyLocal = true; Sound.pop();
    sendMsg({ type: 'quizReady' });
    renderGame(); return;
  }
  if (act === 'share'){ shareMatch(); return; }
  if (act === 'rematch' || act === 'again'){ Sound.unlock(); el.disabled = true; sendMsg({ type: 'rematch', again: act === 'again' }); return; }
}

function onRootInput(e){
  if (e.target.id === 'im-clue'){ net.im.text = e.target.value; return; }
  if (e.target.id === 'om-qsearch'){ net.ms.qQuery = e.target.value; $('om-qlist').innerHTML = askListHTML(); return; }
  const tgt = e.target.closest('[data-ms-search]'); if (!tgt) return;
  const which = tgt.dataset.msSearch;
  if (which === 'pick'){ net.ms.query = tgt.value; net.ms.sel = null; } else { net.ms.guessQuery = tgt.value; net.ms.guessSel = null; }
  updateMysteryList();
}

function onOrLeave(){
  if (!net.inRoom){ leaveRoom(); return; }
  const ms = net.ms, qz = net.qz;
  const inProgress = !net.watching && ((net.game === 'mystery' && ms.phase && ms.phase !== 'over' && !ms.over)
    || (net.game === 'quiz' && qz.phase && qz.phase !== 'final')
    || (net.game === 'cards' && net.cd.phase === 'turn')
    || (net.game === 'impostor' && net.im.phase && net.im.phase !== 'over')
    || (net.game === 'mercato' && MK.going())
    || (net.game === 'career' && net.cp.phase && net.cp.phase !== 'over'));
  if (inProgress) TB.ask('on.leaveConfirm', 'on.leave', leaveRoom); else leaveRoom();
}

async function copyLink(){
  const url = net.lobby && net.lobby.joinUrl; if (!url) return;
  try { await navigator.clipboard.writeText(url); toast(t('on.linkCopied')); }
  catch (e){
    try {
      const ta = document.createElement('textarea');
      ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      toast(t('on.linkCopied'));
    } catch (e2){ toast(url); }
  }
}

function bind(){
  $('btn-create-room').addEventListener('click', doCreate);
  $('btn-join-room').addEventListener('click', () => {
    const name = ($('on-name').value || '').trim().slice(0, 14);
    const code = ($('on-code').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    doJoin(name, code);
  });
  $('on-code').addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  });
  $('on-code').addEventListener('keydown', (e) => { if (e.key === 'Enter'){ e.preventDefault(); $('btn-join-room').click(); } });
  $('on-name').addEventListener('keydown', (e) => { if (e.key === 'Enter'){ e.preventDefault(); doCreate(); } });

  $('btn-lobby-start').addEventListener('click', () => {
    if (!net.lobby) return;
    Sound.unlock(); Sound.whistle('double');
    sendMsg({ type: 'start' });
  });
  $('btn-lobby-leave').addEventListener('click', onOrLeave);
  $('btn-online-back').addEventListener('click', onOrLeave);
  $('btn-og-leave').addEventListener('click', onOrLeave);
  $('btn-copy-link').addEventListener('click', copyLink);
  $('btn-share-link').hidden = !navigator.share;
  $('btn-share-link').addEventListener('click', () => {
    if (!net.lobby) return;
    navigator.share({ title: 'RAKCHA KOURAA', text: t('on.shareText', { code: net.lobby.code }), url: net.lobby.joinUrl })
      .catch(e => { if (e.name !== 'AbortError') copyLink(); });
  });
  $('lobby-options').addEventListener('click', onLobbyOptionsClick);
  $('lobby-games').addEventListener('click', onLobbyOptionsClick);
  $('btn-lobby-set').addEventListener('click', openSettings);
  $('on-games').addEventListener('click', e => { const b = e.target.closest('[data-newgame]'); if (b){ Sound.pop(); pickNewGame(b.dataset.newgame); } });
  $('lobby-hints').addEventListener('click', onLobbyOptionsClick);
  $('og-hints').addEventListener('click', e => { const b = e.target.closest('[data-lhints]'); if (b){ Sound.pop(); sendMsg({ type: 'setHints', on: b.dataset.lhints === '1' }); } });
  $('btn-set-x').addEventListener('click', closeSettings);
  $('btn-set-done').addEventListener('click', closeSettings);
  $('lobby-set').addEventListener('click', e => { if (e.target === e.currentTarget) closeSettings(); });   // a tap outside the sheet
  $('btn-og-react').addEventListener('click', () => { net.reactOpen = !net.reactOpen; Sound.pop(); renderReactions(); TB.placeToast(); });
  $('og-react').addEventListener('click', e => {
    const b = e.target.closest('[data-react]'); if (!b) return;
    sendMsg({ type: 'react', e: b.dataset.react });
    net.reactOpen = false; renderReactions();
  });
  $('lobby-players').addEventListener('click', onKickClick);
  $('og-people').addEventListener('click', onKickClick);
  $('btn-og-more').addEventListener('click', () => { net.moreOpen = !net.moreOpen; Sound.pop(); renderPeople(); TB.placeToast(); });
  $('btn-og-cup').addEventListener('click', () => { Sound.pop(); renderCup(); TB.showSheet($('cup-sheet')); });
  $('btn-og-people').addEventListener('click', () => { net.peopleOpen = !net.peopleOpen; Sound.pop(); renderPeople(); });
  $('og-root').addEventListener('click', onRootClick);
  $('og-root').addEventListener('input', onRootInput);
  $('og-root').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'im-clue'){ e.preventDefault(); sendClue(); } });

  document.addEventListener('keydown', (e) => {
    if (TB.screen() !== 'screen-online-game' || net.game !== 'quiz' || TB.sheetOpen()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const s = net.qz;
    if (s.phase !== 'question' || s.locked || s.timeUpLocal) return;
    if (/^[0-9]$/.test(e.key)){ e.preventDefault(); quizKey(e.key); }
    else if (e.key === 'Backspace'){ e.preventDefault(); quizKey('back'); }
    else if (e.key === 'Delete' || e.key === 'Escape'){ quizKey('clear'); }
    else if (e.key === 'Enter'){ e.preventDefault(); quizLockIn(); }
  });
}

/* Opened from a friend's link: say so, and ask only for a name. */
let invitedTo = '';
function showInvite(){
  if (!invitedTo) return;
  $('home-join').classList.add('invited'); $('btn-home-code').hidden = true;
  document.querySelector('.home-stars').before($('home-join'));
  $('home-join-title').removeAttribute('data-i18n');
  $('home-join-title').textContent = t('home.invited', { code: invitedTo });
  $('home-join-sub').hidden = true;
}
function rerender(){
  showInvite();
  const cur = TB.screen ? TB.screen() : '';
  if (cur === 'screen-online'){
    if (net.lobby && net.inRoom) showLobby();
    else {
      pickNewGame(newGame);
      const err = $('on-error');
      if (net.errorKey && err && !err.hidden) err.textContent = t(net.errorKey);
    }
  } else if (cur === 'screen-online-game'){
    showGameScreen();
  }
}

function init(){
  MK.setup({ net, send: sendMsg, render: renderGame, podium: () => podiumHTML(topThree()), after: players => continueHTML() + scoreboardHTML(players) });
  bind();
  $('btn-net-leave').addEventListener('click', () => { leaveRoom(); });
  document.addEventListener('visibilitychange', onWake);
  window.addEventListener('online', onWake);
  setInterval(() => checkAlive(12000), 25000);         // also keeps a free host from going to sleep mid-match
  const host = location.hostname;
  if (host.indexOf('.') !== -1 && !/^\d+(\.\d+){3}$/.test(host)) $('on-hint').setAttribute('data-i18n', 'on.netHint');
  /* QR deep link: /?code=ABCD → prefill the join form on the home screen */
  try {
    const params = new URLSearchParams(location.search);
    const code = (params.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (code){
      const ci = $('home-join-code'); if (ci) ci.value = code;
      invitedTo = code; showInvite();
      const ni = $('home-join-name');
      if (ni && !ni.value) setTimeout(() => { try { ni.focus({ preventScroll: true }); } catch (e) {} }, 350);
    }
    /* Page was refreshed mid-room: go straight back to our seat. */
    const seat = readSeat(tabStore);
    if (seat && (!code || code === seat.code)){ net.seat = seat; startReconnect(); }
  } catch (e) { /* ignore */ }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.TB_ONLINE = { open, joinFromHome, rerender, leaveRoom };
})();
