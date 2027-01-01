'use strict';
/* ============================================================
   RAKCHA KOURAA — party game server
   - Serves the static client from ./public
   - WebSocket rooms for phone multiplayer:
       * Mystery Star: 1 v 1 duel, or a group hunt for one hidden star with 3-8 players
       * El Último: football card game for 2-8 players (rules in lib/cards-game.js)
       * Football Impostor: hidden-role game for 3-8 players (rules in lib/impostor-game.js)
       * Career Path: name the footballer from his clubs, 2-8 players (rules in lib/career-game.js)
       * Mercato: auction game, then a cup between the teams, 1-8 players (rules in lib/mercato-game.js)
       * Numbers Quiz 2–8 players (server-side timer, scoring, reveal, ET)
   Run:  node server.js        (PORT=3000 by default, HOST_IP override)
   ============================================================ */

const http = require('http');
const crypto = require('crypto');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');

const { QUESTIONS } = require('./public/js/questions.js');
require('./public/js/questions-ar.js');           // attaches .ar to every question
require('./public/js/questions-more.js');         // adds the other questions and every question's level
const MYSTERY = require('./public/js/mystery-data.js');
const CARDS = require('./public/js/cards-data.js');
const CardsGame = require('./lib/cards-game.js');
const CardsBot = require('./lib/cards-bot.js');
const Impostor = require('./lib/impostor-game.js');
const Career = require('./lib/career-game.js');
const PartyBots = require('./lib/party-bots.js');
const { CAREERS, WELL_KNOWN } = require('./lib/career-data.js');
const Night = require('./lib/night.js');
const Fresh = require('./lib/fresh.js');
const Daily = require('./lib/daily.js');
const LiveData = require('./lib/live-data.js');
const { createSite } = require('./lib/site.js');
const Mercato = require('./lib/mercato-game.js');
const MercatoBot = require('./lib/mercato-bot.js');
const Cup = require('./lib/cup.js');
const Weekly = require('./lib/weekly.js');
const Learn = require('./lib/maestro-learn.js');

const GAMES = ['cards', 'mystery', 'quiz', 'impostor', 'career', 'mercato'];
const WITH_BOTS = ['cards', 'mercato', 'career', 'quiz'];                   // games computer players can join
const OPEN_TABLE = ['cards', 'mercato'];                  // games people can watch while they wait for a seat
const minPlayersOf = game => (game === 'impostor' ? Impostor.RULES.minPlayers : game === 'mercato' ? 1 : 2);

const PORT = Math.max(1, Number(process.env.PORT) || 3000);
const envMs = (key, dflt) => { const n = Number(process.env[key]); return n > 0 ? n : dflt; };
const REJOIN_GRACE_MS = envMs('REJOIN_GRACE_MS', 60000);  // how long a dropped player's seat is kept
const AWAY_TURN_MS = envMs('AWAY_TURN_MS', 15000);        // a card turn is cut to this when its player drops
const MISSED_TURNS = CARDS.RULES.missedTurns;             // turns in a row without a sign of life: the seat is freed
const REJOIN_HOLD_MS = envMs('REJOIN_HOLD_MS', 15000);    // how long a quiz question waits for a dropped player
const TURN_MS = envMs('MYSTERY_TURN_MS', 60000);          // group hunt: time for one turn
const CARD_TURN_MS = envMs('CARD_TURN_MS', CARDS.RULES.turnSeconds * 1000);
const BOT_THINK_MS = envMs('BOT_THINK_MS', 1300);         // shortest pause before a computer player's move
const LEVELS = ['easy', 'normal', 'hard'];
const MAX_PLAYERS = 8;
const MAX_ROOMS = envMs('MAX_ROOMS', 500);
const MAX_MSGS_PER_SEC = 100;
const PUBLIC_DIR = path.join(__dirname, 'public');
MYSTERY.addPlayers(require('./public/js/footballers.js'));      // anyone can be picked or guessed
const KNOWN = { quiz: new Set(QUESTIONS.map(q => q.id)), star: new Set(Object.values(MYSTERY.STARS).flat()), career: new Set(Career.STARS), mercato: new Set(Object.keys(Mercato.PLAYERS)) };
const nights = Night.create();
const weekly = Weekly.create({ key: process.env.WEEK_KEY });
const maestro = Learn.create({ key: process.env.WEEK_KEY });
const WEEK_MIN_MS = envMs('WEEK_MIN_MS', 30000);          // a match over sooner than this doesn't count for the week
/* The daily games keep to the 64 checked by hand; changing their lists would change the order of the days. */
const DAILY = MYSTERY.MYSTERY_PLAYERS.map(p => p.id);
const daily = Daily.createDaily(DAILY, Career.STARS.filter(id => DAILY.includes(id)));
const Q_BY_ID = {};
QUESTIONS.forEach(q => { Q_BY_ID[q.id] = q; });
const MYSTERY_Q_IDS = new Set(MYSTERY.MYSTERY_QUESTIONS.map(q => q.id));

/* ---------------- LAN address detection ---------------- */
function detectLanIp(){
  if (process.env.HOST_IP) return process.env.HOST_IP;
  const bad = /loopback|vmware|vmnet|virtualbox|vbox|docker|hyper-v|vethernet|wsl|tailscale|zerotier|utun|^tun\d|^tap/i;
  let best = null, bestScore = -Infinity;
  const ifs = os.networkInterfaces();
  Object.keys(ifs).forEach(name => {
    (ifs[name] || []).forEach(ni => {
      if (ni.family !== 'IPv4' || ni.internal) return;
      const ip = ni.address;
      if (/^169\.254\./.test(ip)) return;
      let score = 0;
      if (bad.test(name)) score -= 100;
      if (/^192\.168\./.test(ip)) score += 30;
      else if (/^10\./.test(ip)) score += 20;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) score += 15;
      if (/wi-?fi|wlan|wireless/i.test(name)) score += 10;
      else if (/ethernet|eth|^en/i.test(name)) score += 5;
      if (score > bestScore){ bestScore = score; best = ip; }
    });
  });
  return best || '127.0.0.1';
}
const LAN_IP = detectLanIp();

/* Address friends should open. PUBLIC_URL wins, then the address the host's own browser used
   (a hosted site or LAN IP); if that is only localhost, fall back to the LAN IP. */
function baseUrlFor(req){
  if (process.env.PUBLIC_URL) return process.env.PUBLIC_URL.replace(/\/+$/, '');
  const host = String((req && req.headers.host) || '');
  if (/^[a-z0-9.-]+(:\d+)?$/i.test(host) && !/^(localhost|127\.|0\.0\.0\.0)/i.test(host)){
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' ? 'https' : 'http';
    return `${proto}://${host}`;
  }
  return `http://${LAN_IP}:${PORT}`;
}

/* ---------------- Static file server ---------------- */
const serveFile = createSite(PUBLIC_DIR, (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, ''));

function serveStatic(req, res){
  let url, pathname;
  try { url = new URL(req.url, 'http://localhost'); pathname = decodeURIComponent(url.pathname); }
  catch (e) { res.writeHead(400); res.end('Bad request'); return; }
  if (pathname === '/healthz'){ res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end('ok'); return; }
  if (pathname === '/busy'){                          // asked before an update; says how many rooms, never who or which
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ rooms: Array.from(rooms.values()).filter(roomInUse).length })); return;
  }
  if (pathname === '/daily.json'){ sendDaily(req, res); return; }
  if (pathname === '/week.json'){ sendWeek(req, res); return; }
  if (pathname === '/maestro.json'){ sendMaestro(req, res); return; }
  if (serveFile(req, res, pathname, url.searchParams.get('v'))) return;
  serveFile.lost(req, res);
}

/* Today's two puzzles, and the transfers since the footballers were last checked by hand. */
function sendDaily(req, res){
  const now = Date.now(), day = Daily.dayOf(now), career = daily.careerOn(day);
  const body = Buffer.from(JSON.stringify({
    day, endsIn: Daily.endOf(day) - now, star: daily.starOn(day),
    career, clubs: CAREERS[career].map(c => ({ en: c.en, ar: c.ar, loan: c.loan })),
    transfers: LiveData.updates(), checkedAt: LiveData.state.checkedAt
  }));
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': body.length });
  res.end(req.method === 'HEAD' ? undefined : body);
}

/* The weekly leaderboard. A phone posts { copy, device }: the copy it saved last time, in case the server
   has restarted since, and its own id, to have its line marked. */
function sendWeek(req, res){
  answerJson(req, res, Weekly.MAX_COPY + 1000, msg => {
    if (msg.copy) weekly.restore(msg.copy);
    return Object.assign(weekly.view(nights.cleanId(msg.device)), { lasting: !!process.env.WEEK_KEY });
  });
}
/* How hard El Maestro's challenges really are (lib/maestro-learn.js). A phone posts { copy } on a visit, and { match, past }
   after a match: only right and wrong answers, with no name or id. */
function sendMaestro(req, res){
  answerJson(req, res, Learn.MAX_COPY + 6000, msg => {
    if (msg.copy) maestro.restore(msg.copy);
    if (msg.match) maestro.add(msg.match, msg.past);
    return maestro.view();
  });
}
/* Reads what was posted, if anything, and sends back what answer(message) returns. */
function answerJson(req, res, most, answer){
  const reply = msg => {
    const body = Buffer.from(JSON.stringify(answer(msg)));
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  if (req.method !== 'POST'){ reply({}); return; }
  let text = '';
  req.setEncoding('utf8');
  req.on('data', part => {
    text += part;
    if (text.length > most){ res.writeHead(413, { Connection: 'close' }); res.end(); req.destroy(); }
  });
  req.on('end', () => {
    let msg = null;
    try { msg = JSON.parse(text); } catch (e) { /* not ours */ }
    reply(msg && typeof msg === 'object' ? msg : {});
  });
}
/* An update starts the new server while the old one still answers at the public address: take the board and
   what El Maestro has learned over from it. */
function takeOver(){
  if (!process.env.PUBLIC_URL || !process.env.WEEK_KEY) return;
  [['weekly leaderboard', '/week.json', weekly], ['El Maestro difficulties', '/maestro.json', maestro]].forEach(([what, file, keeper]) => {
    fetch(process.env.PUBLIC_URL.replace(/\/+$/, '') + file, { signal: AbortSignal.timeout(20000) })
      .then(r => r.json()).then(w => { log(`${what} ${keeper.restore(w.copy) ? 'taken over' : 'start fresh'}`); })
      .catch(e => log(`${what} not taken over: ` + e.message));
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/week.json'){ sendWeek(req, res); return; }
  if (req.method === 'POST' && req.url === '/maestro.json'){ sendMaestro(req, res); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD'){ res.writeHead(405, { Allow: 'GET, HEAD' }); res.end('Method not allowed'); return; }
  serveStatic(req, res);
});

/* ============================================================
   ROOM ENGINE
   ============================================================ */
const rooms = new Map();
const REACTIONS = ['😂', '🔥', '😡', '👏', '😱', '😭'], REACT_EVERY_MS = 700;
const wss = new WebSocketServer({
  server, maxPayload: 16 * 1024,
  perMessageDeflate: { threshold: 400, serverNoContextTakeover: true, clientNoContextTakeover: true }   // smaller updates on slow connections
});

function nowMs(){ return Date.now(); }
function makeCode(){
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 200; attempt++){
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(code)) return code;
  }
  return 'R' + Date.now().toString(36).slice(-5).toUpperCase();
}
function cleanName(raw){
  const s = String(raw == null ? '' : raw).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  return s || 'Player';
}
function sanitizeOptions(o, base){
  const b = base || {};
  const rounds = [5, 7, 10].includes(Number(o && o.rounds)) ? Number(o.rounds) : (b.rounds || 7);
  const clock = [0, 20, 45].includes(Number(o && o.clock)) ? Number(o.clock) : (b.clock != null ? b.clock : 20);
  const hand = CARDS.RULES.handSizes.includes(Number(o && o.hand)) ? Number(o.hand) : (b.hand || CARDS.RULES.handSize);
  const hints = o && typeof o.hints === 'boolean' ? o.hints : b.hints === true;       // off until the host turns them on
  const clues = Impostor.RULES.clueRounds.includes(Number(o && o.clues)) ? Number(o.clues) : (b.clues || Impostor.RULES.defaultClueRounds);
  const tip = o && typeof o.tip === 'boolean' ? o.tip : b.tip !== false;
  const level = LEVELS.includes(o && o.level) ? o.level : (b.level || 'normal');
  const cup = o && (o.cup === 0 || Cup.LENGTHS.includes(o.cup)) ? o.cup : (b.cup || 0);      // matches in a tournament, 0 = single matches
  const size = Mercato.RULES.sizes.includes(Number(o && o.size)) ? Number(o.size) : (b.size || Mercato.RULES.defaultSize);
  const ratings = o && typeof o.ratings === 'boolean' ? o.ratings : b.ratings !== false;
  return { rounds, clock, hand, hints, clues, tip, level, cup, size, ratings };
}
function randInt(min, max){ return min + Math.floor(Math.random() * (max - min + 1)); }

function send(ws, obj){
  if (ws && ws.readyState === 1){
    try { ws.send(JSON.stringify(obj)); } catch (e) { /* socket closing */ }
  }
}
function broadcast(room, obj){
  const raw = JSON.stringify(obj);
  room.players.forEach(p => {
    if (p.connected && p.ws && p.ws.readyState === 1){
      try { p.ws.send(raw); } catch (e) { /* ignore */ }
    }
  });
}
function sendErr(ws, code, message){ send(ws, { type: 'error', code, message: message || code }); }
function clearTimer(room){ if (room.timer){ clearTimeout(room.timer); room.timer = null; } }
function connectedPlayers(room){ return room.players.filter(p => p.connected); }
/* Connected, or dropped a moment ago with the seat still held for them. */
function presentPlayers(room){ return room.players.filter(p => p.connected || p.away); }
/* Computer players sit in room.players too, always connected and without a socket. */
function humans(list){ return list.filter(p => !p.bot); }
function otherPlayer(room, pid){ return room.players.find(p => p.id !== pid) || null; }
function log(msg){ console.log(`[${new Date().toLocaleTimeString()}] ${msg}`); }

function lobbyPayload(room){
  return {
    type: 'lobby', game: room.game, code: room.code, hostId: room.hostId, state: 'lobby',
    players: presentPlayers(room).map(p => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, wins: p.wins, bot: p.bot })),
    options: room.options,
    joinUrl: room.joinUrl,
    minPlayers: minPlayersOf(room.game),
    maxPlayers: MAX_PLAYERS,
    cup: cupView(room)
  };
}
/* Only the host shows the QR picture, so only the host downloads it, and only once. */
/* starting: the match begins straight away, so phones update without showing the room page. */
function broadcastLobby(room, starting){
  const lobby = lobbyPayload(room);
  if (starting) lobby.starting = true;
  room.players.forEach(p => {
    if (!p.connected || !p.ws) return;
    const withQr = p.id === room.hostId && room.qr && p.ws.qrFor !== room;
    if (withQr) p.ws.qrFor = room;
    send(p.ws, withQr ? { ...lobby, qr: room.qr } : lobby);
  });
}

function ensureQr(room){
  if (room.qr || room.qrPromise) return;
  room.qrPromise = QRCode.toDataURL(room.joinUrl, { width: 360, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#05130d', light: '#ffffff' } })
    .then(url => { room.qr = url; if (rooms.get(room.code) === room && room.state === 'lobby') broadcastLobby(room); })
    .catch(e => { console.warn('QR generation failed:', e.message); });
}

function addPlayer(room, name, ws, msg){
  const used = new Set(room.players.concat(room.waiting).map(p => p.color));
  let color = 0;
  while (used.has(color) && color < 10) color++;
  const id = 'p' + (++room.seq);
  const player = { id, name, color: color % 10, ws, connected: true, token: crypto.randomBytes(16).toString('hex'), away: false, holding: false, graceTimer: null, holdTimer: null, wins: 0, score: 0, captainUsed: false, stats: { exact: 0, valid: 0, totalDist: 0, runnerUps: 0, capPts: 0 } };
  // two players on one phone (two tabs): only the first one is that phone's entry on the scoreboard
  const device = nights.cleanId(msg.device);
  player.device = device && !presentPlayers(room).concat(room.waiting).some(p => p.device === device) ? device : null;
  if (player.device) player.wins = nights.arrive(device, msg.wins);
  else restoreWins(room, player, msg.token);
  room.players.push(player);
  return player;
}
/* A computer player for El Último. bot is its number: phones show its name in their own language. */
function addBot(room){
  const taken = new Set(room.players.map(p => p.bot)), used = new Set(room.players.map(p => p.color));
  let bot = 1, color = 0;
  while (taken.has(bot)) bot++;
  while (used.has(color)) color++;
  room.players.push({ id: 'p' + (++room.seq), name: 'Computer ' + bot, bot, color: color % 10, ws: null, connected: true, token: null, device: null, away: false, holding: false, graceTimer: null, holdTimer: null, wins: 0, score: 0 });
}
/* Computers that only filled the table for one game of Mercato. */
function dropFillers(room){ room.players = room.players.filter(p => !p.filler); }
function dropBots(room){ room.players = humans(room.players); }
function newRoom(game, options){
  return {
    code: makeCode(), game, hostId: null, players: [], state: 'lobby',
    options: sanitizeOptions(options || {}), createdAt: nowMs(), activeAt: nowMs(), seq: 0,
    timer: null, qr: null, qrPromise: null, joinUrl: '',
    quiz: null, mystery: null, cards: null, imp: null, career: null, mercato: null,
    waiting: [],              // people who came during a match: they watch, and play in the next one
    cup: null, result: null,  // the tournament being played, and how the last match ended
    past: new Map(),          // seat token -> { name, wins } of players whose seat ran out
    memory: Fresh.create()    // questions and footballers already seen by the people here
  };
}
/* Would an update spoil something here? A running match, or a group that did something in the last few minutes. */
const GROUP_ACTIVE_MS = Number(process.env.GROUP_ACTIVE_MS) || 5 * 60 * 1000;
function roomInUse(room){
  const here = humans(presentPlayers(room)).length;
  return room.state === 'playing' ? here > 0 : here > 1 && nowMs() - room.activeAt < GROUP_ACTIVE_MS;
}
function deleteRoom(room){
  clearTimer(room);
  clearTimeout(room.botTimer);
  room.players.forEach(clearAway);
  rooms.delete(room.code);
  room.players.forEach(p => { if (p.ws){ p.ws.roomCode = null; p.ws.playerId = null; } });
  log(`room ${room.code} closed`);
}
function bindWs(ws, room, player){ ws.roomCode = room.code; ws.playerId = player.id; }

/* ---------------- Incoming messages ---------------- */
function handleCreate(ws, msg){
  leaveCurrent(ws);
  if (rooms.size >= MAX_ROOMS){ sendErr(ws, 'SERVER_BUSY', 'Too many rooms'); return; }
  const game = GAMES.includes(msg.game) ? msg.game : 'cards';
  const name = cleanName(msg.name);
  const room = newRoom(game, msg.options);
  room.joinUrl = `${ws.baseUrl}/?code=${room.code}`;
  Fresh.learn(room.memory, msg.seen, KNOWN);
  const player = addPlayer(room, name, ws, msg);
  room.hostId = player.id;
  if (WITH_BOTS.includes(game)) for (let i = Math.min(Number(msg.bots) || 0, 3); i > 0; i--) addBot(room);
  rooms.set(room.code, room);
  bindWs(ws, room, player);
  send(ws, { type: 'joined', you: player.id, code: room.code, game, hostId: room.hostId, token: player.token });
  const quick = msg.quick === true && canStart(room);     // "Play vs computer": no room page first
  broadcastLobby(room, quick);
  ensureQr(room);
  if (quick) handleStart(ws);
  log(`room ${room.code} created (${game}) by ${name}`);
}

function handleJoin(ws, msg){
  const code = String(msg.code || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room){ sendErr(ws, 'ROOM_NOT_FOUND', 'Room not found'); return; }
  const seat = seatByToken(room, msg.token) || seatByDevice(room, msg.device);
  if (seat && !seat.connected){ resumeSeat(ws, room, seat); return; }
  if (humans(presentPlayers(room)).length + room.waiting.length >= MAX_PLAYERS){ sendErr(ws, 'ROOM_FULL', 'Room is full'); return; }
  const name = cleanName(msg.name);
  leaveCurrent(ws);
  if (rooms.get(code) !== room){ sendErr(ws, 'ROOM_NOT_FOUND', 'Room not found'); return; }      // they were the last one in it
  if (room.state !== 'lobby'){ joinWaiting(ws, room, name, msg); return; }
  if (presentPlayers(room).length >= MAX_PLAYERS)      // a computer gives its seat to a person
    room.players.splice(room.players.findLastIndex(p => p.bot), 1);
  Fresh.learn(room.memory, msg.seen, KNOWN);
  const player = addPlayer(room, name, ws, msg);
  bindWs(ws, room, player);
  send(ws, { type: 'joined', you: player.id, code: room.code, game: room.game, hostId: room.hostId, token: player.token });
  broadcastLobby(room);
  log(`${name} joined room ${room.code} [${connectedPlayers(room).length}/${MAX_PLAYERS}]`);
}

/* ---------------- Arriving during a match ----------------
   They watch the El Último table, or see who is playing in the other games, and get a seat in the next match. */
function joinWaiting(ws, room, name, msg){
  Fresh.learn(room.memory, msg.seen, KNOWN);
  const player = addPlayer(room, name, ws, msg);
  room.players.pop();
  room.waiting.push(player);
  bindWs(ws, room, player);
  send(ws, { type: 'joined', you: player.id, code: room.code, game: room.game, hostId: room.hostId, token: player.token, watching: true });
  if (room.cup) send(ws, { type: 'cup', cup: cupView(room) });
  tellWaitList(room, name);
  if (OPEN_TABLE.includes(room.game)) broadcastRoom(room); else sendWatch(room);
  log(`${name} is waiting for the next match in room ${room.code}`);
}
function tellWaitList(room, joined){ broadcast(room, { type: 'waiting', names: room.waiting.map(p => p.name), joined: joined || null }); }
function leaveWaiting(room, id){
  const p = room.waiting.find(x => x.id === id);
  if (!p) return;
  rememberWins(room, p);
  room.waiting = room.waiting.filter(x => x !== p);
  tellWaitList(room);
}
/* What people waiting see in games that can't be watched without giving something away. */
function sendWatch(room){
  if (OPEN_TABLE.includes(room.game)) return;            // they are sent the table itself
  const msg = JSON.stringify({ type: 'watch', game: room.game, code: room.code, hostId: room.hostId, over: room.state === 'over', cup: cupView(room),
    players: presentPlayers(room).map(p => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, wins: p.wins })) });
  room.waiting.forEach(p => { if (p.watch !== msg && p.ws.readyState === 1){ p.watch = msg; p.ws.send(msg); } });
}
setInterval(() => rooms.forEach(room => { if (room.waiting.length) sendWatch(room); }), 1000).unref();

/* ---------------- The end of a match ----------------
   winners get a trophy each; place says where everyone finished, for the tournament and the podium. */
function finishMatch(room, place, winners, trophies){
  room.state = 'over';
  if (trophies !== 0) winners.forEach(id => awardWin(room, id, trophies));
  const here = presentPlayers(room).filter(p => place[p.id]);
  if (room.cup) Cup.record(room.cup, here.map(p => Object.assign(cupRow(p), { place: place[p.id] })), Math.max(...Object.values(place)));
  countForWeek(room, place, winners);
  room.result = {
    type: 'result', id: crypto.randomBytes(6).toString('hex'), game: room.game, place, winners,
    people: humans(room.players.filter(p => place[p.id])).length, level: room.options.level, cup: cupView(room)
  };
  broadcast(room, room.result);
  room.waiting.forEach(p => send(p.ws, room.result));
}
const cupRow = p => ({ key: p.device || p.id, name: p.name, color: p.color, bot: p.bot });
/* The weekly leaderboard: one win for each winner, and one tournament for its champion. Only matches between
   at least two phones count, and not the ones that end at once because somebody left. */
function countForWeek(room, place, winners){
  const phones = humans(room.players).filter(p => place[p.id] && p.device);
  if (phones.length < 2 || nowMs() - room.startedAt < WEEK_MIN_MS) return;
  const champions = room.cup ? Cup.champions(room.cup) : [];
  phones.forEach(p => {
    const wins = winners.includes(p.id) ? 1 : 0, cups = champions.includes(p.device) ? 1 : 0;
    if (wins || cups) weekly.add(p.device, p.name, p.color, { wins, cups });
  });
}
/* No trophy for beating only computers. */
function trophiesFor(room, ids){ return humans(room.players.filter(p => ids.includes(p.id))).length > 1 ? 1 : 0; }
function cupView(room){
  if (!room.cup) return null;
  const champions = Cup.champions(room.cup), idOf = key => (room.players.concat(room.waiting).find(p => (p.device || p.id) === key) || {}).id || null;
  return {
    total: room.cup.total, played: room.cup.played,
    table: Cup.table(room.cup).map(r => ({ id: idOf(r.key), name: r.name, color: r.color, bot: r.bot, points: r.points, wins: r.wins, last: r.last, champion: champions.includes(r.key) }))
  };
}
/* Between matches: people who left are gone, people who waited get a seat. */
function toLobby(room){
  clearTimer(room); clearTimeout(room.botTimer);
  room.players.forEach(p => { if (!p.connected && !p.away) rememberWins(room, p); });
  room.players = presentPlayers(room).concat(room.waiting);
  room.waiting = [];
  dropFillers(room);
  while (room.players.length > MAX_PLAYERS && room.players.some(p => p.bot)) room.players.splice(room.players.findLastIndex(p => p.bot), 1);
  if (!room.players.some(p => p.id === room.hostId)){ const h = humans(room.players); room.hostId = (h.find(p => p.connected) || h[0]).id; }
  room.state = 'lobby'; room.quiz = null; room.mystery = null; room.cards = null; room.imp = null; room.career = null; room.mercato = null; room.result = null;
  if (room.cup && Cup.isOver(room.cup)) room.cup = null;
}

/* ---------------- Quick reactions ---------------- */
function handleReact(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.state === 'lobby' || !REACTIONS.includes(msg.e)) return;
  if (nowMs() - (player.reactedAt || 0) < REACT_EVERY_MS) return;
  player.reactedAt = nowMs();
  const out = { type: 'react', id: player.id, e: msg.e };
  broadcast(room, out);
  room.waiting.forEach(p => send(p.ws, out));
}

/* ---------------- Rejoining after a lost connection ---------------- */
function seatByToken(room, token){
  return (typeof token === 'string' && token && room.players.find(p => p.token === token)) || null;
}
/* A phone that restarted has lost its token, but its id still finds the seat it dropped out of. */
function seatByDevice(room, device){
  return (nights.cleanId(device) && room.players.find(p => p.device === device && p.token && !p.connected)) || null;
}
function rememberWins(room, player){
  if (player.token) room.past.set(player.token, { name: player.name, wins: player.wins, device: player.device });
}
function restoreWins(room, player, token){
  const old = typeof token === 'string' ? room.past.get(token) : null;
  if (!old) return;
  player.wins = old.wins;
  room.past.delete(token);
}
function awardWin(room, id, trophies){
  const p = room.players.find(x => x.id === id);
  if (!p || p.bot) return;
  p.wins += trophies || 1;
  nights.save(p.device, p.wins);
}
function clearAway(player){
  clearTimeout(player.graceTimer); clearTimeout(player.holdTimer);
  player.graceTimer = null; player.holdTimer = null; player.away = false; player.holding = false;
}
function handleResume(ws, msg){
  const room = rooms.get(String(msg.code || '').trim().toUpperCase());
  const player = room ? seatByToken(room, msg.token) : null;
  if (!player && room && room.past.has(msg.token)){   // seat ran out, but the room is still open
    const old = room.past.get(msg.token);
    handleJoin(ws, { code: room.code, name: old.name, token: msg.token, device: old.device, wins: old.wins });
    return;
  }
  if (!player){ sendErr(ws, 'SEAT_GONE', 'That seat is no longer available'); return; }
  resumeSeat(ws, room, player);
}
function resumeSeat(ws, room, player){
  if (ws.playerId !== player.id || ws.roomCode !== room.code) leaveCurrent(ws);
  const old = player.ws;
  if (old && old !== ws){                             // newer connection takes the seat over
    old.roomCode = null; old.playerId = null;
    sendErr(old, 'REPLACED', 'Opened somewhere else');
    try { old.close(); } catch (e) {}
  }
  clearAway(player);
  player.ws = ws; player.connected = true;
  bindWs(ws, room, player);
  if (room.mercato) room.mercato.managers[player.id].asleep = false;
  const guess = room.quiz && room.quiz.round && room.quiz.round.guesses[player.id];
  send(ws, { type: 'joined', resumed: true, you: player.id, code: room.code, game: room.game, hostId: room.hostId, token: player.token, guess: guess || null });
  if (room.cup) send(ws, { type: 'cup', cup: cupView(room) });          // the table can be opened at any time
  if (room.result) send(ws, room.result);
  if (room.waiting.length) send(ws, { type: 'waiting', names: room.waiting.map(p => p.name), joined: null });
  broadcastRoom(room);
  log(`${player.name} rejoined room ${room.code}`);
}
/* Send everyone whatever the room is currently showing. */
function broadcastRoom(room){
  if (room.state === 'lobby') broadcastLobby(room);
  else if (room.game === 'cards') broadcastCards(room, null);
  else if (room.game === 'impostor') broadcastImpostor(room, null);
  else if (room.game === 'career') broadcastCareer(room, null);
  else if (room.game === 'mercato') broadcastMercato(room, null);
  else if (room.game === 'mystery'){
    if (room.mystery.phase === 'over') broadcastMysteryOver(room);
    else broadcastMysteryState(room, null);
  } else broadcast(room, quizSnapshot(room));
}

function requireRoom(ws){
  if (!ws.roomCode) return null;
  return rooms.get(ws.roomCode) || null;
}
function requirePlayer(room, ws){
  return room ? room.players.find(p => p.id === ws.playerId && p.connected) || null : null;
}

function handleSetOptions(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.hostId !== player.id || room.state !== 'lobby') return;
  const cup = room.options.cup;
  room.options = sanitizeOptions(msg.options, room.options);
  if (room.options.cup !== cup) room.cup = null;          // a different length starts a new tournament
  broadcastLobby(room);
}

/* El Último hints are the one setting the host can also change during a match: playing alone starts without a lobby. */
function handleSetHints(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.hostId !== player.id || typeof msg.on !== 'boolean') return;
  const g = room.game === 'cards' && room.state === 'playing' && room.cards;
  if (!g || g.winnerId || g.hints === msg.on) return;
  room.options.hints = g.hints = msg.on;
  broadcast(room, { type: 'cardsHints', on: msg.on });
  broadcastCards(room);
}

/* The host can change game between matches; everyone stays in the room. */
function handleSetGame(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.hostId !== player.id || room.state !== 'lobby') return;
  if (!GAMES.includes(msg.game)) return;
  room.game = msg.game;
  if (!WITH_BOTS.includes(room.game)) dropBots(room);
  broadcastLobby(room);
}
function handleAddBot(ws){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.hostId !== player.id || room.state !== 'lobby' || !WITH_BOTS.includes(room.game)) return;
  if (presentPlayers(room).length >= MAX_PLAYERS) return;
  addBot(room);
  broadcastLobby(room);
}

function canStart(room){ return connectedPlayers(room).length >= minPlayersOf(room.game); }
function handleStart(ws){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.hostId !== player.id || room.state !== 'lobby') return;
  const players = connectedPlayers(room);
  if (!canStart(room)) return;
  room.startedAt = nowMs();
  if (room.options.cup && !room.cup) room.cup = Cup.create(room.options.cup);
  if (room.cup){ Cup.join(room.cup, presentPlayers(room).map(cupRow)); broadcast(room, { type: 'cup', cup: cupView(room) }); }
  if (room.game === 'impostor') startImpostor(room);
  else if (room.game === 'career') startCareer(room);
  else if (room.game === 'cards') startCards(room);
  else if (room.game === 'mercato') startMercato(room);
  else if (room.game === 'mystery'){
    if (room.players.length > 2){ startHunt(room); return; }
    room.state = 'playing';
    room.mystery = {
      phase: 'pick', secrets: {}, picked: {}, turnId: null,
      used: {}, order: [], pending: null,
      winnerId: null, loserId: null, reason: null, guessId: null
    };
    broadcastMysteryState(room, { kind: 'start' });
    log(`room ${room.code}: Mystery Star started (${players.map(p => p.name).join(' vs ')})`);
  } else {
    if (players.length < 2 || players.length > 8) return;
    room.state = 'playing';
    const rounds = room.options.rounds;
    room.quiz = {
      isET: false, etCount: 0, roundIndex: 0,
      twistRound: rounds >= 5 ? randInt(2, rounds - 2) : -1,
      round: null, phase: 'question', ready: new Set(), reveal: null, final: null
    };
    room.players.forEach(p => { p.score = 0; p.captainUsed = false; p.stats = { exact: 0, valid: 0, totalDist: 0, runnerUps: 0, capPts: 0 }; });
    startQuizRound(room);
    log(`room ${room.code}: Numbers Quiz started with ${players.length} players (${rounds} rounds, clock ${room.options.clock})`);
  }
}

/* After a match: again = play the same game at once, otherwise everyone goes back to the room page. */
function handleRematch(ws, again){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.hostId !== player.id || room.state !== 'over') return;
  toLobby(room);
  const go = again && canStart(room);
  broadcastLobby(room, go);
  if (go) handleStart(ws);
}

/* Take a player out of the room: why is 'host' (removed by the host) or 'idle' (kept missing turns).
   They can come back with the room code once the match is over, and keep their trophies. */
function removePlayer(room, player, why){
  if (!player || !(player.connected || player.away)) return;
  const ws = player.ws;
  rememberWins(room, player);
  player.token = null;
  if (ws){ ws.roomCode = null; ws.playerId = null; sendErr(ws, why === 'idle' ? 'REMOVED_IDLE' : 'REMOVED', 'Removed from the room'); }
  log(`${player.name} removed from room ${room.code} (${why})`);
  handlePlayerExit(room, player);
  if (rooms.get(room.code) === room && !player.bot) broadcast(room, { type: 'removed', name: player.name, why });
}
function handleKick(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.hostId !== player.id || msg.id === player.id) return;
  removePlayer(room, room.players.find(p => p.id === msg.id), 'host');
}

function handleLeave(ws){ leaveCurrent(ws); }

/* The socket closed without a "leave": keep the seat for a while so the player can come back. */
function dropCurrent(ws){
  const room = rooms.get(ws.roomCode);
  const player = room && room.players.find(p => p.id === ws.playerId);
  if (room && !player) leaveWaiting(room, ws.playerId);
  ws.roomCode = null; ws.playerId = null;
  if (!player || player.ws !== ws) return;
  player.connected = false; player.ws = null; player.away = true;
  player.graceTimer = setTimeout(() => handlePlayerExit(room, player), REJOIN_GRACE_MS);
  if (room.quiz && room.quiz.phase === 'question'){
    player.holding = true;
    player.holdTimer = setTimeout(() => { player.holding = false; checkQuizProgress(room); }, REJOIN_HOLD_MS);
  }
  log(`${player.name} lost connection to room ${room.code}`);
  if (room.cards && room.state === 'playing' && room.cards.turnId === player.id) hurryCardTurn(room);
  if (room.imp && room.state === 'playing'){          // the vote does not wait for someone who dropped
    const before = impostorStep(room.imp);
    if (Impostor.closeVoteIfDone(room.imp, connectedIn(room))){ afterImpostorMove(room, null, before); return; }
  }
  if (room.career && room.state === 'playing'){
    const before = Career.stage(room.career);
    Career.skipIfAllLocked(room.career, connectedIn(room));
    afterCareerMove(room, null, before); return;
  }
  if (!checkQuizProgress(room)) broadcastRoom(room);
}

function leaveCurrent(ws){
  const code = ws.roomCode;
  const playerId = ws.playerId;
  ws.roomCode = null; ws.playerId = null;
  if (!code) return;
  const room = rooms.get(code);
  if (!room) return;
  const player = room.players.find(p => p.id === playerId);
  if (!player){ leaveWaiting(room, playerId); return; }
  player.token = null;                               // left on purpose: no way back into this seat
  handlePlayerExit(room, player);
}

function handlePlayerExit(room, player){
  if (!room.players.some(p => p.id === player.id)) return;
  clearAway(player);
  player.connected = false; player.ws = null;
  const remaining = humans(presentPlayers(room));
  if (!remaining.length){
    if (!room.waiting.length){ deleteRoom(room); return; }
    toLobby(room);                                         // everyone playing left: the people waiting take the room over
    broadcastLobby(room);
    return;
  }
  if (room.hostId === player.id) room.hostId = (remaining.find(p => p.connected) || remaining[0]).id;

  if (room.state === 'lobby'){
    rememberWins(room, player);
    room.players = room.players.filter(p => p.id !== player.id);
    broadcastLobby(room);
    return;
  }
  if (room.game === 'impostor'){
    const before = impostorStep(room.imp);
    Impostor.remove(room.imp, player.id, connectedIn(room));
    afterImpostorMove(room, null, before);
    return;
  }
  if (room.game === 'career'){
    const before = Career.stage(room.career);
    Career.remove(room.career, player.id, connectedIn(room));
    afterCareerMove(room, null, before);
    return;
  }
  if (room.game === 'mercato'){ broadcastMercato(room, null); return; }      // a computer looks after the team
  if (room.game === 'cards'){
    const before = room.cards.turnId;
    CardsGame.remove(room.cards, player.id, connectedIn(room));
    afterCardMove(room, null, room.cards.turnId !== before);
    return;
  }
  if (room.game === 'mystery'){
    const m = room.mystery;
    if (m && m.mode === 'group'){
      if (m.phase === 'over'){ broadcastMysteryOver(room); return; }
      m.out[player.id] = true;
      if (!endHuntIfDecided(room, 'left')){
        if (m.turnId === player.id) nextHuntTurn(room, { kind: 'endTurn', by: player.id });
        else broadcastMysteryState(room, null);
      }
      return;
    }
    if (m && m.phase !== 'over'){
      clearTimer(room);
      const other = remaining[0];
      m.phase = 'over';
      m.winnerId = other.id; m.loserId = player.id; m.reason = 'left'; m.guessId = null;
      finishMatch(room, { [other.id]: 1, [player.id]: 2 }, [other.id]);
    }
    broadcastMysteryOver(room);
    return;
  }

  /* quiz */
  if (room.quiz && !checkQuizProgress(room)) broadcast(room, quizSnapshot(room));
}

/* ============================================================
   MYSTERY STAR (online)
   ============================================================ */
function mysteryPlayers(room){
  return room.players.map(p => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, wins: p.wins }));
}
/* viewer: the one person who gets this copy, with their own secret footballer in it. */
function mysteryStatePayload(room, event, viewer){
  const m = room.mystery;
  return {
    type: 'mysteryState', game: 'mystery', code: room.code, hostId: room.hostId,
    players: mysteryPlayers(room),
    mode: m.mode || 'duel', out: Object.keys(m.out || {}), misses: m.misses || [], endsAt: m.endsAt || null,
    phase: m.phase, turnId: m.turnId,
    picked: Object.keys(m.picked),
    order: m.order, pending: m.pending,
    mine: (viewer && m.secrets && m.secrets[viewer.id]) || null,
    event: event || null,
    now: nowMs()
  };
}
function mysteryOverPayload(room){
  const m = room.mystery;
  return {
    type: 'mysteryOver', game: 'mystery', code: room.code, hostId: room.hostId,
    players: mysteryPlayers(room),
    order: m.order,
    winnerId: m.winnerId, loserId: m.loserId, reason: m.reason, guessId: m.guessId,
    mode: m.mode || 'duel', out: Object.keys(m.out || {}), misses: m.misses || [], star: m.star || null,
    secrets: m.secrets || {},
    now: nowMs()
  };
}
function broadcastMysteryState(room, event){ connectedPlayers(room).forEach(p => send(p.ws, mysteryStatePayload(room, event, p))); }
function broadcastMysteryOver(room){ broadcast(room, mysteryOverPayload(room)); }

/* ---- Group hunt (3-8 players): one hidden star picked by the server, everyone hears every
   answer, a wrong guess knocks you out, first correct guess or last one standing wins. ---- */
function pickStar(room){ return Fresh.take(room.memory, 'star', MYSTERY.STARS[room.options.level], 1)[0]; }
function startHunt(room){
  const star = pickStar(room);
  room.state = 'playing';
  room.mystery = {
    mode: 'group', phase: 'turn', star, out: {}, missed: {}, misses: [], turnId: null, endsAt: null,
    picked: {}, used: {}, order: [], pending: null,
    winnerId: null, loserId: null, reason: null, guessId: null
  };
  const first = connectedPlayers(room);
  room.mystery.turnId = first[randInt(0, first.length - 1)].id;
  armHuntTurn(room);
  broadcastMysteryState(room, { kind: 'huntStart', first: room.mystery.turnId });
  log(`room ${room.code}: Mystery Star hunt started with ${room.players.length} players`);
}
function armHuntTurn(room){
  const m = room.mystery;
  clearTimer(room);
  m.endsAt = nowMs() + TURN_MS;
  room.timer = setTimeout(() => {
    if (room.mystery !== m || m.phase === 'over') return;
    const by = m.turnId, missed = m.missed[by] = m.phase === 'turn' ? (m.missed[by] || 0) + 1 : 0;
    nextHuntTurn(room, { kind: 'endTurn', by, timeUp: true });
    if (missed >= MISSED_TURNS) removePlayer(room, room.players.find(p => p.id === by), 'idle');
  }, TURN_MS);
}
function nextHuntTurn(room, event){
  const m = room.mystery, ps = room.players;
  const from = ps.findIndex(p => p.id === m.turnId);
  const ring = ps.map((_, i) => ps[(from + 1 + i) % ps.length]).filter(p => !m.out[p.id]);
  m.turnId = (ring.find(p => p.connected) || ring[0]).id;
  m.pending = null; m.phase = 'turn';
  armHuntTurn(room);
  broadcastMysteryState(room, event);
}
function endHunt(room, winnerId, reason){
  const m = room.mystery;
  clearTimer(room);
  m.phase = 'over'; m.winnerId = winnerId; m.reason = reason; m.endsAt = null;
  finishMatch(room, Cup.places(room.players.map(p => p.id), id => (id === winnerId ? 1 : 0)), [winnerId]);
  broadcastMysteryOver(room);
  log(`room ${room.code}: hunt over, winner ${winnerId} (${reason})`);
}
function endHuntIfDecided(room, reason){
  const left = room.players.filter(p => !room.mystery.out[p.id]);
  if (left.length > 1) return false;
  endHunt(room, left[0].id, reason);
  return true;
}
function guessHunt(room, player, fpid){
  const m = room.mystery;
  m.guessId = fpid;
  if (fpid === m.star){ endHunt(room, player.id, 'correct'); return; }
  m.out[player.id] = true;
  m.misses.push({ by: player.id, pid: fpid });
  if (!endHuntIfDecided(room, 'last')) nextHuntTurn(room, { kind: 'miss', by: player.id, pid: fpid });
}

function handleMysteryPick(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'mystery' || !room.mystery) return;
  const m = room.mystery;
  if (m.phase !== 'pick' || m.picked[player.id]) return;
  const fpid = String(msg.pid || '');
  if (!MYSTERY.findPlayer(fpid)) return;
  m.secrets[player.id] = fpid;
  m.picked[player.id] = true;
  const players = room.players;
  if (players.length === 2 && players.every(p => m.picked[p.id])){
    m.turnId = players[Math.floor(Math.random() * players.length)].id;
    m.phase = 'turn';
    broadcastMysteryState(room, { kind: 'duelStart', first: m.turnId });
  } else {
    broadcastMysteryState(room, { kind: 'pick', by: player.id });
  }
}

function handleMysteryAsk(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'mystery' || !room.mystery) return;
  const m = room.mystery;
  if (m.phase !== 'turn' || m.turnId !== player.id) return;
  const qid = String(msg.qid || '');
  if (!MYSTERY_Q_IDS.has(qid) || m.used[qid]) return;
  const opponent = otherPlayer(room, player.id);
  const about = m.mode === 'group' ? m.star : opponent && m.secrets[opponent.id];
  if (!about) return;
  const yes = MYSTERY.answerQuestion(qid, about);
  m.used[qid] = { by: player.id, yes };
  m.order.push({ qid, by: player.id, yes });
  m.pending = qid;
  m.phase = 'answer';
  if (m.mode === 'group') armHuntTurn(room);         // fresh time to think about the answer
  broadcastMysteryState(room, { kind: 'ask', qid, by: player.id, yes });
}

function handleMysteryEndTurn(ws){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'mystery' || !room.mystery) return;
  const m = room.mystery;
  if (m.turnId !== player.id || (m.phase !== 'answer' && m.phase !== 'turn')) return;
  if (m.mode === 'group'){ nextHuntTurn(room, { kind: 'endTurn', by: player.id }); return; }
  const opponent = otherPlayer(room, player.id);
  if (!opponent) return;
  m.turnId = opponent.id;
  m.pending = null;
  m.phase = 'turn';
  broadcastMysteryState(room, { kind: 'endTurn', by: player.id });
}

function handleMysteryGuess(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'mystery' || !room.mystery) return;
  const m = room.mystery;
  if (m.turnId !== player.id || (m.phase !== 'answer' && m.phase !== 'turn')) return;
  const fpid = String(msg.pid || '');
  if (!MYSTERY.findPlayer(fpid)) return;
  if (m.mode === 'group'){ guessHunt(room, player, fpid); return; }
  const opponent = otherPlayer(room, player.id);
  if (!opponent) return;
  if (fpid === m.secrets[opponent.id]){
    m.winnerId = player.id; m.loserId = opponent.id; m.reason = 'correct';
  } else {
    m.winnerId = opponent.id; m.loserId = player.id; m.reason = 'wrong';
  }
  m.guessId = fpid;
  m.phase = 'over';
  finishMatch(room, { [m.winnerId]: 1, [m.loserId]: 2 }, [m.winnerId]);
  broadcastMysteryOver(room);
  log(`room ${room.code}: duel over — winner ${m.winnerId} (${m.reason})`);
}

/* ============================================================
   EL ÚLTIMO, the card game (online)
   ============================================================ */
const connectedIn = room => id => room.players.some(p => p.id === id && p.connected);

function startCards(room){
  room.state = 'playing';
  room.cards = CardsGame.create(room.players.map(p => p.id), { handSize: room.options.hand, hints: room.options.hints });
  if (!connectedIn(room)(room.cards.turnId)) room.cards.turnId = connectedPlayers(room)[0].id;
  armCardTurn(room);
  broadcastCards(room, { kind: 'start', first: room.cards.turnId });
  log(`room ${room.code}: El Último started with ${room.players.length} players`);
}
function armCardTurn(room){
  const g = room.cards;
  clearTimer(room);
  g.endsAt = nowMs() + CARD_TURN_MS;
  room.timer = setTimeout(() => cardTimeUp(room, g), CARD_TURN_MS);
}
function cardTimeUp(room, g){
  if (room.cards !== g || g.winnerId) return;
  if (!humans(connectedPlayers(room)).length){ armCardTurn(room); return; }   // only computers here: wait for someone to return
  const event = CardsGame.timeUp(g, connectedIn(room));
  afterCardMove(room, event, true);
  if (event.missed >= MISSED_TURNS) removePlayer(room, room.players.find(p => p.id === event.by), 'idle');
}
/* The player whose turn it is lost connection: no need for everyone to wait the full time. */
function hurryCardTurn(room){
  const g = room.cards, left = g.endsAt - nowMs();
  if (!humans(connectedPlayers(room)).length) return;
  if (left <= AWAY_TURN_MS) return;
  clearTimer(room);
  g.endsAt = nowMs() + AWAY_TURN_MS;
  room.timer = setTimeout(() => cardTimeUp(room, g), AWAY_TURN_MS);
}
/* Everyone gets the table; each player gets only their own hand. */
function broadcastCards(room, event){
  const g = room.cards;
  const base = {
    type: 'cardsState', game: 'cards', code: room.code, hostId: room.hostId,
    phase: g.winnerId ? 'over' : 'turn', turnId: g.turnId, dir: g.dir, drew: g.drew, hints: g.hints, owed: g.owed, calls: g.last,
    top: g.pile[g.pile.length - 1].id, match: g.match, deck: g.deck.length,
    winnerId: g.winnerId, reason: g.reason, endsAt: g.winnerId ? null : g.endsAt, event: event || null, now: nowMs(),
    players: room.players.map(p => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, wins: p.wins, bot: p.bot, cards: g.hands[p.id].length, missed: g.missed[p.id] || 0, out: !!g.out[p.id] }))
  };
  room.players.forEach(p => { if (p.connected) send(p.ws, Object.assign({}, base, { hand: g.hands[p.id] })); });
  room.waiting.forEach(p => send(p.ws, Object.assign({}, base, { hand: [] })));       // the table only, never anyone's cards
  planBots(room);
}
/* Decide what a computer player does next and when. Runs after every change to the table. */
function planBots(room){
  const g = room.cards, bots = room.players.filter(p => p.bot && !g.out[p.id]).map(p => p.id);
  clearTimeout(room.botTimer);
  if (!bots.length || g.winnerId || room.state !== 'playing' || !humans(connectedPlayers(room)).length) return;
  const level = room.options.level, skill = CardsBot.levelOf(level), jobs = [], now = nowMs();
  const plan = g.botPlan = g.botPlan || {};             // decided once each, so a new move does not restart the wait
  const once = (key, make) => (key in plan ? plan[key] : (plan[key] = make()));
  if (bots.includes(g.turnId)){
    const turn = ['turn', g.turnId, g.pile.length, g.deck.length, g.drew, g.endsAt].join(':');
    jobs.push({ at: once(turn, () => now + BOT_THINK_MS * (1 + Math.random())), run: () => {
      const id = g.turnId, m = CardsBot.move(g, id, level), ok = connectedIn(room);
      const event = m.type === 'play' ? CardsGame.play(g, id, m.uid, ok, m.target) : m.type === 'draw' ? CardsGame.draw(g, id, ok) : CardsGame.pass(g, id, ok);
      if (event) afterCardMove(room, event, event.kind !== 'draw' || event.passed);
    } });
  }
  Object.keys(g.last).filter(id => g.last[id] === 'open').forEach(id => {
    const since = g.lastAt[id], mine = bots.includes(id);
    const job = once(['last', id, since].join(':'), () => {
      const roll = Math.random();
      if (mine) return { at: since + BOT_THINK_MS * (roll < skill.forgets ? 5 : 0.6 + Math.random() * 0.6), by: id };
      return roll < skill.catches ? { at: since + CARDS.RULES.catchAfterMs + BOT_THINK_MS * (1 + Math.random() * 2), by: bots[randInt(0, bots.length - 1)] } : null;
    });
    if (job) jobs.push({ at: job.at, run: () => {
      const call = mine ? CardsGame.sayLast(g, id) : CardsGame.catchLast(g, job.by, id);
      if (call) afterCardMove(room, call, false);
    } });
  });
  if (!jobs.length) return;
  const next = jobs.sort((a, b) => a.at - b.at)[0];
  room.botTimer = setTimeout(() => {
    if (room.cards === g && !g.winnerId && room.state === 'playing' && rooms.get(room.code) === room) next.run();
  }, Math.max(0, next.at - now));
}
function afterCardMove(room, event, newTurn){
  const g = room.cards;
  if (g.winnerId && room.state !== 'over'){
    clearTimer(room);
    const people = g.order.filter(id => !room.players.some(p => p.id === id && p.bot)).length;
    finishMatch(room, CARDS.places(g.order.map(id => ({ id, cards: g.hands[id].length, out: g.out[id] })), g.winnerId), [g.winnerId], people > 1 ? 1 : 0);   // no trophy for beating only computers
    log(`room ${room.code}: El Último over, winner ${g.winnerId} (${g.reason})`);
  } else if (!g.winnerId && newTurn) armCardTurn(room);
  broadcastCards(room, event);
}
function handleCards(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'cards' || room.state !== 'playing' || !room.cards) return;
  const g = room.cards, ok = connectedIn(room);
  if (msg.type === 'cardLast' || msg.type === 'cardCatch'){      // not tied to a turn, so the clock keeps running
    const call = msg.type === 'cardLast' ? CardsGame.sayLast(g, player.id) : CardsGame.catchLast(g, player.id, String(msg.id || ''));
    if (call) afterCardMove(room, call, false);
    return;
  }
  const event = msg.type === 'cardPlay' ? CardsGame.play(g, player.id, msg.uid, ok, msg.target)
    : msg.type === 'cardDraw' ? CardsGame.draw(g, player.id, ok)
    : CardsGame.pass(g, player.id, ok);
  if (event) afterCardMove(room, event, event.kind !== 'draw' || event.passed);
}

/* ============================================================
   FOOTBALL IMPOSTOR (online)
   ============================================================ */
const impostorStep = g => [g.phase, g.round, g.pos].join(':');

function startImpostor(room){
  room.state = 'playing';
  room.imp = Impostor.create(connectedPlayers(room).map(p => p.id), { star: pickStar(room), rounds: room.options.clues });
  room.players.forEach(p => { if (!p.connected) room.imp.out[p.id] = true; });   // away at kick-off: watches this one
  armImpostorTimer(room);
  broadcastImpostor(room, { kind: 'start' });
  log(`room ${room.code}: Football Impostor started with ${room.imp.order.length} players`);
}
function armImpostorTimer(room){
  const g = room.imp;
  const ms = envMs('IMPOSTOR_PHASE_MS', Impostor.RULES.seconds[g.phase] * 1000);
  clearTimer(room);
  g.endsAt = nowMs() + ms;
  room.timer = setTimeout(() => {
    if (room.imp !== g || g.phase === 'over') return;
    const before = impostorStep(g);
    afterImpostorMove(room, Impostor.timeUp(g, connectedIn(room)), before);
  }, ms);
}
/* Each player gets their own view: only the crew is sent the footballer, and nobody is told who
   the impostor is until the vote has settled it. */
function broadcastImpostor(room, event){
  const g = room.imp, over = g.phase === 'over', shown = over || g.phase === 'guess';
  const base = {
    type: 'impostorState', game: 'impostor', code: room.code, hostId: room.hostId,
    phase: g.phase, round: g.round, rounds: g.rounds, turnId: g.turnId, clues: g.clues, order: g.order,
    voted: Object.keys(g.votes), votes: shown ? g.votes : null, accused: shown ? g.accused : null,
    impostorId: shown ? g.impostor : null, winner: g.winner, reason: g.reason, guess: g.guess,
    endsAt: over ? null : g.endsAt, event: event || null, now: nowMs(),
    players: room.players.map(p => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, wins: p.wins, out: !!g.out[p.id] }))
  };
  const pos = MYSTERY.findPlayer(g.star).pos;
  room.players.forEach(p => {
    if (!p.connected) return;
    const role = !g.order.includes(p.id) ? 'watcher' : (p.id === g.impostor ? 'impostor' : 'crew');
    const mine = { role, myVote: g.votes[p.id] || null };
    if (over || role === 'crew') mine.star = g.star;
    if (role === 'impostor' && room.options.tip) mine.tip = pos;
    send(p.ws, Object.assign(mine, base));
  });
}
function afterImpostorMove(room, event, before){
  const g = room.imp;
  if (g.phase === 'over' && room.state !== 'over'){
    clearTimer(room);
    const won = Impostor.winners(g);
    finishMatch(room, Cup.places(g.order, id => (won.includes(id) ? 1 : 0)), won, Impostor.RULES.trophies[g.winner]);
    log(`room ${room.code}: Football Impostor over, ${g.winner} won (${g.reason})`);
  } else if (g.phase !== 'over' && impostorStep(g) !== before) armImpostorTimer(room);
  broadcastImpostor(room, event);
}
function handleImpostor(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'impostor' || room.state !== 'playing' || !room.imp) return;
  const g = room.imp, ok = connectedIn(room), before = impostorStep(g);
  const event = msg.type === 'impClue' ? Impostor.clue(g, player.id, msg.text, ok)
    : msg.type === 'impVote' ? Impostor.vote(g, player.id, String(msg.target || ''), ok)
    : Impostor.guess(g, player.id, String(msg.pid || ''));
  if (event && event.error) sendErr(ws, event.error);
  else if (event) afterImpostorMove(room, event, before);
}

/* ============================================================
   CAREER PATH (online)
   ============================================================ */
/* Easy: superstars and household names. Hard: everyone else. Normal: all of them. */
const EASY_CAREERS = new Set(MYSTERY.STARS.easy.concat(WELL_KNOWN));
const careersAt = level => Career.STARS.filter(id => level === 'normal' || EASY_CAREERS.has(id) === (level === 'easy'));
function startCareer(room){
  const stars = Fresh.take(room.memory, 'career', careersAt(room.options.level), room.options.rounds);
  room.state = 'playing';
  room.career = Career.create(connectedPlayers(room).map(p => p.id), stars);
  armCareerTimer(room);
  broadcastCareer(room, { kind: 'round' });
  log(`room ${room.code}: Career Path started with ${room.career.ids.length} players`);
}
function armCareerTimer(room){
  const g = room.career, ms = envMs('CAREER_STEP_MS', Career.delay(g) * 1000);
  clearTimer(room);
  g.endsAt = nowMs() + ms;
  room.timer = setTimeout(() => {
    if (room.career !== g || g.phase === 'over') return;
    const before = Career.stage(g);
    afterCareerMove(room, Career.step(g), before);
  }, ms);
  planCareerBots(room);
}
/* Players only ever receive the clubs that are already on the table. */
function broadcastCareer(room, event){
  const g = room.career, over = g.phase === 'over';
  broadcast(room, {
    type: 'careerState', game: 'career', code: room.code, hostId: room.hostId,
    phase: g.phase, round: g.round, total: g.stars.length, count: Career.path(g).length,
    clubs: Career.clubs(g).map(c => ({ en: c.en, ar: c.ar, loan: c.loan })),
    star: g.phase === 'play' ? null : Career.star(g), locked: Object.keys(g.locked), scorerId: g.winnerId,
    winners: over ? Career.winners(g) : [], reason: g.reason,
    endsAt: over ? null : g.endsAt, seconds: Career.delay(g), event: event || null, now: nowMs(), log: over ? g.log : null,
    players: room.players.map(p => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, wins: p.wins, bot: p.bot, score: g.scores[p.id] || 0, out: !(p.id in g.scores) || !!g.out[p.id] }))
  });
}
/* Each computer decides once per club what it does, somewhere before the next club comes. */
function planCareerBots(room){
  const g = room.career, at = Career.stage(g), wait = Math.max(0, g.endsAt - nowMs());
  clearTimeout(room.botTimer);
  if (g.phase !== 'play') return;
  const moves = room.players.filter(p => p.bot && !g.out[p.id]).map(p => ({ id: p.id, move: PartyBots.career(g, room.options.level) })).filter(x => x.move).sort((a, b) => a.move.when - b.move.when);
  const start = nowMs();
  (function next(){
    const job = moves.shift();
    if (!job) return;
    room.botTimer = setTimeout(() => {
      if (room.career !== g || room.state !== 'playing' || Career.stage(g) !== at) return;
      next();
      if (!humans(connectedPlayers(room)).length) return;
      const event = Career.guess(g, job.id, job.move.pid, connectedIn(room));
      if (event) afterCareerMove(room, event, at);
    }, Math.max(0, start + wait * job.move.when - nowMs()));
  })();
}
function afterCareerMove(room, event, before){
  const g = room.career;
  if (g.phase === 'over' && room.state !== 'over'){
    clearTimer(room); clearTimeout(room.botTimer);
    finishMatch(room, Cup.places(g.ids, id => (g.out[id] ? -1 : g.scores[id])), Career.winners(g), trophiesFor(room, g.ids));
    log(`room ${room.code}: Career Path over (${g.reason})`);
  } else if (g.phase !== 'over' && Career.stage(g) !== before) armCareerTimer(room);
  broadcastCareer(room, event);
}
function handleCareer(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'career' || room.state !== 'playing' || !room.career) return;
  const pid = String(msg.pid || ''), before = Career.stage(room.career);
  if (!MYSTERY.findPlayer(pid)) return;
  const event = Career.guess(room.career, player.id, pid, connectedIn(room));
  if (event) afterCareerMove(room, event, before);
}

/* ============================================================
   MERCATO, the auction game (online, or alone against computers)
   ============================================================ */
const MERCATO_SPEED = envMs('MERCATO_SPEED', 1);          // tests run the clock faster
/* A computer decides for computer players and for people who are gone. Someone who comes back takes over again. */
const isRun = p => !!p.bot || !(p.connected || p.away);

function startMercato(room){
  dropFillers(room);
  while (presentPlayers(room).length < Mercato.RULES.minManagers){ addBot(room); room.players[room.players.length - 1].filler = true; }
  room.players = presentPlayers(room);
  room.state = 'playing';
  room.mercato = Mercato.create(room.players.map(p => p.id), { size: room.options.size }, (kind, ids, n) => Fresh.take(room.memory, kind, ids, n));
  room.mercato.people = humans(room.players).length;
  room.mercato.skip = new Set();
  armMercatoTimer(room);
  broadcastMercato(room, { kind: 'start' });
  log(`room ${room.code}: Mercato started with ${room.players.length} managers, teams of ${room.mercato.size}`);
}
/* Nobody connected can do anything more about this footballer: the computers finish quickly. */
function mercatoRushed(room){
  const g = room.mercato;
  return !humans(connectedPlayers(room)).some(p => (g.phase === 'bid' && Mercato.canBid(g, p.id)) || (g.phase === 'look' && Mercato.needs(g, p.id, g.lot.pos)) || (g.lot && g.lot.by === p.id));
}
function armMercatoTimer(room){
  const g = room.mercato, rush = (g.phase === 'sold' || g.phase === 'look') && mercatoRushed(room);
  const ms = (rush ? 1700 : Mercato.delay(g) * 1000) / MERCATO_SPEED;
  g.lasts = ms;
  clearTimer(room);
  g.endsAt = nowMs() + ms;
  room.timer = setTimeout(() => {
    if (room.mercato !== g || g.phase === 'over') return;
    if (!humans(connectedPlayers(room)).length){ armMercatoTimer(room); return; }   // wait for someone to come back
    const before = Mercato.stage(g);
    afterMercatoMove(room, Mercato.timeUp(g), before);
  }, ms);
}
function footballerCard(id, shown){
  const f = MYSTERY.findPlayer(id), p = Mercato.PLAYERS[id], nat = MYSTERY.NATIONS[f.nat];
  return { id, en: f.name.en, ar: f.name.ar, kit: f.nat, nat: [nat.en, nat.ar], pos: f.pos, clubs: p.clubs.map(c => Mercato.CLUBS[c]), r: shown ? p.r : null, level: shown ? Mercato.levelOf(p.r).key : null };
}
/* Everyone sees the same table. Each phone is sent a footballer's card only once, to save data. */
function broadcastMercato(room, event){
  const g = room.mercato, over = g.phase === 'over', cup = g.cup, final = cup && cup.final;
  const shown = room.options.ratings || !['look', 'bid', 'sold', 'free'].includes(g.phase), one = n => Math.round(n * 10) / 10;
  const base = {
    type: 'mercatoState', game: 'mercato', code: room.code, hostId: room.hostId, phase: g.phase, size: g.size, ratings: shown,
    lot: g.lot && { n: g.lot.n, id: g.lot.id, pos: g.lot.pos, price: g.lot.price, by: g.lot.by, outs: Object.keys(g.lot.outs) },
    total: g.lots.length, endsAt: over ? null : g.endsAt, lasts: g.lasts, now: nowMs(), event: event || null,
    cup: cup && { round: cup.round, rounds: cup.fixtures.length, now: cup.now, before: Mercato.table(g, cup.played.filter(m => final || !cup.now.includes(m))), table: Mercato.table(g), times: Mercato.matchTimes(g), full: Mercato.delay(g),
      scorers: over ? Mercato.topScorers(g) : null, all: over ? cup.played.map(m => [m.a, m.b, m.ga, m.gb]) : null },
    winnerId: g.winnerId, place: over ? Mercato.standings(g) : null, perfect: over ? g.ids.filter(id => Mercato.perfect(g, id)) : [], deals: over ? Mercato.deals(g) : null,
    skips: g.skip.size,
    players: room.players.map(p => {
      const m = g.managers[p.id], s = Mercato.strength(m.team);
      return { id: p.id, name: p.name, color: p.color, connected: p.connected, wins: p.wins, bot: p.bot, auto: !p.bot && isRun(p), money: m.money, max: Mercato.places(m) ? Mercato.spendable(m) : 0, left: m.left,
        team: m.team.map(x => [x.id, x.paid]), rating: shown ? one(s.rating) : null, bonus: one(s.bonus), total: shown ? one(s.total) : null };
    })
  };
  const everyone = g.ids.flatMap(id => g.managers[id].team.map(x => x.id)).concat(g.lot ? g.lot.id : []);
  const tell = p => {
    const ws = p.ws; if (!ws) return;
    if (ws.cards !== g){ ws.cards = g; ws.cardsSent = new Set(); }
    const offer = (g.phase === 'free' && g.offers[p.id]) || null;
    const need = [...new Set(everyone.concat(offer || []))].filter(id => !ws.cardsSent.has(id + shown));
    need.forEach(id => ws.cardsSent.add(id + shown));
    const mine = g.managers[p.id];
    send(ws, Object.assign({}, base, { offer, fit: mine && g.lot ? Mercato.fit(mine.team, g.lot.id) : 0, cards: need.map(id => footballerCard(id, shown)) }));
  };
  room.players.forEach(p => { if (p.connected) tell(p); });
  room.waiting.forEach(tell);
  planMercatoBots(room);
}
/* While the bidding goes on only the new price travels. */
function broadcastBid(room, event){
  const g = room.mercato, out = { type: 'mercatoBid', event, n: g.lot.n, price: g.lot.price, by: g.lot.by, outs: Object.keys(g.lot.outs), endsAt: g.endsAt, lasts: g.lasts, now: nowMs() };
  broadcast(room, out);
  room.waiting.forEach(p => send(p.ws, out));
  planMercatoBots(room);
}
function planMercatoBots(room){
  const g = room.mercato;
  clearTimeout(room.botTimer);
  if (room.state !== 'playing' || !humans(connectedPlayers(room)).length) return;
  const run = room.players.filter(isRun).map(p => p.id), now = nowMs(), jobs = [], level = room.options.level;
  if (g.phase === 'free'){
    const id = run.find(x => g.offers[x]);
    if (id) jobs.push({ at: now + BOT_THINK_MS / 4, run: () => { const before = Mercato.stage(g); afterMercatoMove(room, Mercato.choose(g, id, g.offers[id][randInt(0, g.offers[id].length - 1)]), before); } });
  } else if (g.phase === 'bid'){
    if (!g.plan || g.plan.n !== g.lot.n) g.plan = { n: g.lot.n, max: {}, at: {} };
    const plan = g.plan, rush = mercatoRushed(room);
    run.filter(id => id !== g.lot.by && Mercato.canBid(g, id)).forEach(id => {
      if (!(id in plan.max)) plan.max[id] = MercatoBot.worth(g, id, level);
      const key = id + ':' + g.lot.price + ':' + g.lot.by;
      if (!(key in plan.at)) plan.at[key] = now + BOT_THINK_MS * (1.5 + Math.random() * 1.8);      // slow enough for people to think
      jobs.push({ at: rush ? now + BOT_THINK_MS * 0.4 : plan.at[key], run: () => {
        const before = Mercato.stage(g), m = MercatoBot.move(g, plan.max[id]);
        const event = (m && Mercato.bid(g, id, g.lot.n, g.lot.price, m.step)) || Mercato.pass(g, id);
        if (event) afterMercatoMove(room, event, before);
      } });
    });
  }
  if (!jobs.length) return;
  const next = jobs.sort((a, b) => a.at - b.at)[0];
  room.botTimer = setTimeout(() => {
    if (room.mercato === g && room.state === 'playing' && rooms.get(room.code) === room) next.run();
  }, Math.max(0, next.at - now));
}
function afterMercatoMove(room, event, before){
  const g = room.mercato;
  if (g.phase === 'over' && room.state !== 'over'){
    clearTimer(room);
    finishMatch(room, Mercato.standings(g), [g.winnerId], g.people > 1 ? 1 : 0);      // no trophy for beating only computers
    log(`room ${room.code}: Mercato over, winner ${g.winnerId}`);
  } else if (g.phase !== 'over' && Mercato.stage(g) !== before){ g.skip.clear(); armMercatoTimer(room); }
  if (g.phase === 'bid' && event && (event.kind === 'bid' || event.kind === 'out')) broadcastBid(room, event);
  else broadcastMercato(room, event);
}
function handleMercato(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'mercato' || room.state !== 'playing' || !room.mercato) return;
  const g = room.mercato, before = Mercato.stage(g);
  if (msg.type === 'mkSkip'){
    if (!['teams', 'round', 'final'].includes(g.phase) || msg.stage !== g.phase + (g.cup ? g.cup.round : 0)) return;
    g.skip.add(player.id);
    if (humans(connectedPlayers(room)).every(p => g.skip.has(p.id))) afterMercatoMove(room, Mercato.timeUp(g), before);
    else broadcast(room, { type: 'mercatoSkip', n: g.skip.size });
    return;
  }
  const event = msg.type === 'mkBid' ? Mercato.bid(g, player.id, msg.n, msg.seen, msg.step)
    : msg.type === 'mkPass' ? (g.lot && msg.n === g.lot.n ? Mercato.pass(g, player.id) : null)
    : Mercato.choose(g, player.id, String(msg.pid || ''));
  if (event && !event.stale) afterMercatoMove(room, event, before);
  else send(ws, { type: 'mercatoNo', stale: !!(event && event.stale) });
}

/* ============================================================
   NUMBERS QUIZ (online)
   ============================================================ */
function roundPayload(room, withTiming){
  const qz = room.quiz, r = qz.round, q = Q_BY_ID[r.qid];
  return {
    no: qz.isET ? qz.etCount : qz.roundIndex + 1,
    total: room.options.rounds,
    isET: qz.isET, etCount: qz.etCount, double: !!r.double,
    q: { cat: q.cat, qEn: q.q, qAr: q.ar ? q.ar.q : q.q, unitEn: q.unit, unitAr: q.ar ? q.ar.unit : q.unit },
    clock: room.options.clock,
    endsAt: withTiming ? r.endsAt : null,
    startedAt: r.startedAt || null
  };
}

function quizSnapshot(room){
  const qz = room.quiz;
  const base = {
    type: 'quizState', game: 'quiz', code: room.code, hostId: room.hostId,
    options: { rounds: room.options.rounds, clock: room.options.clock },
    players: room.players.map(p => ({ id: p.id, name: p.name, color: p.color, connected: p.connected, score: p.score, captainUsed: p.captainUsed, wins: p.wins, bot: p.bot })),
    phase: qz.phase,
    now: nowMs()
  };
  if (qz.phase === 'question'){
    base.round = roundPayload(room, true);
    base.submitted = connectedPlayers(room).filter(p => qz.round.guesses[p.id]).map(p => p.id);
  } else if (qz.phase === 'reveal'){
    base.round = roundPayload(room, false);
    base.reveal = qz.reveal; base.qid = qz.round.qid;
    base.ready = connectedPlayers(room).filter(p => qz.ready.has(p.id)).map(p => p.id);
  } else if (qz.phase === 'final'){
    base.final = qz.final;
  }
  return base;
}

const QUIZ_IDS = Object.fromEntries(LEVELS.map(l => [l, QUESTIONS.filter(q => l === 'normal' || q.level === l).map(q => q.id)]));   // normal: a bit of everything
function drawQid(room){ return Fresh.take(room.memory, 'quiz', QUIZ_IDS[room.options.level], 1)[0]; }

function startQuizRound(room){
  const qz = room.quiz;
  if (qz.isET) qz.etCount++;
  const qid = drawQid(room);
  const double = !qz.isET && qz.roundIndex === qz.twistRound;
  const clock = room.options.clock;
  const started = nowMs();
  qz.round = { qid, double, guesses: {}, startedAt: started, endsAt: clock > 0 ? started + clock * 1000 : null };
  qz.phase = 'question'; qz.ready = new Set(); qz.reveal = null;
  clearTimer(room);
  if (clock > 0){
    const roundRef = qz.round;
    room.timer = setTimeout(() => {
      const cur = room.quiz;
      if (cur && cur.phase === 'question' && cur.round === roundRef) timeUpQuiz(room);
    }, clock * 1000 + 60);
  }
  broadcast(room, quizSnapshot(room));
  planQuizBots(room);
}
/* Computers think for a few seconds, whatever the clock says. */
function planQuizBots(room){
  const qz = room.quiz, round = qz.round, waits = room.players.filter(p => p.bot).map(p => ({ p, at: BOT_THINK_MS * (2 + Math.random() * 4) })).sort((a, b) => a.at - b.at);
  clearTimeout(room.botTimer);
  (function next(spent){
    const job = waits.shift();
    if (!job) return;
    room.botTimer = setTimeout(() => {
      if (room.quiz !== qz || qz.round !== round || qz.phase !== 'question') return;
      const captain = !job.p.captainUsed && Math.random() < 1 / room.options.rounds;
      if (captain) job.p.captainUsed = true;
      round.guesses[job.p.id] = { value: PartyBots.number(Q_BY_ID[round.qid].a, room.options.level), captain };
      next(job.at);
      if (!checkQuizProgress(room)) broadcast(room, quizSnapshot(room));
    }, job.at - spent);
  })(0);
}

/* Move on once everyone we are waiting for has answered / pressed ready. True if it moved. */
function checkQuizProgress(room){
  const qz = room.quiz;
  if (!qz || rooms.get(room.code) !== room) return false;
  const connected = connectedPlayers(room);
  if (!humans(connected).length) return false;               // nobody is watching: wait for someone to return
  if (qz.phase === 'question' && qz.round){
    if (room.players.every(p => qz.round.guesses[p.id] || !(p.connected || p.holding))){ revealQuiz(room); return true; }
  } else if (qz.phase === 'reveal'){
    if (connected.every(p => qz.ready.has(p.id))){ advanceQuiz(room); return true; }
  }
  return false;
}

function timeUpQuiz(room){
  const qz = room.quiz;
  if (!qz || qz.phase !== 'question' || !qz.round) return;
  room.players.forEach(p => { if (!qz.round.guesses[p.id]) qz.round.guesses[p.id] = { value: null, captain: false }; });
  revealQuiz(room);
}

function revealQuiz(room){
  clearTimer(room);
  const qz = room.quiz;
  if (!qz || qz.phase !== 'question' || !qz.round) return;
  clearTimeout(room.botTimer);
  qz.phase = 'reveal'; qz.ready = new Set(room.players.filter(p => p.bot).map(p => p.id));
  const q = Q_BY_ID[qz.round.qid];
  const ans = q.a;
  const double = !!qz.round.double;

  const entries = room.players.map(p => {
    const g = qz.round.guesses[p.id] || { value: null, captain: false };
    const value = g.value === undefined ? null : g.value;
    return {
      p, id: p.id, name: p.name, color: p.color,
      value, captain: !!g.captain,
      dist: value === null ? null : Math.abs(value - ans),
      base: 0, pts: 0, win: false, top: false
    };
  });
  let minDist = Infinity;
  entries.forEach(e => { if (e.value !== null && e.dist < minDist) minDist = e.dist; });
  entries.forEach(e => {
    if (e.value !== null && e.dist === minDist){ e.win = true; e.base = e.dist === 0 ? 2 : 1; e.top = e.dist === 0; }
    e.pts = e.base * (double ? 2 : 1) * (e.captain ? 2 : 1);
  });

  const valid = entries.filter(e => e.value !== null).sort((a, b) => a.dist - b.dist);
  const losers = valid.filter(e => !e.win);
  const secondDist = losers.length ? losers[0].dist : null;
  entries.forEach(e => {
    if (e.value === null) return;
    const p = e.p;
    p.stats.valid++;
    p.stats.totalDist += e.dist;
    if (e.top) p.stats.exact++;
    if (e.win){
      p.score += e.pts;
      if (e.captain) p.stats.capPts += e.pts;
    } else if (secondDist !== null && e.dist === secondDist){
      p.stats.runnerUps++;
    }
  });

  // What comes next?
  const topScore = Math.max(...room.players.map(p => p.score));
  const leaders = room.players.filter(p => p.score === topScore).map(p => p.id);
  let next;
  if (!qz.isET && qz.roundIndex < room.options.rounds - 1) next = 'round';
  else if (leaders.length > 1) next = 'et';
  else next = 'final';

  qz.reveal = {
    answer: ans, double,
    factEn: q.fact, factAr: q.ar ? q.ar.fact : q.fact,
    results: entries.map(e => ({ id: e.id, value: e.value, captain: e.captain, dist: e.dist, base: e.base, pts: e.pts, win: e.win, top: e.top })),
    next, leaders
  };
  broadcast(room, quizSnapshot(room));
  room.timer = setTimeout(() => {
    const cur = room.quiz;
    if (cur && cur.phase === 'reveal') advanceQuiz(room);
  }, 30000);
}

function advanceQuiz(room){
  const qz = room.quiz;
  if (!qz || qz.phase !== 'reveal' || !qz.reveal) return;
  clearTimer(room);
  const next = qz.reveal.next;
  if (next === 'round'){ qz.roundIndex++; startQuizRound(room); return; }
  if (next === 'et'){
    if (!qz.isET){ qz.isET = true; qz.etCount = 0; }
    startQuizRound(room);
    return;
  }
  finalizeQuiz(room);
}

function finalizeQuiz(room){
  clearTimer(room);
  const qz = room.quiz;
  const avg = (p) => p.stats.valid ? p.stats.totalDist / p.stats.valid : Infinity;
  const sorted = room.players.slice().sort((a, b) =>
    (b.score - a.score) || (b.stats.exact - a.stats.exact) || (avg(a) - avg(b)) || a.name.localeCompare(b.name)
  );
  qz.phase = 'final'; qz.ready = new Set(); qz.reveal = null;
  finishMatch(room, Object.fromEntries(sorted.map((p, i) => [p.id, i + 1])), [sorted[0].id], trophiesFor(room, room.players.map(p => p.id)));
  qz.final = {
    wentET: qz.isET,
    championId: sorted[0].id,
    standings: sorted.map((p, i) => ({
      rank: i + 1, id: p.id, name: p.name, color: p.color, bot: p.bot, score: p.score,
      exact: p.stats.exact, valid: p.stats.valid, totalDist: p.stats.totalDist,
      avgMiss: p.stats.valid ? p.stats.totalDist / p.stats.valid : null,
      capPts: p.stats.capPts, runnerUps: p.stats.runnerUps
    }))
  };
  broadcast(room, quizSnapshot(room));
  log(`room ${room.code}: quiz full time — champion ${qz.final.standings[0].name} (${qz.final.standings[0].score} goals)`);
}

function handleQuizSubmit(ws, msg){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'quiz' || !room.quiz) return;
  const qz = room.quiz;
  if (qz.phase !== 'question' || !qz.round) return;
  if (qz.round.guesses[player.id]) return;           // already locked in
  let value = msg.value;
  if (value === null || value === undefined || value === '') value = null;
  else {
    value = Number(value);
    if (!Number.isFinite(value)) value = null;
    else { value = Math.round(value); if (value < 0 || value > 99999) value = null; }
  }
  let captain = !!msg.captain;
  if (value === null) captain = false;
  if (captain && player.captainUsed) captain = false;
  if (captain) player.captainUsed = true;
  qz.round.guesses[player.id] = { value, captain };
  if (!checkQuizProgress(room)) broadcast(room, quizSnapshot(room));
}

function handleQuizReady(ws){
  const room = requireRoom(ws); const player = requirePlayer(room, ws);
  if (!room || !player || room.game !== 'quiz' || !room.quiz) return;
  const qz = room.quiz;
  if (qz.phase !== 'reveal') return;
  qz.ready.add(player.id);
  if (!checkQuizProgress(room)) broadcast(room, quizSnapshot(room));
}

/* ---------------- WebSocket lifecycle ---------------- */
wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws.baseUrl = baseUrlFor(req);
  ws.msgWindow = 0; ws.msgCount = 0;
  ws.roomCode = null;
  ws.playerId = null;

  ws.on('pong', () => { ws.isAlive = true; });

  ws.on('message', (data) => {
    const sec = Math.floor(nowMs() / 1000);
    if (ws.msgWindow !== sec){ ws.msgWindow = sec; ws.msgCount = 0; }
    if (++ws.msgCount > MAX_MSGS_PER_SEC) return;
    let msg;
    try { msg = JSON.parse(data.toString()); } catch (e) { return; }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'create' || msg.type === 'join' || msg.type === 'resume') ws.qrFor = null;
    try {
      switch (msg.type){
        case 'create': handleCreate(ws, msg); break;
        case 'join': handleJoin(ws, msg); break;
        case 'resume': handleResume(ws, msg); break;
        case 'hb': send(ws, { type: 'hb' }); break;
        case 'leave': handleLeave(ws); break;
        case 'setOptions': handleSetOptions(ws, msg); break;
        case 'setHints': handleSetHints(ws, msg); break;
        case 'setGame': handleSetGame(ws, msg); break;
        case 'start': handleStart(ws); break;
        case 'addBot': handleAddBot(ws); break;
        case 'kick': handleKick(ws, msg); break;
        case 'react': handleReact(ws, msg); break;
        case 'rematch': handleRematch(ws, msg.again === true); break;
        case 'mysteryPick': handleMysteryPick(ws, msg); break;
        case 'mysteryAsk': handleMysteryAsk(ws, msg); break;
        case 'mysteryEndTurn': handleMysteryEndTurn(ws); break;
        case 'mysteryGuess': handleMysteryGuess(ws, msg); break;
        case 'cardPlay': case 'cardDraw': case 'cardPass': case 'cardLast': case 'cardCatch': handleCards(ws, msg); break;
        case 'impClue': case 'impVote': case 'impGuess': handleImpostor(ws, msg); break;
        case 'careerGuess': handleCareer(ws, msg); break;
        case 'mkBid': case 'mkPass': case 'mkPick': case 'mkSkip': handleMercato(ws, msg); break;
        case 'quizSubmit': handleQuizSubmit(ws, msg); break;
        case 'quizReady': handleQuizReady(ws); break;
        default: break;
      }
    } catch (e) {
      console.error('Message handler error:', e);
    }
    const room = msg.type !== 'hb' && rooms.get(ws.roomCode);
    if (room) room.activeAt = nowMs();
  });

  ws.on('close', () => { dropCurrent(ws); });
  ws.on('error', () => { /* close will follow */ });
});

const heartbeat = setInterval(() => {
  wss.clients.forEach(ws => {
    if (ws.isAlive === false){ try { ws.terminate(); } catch (e) {} return; }
    ws.isAlive = false;
    try { ws.ping(); } catch (e) {}
  });
}, 15000);                                            // a phone that died is noticed within 30 seconds
heartbeat.unref();

/* ---------------- Boot ---------------- */
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE'){
    console.error(`\nPort ${PORT} is already in use. Start with another port, e.g.  set PORT=3001 && node server.js\n`);
    process.exit(1);
  }
  console.error(err);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  const lan = `http://${LAN_IP}:${PORT}`;
  console.log('');
  console.log('  ⚽  RAKCHA KOURAA party server is running');
  console.log('  ────────────────────────────────────────────────');
  console.log(`  On this computer :  http://localhost:${PORT}`);
  console.log(`  On phones (Wi-Fi):  ${lan}`);
  console.log(`  ${QUESTIONS.length} quiz questions · ${KNOWN.star.size} secret footballers · ${MYSTERY.MYSTERY_QUESTIONS.length} duel questions`);
  console.log('  Phones must be on the same Wi-Fi / LAN as this computer.');
  console.log('  Press Ctrl+C to stop.');
  console.log('');
  takeOver();
  if (process.env.LIVE_DATA !== 'off') LiveData.start(require('./lib/wiki.js'), log);
});

function shutdown(){
  clearInterval(heartbeat);
  rooms.forEach(room => clearTimer(room));
  try { wss.close(); } catch (e) {}
  try { server.close(() => process.exit(0)); } catch (e) { process.exit(0); }
  setTimeout(() => process.exit(0), 600).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
