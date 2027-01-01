'use strict';
/* End-to-end test of the LAN server over real WebSocket connections.
   Spawns server.js on a test port, then drives scripted clients through
   static files, lobby errors, Mystery Star (ask / no-repeat / wrong guess / right guess / leave),
   Numbers Quiz (scoring, captain, Derby Day, reveal, ET, final, rematch, timeout, disconnect). */
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const WebSocket = require('ws');

const ROOT = path.join(__dirname, '..');
const PORT = 3917;
const URL_HTTP = `http://127.0.0.1:${PORT}`;
const URL_WS = `ws://127.0.0.1:${PORT}`;

const { QUESTIONS } = require(path.join(ROOT, 'public/js/questions.js'));
require(path.join(ROOT, 'public/js/questions-more.js'));
const MYSTERY = require(path.join(ROOT, 'public/js/mystery-data.js'));
const { CAREERS } = require(path.join(ROOT, 'lib/career-data.js'));
const ANSWER_BY_TEXT = {};
QUESTIONS.forEach(q => { ANSWER_BY_TEXT[q.q] = q.a; });

let passed = 0;
function ok(cond, label, extra){
  if (!cond){ console.error('  ✗ ' + label + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); throw new Error('FAILED: ' + label); }
  passed++;
  console.log('  ✓ ' + label);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

class Client {
  constructor(label, headers){
    this.label = label; this.msgs = []; this.waiters = [];
    this.ws = new WebSocket(URL_WS, { headers: headers || {} });
    this.ws.on('message', d => {
      let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
      this.msgs.push(m); this.flush();
    });
    this.opened = new Promise((res, rej) => { this.ws.on('open', res); this.ws.on('error', rej); });
    this.ws.on('close', () => {});
  }
  flush(){
    for (let i = this.waiters.length - 1; i >= 0; i--){
      const w = this.waiters[i];
      const found = this.msgs.slice(w.from).find(w.pred);
      if (found !== undefined){ this.waiters.splice(i, 1); clearTimeout(w.timer); w.resolve(found); }
    }
  }
  mark(){ return this.msgs.length; }
  wait(pred, timeout, from){
    const f = from == null ? 0 : from;
    const found = this.msgs.slice(f).find(pred);
    if (found !== undefined) return Promise.resolve(found);
    return new Promise((resolve, reject) => {
      const w = { pred, from: f, resolve };
      w.timer = setTimeout(() => {
        this.waiters = this.waiters.filter(x => x !== w);
        reject(new Error(`[${this.label}] timeout waiting for message. Got: ${this.msgs.slice(f).map(m => m.type + (m.event ? ':' + m.event.kind : '') + (m.phase ? ':' + m.phase : '')).join(', ')}`));
      }, timeout || 4000);
      this.waiters.push(w);
    });
  }
  send(o){ this.ws.send(JSON.stringify(o)); }
  close(){ try { this.ws.close(); } catch (e) {} }
}

async function httpGet(p, headers){
  return new Promise((resolve, reject) => {
    const req = http.get(URL_HTTP + p, { headers: headers || {} }, res => {
      let body = ''; res.on('data', c => body += c); res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
    });
    req.on('error', reject);
  });
}

function startServer(){
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
      cwd: ROOT, env: Object.assign({}, process.env, { PORT: String(PORT), HOST_IP: '192.168.50.25', REJOIN_GRACE_MS: '1500', REJOIN_HOLD_MS: '800', MYSTERY_TURN_MS: '2500', CARD_TURN_MS: '2500', BOT_THINK_MS: '25', AWAY_TURN_MS: '700', IMPOSTOR_PHASE_MS: '2500', CAREER_STEP_MS: '900', MERCATO_SPEED: '8', WEEK_MIN_MS: '5', WEEK_KEY: 'test', LIVE_DATA: 'off', RENDER_EXTERNAL_URL: 'https://play.test' }), stdio: ['ignore', 'pipe', 'pipe']
    });
    let out = '';
    const to = setTimeout(() => reject(new Error('server did not start:\n' + out)), 8000);
    const onData = d => {
      out += d.toString();
      if (/party server is running/.test(out)){ clearTimeout(to); resolve(child); }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', d => { out += d.toString(); });
    child.on('exit', (code) => { if (!/running/.test(out)){ clearTimeout(to); reject(new Error('server exited ' + code + ':\n' + out)); } });
  });
}

/* ============================================================ */
async function testStatic(){
  console.log('\nStatic server');
  const home = await httpGet('/');
  ok(home.status === 200 && /RAKCHA KOURAA/.test(home.body) && /id="screen-home"/.test(home.body), 'GET / serves index.html');
  ok(/text\/html/.test(home.headers['content-type']), 'index has text/html content type');
  const js = await httpGet('/js/online.js');
  ok(js.status === 200 && /javascript/.test(js.headers['content-type']) && /TB_ONLINE/.test(js.body), 'GET /js/online.js served');
  const css = await httpGet('/app.css');
  ok(css.status === 200 && /text\/css/.test(css.headers['content-type']), 'GET /app.css served');
  /* quick on slow connections */
  ok(/data-i18n="home.pickGame">Pick a game</.test(home.body) && !/__\w+__/.test(home.body), 'the page arrives with its text already in it');
  const arHome = await httpGet('/', { Cookie: 'rk_lang=ar' });
  ok(/<html lang="ar" dir="rtl">/.test(arHome.body) && /اختر لعبة/.test(arHome.body), 'the page arrives in Arabic for people who chose Arabic');
  const link = /js\/online\.js\?v=\w+/.exec(home.body)[0];
  const packed = await httpGet('/' + link, { 'Accept-Encoding': 'gzip, br' });
  ok(packed.headers['content-encoding'] === 'br' && Number(packed.headers['content-length']) < js.body.length / 3, 'scripts are compressed');
  ok(/immutable/.test(packed.headers['cache-control']) && /no-cache/.test(js.headers['cache-control']), 'versioned files are kept, plain ones are checked again');
  ok((await httpGet('/', { 'If-None-Match': home.headers.etag })).status === 304, 'an unchanged page is not sent twice');
  const sw = await httpGet('/sw.js');
  ok(sw.status === 200 && sw.body.includes(link) && !/__\w+__/.test(sw.body), 'the offline copy lists the current files');
  const saved = JSON.parse(/const SHELL = (\[.*?\]);/.exec(sw.body)[1]);
  ok(new Set(saved).size === saved.length, 'the offline copy names each file once, or browsers refuse to save it');
  ok(!saved.some(s => /footballers\.js|mind-data\.js/.test(s)), 'the big lists are not downloaded on the first visit');
  const robots = await httpGet('/robots.txt'), map = await httpGet('/sitemap.xml'), priv = await httpGet('/privacy');
  ok(/Sitemap: https:\/\/play\.test\/sitemap\.xml/.test(robots.body) && map.body.includes('<loc>https://play.test/privacy</loc>'), 'search engines get the list of pages');
  const { GUIDES } = require(path.join(ROOT, 'lib/guides.js')), titles = new Set();
  for (const g of GUIDES) for (const lang of ['en', 'ar']){
    const at = (lang === 'ar' ? '/ar/' : '/') + g.slug, page = await httpGet(at), title = (/<title>([^<]*)/.exec(page.body) || [])[1];
    titles.add(title);
    ok(page.status === 200 && page.body.includes(`<html lang="${lang}"`) && page.body.includes(`rel="canonical" href="https://play.test${at}"`) && map.body.includes(`<loc>https://play.test${at}</loc>`)
      && page.body.includes(`hreflang="${lang === 'ar' ? 'en' : 'ar'}"`) && !/undefined|__\w+__/.test(page.body), 'a page about the game that search engines can find: ' + at);
    ok(title.length <= 65 && g[lang].desc.length <= 200, 'title and description fit in search results: ' + at + ' ' + title.length + ' ' + g[lang].desc.length);
    ok((/src="(\/guides\/[^"]+)"/.exec(page.body) || [])[1] && (await httpGet(/src="(\/guides\/[^"]+)"/.exec(page.body)[1])).headers['content-type'] === 'image/webp', 'with a picture: ' + at);
    ok(home.body.includes(`href="/${g.slug}" data-guide`) && arHome.body.includes(`href="/ar/${g.slug}" data-guide`), 'the home page links to it: ' + at);
  }
  for (const [was, now] of [['/link-up', '/el-ultimo'], ['/ar/link-up', '/ar/el-ultimo']]){
    const old = await httpGet(was + '?from=reel');
    ok(old.status === 301 && old.headers.location === now + '?from=reel' && !map.body.includes(was + '<'), 'the old address sends people to the new one: ' + was);
  }
  ok(titles.size === GUIDES.length * 2, 'every page has its own title');
  const arabic = await httpGet('/ar', { Cookie: 'rk_lang=en' });
  ok(/<html lang="ar" dir="rtl">/.test(arabic.body) && arabic.body.includes('rel="canonical" href="https://play.test/ar"') && home.body.includes('rel="canonical" href="https://play.test/"'), 'Arabic has its own address');
  const privAr = await httpGet('/ar/privacy');
  ok(priv.status === 200 && /<html lang="en"/.test(priv.body) && /<html lang="ar" dir="rtl">/.test(privAr.body) && !/undefined|__\w+__/.test(priv.body + privAr.body), 'the privacy page opens, in both languages');
  ok(home.body.includes('href="/privacy" data-guide') && arHome.body.includes('href="/ar/privacy" data-guide'), 'each home page links to privacy in its own language');
  const miss = await httpGet('/nope.html'), lost = await httpGet('/nope', { Accept: 'text/html', Cookie: 'rk_lang=ar' });
  ok(miss.status === 404 && /plain/.test(miss.headers['content-type']), 'unknown file → 404');
  ok(lost.status === 404 && /<html lang="ar"/.test(lost.body) && lost.body.includes('href="/ar"') && !/undefined/.test(lost.body), 'an unknown address shows a page that leads back to the games');
  ok((await httpGet('/lost.en')).status === 404, 'that page has no address of its own');
  const trav = await httpGet('/..%2fserver.js');
  ok(trav.status === 403 || trav.status === 404, 'encoded path traversal blocked', { status: trav.status });
  const trav2 = await httpGet('/../package.json');
  ok(trav2.status === 403 || trav2.status === 404, 'plain traversal blocked', { status: trav2.status });
}

/* ============================================================ */
async function testMystery(){
  console.log('\nMystery Star online duel');
  const A = new Client('A'); await A.opened;
  const B = new Client('B'); await B.opened;
  const C = new Client('C'); await C.opened;

  let m0 = A.mark();
  A.send({ type: 'create', game: 'mystery', name: ' Alice <x> ' });
  const joinedA = await A.wait(m => m.type === 'joined', 3000, m0);
  ok(joinedA.game === 'mystery' && /^[A-Z0-9]{4}$/.test(joinedA.code) && joinedA.you, 'A creates room, gets code ' + joinedA.code);
  const code = joinedA.code;
  const lobbyA = await A.wait(m => m.type === 'lobby' && m.players.length === 1, 3000, m0);
  ok(lobbyA.players[0].name === 'Alice x' && lobbyA.hostId === joinedA.you, 'lobby shows cleaned name + host');
  ok(lobbyA.joinUrl === `http://192.168.50.25:${PORT}/?code=${code}`, 'joinUrl uses HOST_IP override', lobbyA.joinUrl);
  const withQr = await A.wait(m => m.type === 'lobby' && !!m.qr, 4000, m0);
  ok(/^data:image\/png;base64,/.test(withQr.qr), 'QR code data URL generated');

  // wrong code
  let mC = C.mark();
  C.send({ type: 'join', code: 'ZZZZ', name: 'Carol' });
  const e1 = await C.wait(m => m.type === 'error', 3000, mC);
  ok(e1.code === 'ROOM_NOT_FOUND', 'bad code → ROOM_NOT_FOUND');

  // B joins (lowercase code tolerated)
  let mB = B.mark();
  B.send({ type: 'join', code: code.toLowerCase(), name: 'Bob' });
  const joinedB = await B.wait(m => m.type === 'joined', 3000, mB);
  ok(joinedB.you !== joinedA.you && joinedB.game === 'mystery', 'B joins the room');
  const lobbyB = await B.wait(m => m.type === 'lobby' && m.players.length === 2, 3000, mB);
  ok(lobbyB.players.length === 2 && lobbyB.hostId === joinedA.you, 'B sees 2 players, A is host');

  // a third player may join (group hunt); here C leaves again so A and B can duel
  mC = C.mark();
  C.send({ type: 'join', code, name: 'Carol' });
  await A.wait(m => m.type === 'lobby' && m.players.length === 3, 3000, m0);
  let mLeft = A.mark();
  C.send({ type: 'leave' });
  await A.wait(m => m.type === 'lobby' && m.players.length === 2, 3000, mLeft);
  ok(true, 'third player can join and leave the lobby');

  // non-host cannot start
  mB = B.mark();
  B.send({ type: 'start' });
  await sleep(250);
  ok(!B.msgs.slice(mB).some(m => m.type === 'mysteryState'), 'non-host start is ignored');

  // host starts
  let mA = A.mark(); mB = B.mark();
  A.send({ type: 'start' });
  const stA = await A.wait(m => m.type === 'mysteryState', 3000, mA);
  const stB = await B.wait(m => m.type === 'mysteryState', 3000, mB);
  ok(stA.phase === 'pick' && stB.phase === 'pick', 'both enter pick phase');
  ok(!JSON.stringify(stA).includes('secret'), 'state payload has no secret field');

  // late joiner waits for the next match
  mC = C.mark();
  C.send({ type: 'join', code, name: 'Carol' });
  const w3 = await C.wait(m => m.type === 'watch', 3000, mC);
  ok(C.msgs.slice(mC).find(m => m.type === 'joined').watching === true && w3.players.length === 2, 'join after start → waits and sees who is playing');
  C.send({ type: 'leave' });

  // picks
  const idA = joinedA.you, idB = joinedB.you;
  const secretA = 'messi', secretB = 'ronaldo';
  mA = A.mark(); mB = B.mark();
  A.send({ type: 'mysteryPick', pid: secretA });
  const pickB = await B.wait(m => m.type === 'mysteryState' && m.event && m.event.kind === 'pick', 3000, mB);
  ok(pickB.picked.length === 1 && pickB.picked[0] === idA && !JSON.stringify(pickB).includes(secretA), 'B sees A picked, not what');
  mA = A.mark(); mB = B.mark();
  B.send({ type: 'mysteryPick', pid: secretB });
  const turnA = await A.wait(m => m.type === 'mysteryState' && m.phase === 'turn', 3000, mA);
  const turnB = await B.wait(m => m.type === 'mysteryState' && m.phase === 'turn', 3000, mB);
  ok(turnA.turnId === turnB.turnId && (turnA.turnId === idA || turnA.turnId === idB), 'duel begins, first turn assigned');
  ok(turnA.mine === secretA && turnB.mine === secretB, 'each player is reminded of their own star');
  ok(!JSON.stringify(turnA).includes(secretB) && !JSON.stringify(turnB).includes(secretA), 'turn state never gives away the rival\'s star');

  const asker = turnA.turnId === idA ? A : B;
  const other = asker === A ? B : A;
  const askerId = asker === A ? idA : idB;
  const otherId = asker === A ? idB : idA;
  const otherSecret = asker === A ? secretB : secretA;

  // non-turn player asks → ignored
  m0 = other.mark();
  other.send({ type: 'mysteryAsk', qid: MYSTERY.MYSTERY_QUESTIONS[0].id });
  await sleep(250);
  ok(!other.msgs.slice(m0).some(m => m.type === 'mysteryState'), 'out-of-turn ask ignored');

  // asker asks q1
  const q1 = MYSTERY.MYSTERY_QUESTIONS[0];
  mA = A.mark(); mB = B.mark();
  asker.send({ type: 'mysteryAsk', qid: q1.id });
  const ansA = await A.wait(m => m.type === 'mysteryState' && m.phase === 'answer', 3000, mA);
  const ansB = await B.wait(m => m.type === 'mysteryState' && m.phase === 'answer', 3000, mB);
  const expect1 = MYSTERY.answerQuestion(q1.id, otherSecret);
  ok(ansA.event.kind === 'ask' && ansA.event.qid === q1.id && ansA.event.yes === expect1, 'ask broadcast with correct yes/no (' + expect1 + ')');
  ok(ansB.event.yes === expect1 && ansA.pending === q1.id, 'opponent gets same answer, pending set');

  // asker asks again before deciding → ignored
  m0 = asker.mark();
  asker.send({ type: 'mysteryAsk', qid: MYSTERY.MYSTERY_QUESTIONS[1].id });
  await sleep(200);
  ok(!asker.msgs.slice(m0).some(m => m.type === 'mysteryState'), 'second ask in same turn ignored');

  // opponent ends turn out of turn → ignored
  m0 = other.mark();
  other.send({ type: 'mysteryEndTurn' });
  await sleep(200);
  ok(!other.msgs.slice(m0).some(m => m.type === 'mysteryState'), 'out-of-turn endTurn ignored');

  // asker ends turn
  mA = A.mark(); mB = B.mark();
  asker.send({ type: 'mysteryEndTurn' });
  const endA = await A.wait(m => m.type === 'mysteryState' && m.event && m.event.kind === 'endTurn', 3000, mA);
  await B.wait(m => m.type === 'mysteryState' && m.event && m.event.kind === 'endTurn', 3000, mB);
  ok(endA.turnId === otherId && endA.pending === null, 'turn passes to opponent');

  // other tries to re-ask q1 → ignored (global single use)
  m0 = other.mark();
  other.send({ type: 'mysteryAsk', qid: q1.id });
  await sleep(250);
  ok(!other.msgs.slice(m0).some(m => m.type === 'mysteryState'), 'used question cannot be asked again by opponent');

  // other asks q2, then guesses WRONG
  const q2 = MYSTERY.MYSTERY_QUESTIONS[1];
  m0 = other.mark();
  other.send({ type: 'mysteryAsk', qid: q2.id });
  const ans2 = await other.wait(m => m.type === 'mysteryState' && m.event && m.event.kind === 'ask', 3000, m0);
  const expect2 = MYSTERY.answerQuestion(q2.id, asker === A ? secretA : secretB);
  ok(ans2.event.yes === expect2 && ans2.order.length === 2, 'second question answered, 2 in history');

  const otherOppSecret = other === A ? secretB : secretA;
  const wrongPid = MYSTERY.MYSTERY_PLAYERS.find(p => p.id !== otherOppSecret).id;
  mA = A.mark(); mB = B.mark();
  other.send({ type: 'mysteryGuess', pid: wrongPid });
  const overA = await A.wait(m => m.type === 'mysteryOver', 3000, mA);
  const overB = await B.wait(m => m.type === 'mysteryOver', 3000, mB);
  ok(overA.reason === 'wrong' && overA.winnerId === askerId && overA.loserId === otherId, 'wrong guess → guesser loses immediately');
  ok(overA.guessId === wrongPid, 'over payload includes the wrong guess');
  ok(overA.secrets[idA] === secretA && overA.secrets[idB] === secretB && overB.secrets[idB] === secretB, 'both secrets revealed at the end');
  ok(overA.order.length === 2 && overB.order.length === 2, 'history kept for the recap');

  // rematch by host → back to lobby
  mA = A.mark(); mB = B.mark();
  A.send({ type: 'rematch' });
  const lbA = await A.wait(m => m.type === 'lobby', 3000, mA);
  const lbB = await B.wait(m => m.type === 'lobby' && m.state === 'lobby', 3000, mB);
  ok(lbA.players.length === 2 && lbB.players.length === 2, 'rematch returns both to the lobby');

  // second duel: correct guess wins
  mA = A.mark(); mB = B.mark();
  A.send({ type: 'start' });
  await A.wait(m => m.type === 'mysteryState' && m.phase === 'pick', 3000, mA);
  await B.wait(m => m.type === 'mysteryState' && m.phase === 'pick', 3000, mB);
  const mk2A = A.mark();
  A.send({ type: 'mysteryPick', pid: 'zidane' });
  B.send({ type: 'mysteryPick', pid: 'henry' });
  const t2 = await A.wait(m => m.type === 'mysteryState' && m.phase === 'turn', 3000, mk2A);
  const first2 = t2.turnId === idA ? A : B;
  const mFirst = first2.mark();
  first2.send({ type: 'mysteryGuess', pid: first2 === A ? 'henry' : 'zidane' });
  const ov2 = await first2.wait(m => m.type === 'mysteryOver', 3000, mFirst);
  ok(ov2.reason === 'correct' && ov2.winnerId === (first2 === A ? idA : idB), 'correct guess wins the duel');

  // rematch, start, then B leaves → A wins by leave
  mA = A.mark(); mB = B.mark();
  A.send({ type: 'rematch' });
  await A.wait(m => m.type === 'lobby' && m.players.length === 2, 3000, mA);
  await B.wait(m => m.type === 'lobby' && m.players.length === 2, 3000, mB);
  mA = A.mark(); mB = B.mark();
  A.send({ type: 'start' });
  await A.wait(m => m.type === 'mysteryState' && m.phase === 'pick', 3000, mA);
  await B.wait(m => m.type === 'mysteryState' && m.phase === 'pick', 3000, mB);
  B.close();
  const ovLeft = await A.wait(m => m.type === 'mysteryOver', 4000, mA);
  ok(ovLeft.reason === 'left' && ovLeft.winnerId === idA && ovLeft.loserId === idB, 'opponent disconnect mid-duel → win by leave');

  A.close();
  C.close();
  await sleep(200);
}

/* ============================================================ */
async function testQuiz(){
  console.log('\nNumbers Quiz online');
  const A = new Client('A'); await A.opened;
  const B = new Client('B'); await B.opened;
  const C = new Client('C'); await C.opened;
  const tri = [A, B, C];

  /* trigger a message to all three and wait for pred on each */
  async function nextState(trigger, pred, timeout){
    const mk = tri.map(k => k.mark());
    trigger();
    const out = [];
    for (let i = 0; i < tri.length; i++) out.push(await tri[i].wait(pred, timeout || 4000, mk[i]));
    return out[0];
  }

  let mA = A.mark();
  A.send({ type: 'create', game: 'quiz', name: 'Ann', options: { rounds: 99, clock: 7 } });
  const jA = await A.wait(m => m.type === 'joined', 3000, mA);
  const code = jA.code;
  const lb = await A.wait(m => m.type === 'lobby', 3000, mA);
  ok(lb.options.rounds === 7 && lb.options.clock === 20, 'invalid options sanitised to defaults', lb.options);
  ok(lb.maxPlayers === 8, 'quiz room allows up to 8');

  let mB = B.mark(), mC = C.mark();
  B.send({ type: 'join', code, name: 'Ben' });
  C.send({ type: 'join', code, name: 'Cat' });
  const jB = await B.wait(m => m.type === 'joined', 3000, mB);
  const jC = await C.wait(m => m.type === 'joined', 3000, mC);
  await A.wait(m => m.type === 'lobby' && m.players.length === 3, 3000, mA);
  const idOf = { A: jA.you, B: jB.you, C: jC.you };
  const by = { A, B: B, C: C };
  ok(new Set(Object.values(idOf)).size === 3, '3 players joined the quiz room');

  // only host can change options
  mB = B.mark();
  B.send({ type: 'setOptions', options: { rounds: 10, clock: 0 } });
  await sleep(200);
  ok(!B.msgs.slice(mB).some(m => m.type === 'lobby' && m.options.rounds === 10), 'non-host setOptions ignored');

  mA = A.mark(); mB = B.mark(); mC = C.mark();
  A.send({ type: 'setOptions', options: { rounds: 5, clock: 0 } });
  const lb2 = await A.wait(m => m.type === 'lobby' && m.options.rounds === 5, 3000, mA);
  await B.wait(m => m.type === 'lobby' && m.options.rounds === 5, 3000, mB);
  const lbC = await C.wait(m => m.type === 'lobby' && m.options.rounds === 5, 3000, mC);
  ok(lb2.options.rounds === 5 && lb2.options.clock === 0 && lbC.players.length === 3, 'host options broadcast to everyone');

  const isPhase = (phase) => (m) => m.type === 'quizState' && m.phase === phase;
  const isQuestion = (no) => (m) => m.type === 'quizState' && m.phase === 'question' && m.round && !m.round.isET && m.round.no === no;

  // start
  const qA = await nextState(() => A.send({ type: 'start' }), isQuestion(1), 3000);
  ok(qA.round.no === 1 && qA.round.total === 5 && qA.round.clock === 0 && qA.round.endsAt === null, 'round 1 starts, clock off');
  ok(qA.round.q.qEn && qA.round.q.qAr && qA.round.q.unitEn && qA.round.q.unitAr, 'question sent bilingual');
  ok(!('id' in qA.round.q) && !('a' in qA.round.q), 'answer never sent in question payload');
  ok(qA.players.every(p => p.score === 0), 'scores start at 0');

  const answerOf = (state) => {
    const a = ANSWER_BY_TEXT[state.round.q.qEn];
    if (a === undefined) throw new Error('unknown question text: ' + state.round.q.qEn);
    return a;
  };
  const submitAll = async (vals) => {
    const marks = {}; tri.forEach(k => { marks[k.label] = k.mark(); });
    // A submits first; check nothing leaks to B
    A.send({ type: 'quizSubmit', value: vals.A.value, captain: !!vals.A.captain });
    await A.wait(m => m.type === 'quizState' && m.phase === 'question' && m.submitted.includes(idOf.A), 3000, marks.A);
    const sB = await B.wait(m => m.type === 'quizState' && m.phase === 'question' && m.submitted.includes(idOf.A), 3000, marks.B);
    ok(!('guesses' in sB) && !JSON.stringify(sB).includes('"value"'), 'submitted status broadcast without values');
    // duplicate submit from A is ignored (value 12345 would obviously break scoring if accepted)
    A.send({ type: 'quizSubmit', value: 12345, captain: true });
    B.send({ type: 'quizSubmit', value: vals.B.value, captain: !!vals.B.captain });
    await B.wait(m => m.type === 'quizState' && m.phase === 'question' && m.submitted.includes(idOf.B), 3000, marks.B);
    await A.wait(m => m.type === 'quizState' && m.phase === 'question' && m.submitted.includes(idOf.B), 3000, marks.A);
    C.send({ type: 'quizSubmit', value: vals.C.value, captain: !!vals.C.captain });
    const revs = [];
    for (const k of tri) revs.push(await k.wait(isPhase('reveal'), 3000, marks[k.label]));
    return revs[0];
  };
  const resultFor = (rev, letter) => rev.reveal.results.find(r => r.id === idOf[letter]);
  const scoreOf = (state, letter) => state.players.find(p => p.id === idOf[letter]).score;
  const readyAll = () => { tri.forEach(k => k.send({ type: 'quizReady' })); };

  /* ---------- match 1: normal 5-round match ---------- */
  const ans1 = answerOf(qA);
  let rev = await submitAll({ A: { value: ans1, captain: true }, B: { value: ans1 + 3 }, C: { value: ans1 + 9 } });
  ok(rev.reveal.answer === ans1, 'reveal shows the correct answer');
  ok(rev.reveal.results.length === 3 && rev.reveal.factEn && rev.reveal.factAr, 'reveal includes all players + bilingual fact');
  let rA = resultFor(rev, 'A'), rB = resultFor(rev, 'B');
  ok(rA.win && rA.top && rA.base === 2 && rA.captain && rA.pts === 4, 'exact guess + captain = 4 goals', rA);
  ok(!rB.win && rB.pts === 0 && rB.dist === 3, 'closest-only scoring: runner-up gets 0', rB);
  ok(scoreOf(rev, 'A') === 4 && scoreOf(rev, 'B') === 0, 'scores updated');
  ok(rev.players.find(p => p.id === idOf.A).captainUsed === true, 'captain marked used');
  ok(rev.reveal.next === 'round' && !rev.reveal.double, 'next is round 2, round 1 not derby');

  let doubleSeen = 0, expected = { A: 4, B: 0, C: 0 };
  for (let round = 2; round <= 5; round++){
    const qs = await nextState(readyAll, isQuestion(round), 4000);
    const an = answerOf(qs);
    const isDouble = !!qs.round.double;
    if (isDouble) doubleSeen++;
    rev = await submitAll({ A: { value: an, captain: true }, B: { value: an, captain: false }, C: { value: an + 4 } });
    const a2 = resultFor(rev, 'A'), b2 = resultFor(rev, 'B');
    ok(rev.round.no === round && rev.round.q.qEn === qs.round.q.qEn && rev.reveal.double === isDouble, `round ${round}: reveal belongs to the right round`);
    ok(!a2.captain && a2.pts === (isDouble ? 4 : 2), `round ${round}: captain cannot be reused${isDouble ? ' (derby ×2)' : ''}`, a2);
    ok(b2.win && b2.top && b2.pts === (isDouble ? 4 : 2), `round ${round}: exact guess = ${isDouble ? 4 : 2} goals`, b2);
    expected.A += a2.pts; expected.B += b2.pts;
    ok(scoreOf(rev, 'A') === expected.A && scoreOf(rev, 'B') === expected.B && scoreOf(rev, 'C') === 0, `round ${round}: cumulative scores`, rev.players.map(p => p.score));
    if (round < 5) ok(rev.reveal.next === 'round', `round ${round}: next is round ${round + 1}`);
  }
  ok(doubleSeen === 1, 'exactly one Derby Day double round among rounds 2–4', { doubleSeen });
  ok(rev.reveal.next === 'final', 'clear leader after 5 rounds → final next');
  const fin = await nextState(readyAll, isPhase('final'), 4000);
  ok(fin.final.wentET === false && fin.final.standings.length === 3, 'final without extra time');
  ok(fin.final.championId === idOf.A && fin.final.standings[0].score === expected.A && fin.final.standings[1].id === idOf.B && fin.final.standings[1].score === expected.B, 'champion is the top scorer (A ' + expected.A + ' goals, B ' + expected.B + ')');
  ok(fin.final.standings[0].exact === 5 && fin.final.standings.every(s => s.valid === 5), 'stats recorded (exact hits, shots)');
  ok(fin.final.standings.every(s => s.rank === fin.final.standings.indexOf(s) + 1) && fin.final.standings[2].id === idOf.C, 'standings ranked with C last');
  ok(fin.final.standings.find(s => s.id === idOf.A).capPts === 4, 'captain points tracked for awards');
  ok(fin.final.standings.find(s => s.id === idOf.C).avgMiss === 5 && fin.final.standings.find(s => s.id === idOf.C).runnerUps === 4, 'average miss + runner-ups tracked for awards');

  // non-host rematch ignored, host rematch → lobby
  mB = B.mark();
  B.send({ type: 'rematch' });
  await sleep(200);
  ok(!B.msgs.slice(mB).some(m => m.type === 'lobby'), 'non-host rematch ignored');
  mA = A.mark(); mB = B.mark(); mC = C.mark();
  A.send({ type: 'rematch' });
  const lb3 = await A.wait(m => m.type === 'lobby', 3000, mA);
  await B.wait(m => m.type === 'lobby', 3000, mB);
  await C.wait(m => m.type === 'lobby', 3000, mC);
  ok(lb3.players.length === 3 && lb3.state === 'lobby' && lb3.options.rounds === 5, 'host rematch → lobby with same players');

  /* ---------- match 2: everyone ties → extra time → sudden death ---------- */
  let st = await nextState(() => A.send({ type: 'start' }), isQuestion(1), 3000);
  for (let round = 1; round <= 5; round++){
    const an = answerOf(st);
    rev = await submitAll({ A: { value: an }, B: { value: an }, C: { value: an } });
    ok(rev.reveal.results.every(r => r.win && r.pts === (rev.reveal.double ? 4 : 2)) && rev.reveal.double === !!rev.round.double, `tie round ${round}: all three score equally${rev.reveal.double ? ' (derby ×2)' : ''}`);
    if (round < 5){
      ok(rev.reveal.next === 'round', `tie round ${round}: continue to next round`);
      st = await nextState(readyAll, isQuestion(round + 1), 4000);
    } else ok(rev.reveal.next === 'et' && rev.reveal.leaders.length === 3, 'all tied after 5 rounds → Extra Time');
  }
  st = await nextState(readyAll, m => isPhase('question')(m) && m.round.isET, 4000);
  ok(st.round.isET && st.round.etCount === 1 && st.round.no === 1 && st.round.double === false, 'Extra Time round 1 starts (no double in ET)');
  const anET = answerOf(st);
  rev = await submitAll({ A: { value: anET }, B: { value: anET + 1 }, C: { value: anET + 5 } });
  ok(rev.reveal.next === 'final' && scoreOf(rev, 'A') > scoreOf(rev, 'C') && rev.reveal.double === false, 'sudden death: A scores and wins');
  const fin2 = await nextState(readyAll, isPhase('final'), 4000);
  ok(fin2.final.wentET === true && fin2.final.championId === idOf.A, 'final after extra time: A is champion');

  /* ---------- match 3: ET round tied again → second ET round ---------- */
  mA = A.mark(); mB = B.mark(); mC = C.mark();
  A.send({ type: 'rematch' });
  await A.wait(m => m.type === 'lobby', 3000, mA);
  await B.wait(m => m.type === 'lobby', 3000, mB);
  await C.wait(m => m.type === 'lobby', 3000, mC);
  st = await nextState(() => A.send({ type: 'start' }), isQuestion(1), 3000);
  for (let round = 1; round <= 5; round++){
    const an = answerOf(st);
    rev = await submitAll({ A: { value: an }, B: { value: an }, C: { value: an } });
    if (round < 5) st = await nextState(readyAll, isQuestion(round + 1), 4000);
  }
  st = await nextState(readyAll, m => isPhase('question')(m) && m.round.isET && m.round.etCount === 1, 4000);
  let anET2 = answerOf(st);
  rev = await submitAll({ A: { value: anET2 }, B: { value: anET2 }, C: { value: anET2 } });
  ok(rev.reveal.next === 'et', 'ET round tied → another ET round');
  st = await nextState(readyAll, m => isPhase('question')(m) && m.round.isET && m.round.etCount === 2, 4000);
  anET2 = answerOf(st);
  rev = await submitAll({ A: { value: anET2 + 2 }, B: { value: anET2 }, C: { value: anET2 + 1 } });
  ok(rev.reveal.next === 'final', 'ET round 2: B alone closest → final');
  const fin3 = await nextState(readyAll, isPhase('final'), 4000);
  ok(fin3.final.wentET === true && fin3.final.championId === idOf.B, 'ET round 2 winner B takes the match');

  // late joiner after the match is over gets a seat in the next one
  const D = new Client('D'); await D.opened;
  const mD = D.mark();
  D.send({ type: 'join', code, name: 'Dan' });
  ok((await D.wait(m => m.type === 'watch', 3000, mD)).over === true, 'join on a finished room → waits for the next match');
  D.close();
  A.close(); B.close(); C.close();
  await sleep(200);
}

/* ============================================================ */
async function testTimeoutAndDisconnect(){
  console.log('\nShot clock timeout + disconnect handling');
  const A = new Client('A'); await A.opened;
  const B = new Client('B'); await B.opened;
  let mA = A.mark();
  A.send({ type: 'create', game: 'quiz', name: 'Tim', options: { rounds: 5, clock: 20 } });
  const jA = await A.wait(m => m.type === 'joined', 3000, mA);
  const code = jA.code;
  let mB = B.mark();
  B.send({ type: 'join', code, name: 'Tom' });
  const jB = await B.wait(m => m.type === 'joined', 3000, mB);
  await A.wait(m => m.type === 'lobby' && m.players.length === 2, 3000, 0);
  const mQ = { A: A.mark(), B: B.mark() };
  A.send({ type: 'start' });
  const q = await A.wait(m => m.type === 'quizState' && m.phase === 'question' && m.round.clock === 20, 3000, mQ.A);
  await B.wait(m => m.type === 'quizState' && m.phase === 'question' && m.round.clock === 20, 3000, mQ.B);
  const endsAt = q.round.endsAt;
  ok(typeof endsAt === 'number' && endsAt > Date.now(), 'server sets round deadline');
  const an = ANSWER_BY_TEXT[q.round.q.qEn];
  const mSub = { A: A.mark(), B: B.mark() };
  A.send({ type: 'quizSubmit', value: an, captain: true });
  await B.wait(m => m.type === 'quizState' && m.submitted.includes(jA.you), 3000, mSub.B);
  console.log('    … waiting for the 20s shot clock to expire');
  const rev = await A.wait(m => m.type === 'quizState' && m.phase === 'reveal', 24000, mSub.A);
  const waited = Date.now() - endsAt;
  ok(waited > -200 && waited < 2500, 'timeout reveal fires right at the deadline (+' + waited + 'ms)');
  const rA = rev.reveal.results.find(r => r.id === jA.you), rB = rev.reveal.results.find(r => r.id === jB.you);
  ok(rA.value === an && rA.pts === 4, 'A keeps the submitted (captain) shot');
  ok(rB.value === null && rB.pts === 0, 'B gets no guess and 0 goals');
  // B readies, A disconnects → reveal advances for the remaining player
  const mR = { A: A.mark(), B: B.mark() };
  B.send({ type: 'quizReady' });
  await B.wait(m => m.type === 'quizState' && m.phase === 'reveal' && m.ready.includes(jB.you), 3000, mR.B);
  A.close();
  const nextQ = await B.wait(m => m.type === 'quizState' && m.phase === 'question' && m.round.no === 2, 4000, mR.B);
  ok(nextQ.round.no === 2 && nextQ.players.find(p => p.id === jA.you).connected === false, 'disconnect during reveal → next round starts for remaining player');
  // B submitted a guess, then A (already gone) — B can finish rounds? Just verify B is host now by leaving cleanly.
  B.close();
  await sleep(250);
}

/* ============================================================ */
async function openRoom(game, options){
  const A = new Client('A'); await A.opened;
  const B = new Client('B'); await B.opened;
  A.send({ type: 'create', game, name: 'Ann', options });
  const jA = await A.wait(m => m.type === 'joined');
  B.send({ type: 'join', code: jA.code, name: 'Ben' });
  const jB = await B.wait(m => m.type === 'joined');
  await A.wait(m => m.type === 'lobby' && m.players.length === 2);
  return { A, B, jA, jB, code: jA.code };
}
async function resume(code, token){
  const c = new Client('back'); await c.opened;
  c.send({ type: 'resume', code, token });
  return c;
}
async function testRejoin(){
  console.log('\nRejoining after a lost connection');
  // Lobby + duel
  let { A, B, jA, jB, code } = await openRoom('mystery');
  ok(jA.token && jB.token && jA.token !== jB.token, 'every seat has its own private token');
  ok(!A.msgs.concat(B.msgs).some(m => m.type !== 'joined' && /"token"/.test(JSON.stringify(m))), 'tokens are never broadcast');
  let mB = B.mark();
  A.close();
  const away = await B.wait(m => m.type === 'lobby' && m.players.some(p => !p.connected), 3000, mB);
  ok(away.hostId === jA.you && away.players.length === 2, 'host keeps seat and host role while away in the lobby');
  const fill = [];
  for (let i = 0; i < 6; i++){
    const f = new Client('F' + i); await f.opened; fill.push(f);
    f.send({ type: 'join', code, name: 'F' + i });
    await f.wait(m => m.type === 'joined');
  }
  const X = new Client('X'); await X.opened;
  X.send({ type: 'join', code, name: 'Xen' });
  ok((await X.wait(m => m.type === 'error')).code === 'ROOM_FULL', 'a held seat cannot be taken by someone else');
  fill.forEach(f => f.send({ type: 'leave' }));
  X.send({ type: 'resume', code, token: 'nope' });
  ok(!!(await X.wait(m => m.code === 'SEAT_GONE')), 'wrong token is refused');
  A = await resume(code, jA.token);
  const back = await A.wait(m => m.type === 'joined');
  ok(back.you === jA.you && back.resumed === true, 'token returns the same seat');
  await A.wait(m => m.type === 'lobby' && m.players.length === 2 && m.players.every(p => p.connected));
  A.send({ type: 'start' });
  await B.wait(m => m.type === 'mysteryState' && m.phase === 'pick');
  B.send({ type: 'mysteryPick', pid: 'henry' });
  await A.wait(m => m.type === 'mysteryState' && m.picked.length === 1);
  B.close();
  await A.wait(m => m.type === 'mysteryState' && m.players.some(p => !p.connected));
  let mA = A.mark();
  A.send({ type: 'mysteryPick', pid: 'zidane' });
  await A.wait(m => m.type === 'mysteryState' && m.phase === 'turn', 3000, mA);
  ok(true, 'duel starts even if the opponent drops after picking');
  B = await resume(code, jB.token);
  const st = await B.wait(m => m.type === 'mysteryState');
  ok(st.phase === 'turn' && st.players.every(p => p.connected), 'player returns to the duel in progress');
  await sleep(1700);
  ok(!A.msgs.some(m => m.type === 'mysteryOver'), 'returning cancels the forfeit');
  // a second connection with the same token takes over
  const B2 = await resume(code, jB.token);
  await B2.wait(m => m.type === 'mysteryState');
  ok(!!(await B.wait(m => m.code === 'REPLACED')), 'older connection is told it was replaced');
  await sleep(150);
  ok(!A.msgs.slice(-1)[0].players.some(p => !p.connected), 'replaced connection closing does not drop the player');
  B2.send({ type: 'leave' });
  ok((await A.wait(m => m.type === 'mysteryOver')).reason === 'left', 'leaving on purpose forfeits at once');
  X.send({ type: 'join', code, name: 'Ben', token: jB.token });
  ok((await X.wait(m => m.type === 'joined')).watching === true, 'a seat left on purpose cannot be reclaimed: only the next match is open');
  A.send({ type: 'leave' });
  [A, B, B2, X].concat(fill).forEach(c => c.close());

  // Quiz: question is held briefly, then goes on; late return works
  ({ A, B, jA, jB, code } = await openRoom('quiz', { rounds: 5, clock: 0 }));
  A.send({ type: 'start' });
  await B.wait(m => m.type === 'quizState' && m.phase === 'question');
  B.close();
  await A.wait(m => m.type === 'quizState' && m.players.some(p => !p.connected));
  mA = A.mark();
  A.send({ type: 'quizSubmit', value: 5 });
  await A.wait(m => m.type === 'quizState' && m.submitted && m.submitted.length === 1, 3000, mA);
  B = await resume(code, jB.token);
  await B.wait(m => m.type === 'quizState' && m.phase === 'question');
  B.send({ type: 'quizSubmit', value: 6 });
  const rv = await A.wait(m => m.type === 'quizState' && m.phase === 'reveal', 3000, mA);
  ok(rv.reveal.results.find(r => r.id === jB.you).value === 6, 'quick return still gets to answer the same question');
  B.close();
  await A.wait(m => m.type === 'quizState' && m.players.some(p => !p.connected), 3000, A.mark());
  mA = A.mark();
  A.send({ type: 'quizReady' });
  await A.wait(m => m.type === 'quizState' && m.phase === 'question' && m.round.no === 2, 3000, mA);
  A.send({ type: 'quizSubmit', value: 5 });
  const rv2 = await A.wait(m => m.type === 'quizState' && m.phase === 'reveal', 3000, mA);
  ok(rv2.reveal.results.find(r => r.id === jB.you).value === null, 'match goes on without a player who stays away');
  await sleep(1700);
  const B3 = new Client('B3'); await B3.opened;
  B3.send({ type: 'join', code, name: 'Ben', token: jB.token });
  const late = await B3.wait(m => m.type === 'joined');
  ok(late.you === jB.you, 'typing the code on the same device gets the seat back mid-match');
  A.close(); B3.close();
  await sleep(1800);
  const Z = await resume(code, jA.token);
  ok((await Z.wait(m => m.type === 'error')).code === 'SEAT_GONE', 'room closes once everyone has been gone too long');
  Z.close();
}
async function testGroupRoom(){
  console.log('\nGroup room: hunt, scoreboard, switching games');
  const cs = [], ids = [], tokens = [];
  let code = null;
  for (const n of ['Ann', 'Ben', 'Cat', 'Dan']){
    const c = new Client(n); await c.opened;
    c.send(code ? { type: 'join', code, name: n } : { type: 'create', game: 'quiz', name: n });
    const j = await c.wait(m => m.type === 'joined');
    code = j.code; cs.push(c); ids.push(j.you); tokens.push(j.token);
  }
  const A = cs[0];
  const state = (c, pred, from) => c.wait(m => m.type === 'mysteryState' && (!pred || pred(m)), 4000, from);
  const by = id => cs[ids.indexOf(id)];
  const solve = notes => MYSTERY.STARS.normal.filter(p => notes.every(n => MYSTERY.answerQuestion(n.qid, p) === n.yes));

  cs[1].send({ type: 'setGame', game: 'mystery' });
  await sleep(150);
  ok(!A.msgs.some(m => m.type === 'lobby' && m.game === 'mystery'), 'only the host can change game');
  A.send({ type: 'setGame', game: 'mystery' });
  await cs[3].wait(m => m.type === 'lobby' && m.game === 'mystery');
  ok(true, 'host switches game without a new code');

  let k = A.mark();
  A.send({ type: 'start' });
  let st = await state(A, null, k);
  ok(st.mode === 'group' && st.phase === 'turn' && st.players.length === 4, 'four players start a hunt with no pick phase');
  ok(!('star' in st) && !('secrets' in st), 'hidden star is not sent during play');
  // ask every question until the star is certain
  let cand = solve([]), order = [], turns = [];
  for (const q of MYSTERY.MYSTERY_QUESTIONS){
    if (cand.length === 1) break;
    const yes = cand.filter(p => MYSTERY.answerQuestion(q.id, p)).length;
    if (!yes || yes === cand.length) continue;
    const cur = by(st.turnId); turns.push(st.turnId);
    k = A.mark();
    if (turns.length === 1){
      by(ids.find(i => i !== st.turnId)).send({ type: 'mysteryAsk', qid: q.id });
      await sleep(100);
      ok(A.mark() === k, 'asking out of turn is ignored');
    }
    cur.send({ type: 'mysteryAsk', qid: q.id });
    st = await state(A, m => m.pending === q.id, k);
    order = st.order; cand = solve(order);
    if (cand.length === 1) break;
    k = A.mark();
    cur.send({ type: 'mysteryEndTurn' });
    st = await state(A, m => m.phase === 'turn', k);
  }
  ok(cand.length === 1, 'answers lead to a single star');
  ok(new Set(turns.slice(0, 4)).size === Math.min(4, turns.length), 'turns go round the whole group');
  // a wrong guess knocks out, and that player is skipped from then on
  const loser = st.turnId, wrong = cand[0] === 'zidane' ? 'henry' : 'zidane';
  k = A.mark();
  by(loser).send({ type: 'mysteryGuess', pid: wrong });
  st = await state(A, m => m.event && m.event.kind === 'miss', k);
  ok(st.out.includes(loser) && st.turnId !== loser && st.misses[0].pid === wrong, 'wrong guess knocks the player out and the hunt goes on');
  k = A.mark();
  const slow = st.turnId;
  st = await state(A, m => m.event && m.event.timeUp, k);
  ok(st.turnId !== slow && st.turnId !== loser, 'turn passes when time runs out, skipping knocked-out players');
  const winner = st.turnId;
  k = A.mark();
  by(winner).send({ type: 'mysteryGuess', pid: cand[0] });
  const over = await A.wait(m => m.type === 'mysteryOver', 3000, k);
  ok(over.reason === 'correct' && over.winnerId === winner && over.star === cand[0], 'correct guess wins the hunt');
  ok(over.players.find(p => p.id === winner).wins === 1, 'winner gets a point on the scoreboard');

  // scoreboard survives going back to the room and changing game
  k = A.mark();
  A.send({ type: 'rematch' });
  let lb = await A.wait(m => m.type === 'lobby', 3000, k);
  ok(lb.players.length === 4 && lb.players.find(p => p.id === winner).wins === 1, 'scoreboard is kept in the lobby');
  k = A.mark();
  A.send({ type: 'setGame', game: 'quiz' });
  lb = await A.wait(m => m.type === 'lobby' && m.game === 'quiz', 3000, k);
  ok(lb.players.find(p => p.id === winner).wins === 1, 'scoreboard is kept when the game changes');
  k = A.mark();
  A.send({ type: 'setGame', game: 'mystery' });
  await A.wait(m => m.type === 'lobby' && m.game === 'mystery', 3000, k);

  // last one standing
  k = A.mark();
  A.send({ type: 'start' });
  st = await state(A, null, k);
  const goneId = ids[3];
  cs[3].send({ type: 'leave' });
  st = await state(A, m => m.out.includes(goneId), k);
  ok(st.turnId !== goneId, 'leaving player is out and never holds the turn');
  let end = null;
  for (let i = 0; i < 2 && !end; i++){
    k = A.mark();
    by(st.turnId).send({ type: 'mysteryGuess', pid: i ? 'henry' : 'zidane' });
    const r = await A.wait(m => m.type === 'mysteryOver' || (m.type === 'mysteryState' && m.event && m.event.kind === 'miss'), 3000, k);
    if (r.type === 'mysteryOver') end = r; else st = r;
  }
  ok(end && (end.reason === 'last' || end.reason === 'correct') && end.winnerId !== goneId, 'last one standing wins');

  // someone gone longer than the grace period gets their points back with their token
  k = A.mark();
  A.send({ type: 'rematch' });
  lb = await A.wait(m => m.type === 'lobby', 3000, k);
  const best = lb.players.slice(1).sort((a, b) => b.wins - a.wins)[0];
  const i = ids.indexOf(best.id);
  k = A.mark();
  cs[i].close();
  await A.wait(m => m.type === 'lobby' && m.players.length === 2, 4000, k);
  const back = await resume(code, tokens[i]);
  lb = await back.wait(m => m.type === 'lobby');
  const me = (await back.wait(m => m.type === 'joined')).you;
  ok(lb.players.length === 3 && lb.players.find(p => p.id === me).wins === best.wins, 'late return to the lobby restores name and points');
  cs.concat(back).forEach(c => c.close());
}
async function testCards(){
  console.log('\nEl Último card game');
  const D = require(path.join(ROOT, 'public/js/cards-data.js'));
  const { A, B, jA, jB, code } = await openRoom('cards');
  const by = { [jA.you]: A, [jB.you]: B };
  const st = (c, pred, from) => c.wait(m => m.type === 'cardsState' && (!pred || pred(m)), 4000, from);
  B.send({ type: 'setOptions', options: { hand: 10 } });
  A.send({ type: 'setOptions', options: { hand: 7 } });
  ok((await A.wait(m => m.type === 'lobby' && m.options.hand === 7)).options.hints === false, 'hints are off until the host turns them on');
  A.send({ type: 'setOptions', options: { hand: 5, hints: false } });
  const lb = await B.wait(m => m.type === 'lobby' && m.options.hand === 5);
  ok(lb.options.hints === false && !B.msgs.some(m => m.options && m.options.hand === 10), 'only the host sets hand size and hints');
  A.send({ type: 'start' });
  let a = await st(A), b = await st(B);
  ok(a.hand.length === 5 && b.hand.length === 5 && a.top === b.top, 'both get their cards and the same table');
  { const f = B.mark(); B.send({ type: 'setHints', on: true }); A.send({ type: 'setHints', on: true });
    ok((await st(B, m => m.hints, f)).hints && B.msgs.slice(f).filter(m => m.type === 'cardsHints').length === 1, 'the host can turn hints on during a match, and everyone is told');
    const g = B.mark(); A.send({ type: 'setHints', on: false }); await st(B, m => !m.hints, g);
    const h = B.mark(); B.send({ type: 'setHints', on: true }); await new Promise(r => setTimeout(r, 120));
    ok(!B.msgs.slice(h).some(m => m.type === 'cardsHints'), 'the other players cannot change hints'); }
  const extra = Object.keys(a).filter(k => k !== 'hand');
  ok(!extra.some(k => b.hand.some(c => JSON.stringify(a[k]).includes('"uid":' + c.uid))) && a.players[1].cards === 5, 'only the number of cards in other hands is shared');
  let cur = by[a.turnId], other = cur === A ? B : A, from = other.mark();
  other.send({ type: 'cardDraw' });
  await sleep(120);
  ok(other.mark() === from, 'playing out of turn is ignored');
  from = A.mark();
  a = await st(A, m => m.event && m.event.timeUp, from);
  ok(by[a.turnId] === other && a.players.some(p => p.cards === 6), 'running out of time draws a card and passes');
  // drop and come back with the same hand
  const mine = (await st(B, m => m.event && m.event.timeUp)).hand.map(c => c.uid).sort().join();
  B.close();
  await A.wait(m => m.type === 'cardsState' && m.players.some(p => !p.connected));
  const B2 = await resume(code, jB.token); by[jB.you] = B2;
  b = await st(B2);
  ok(b.hand.map(c => c.uid).sort().join() === mine || b.hand.length === mine.split(',').length + 1, 'coming back restores the same hand');
  // play to the end
  let s = b, over = null, said = false;
  for (let i = 0; i < 4000 && !over; i++){     // most matches take under 100 turns, a few take several hundred
    const c = by[s.turnId];
    let v = c.msgs.filter(m => m.type === 'cardsState').pop();
    if (v.phase === 'over'){ over = v; break; }
    if (v.turnId !== s.turnId){ s = v; continue; }
    const me = v.turnId, rival = Object.keys(by).find(id => id !== me);
    if (!said && v.calls[me] === 'open'){
      from = by[rival].mark(); c.send({ type: 'cardLast' });
      said = (await st(by[rival], m => m.event && m.event.kind === 'last', from)).calls[me] === 'said';
      ok(said, 'everyone is told when a player says “Last card!”');
    }
    const fit = v.hand.find(h => D.playable(h.id, v.hand.length, v.match, v.owed));
    from = c.mark();
    c.send(fit ? { type: 'cardPlay', uid: fit.uid, target: rival } : { type: v.drew ? 'cardPass' : 'cardDraw' });
    s = await st(c, m => m.event, from);
    if (s.phase === 'over') over = s;
    await sleep(12);                                  // stay under the per-second message limit
  }
  ok(over && over.winnerId && over.players.find(p => p.id === over.winnerId).wins === 1, 'match finishes and the winner gets a trophy (' + (over && over.reason) + ')');
  from = B2.mark();
  A.send({ type: 'rematch' });
  await B2.wait(m => m.type === 'lobby' && m.game === 'cards' && m.options.hand === 5, 3000, from);
  ok(true, 'back to the room with the same settings');
  A.close(); B2.close();
  await testPlayAgain();
  await testWaiting();
  await testTournament();
}
/* People who arrive during a match, and quick reactions. */
async function testWaiting(){
  console.log('\nArriving during a match');
  const A = new Client('A'), B = new Client('B'), W = new Client('W'), V = new Client('V');
  await Promise.all([A, B, W, V].map(c => c.opened));
  A.send({ type: 'create', game: 'cards', name: 'Ana' });
  const code = (await A.wait(m => m.type === 'lobby')).code;
  B.send({ type: 'join', code, name: 'Ben' });
  await A.wait(m => m.type === 'lobby' && m.players.length === 2);
  A.send({ type: 'start' });
  await A.wait(m => m.type === 'cardsState');
  W.send({ type: 'join', code, name: 'Wes' });
  const jW = await W.wait(m => m.type === 'joined'), table = await W.wait(m => m.type === 'cardsState');
  ok(jW.watching && table.hand.length === 0 && table.players.length === 2 && !/"uid"/.test(JSON.stringify(table)), 'a late friend sees the table and nobody\'s cards');
  ok((await A.wait(m => m.type === 'waiting')).joined === 'Wes', 'the players are told');
  W.send({ type: 'cardDraw' }); W.send({ type: 'start' }); W.send({ type: 'react', e: '🔥' });
  await sleep(120);
  ok(!A.msgs.some(m => m.type === 'react') && !W.msgs.some(m => m.type === 'error'), 'someone waiting can\'t play or react');
  B.send({ type: 'react', e: '😂' }); B.send({ type: 'react', e: '🔥' }); B.send({ type: 'react', e: '<b>' });
  await W.wait(m => m.type === 'react');
  await sleep(100);
  ok(A.msgs.filter(m => m.type === 'react').length === 1 && A.msgs.find(m => m.type === 'react').e === '😂', 'reactions reach everyone, one at a time, and only the known ones');
  /* the connection drops while waiting */
  W.close();
  await A.wait(m => m.type === 'waiting' && !m.names.length);
  const W2 = new Client('W2'); await W2.opened;
  W2.send({ type: 'resume', code, token: jW.token });
  ok((await W2.wait(m => m.type === 'joined')).watching === true, 'losing connection while waiting: the place in the queue comes back');
  let from = W2.mark();
  B.send({ type: 'leave' });                                 // ends the match
  const res = await W2.wait(m => m.type === 'result', 3000, from);
  ok(res.winners.length === 1 && res.people === 2, 'the end of the match is announced to people waiting too');
  A.send({ type: 'rematch', again: true });
  const next = await W2.wait(m => m.type === 'cardsState' && m.phase === 'turn' && m.hand.length > 0, 3000, from);
  ok(next.players.map(p => p.name).sort().join() === 'Ana,Wes', 'the next match gives them a seat and cards');
  /* everyone playing leaves while someone waits */
  V.send({ type: 'join', code, name: 'Val' });
  await V.wait(m => m.type === 'cardsState');
  from = V.mark();
  A.send({ type: 'leave' }); W2.send({ type: 'leave' });
  const own = await V.wait(m => m.type === 'lobby', 3000, from);
  ok(own.players.length === 1 && own.hostId === V.msgs.find(m => m.type === 'joined').you, 'if everyone playing leaves, the room belongs to who waited');
  [A, B, V, W2].forEach(c => c.close());
}
/* Three matches in a row, in two different games. */
async function testTournament(){
  console.log('\nTournament night');
  const A = new Client('A'), B = new Client('B'); await Promise.all([A.opened, B.opened]);
  const dev = 'b'.repeat(24);
  A.send({ type: 'create', game: 'mystery', name: 'Ana', device: 'c'.repeat(24) });
  const lb0 = await A.wait(m => m.type === 'lobby'), code = lb0.code;
  A.send({ type: 'setOptions', options: { cup: 4 } });
  A.send({ type: 'setOptions', options: { cup: 3 } });
  ok((await A.wait(m => m.type === 'lobby' && m.options.cup)).options.cup === 3 && lb0.options.cup === 0, 'the host chooses 3, 5 or 7 matches');
  B.send({ type: 'join', code, name: 'Ben', device: dev });
  await A.wait(m => m.type === 'lobby' && m.players.length === 2);
  /* The other player leaves, so the one who stays wins at once. */
  const play = async (quitter, stays) => {
    const from = stays.mark();
    A.send({ type: 'start' });
    await stays.wait(m => m.type === 'cardsState' || m.type === 'mysteryState', 3000, from);
    await sleep(30);                                  // longer than WEEK_MIN_MS, so that the win counts for the week
    quitter.send({ type: 'leave' });
    return stays.wait(m => m.type === 'result', 3000, from);
  };
  const duel = async (winner, loser) => {
    let from = A.mark();
    A.send({ type: 'start' });
    await A.wait(m => m.type === 'mysteryState' && m.phase === 'pick', 3000, from);
    A.send({ type: 'mysteryPick', pid: 'messi' }); B.send({ type: 'mysteryPick', pid: 'pele' });
    let st = await A.wait(m => m.type === 'mysteryState' && m.phase === 'turn', 3000, from);
    const ids = { [A.msgs.find(m => m.type === 'joined').you]: A, [B.msgs.filter(m => m.type === 'joined').pop().you]: B }, now = ids[st.turnId];
    await sleep(30);
    now.send({ type: 'mysteryGuess', pid: now === winner ? (now === A ? 'pele' : 'messi') : 'zidane' });
    return A.wait(m => m.type === 'result', 3000, from);
  };
  const pts = r => Object.fromEntries(r.cup.table.map(x => [x.name, x.points]));
  const r1 = await duel(B, A);
  const early = B.msgs.find(m => m.type === 'cup');
  ok(early.cup.played === 0 && early.cup.table.map(x => x.points).join() === '0,0', 'the table is there from the start of the first match');
  ok(r1.cup.played === 1 && pts(r1).Ben === 5 && pts(r1).Ana === 0 && !r1.cup.table.some(x => x.champion), 'first match: 5 points, and 0 for last place');
  ok(!JSON.stringify(r1).includes(dev), 'the phone\'s id is not sent to anyone');
  A.send({ type: 'rematch' });
  let from = A.mark();
  A.send({ type: 'setGame', game: 'cards' });
  const lb = await A.wait(m => m.type === 'lobby' && m.game === 'cards', 3000, from);
  ok(lb.cup.played === 1 && lb.cup.table.length === 2, 'changing the game keeps the points');
  const r2 = await play(B, A);
  ok(r2.cup.played === 2 && pts(r2).Ana === 5 && pts(r2).Ben === 5, 'leaving a match scores nothing');
  B.send({ type: 'join', code, name: 'Ben', device: dev });
  await A.wait(m => m.type === 'waiting' && m.joined === 'Ben');
  A.send({ type: 'rematch' });
  A.send({ type: 'setGame', game: 'mystery' });
  const r3 = await duel(B, A);
  ok(r3.cup.played === 3 && pts(r3).Ana === 5 && pts(r3).Ben === 10 && r3.cup.table.filter(x => x.champion).map(x => x.name).join() === 'Ben', 'coming back on the same phone keeps the points, and the last match names the champion');
  from = A.mark();
  A.send({ type: 'rematch' });
  ok((await A.wait(m => m.type === 'lobby', 3000, from)).cup === null, 'the next match starts a new tournament');
  const week = JSON.parse((await httpGet('/week.json')).body), line = n => { const x = week.rows.find(r => r.name === n); return x && [x.wins, x.cups].join(); };
  ok(line('Ben') === '2,1' && line('Ana') === '1,0' && week.lasting === true, 'the weekly leaderboard counts the wins and the tournament', week.rows);
  ok(!JSON.stringify(week).includes(dev) && !Buffer.from(week.copy.split('.')[0], 'base64url').toString().includes(dev), 'the leaderboard never shows a phone\'s id');
  const post = body => fetch(URL_HTTP + '/week.json', { method: 'POST', body }).then(r => r.json());
  ok((await post(JSON.stringify({ copy: week.copy, device: dev }))).rows.find(r => r.me).name === 'Ben', 'a phone sees its own line');
  ok((await post('{"copy":')).rows.length === week.rows.length && (await post('null')).rows.length === week.rows.length, 'a broken request changes nothing');
  const learn = body => fetch(URL_HTTP + '/maestro.json', { method: 'POST', body }).then(r => r.json()), right = ['killer', 1, 1, 0, 0];
  const t0 = JSON.parse((await httpGet('/maestro.json')).body), t1 = await learn(JSON.stringify({ match: [right, ['law', 2, 0, 3, 0]], past: [] }));
  ok(t0.matches === 0 && t1.matches === 1 && t1.shift.killer < 0 && t1.shift.law > 0, 'El Maestro learns from a match', t1.shift);
  ok((await learn(JSON.stringify({ match: [['x', 1, 1, 0, 0]], past: [] }))).matches === 1 && (await learn('{"match":')).matches === 1 && (await learn(JSON.stringify({ copy: t1.copy, match: 7 }))).matches === 1, 'and not from a broken one');
  A.close(); B.close();
}
/* One tap against the computer, then "Play again" from the result. */
async function testPlayAgain(){
  console.log('\nStraight to the table, and play again');
  const A = new Client('Quick'); await A.opened;
  A.send({ type: 'create', game: 'cards', name: 'Ana', bots: 2, quick: true });
  const st = await A.wait(m => m.type === 'cardsState');
  await sleep(300);
  const lobbies = A.msgs.filter(m => m.type === 'lobby');
  ok(st.players.length === 3 && lobbies.length === 1 && lobbies[0].starting === true, 'the match starts at once, and a late QR code does not bring the room page back');
  A.close();
  const C = new Client('Cara'), D = new Client('Dan'); await Promise.all([C.opened, D.opened]);
  C.send({ type: 'create', game: 'career', name: 'Cara', quick: true });
  const lb = await C.wait(m => m.type === 'lobby');
  ok(!lb.starting, 'a room for people still opens the room page');
  D.send({ type: 'join', code: lb.code, name: 'Dan' });
  await C.wait(m => m.type === 'lobby' && m.players.length === 2);
  const finish = async () => {
    C.send({ type: 'setGame', game: 'mystery' });
    C.send({ type: 'start' });
    let from = C.mark();
    await C.wait(m => m.type === 'mysteryState' && m.phase === 'pick');
    C.send({ type: 'mysteryPick', pid: 'messi' }); D.send({ type: 'mysteryPick', pid: 'pele' });
    const t = await C.wait(m => m.type === 'mysteryState' && m.phase === 'turn', 3000, from);
    from = C.mark();
    (t.turnId === t.players[0].id ? C : D).send({ type: 'mysteryGuess', pid: 'zidane' });
    await C.wait(m => m.type === 'mysteryOver', 3000, from);
  };
  await finish();
  let from = D.mark();
  D.send({ type: 'rematch', again: true });
  await sleep(100);
  ok(!D.msgs.slice(from).some(m => m.type === 'lobby'), 'only the host can start again');
  C.send({ type: 'rematch', again: true });
  const next = await D.wait(m => m.type === 'mysteryState', 3000, from);
  ok(next.phase === 'pick' && D.msgs.slice(from).filter(m => m.type === 'lobby').every(m => m.starting), 'play again opens a fresh match for everyone, without the room page');
  C.close(); D.close();
}
async function testBots(){
  console.log('\nEl Último against the computer');
  const D = require(path.join(ROOT, 'public/js/cards-data.js'));
  const A = new Client('Solo'); await A.opened;
  const lobby = (c, pred, from) => c.wait(m => m.type === 'lobby' && pred(m), 3000, from), bots = m => m.players.filter(p => p.bot);
  A.send({ type: 'create', game: 'cards', name: 'Ana', bots: 2 });
  const jA = await A.wait(m => m.type === 'joined');
  let lb = await lobby(A, m => m.players.length === 3);
  ok(bots(lb).length === 2 && bots(lb)[0].bot === 1 && lb.hostId === jA.you, 'a room can open with computer players');
  for (let i = 0; i < 6; i++) A.send({ type: 'addBot' });
  lb = await lobby(A, m => m.players.length === 8);
  await sleep(100);
  ok(!A.msgs.some(m => m.type === 'lobby' && m.players.length > 8), 'computers can fill the room, but not overfill it');
  const B = new Client('Late'); await B.opened;
  B.send({ type: 'join', code: lb.code, name: 'Ben' });
  lb = await lobby(B, m => m.players.some(p => p.name === 'Ben'));
  ok(lb.players.length === 8 && bots(lb).length === 6, 'a computer gives its seat to a person');
  B.send({ type: 'addBot' }); B.send({ type: 'kick', id: bots(lb)[0].id });
  await sleep(100);
  let from = A.mark();
  A.send({ type: 'kick', id: bots(lb)[0].id });
  lb = await lobby(A, m => m.players.length === 7, from);
  ok(bots(lb).length === 5, 'only the host adds and removes computers');
  A.send({ type: 'setGame', game: 'mystery' });
  lb = await lobby(A, m => m.game === 'mystery');
  ok(lb.players.length === 2 && !bots(lb).length, 'computers leave when the game is not one they play');
  A.send({ type: 'setGame', game: 'cards' });
  B.send({ type: 'leave' });
  await lobby(A, m => m.players.length === 1, A.mark() - 1);
  A.send({ type: 'addBot' }); A.send({ type: 'addBot' }); A.send({ type: 'setOptions', options: { hand: 5, level: 'hard' } });
  await lobby(A, m => m.players.length === 3 && m.options.level === 'hard');
  A.send({ type: 'start' });
  let v = await A.wait(m => m.type === 'cardsState'), moved = false;
  for (let i = 0; i < 2500 && v.phase !== 'over'; i++){
    from = A.mark();
    if (v.calls[jA.you] === 'open') A.send({ type: 'cardLast' });
    if (v.turnId === jA.you){
      const fit = v.hand.find(h => D.playable(h.id, v.hand.length, v.match, v.owed));
      A.send(fit ? { type: 'cardPlay', uid: fit.uid, target: v.players.find(p => p.bot).id } : { type: v.drew ? 'cardPass' : 'cardDraw' });
    } else moved = true;
    await A.wait(m => m.type === 'cardsState', 4000, from);
    await sleep(12);
    v = A.msgs.filter(m => m.type === 'cardsState').pop();
  }
  ok(v.phase === 'over' && v.winnerId && moved && v.reason === 'empty', 'the computers play a whole match by the rules');
  ok(v.players.every(p => p.wins === 0), 'no trophy when only one person played');
  A.send({ type: 'rematch' });
  lb = await lobby(A, m => m.players.length === 3, A.mark() - 1);
  A.send({ type: 'start' });
  await A.wait(m => m.type === 'cardsState' && m.event && m.event.kind === 'start', 3000, A.mark() - 1);
  A.close();
  await sleep(200);
  const A2 = await resume(lb.code, jA.token), back = await A2.wait(m => m.type === 'cardsState');
  ok(back.phase === 'turn' && back.hand.length > 0, 'the computers wait for a person who lost connection');
  A2.send({ type: 'leave' });
  await sleep(100);
  const C = new Client('C'); await C.opened;
  C.send({ type: 'join', code: lb.code, name: 'Cy' });
  ok((await C.wait(m => m.type === 'error')).code === 'ROOM_NOT_FOUND', 'the room closes when the last person leaves');
  A2.close(); B.close(); C.close();

  for (const game of ['career', 'quiz']){
    const P = new Client('Party'); await P.opened;
    P.send({ type: 'create', game, name: 'Ana', bots: 2 });
    const j = await P.wait(m => m.type === 'joined');
    await lobby(P, m => m.players.length === 3);
    P.send({ type: 'setOptions', options: { rounds: 5, level: 'hard' } });
    P.send({ type: 'start' });
    if (game === 'career'){
      const { CAREERS } = require(path.join(ROOT, 'lib/career-data.js'));
      for (let round = 2; round <= 5; round++){               // the first footballer is left to the computers, then we answer to save time
        const v = await P.wait(m => m.type === 'careerState' && m.round === round, 25000);
        const fits = Object.keys(CAREERS).filter(id => CAREERS[id].length === v.count && v.clubs.every((c, i) => CAREERS[id][i].en === c.en));
        for (const pid of fits.slice(0, 1)) P.send({ type: 'careerGuess', pid });
      }
      const over = await P.wait(m => m.type === 'careerState' && m.phase === 'over', 40000);
      ok(over.players.filter(p => p.bot).length === 2, 'Career Path: computers play to the end');
      ok(over.log.length === over.total && over.log.every(x => x.star && x.clubs > 0), 'Career Path: the end lists every footballer');
      ok(over.players.every(p => !p.wins), 'Career Path: no trophy for playing alone');
    } else {
      let end = null;
      for (let i = 0; i < 40 && !end; i++){
        const q = await P.wait(m => m.type === 'quizState' && (m.phase === 'final' || (m.phase === 'question' && !m.submitted.includes(j.you))), 9000, i ? P.mark() - 1 : 0);
        if (q.phase === 'final'){ end = q; break; }
        let mark = P.mark();
        P.send({ type: 'quizSubmit', value: 5 });
        const rv = await P.wait(m => m.type === 'quizState' && m.phase === 'reveal', 9000, mark);
        if (!i) ok(rv.reveal.results.filter(x => x.id !== j.you && x.value !== null).length === 2, 'Numbers Quiz: computers guess too');
        mark = P.mark();
        P.send({ type: 'quizReady' });
        await P.wait(m => m.type === 'quizState' && m.phase !== 'reveal', 9000, mark);
      }
      ok(end && end.final.standings.length === 3 && end.players.every(p => !p.wins), 'Numbers Quiz: a whole match against computers, and no trophy');
    }
    P.close();
  }
}
/* A person's phone in the auction: bids on what it can, chooses the last places, never skips the cup. */
function autoBid(c){
  let done = 0;
  const id = () => c.msgs.find(m => m.type === 'joined').you;
  c.lot = null;
  const timer = setInterval(() => {
    for (; done < c.msgs.length; done++){
      const m = c.msgs[done];
      if (m.type === 'mercatoState'){ c.state = m; c.lot = m.phase === 'bid' ? Object.assign({}, m.lot) : null; }
      if (m.type === 'mercatoBid' && c.lot && c.lot.n === m.n) Object.assign(c.lot, { price: m.price, by: m.by, outs: m.outs });
    }
    const s = c.state; if (!s) return;
    if (s.phase === 'free' && s.offer) c.send({ type: 'mkPick', pid: s.offer[0] });
    if (!c.lot || c.lot.by === id() || c.lot.outs.includes(id())) return;
    const me = s.players.find(p => p.id === id());
    if (!me || !me.left[c.lot.pos]) return;
    if (c.lot.price < Math.min(me.max, 22)) c.send({ type: 'mkBid', n: c.lot.n, seen: c.lot.price, step: 1 }); else c.send({ type: 'mkPass', n: c.lot.n });
  }, 40);
  return () => clearInterval(timer);
}
async function testMercato(){
  console.log('\nMercato with friends');
  const A = new Client('A'), B = new Client('B'), C = new Client('C'), W = new Client('W');
  await Promise.all([A, B, C, W].map(c => c.opened));
  A.send({ type: 'create', game: 'mercato', name: 'Ana' });
  const lb = await A.wait(m => m.type === 'lobby'), code = lb.code;
  ok(lb.minPlayers === 1 && lb.options.size === 5 && lb.options.ratings === true, 'a Mercato room starts with teams of 5 and ratings shown');
  A.send({ type: 'setOptions', options: { size: 6, ratings: false } });
  ok((await A.wait(m => m.type === 'lobby' && m.options.ratings === false)).options.size === 5, 'only real team sizes are accepted');
  B.send({ type: 'join', code, name: 'Ben' }); C.send({ type: 'join', code, name: 'Cai' });
  await A.wait(m => m.type === 'lobby' && m.players.length === 3);
  A.send({ type: 'start' });
  const [sa, sb] = await Promise.all([A, B].map(c => c.wait(m => m.type === 'mercatoState')));
  ok(sa.players.length === 4 && sa.players.filter(p => p.bot).length === 1, 'a computer fills the fourth place');
  ok(sa.players.every(p => p.money === 100 && p.max === 96) && sa.total >= 25, 'everyone starts with 100 million and must keep 4 aside');
  const card = sa.cards.find(c => c.id === sa.lot.id);
  ok(card && card.en && card.ar && card.clubs.length && card.r === null && card.level === null && sa.lot.id === sb.lot.id, 'everyone sees the same footballer, and hidden ratings are not sent');
  /* two people press at the same moment */
  const mA = A.msgs.find(m => m.type === 'joined').you, a0 = A.mark(), b0 = B.mark();
  const lot = sa.lot;
  A.send({ type: 'mkBid', n: lot.n, seen: lot.price, step: 1 });
  await A.wait(m => m.type === 'mercatoNo', 300, a0);
  ok(sa.phase === 'look', 'nobody can bid while everyone looks at the footballer');
  await Promise.all([A, B].map(c => c.wait(m => m.type === 'mercatoState' && m.phase === 'bid')));
  const before = A.msgs.filter(m => m.type === 'mercatoBid').length, a1 = A.mark();
  if (!before){
    A.send({ type: 'mkBid', n: lot.n, seen: lot.price, step: 5 }); await sleep(5); B.send({ type: 'mkBid', n: lot.n, seen: lot.price, step: 1 });
    const no = await Promise.race([B.wait(m => m.type === 'mercatoNo', 2000, b0), A.wait(m => m.type === 'mercatoNo', 2000, a1)]);
    ok(no.stale === true, 'the slower of two bids is refused instead of costing more than they saw');
  }
  A.send({ type: 'mkBid', n: lot.n, seen: lot.price, step: 999 }); A.send({ type: 'mkBid', n: 'x', seen: null, step: null }); A.send({ type: 'mkPick', pid: '__proto__' }); A.send({ type: 'mkSkip', stage: 'round0' });
  W.send({ type: 'join', code, name: 'Wes' });
  const jw = await W.wait(m => m.type === 'joined'), sw = await W.wait(m => m.type === 'mercatoState');
  ok(jw.watching && sw.cards.some(c => c.id === (sw.lot || {}).id) && !sw.offer, 'a late friend watches the auction');
  const stops = [autoBid(A), autoBid(B)];
  await A.wait(m => m.type === 'mercatoState' && m.event && m.event.kind === 'sold', 9000);
  /* a phone dies, and comes back */
  const jb = B.msgs.find(m => m.type === 'joined');
  stops[1](); B.close();
  await A.wait(m => m.type === 'mercatoState' && m.players.some(p => p.id === jb.you && !p.connected), 4000);
  const auto = await A.wait(m => m.type === 'mercatoState' && m.players.some(p => p.id === jb.you && p.auto), 9000);
  ok(!!auto, 'after the grace period a computer looks after the team');
  const B2 = new Client('B2'); await B2.opened;
  B2.send({ type: 'resume', code, token: jb.token });
  const back = await B2.wait(m => m.type === 'mercatoState');
  ok(back.players.some(p => p.id === jb.you && p.connected && !p.auto) && back.players.flatMap(p => p.team).every(x => back.cards.some(c => c.id === x[0])), 'they get their team back, with every footballer\'s card');
  stops.push(autoBid(B2));
  C.send({ type: 'leave' });
  const teams = await A.wait(m => m.type === 'mercatoState' && m.phase === 'teams', 60000);
  ok(teams.players.length === 4 && teams.players.every(p => p.team.length === 5 && p.money >= 0 && p.total > 0), 'every team is complete, also the one whose manager left, and ratings show now');
  ok(new Set(teams.players.flatMap(p => p.team.map(x => x[0]))).size === 20, 'nobody shares a footballer');
  const round = await A.wait(m => m.type === 'mercatoState' && m.phase === 'round', 5000), from = A.mark();
  ok(round.cup.rounds === 3 && round.cup.now.length === 2 && round.cup.before.every(r => r.p === 0), 'the cup starts, and the table waits for the matches');
  A.send({ type: 'mkSkip', stage: 'round1' });
  await A.wait(m => m.type === 'mercatoSkip', 2000, from);
  B2.send({ type: 'mkSkip', stage: 'round1' });
  await A.wait(m => m.type === 'mercatoState' && m.cup && m.cup.round === 2, 900, from);
  ok(true, 'a round is skipped once everyone here wants to');
  const over = await A.wait(m => m.type === 'mercatoState' && m.phase === 'over', 15000), res = A.msgs.find(m => m.type === 'result');
  ok(over.winnerId && Object.values(over.place).sort().join() === '1,2,3,4' && res.winners[0] === over.winnerId && res.people >= 2, 'one winner and a place for everyone');
  stops.forEach(f => f());
  const w0 = W.mark();
  A.send({ type: 'rematch', again: true });
  const next = await W.wait(m => m.type === 'mercatoState' && m.phase === 'look', 3000, w0);
  ok(next.players.some(p => p.name === 'Wes') && next.players.length === 4 && next.players.filter(p => p.bot).length === 1, 'playing again seats the late friend and keeps four teams');
  ok(mA && !next.players.some(p => p.name === 'Cai'), 'who left is gone');
  A.send({ type: 'rematch' });
  await sleep(50);
  [A, B2, C, W].forEach(c => c.close());
}
async function testMercatoAlone(){
  console.log('\nMercato against the computer');
  const A = new Client('A'); await A.opened;
  A.send({ type: 'create', game: 'mercato', name: 'Ana', bots: 3, quick: true });
  const first = await A.wait(m => m.type === 'mercatoState');
  ok(first.players.length === 4 && first.cards[0].r > 0 && first.cards[0].level, 'one tap starts an auction with three computers');
  const over = await A.wait(m => m.type === 'mercatoState' && m.phase === 'over', 60000), you = A.msgs.find(m => m.type === 'joined').you;
  ok(over.players.every(p => p.team.length === 5) && over.place[you], 'doing nothing at all still ends with a full team and a place');
  ok(A.msgs.find(m => m.type === 'result').people === 1 && over.players.every(p => !p.wins), 'beating only computers gives no trophy');
  A.send({ type: 'rematch' });
  ok((await A.wait(m => m.type === 'lobby' && m.players.length === 4, 3000, A.mark() - 1)).players.length === 4, 'back in the room, the computers are still there');
  A.close();
}
async function testLevels(){
  console.log('\nDifficulty');
  const { A, B, jA } = await openRoom('quiz');
  B.send({ type: 'setOptions', options: { level: 'hard' } });
  A.send({ type: 'setOptions', options: { level: 'impossible' } });
  A.send({ type: 'setOptions', options: { level: 'easy', rounds: 5 } });
  const lb = await B.wait(m => m.type === 'lobby' && m.options.level === 'easy');
  ok(!B.msgs.some(m => m.options && !['easy', 'normal'].includes(m.options.level)), 'only the host sets a known difficulty');
  A.send({ type: 'start' });
  const q = await A.wait(m => m.type === 'quizState' && m.round);
  ok(QUESTIONS.find(x => x.q === q.round.q.qEn).level === 'easy', 'an easy match asks an easy question');
  A.send({ type: 'leave' }); B.send({ type: 'leave' }); A.close(); B.close();
}
async function testImpostor(){
  console.log('\nFootball Impostor');
  const { A, B, jA, jB, code } = await openRoom('impostor');
  const st = (c, pred, from) => c.wait(m => m.type === 'impostorState' && (!pred || pred(m)), 4000, from);
  ok((await A.wait(m => m.type === 'lobby')).minPlayers === 3, 'lobby says three players are needed');
  A.send({ type: 'start' });
  await sleep(120);
  ok(!A.msgs.some(m => m.type === 'impostorState'), 'two players cannot start');
  const C3 = new Client('Cat'); await C3.opened;
  C3.send({ type: 'join', code, name: 'Cat' });
  const jC = await C3.wait(m => m.type === 'joined');
  A.send({ type: 'setOptions', options: { clues: 1 } });
  await A.wait(m => m.type === 'lobby' && m.players.length === 3 && m.options.clues === 1);
  A.send({ type: 'start' });
  const by = { [jA.you]: A, [jB.you]: B, [jC.you]: C3 }, ids = Object.keys(by), v = {};
  for (const id of ids) v[id] = await st(by[id]);
  const imp = ids.find(id => v[id].role === 'impostor'), crew = ids.filter(id => id !== imp), star = v[crew[0]].star;
  ok(imp && crew.every(id => v[id].role === 'crew' && v[id].star === star), 'one impostor, everyone else shares the footballer');
  ok(!('star' in v[imp]) && v[imp].tip === MYSTERY.findPlayer(star).pos, 'impostor is only told the position');
  ok(crew.every(id => v[id].impostorId === null) && v[crew[0]].turnId !== imp, 'crew is not told who it is, and the impostor is not first');
  let s = v[crew[0]], from;
  by[s.turnId].send({ type: 'impClue', text: MYSTERY.findPlayer(star).name.en });
  ok(!!(await by[s.turnId].wait(m => m.code === 'CLUE_NAME')), 'naming the footballer is refused, privately');
  for (let i = 0; i < 3; i++){
    from = A.mark();
    by[s.turnId].send({ type: 'impClue', text: 'hint ' + i });
    s = await st(A, m => m.clues.length === i + 1, from);
  }
  ok(s.phase === 'vote', 'after the clues comes the vote');
  from = by[imp].mark();
  by[crew[0]].send({ type: 'impVote', target: imp });
  s = await st(by[imp], m => m.voted.length === 1, from);
  ok(s.votes === null && s.impostorId === null, 'votes stay secret until everyone has voted');
  by[crew[1]].send({ type: 'impVote', target: imp });
  by[imp].send({ type: 'impVote', target: crew[0] });
  s = await st(by[imp], m => m.phase === 'guess', from);
  ok(s.impostorId === imp && !('star' in s), 'caught impostor still is not told the footballer');
  // the impostor drops and returns in time to guess
  by[imp].close();
  await st(by[crew[0]], m => m.phase === 'guess' && m.players.some(p => !p.connected));
  const back = await resume(code, { [jA.you]: jA, [jB.you]: jB, [jC.you]: jC }[imp].token);
  s = await st(back);
  ok(s.role === 'impostor' && s.phase === 'guess' && !('star' in s), 'impostor who reconnects keeps the role, without a leak');
  back.send({ type: 'impGuess', pid: star });
  s = await st(back, m => m.phase === 'over');
  ok(s.winner === 'impostor' && s.star === star && s.players.find(p => p.id === imp).wins === 2, 'right guess wins two trophies');
  [A, B, C3, back].forEach(c => c.close());
}
async function testCareer(){
  console.log('\nCareer Path');
  const { A, B, jA, jB, code } = await openRoom('career', { rounds: 5 });
  const st = (c, pred, from) => c.wait(m => m.type === 'careerState' && (!pred || pred(m)), 4000, from);
  const solve = s => Object.keys(CAREERS).find(id => CAREERS[id].length === s.count && s.clubs.every((c, i) => c.en === CAREERS[id][i].en && c.loan === CAREERS[id][i].loan));
  A.send({ type: 'start' });
  let s = await st(A);
  ok(s.phase === 'play' && s.clubs.length === 1 && s.star === null && s.total === 5, 'starts with one club and no name');
  const wrongPid = 'puyol';                          // one-club man, never the answer
  let from = B.mark();
  B.send({ type: 'careerGuess', pid: wrongPid });
  s = await st(B, m => m.event && m.event.kind === 'wrong', from);
  ok(s.locked.includes(jB.you) && s.star === null, 'wrong guess locks the player and gives nothing away');
  s = await st(B, m => m.event && m.event.kind === 'club', from);
  ok(s.clubs.length === 2 && !s.locked.length, 'the next club comes by itself');
  while (s.clubs.length < s.count){ from = A.mark(); s = await st(A, m => m.clubs.length > s.clubs.length && m.phase === 'play', from); }
  const star = solve(s);
  from = A.mark();
  A.send({ type: 'careerGuess', pid: star }); 
  s = await st(A, m => m.phase === 'reveal', from);
  ok(s.star === star && s.scorerId === jA.you && s.players.find(p => p.id === jA.you).score === 1, 'first right answer scores');
  B.close();
  await st(A, m => m.players.some(p => !p.connected), from);
  const B2 = await resume(code, jB.token);
  s = await st(B2);
  ok(s.players.find(p => p.id === jB.you).connected && s.players.find(p => p.id === jA.you).score === 1, 'coming back shows the match as it stands');
  from = A.mark();
  B2.send({ type: 'leave' });
  s = await st(A, m => m.phase === 'over', from);
  ok(s.winners.join() === jA.you && s.players.find(p => p.id === jA.you).wins === 1, 'last one left takes the trophy');
  from = A.mark(); A.send({ type: 'rematch' });
  ok(!!(await A.wait(m => m.type === 'lobby', 3000, from)), 'back to the room afterwards');
  A.close(); B2.close();
}
async function testRemoving(){
  console.log('\nRemoving players');
  const { A, B, jA, jB, code } = await openRoom('cards');
  const st = (c, pred, from) => c.wait(m => m.type === 'cardsState' && (!pred || pred(m)), 9000, from);
  const C3 = new Client('C'); await C3.opened;
  C3.send({ type: 'join', code, name: 'Cy' });
  const jC = await C3.wait(m => m.type === 'joined');
  B.send({ type: 'kick', id: jC.you });
  A.send({ type: 'kick', id: jA.you });
  A.send({ type: 'kick', id: 'nobody' });
  await sleep(150);
  ok(!C3.msgs.some(m => m.type === 'error') && !A.msgs.some(m => m.type === 'error'), 'only the host can remove, and not themselves');
  let from = A.mark();
  A.send({ type: 'kick', id: jC.you });
  const lb = await A.wait(m => m.type === 'lobby', 3000, from);
  await C3.wait(m => m.type === 'error' && m.code === 'REMOVED');
  ok(lb.players.length === 2 && !!(await B.wait(m => m.type === 'removed' && m.name === 'Cy' && m.why === 'host')), 'the host removes a player and the others are told');
  C3.send({ type: 'join', code, name: 'Cy' });
  await C3.wait(m => m.type === 'joined' && m.you !== jC.you);
  ok(true, 'a removed player can come back with the code');
  // Ben's phone sleeps: the connection stays open but he never plays
  A.send({ type: 'start' });
  const play = c => { let n = 0; return setInterval(() => { const v = c.msgs.filter(m => m.type === 'cardsState').pop(); if (v && v.phase === 'turn' && v.turnId === v.you2 && n++ < 60) c.send({ type: v.drew ? 'cardPass' : 'cardDraw' }); }, 60); };
  const youOf = { A: jA.you, C: C3.msgs.filter(m => m.type === 'joined').pop().you };
  const tag = (c, id) => { const t = setInterval(() => c.msgs.forEach(m => { if (m.type === 'cardsState') m.you2 = id; }), 20); return t; };
  const timers = [tag(A, youOf.A), tag(C3, youOf.C), play(A), play(C3)];
  await B.wait(m => m.type === 'error' && m.code === 'REMOVED_IDLE', 14000);
  let s = await st(A, m => m.players.find(p => p.id === jB.you).out);
  timers.forEach(clearInterval);
  ok(s.phase === 'turn' && s.turnId !== jB.you && !s.players.find(p => p.id === jA.you).out, 'three missed turns in a row: removed, and the match goes on');
  from = A.mark();
  A.send({ type: 'kick', id: youOf.C });
  s = await st(A, m => m.phase === 'over', from);
  ok(s.winnerId === jA.you && s.reason === 'left', 'the host can remove during a match; the last one left wins');
  from = A.mark(); A.send({ type: 'rematch' });
  ok((await A.wait(m => m.type === 'lobby', 3000, from)).players.length === 1, 'removed players are not in the next match');
  A.close(); B.close(); C3.close();
  // a phone that dies during its own turn
  const R = await openRoom('cards');
  R.A.send({ type: 'start' });
  const t = await st(R.A), dead = t.turnId === R.jA.you ? R.A : R.B, alive = dead === R.A ? R.B : R.A;
  from = alive.mark(); dead.close();
  s = await st(alive, m => m.players.some(p => !p.connected), from);
  ok(s.endsAt - s.now <= 800, 'nobody waits the full time for a dropped player');
  s = await st(alive, m => m.phase === 'over', from);
  ok(s.reason === 'left', 'and the seat is freed when they do not return');
  alive.close();
}
async function testAnyone(){
  console.log('\nPicking and guessing anyone');
  const anyone = name => MYSTERY.everyone().find(e => e.en === name).id;
  MYSTERY.addPlayers(require(path.join(ROOT, 'public/js/footballers.js')));
  const { A, B, jA, jB } = await openRoom('mystery');
  const crouch = anyone('Peter Crouch'), cech = anyone('Petr Čech');
  A.send({ type: 'start' });
  await A.wait(m => m.type === 'mysteryState');
  A.send({ type: 'mysteryPick', pid: 'made-up' });
  A.send({ type: 'mysteryPick', pid: crouch }); B.send({ type: 'mysteryPick', pid: cech });
  const s = await A.wait(m => m.type === 'mysteryState' && m.phase === 'turn');
  const mine = s.turnId === jA.you, asker = mine ? A : B;
  asker.send({ type: 'mysteryAsk', qid: 'gk' });
  const q = await asker.wait(m => m.type === 'mysteryState' && m.phase === 'answer');
  ok(q.order[0].yes === mine, 'questions are answered about footballers from the long list');
  asker.send({ type: 'mysteryGuess', pid: mine ? cech : crouch });
  const o = await asker.wait(m => m.type === 'mysteryOver');
  ok(o.reason === 'correct' && o.winnerId === (mine ? jA : jB).you, 'and they can be guessed');
  A.close(); B.close();
}
async function testNight(){
  console.log('\nTonight’s scoreboard follows each phone');
  const phone = 'a1b2c3d4e5f6a7b8c9d0', other = 'ffeeddccbbaa99887766';
  const meet = async (device, wins, dev2) => {
    const A = new Client('A'), B = new Client('B'); await Promise.all([A.opened, B.opened]);
    A.send({ type: 'create', game: 'cards', name: 'Ann', device, wins });
    const { code } = await A.wait(m => m.type === 'lobby');
    B.send({ type: 'join', code, name: 'Ben', device: dev2 });
    const lb = await A.wait(m => m.type === 'lobby' && m.players.length === 2);
    return { A, B, code, lb, wins: name => lb.players.find(p => p.name === name).wins };
  };
  let r = await meet(phone, 0, other);
  ok(r.wins('Ann') === 0 && !JSON.stringify(r.lb).includes(phone), 'starts at zero, and the phone id is not shown to others');
  r.A.send({ type: 'start' }); await r.A.wait(m => m.type === 'cardsState');
  r.B.send({ type: 'leave' });
  await r.A.wait(m => m.type === 'cardsState' && m.phase === 'over');
  r.A.close(); r.B.close();
  r = await meet(phone, 0, other);
  ok(r.wins('Ann') === 1 && r.wins('Ben') === 0, 'a new room keeps the trophies');
  const T = new Client('T'); await T.opened;
  T.send({ type: 'join', code: r.code, name: 'Tab', device: phone, wins: 5 });
  const three = await r.A.wait(m => m.type === 'lobby' && m.players.length === 3);
  ok(three.players.find(p => p.name === 'Tab').wins === 0, 'a second player on the same phone starts at zero');
  T.send({ type: 'leave' });
  // a phone that restarted: no seat token left, only its id
  await r.A.wait(m => m.type === 'lobby' && m.players.length === 2, 3000, r.A.msgs.indexOf(three));
  r.A.send({ type: 'start' }); await r.B.wait(m => m.type === 'cardsState');
  const from = r.A.mark(); r.B.ws.terminate();
  await r.A.wait(m => m.type === 'cardsState' && m.players.some(p => !p.connected), 3000, from);
  const N = new Client('N'); await N.opened;
  N.send({ type: 'join', code: r.code, name: 'Ben', device: other });
  ok((await N.wait(m => m.type === 'joined')).resumed === true, 'a restarted phone gets its seat back with the code');
  r.A.close(); N.close(); T.close();
  r = await meet('0123456789abcdef0123', 4, 'x');
  ok(r.wins('Ann') === 4, 'the phone’s own copy is used when the server does not know it');
  r.A.close(); r.B.close();
}
async function testDaily(){
  console.log('\nDaily games and no repeats');
  const r = await httpGet('/daily.json'), d = JSON.parse(r.body);
  ok(r.status === 200 && d.day >= 1 && d.endsIn > 0 && d.endsIn <= 86400000, 'today’s games are served');
  ok(MYSTERY.findPlayer(d.star) && CAREERS[d.career] && d.star !== d.career && d.clubs.length === CAREERS[d.career].length, 'two different footballers, with the clubs');
  const ids = QUESTIONS.map(q => q.id), S = new Client('S'); await S.opened;
  S.send({ type: 'create', game: 'quiz', name: 'Sam', seen: { quiz: ids.slice(1) }, options: { rounds: 5 } });
  const { code } = await S.wait(m => m.type === 'lobby');
  const T = new Client('T'); await T.opened;
  T.send({ type: 'join', code, name: 'Tia', seen: { quiz: ['nonsense'] } });
  await T.wait(m => m.type === 'lobby');
  S.send({ type: 'start' });
  const q = await S.wait(m => m.type === 'quizState' && m.round);
  ok(!('qid' in q), 'the question id is not sent before the answer');
  ok(q.round.q.qEn === QUESTIONS[0].q, 'a question a phone in the room has seen waits for the unseen one');
  S.send({ type: 'leave' }); T.send({ type: 'leave' }); S.close(); T.close();
}
async function testPublicUrl(){
  console.log('\nHosted on the internet');
  const h = await httpGet('/healthz');
  ok(h.status === 200 && h.body === 'ok', 'health check answers');
  const P = new Client('P', { Host: 'rakcha.example.com', 'X-Forwarded-Proto': 'https' }); await P.opened;
  P.send({ type: 'create', game: 'quiz', name: 'Pat' });
  const lb = await P.wait(m => m.type === 'lobby');
  ok(lb.joinUrl === `https://rakcha.example.com/?code=${lb.code}`, 'invite link uses the public address', lb.joinUrl);
  P.send({ type: 'leave' }); P.close();
}

/* ============================================================ */
(async () => {
  let child = null;
  try {
    child = await startServer();
    console.log('Server started on port ' + PORT);
    await testStatic();
    await testMystery();
    await testQuiz();
    await Promise.all([testTimeoutAndDisconnect(), testRejoin(), testGroupRoom(), testCards(), testImpostor(), testCareer(), testRemoving(), testNight(), testAnyone(), testBots(), testMercato(), testMercatoAlone(), testLevels(), testDaily(), testPublicUrl()]);   // separate rooms
    console.log(`\nAll ${passed} online checks passed.`);
  } catch (e) {
    console.error('\n' + (e && e.stack || e));
    process.exitCode = 1;
  } finally {
    if (child){ try { child.kill(); } catch (e) {} }
    setTimeout(() => process.exit(process.exitCode || 0), 300);
  }
})();
