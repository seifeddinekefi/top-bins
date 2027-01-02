/* EL MAESTRO, the screen: one match of thirteen challenges on one phone. It works without the server, which only
   learns from the answers how hard the challenges are.
   The rules are in maestro-engine.js, the live challenges in maestro-play.js, their picture in maestro-pitch.js, half-time in
   maestro-logic.js, the words in maestro-text.js, the famous moments in maestro-coach.js. */
(function(){
'use strict';
const { L, getLang, isRTL } = window.TB_I18N;
const TB = window.TB, M = window.TB_MYSTERY, E = window.TB_MAESTRO, IQ = window.TB_MAESTRO_IQ, W = window.TB_MAESTRO_ROAD, P = window.TB_MAESTRO_PLAY, G = window.TB_MAESTRO_LOGIC, V = window.TB_MAESTRO_PITCH, SCENES = window.TB_MAESTRO_SCENES, X = window.TB_MAESTRO_TEXT, D = window.TB_MAESTRO_DATA, MOMENTS = window.TB_MAESTRO_COACH;
const { $, esc, toast, loadJSON, saveJSON, pick, Sound, Confetti } = TB;

const STORE = 'rakcha_maestro_v2';                             // { mates, best, played, won, known: { kind: 1 }, past: [the answers of each match] }
const SHIRTS = [9, 10, 11, 7], PLANNED = [6, 8, 10, 7, 11, 4, 5];            // shirt numbers: runners, and the build-up
const rnd = Math.random;
const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const root = $('em-root');

/* ---------------- Words ---------------- */
const w = pair => (pair ? pair[getLang() === 'ar' ? 1 : 0] : '');
const alone = v => (isRTL() && /[A-Za-z]/.test(v) ? `\u2068${v}\u2069` : v);
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? alone(String(vars[k])) : ''));
const T = (key, vars) => fill(w(X.UI[key]), vars);
const line = (bank, vars) => fill(pick(getLang() === 'ar' ? bank.ar : bank.en), vars);
const nameOf = id => M.playerName(M.findPlayer(id), getLang());
const clubOf = key => w(D.clubs[key]);
const mateName = id => w(X.MATES[id]);

/* ---------------- What the phone remembers ---------------- */
let saved = Object.assign({ mates: null, best: 0, played: 0, won: 0, known: {}, past: [], road: { round: 0, matches: 0, lost: 0 }, cups: 0, fastest: 0, beat: 0, lostTo: 0 }, loadJSON(STORE, null));
if (!Array.isArray(saved.mates) || saved.mates.length !== 3) saved.mates = E.newMates(rnd);
/* Until 1 January 2027 the killer pass was close to impossible, so those answers don't count for the IQ. */
if (!saved.fair){ saved.past = saved.past.map(l => l.filter(a => a[0] !== 'killer')).filter(l => l.length); saved.fair = 1; }
const save = () => saveJSON(STORE, saved);
/* How hard the challenges turned out to be for all players: { shift, copy }, from lib/maestro-learn.js. This phone keeps a signed
   copy and hands it back on each visit, because the server forgets it when it restarts. */
const TUNED = 'rakcha_maestro_hard_v1';
let tuned = loadJSON(TUNED, null);
if (tuned) IQ.tune(tuned.shift);
function learn(match, past){
  if (window.TB_MAESTRO_PREVIEW) return;
  const quiet = navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === '1';       // tests, and people who ask not to be counted
  fetch('/maestro.json', { method: 'POST', body: JSON.stringify(Object.assign({ copy: tuned ? tuned.copy : undefined }, match && !quiet ? { match, past } : null)) })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(t => { tuned = { shift: t.shift, copy: t.copy }; saveJSON(TUNED, tuned); if (!m || m.result) IQ.tune(t.shift); })          // never in the middle of a match
    .catch(() => { /* no signal: the match counts on this phone only */ });
}

/* step: intro, kick, brief (how a challenge works), play, shown (the answer), half, second, last, pens, over */
let step = 'intro', m = null, c = null, said = null, sayLine = '', mood = 'idle', speech = null;
let given, ok = false, outcome = null, left = 0, total = 0, newBest = false, turn = 0, asking = false, played = 0, clues = 1, shoutAt = 0;      // clues: shown so far; shoutAt: when a teammate shouts, in seconds

/* ---------------- A clock that stops while the page is hidden ---------------- */
function run(seconds, frame, done){
  const mine = turn;
  let t = 0, before = performance.now();
  const tick = now => {
    if (mine !== turn) return;
    t += Math.min(0.1, Math.max(0, now - before) / 1000); before = now;
    frame(Math.min(t, seconds));
    if (mine !== turn) return;
    if (t >= seconds){ if (done) done(); } else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const later = (seconds, f) => run(seconds, () => {}, f);

/* ---------------- Making the next challenge ---------------- */
/* Every question this phone has had, oldest first, for each kind. Its own store: the site's shared list keeps only 400 and
   travels to every room. Referee cases and coach moments from before this store was made still count. */
const STORE_ASKED = 'rakcha_maestro_asked_v1';
function asked(kind, items, d){
  const all = TB.loadJSON(STORE_ASKED, null) || {}, before = TB.seen.all();
  if (!all[kind]) all[kind] = (before['em' + kind] || []).filter(id => items.some(x => x.id === id));
  const q = G.fresh(rnd, items, all[kind], d);
  all[kind] = all[kind].filter(id => id !== q.id).concat(q.id);
  TB.saveJSON(STORE_ASKED, all);
  return q;
}
const lists = {};
const list = (kind, make) => lists[kind] || (lists[kind] = make());
function make(kind, d){
  const people = d < 2 ? D.famous : Object.keys(D.people), seen = new Set(TB.seen.all().emstar || []);
  if (kind === 'killer' || kind === 'plan') return P.scene(kind, d, pick(SCENES[kind][d]), rnd() < 0.5);
  if (kind === 'track') return P.makeTrack(rnd, d);
  if (kind === 'var') return P.makeVar(rnd, d);
  if (kind === 'blind') return P.makeBlind(rnd, d);
  if (kind === 'shirts') return G.makeShirts(rnd, d);
  if (kind === 'order') return G.makeOrder(rnd, d);
  if (kind === 'table') return G.makeTable(rnd, d);
  if (kind === 'liars') return G.makeLiars(rnd, d);
  if (kind === 'eleven') return G.makeEleven(rnd, asked(kind, G.ELEVENS, d));
  if (kind === 'goal') return G.makeGoal(rnd, asked(kind, G.GOALS, d));
  if (kind === 'law') return G.makeLaw(rnd, asked(kind, G.LAWS, d));
  if (kind === 'next') return G.makeNext(rnd, asked(kind, list(kind, () => G.moves(D.people, D.famous)), d), D.people);
  if (kind === 'both') return G.makeBoth(rnd, asked(kind, list(kind, () => G.pairs(D.people, D.famous)), d), D.people);
  if (kind === 'coach'){ const q = asked(kind, MOMENTS, d); return E.makeCoach(rnd, q.d, q); }
  if (kind === 'name'){
    const q = asked(kind, list(kind, () => { const known = new Set(D.famous); return Object.keys(D.people).map(id => ({ id, d: known.has(id) ? 1 : 2 })); }), d);
    return E.makeName(rnd, q.d === 2 ? 2 : Math.min(d, 1), D.people, q.d === 2 ? Object.keys(D.people) : D.famous, id => M.findPlayer(id), q.id);
  }
  const x = E.makeOdd(rnd, d, D.people, people, seen);
  x.options.forEach(id => TB.seen.add('emstar', id));
  return x;
}
function nextChallenge(kind){
  c = make(kind || m.plan[m.at], E.difficulty(m, kind));
  said = c.options && E.shout(rnd, m, c, saved.mates);
  if (m.at < W.DUEL) m.plays[m.at] = {};
  given = undefined; outcome = null; asking = false; speech = null; clues = 1; live = null;
  if (!onPitch() || saved.known[c.kind]) start(); else go('brief');      // the questions explain themselves
}
/* After every answer: what comes next in the match. */
function forward(){
  if (m.over) return finish();
  if (m.pens) return go('pens');
  if (m.at === E.HALF) return go('half');
  if (m.at === E.SECOND) return go('second');
  if (m.at === E.LAST) return go('last');
  nextChallenge();
}

/* ---------------- Playing a challenge ---------------- */
function go(to){
  turn++; step = to; speech = null;
  const bank = { kick: X.COACH.hello, last: X.COACH.last, pens: X.COACH.last }[to] || (to === 'half' ? X.COACH[m.us > m.them ? 'halfUp' : m.us < m.them ? 'halfDown' : 'halfLevel'] : null);
  mood = to === 'half' && m.us < m.them ? 'bad' : 'idle';
  if (bank) sayLine = line(bank);
  render();
}
function start(){
  turn++; step = 'play'; asking = false;
  saved.known[c.kind] = 1; save();
  total = c.kind === 'killer' ? P.clock(c).total : E.seconds(m, c); left = total;
  sayLine = line(onPitch() ? X.COACH.watch : E.SKILL[c.kind] === 'logic' ? X.COACH.think : X.COACH.ask);
  mood = 'idle';
  render(); settleIn();
  ({ killer: playKiller, track: playTrack, var: playVar, plan: playPlan, blind: playBlind }[c.kind] || ask)();
}
/* The clock starts here. */
function ask(frame){
  asking = true;
  paintAsk();
  let lastTick = Math.ceil(left);
  shoutAt = !said ? 0 : c.kind === 'name' ? 5 : 0.9;
  run(total, t => {
    left = total - t;
    if (frame) frame(t);
    const bar = $('em-time');
    if (bar){ bar.style.transform = `scaleX(${left / total})`; bar.parentNode.classList.toggle('low', left < 3); }
    if (left < 3 && Math.ceil(left) !== lastTick){ lastTick = Math.ceil(left); if (lastTick) Sound.tick(); }
    if (shoutAt && t >= shoutAt){ shoutAt = 0; speech = shoutText(); paintCoach(); Sound.pop(); }
    if (c.kind === 'name'){
      const n = Math.min(c.clues, 1 + Math.floor(t / E.RULES.CLUE));
      if (n > clues){ clues = n; const el = $('em-clues'); if (el) el.innerHTML = cluesHTML(n); Sound.key(); }
    }
  }, () => settle(null));
}
function shoutText(){
  const s = said.says, call = c.kind === 'coach' || c.kind === 'law', bank = c.kind === 'var' ? X.SHOUTS[s < 0 ? 'on' : 'off'] : X.SHOUTS[call ? 'call' : 'say'];
  return { who: said.who, text: fill(w(pick(bank)), { x: c.kind === 'var' ? SHIRTS[s] : optionText(s) }) };
}
function settle(answer){
  if (step !== 'play' || !asking) return;
  turn++; asking = false; shoutAt = 0;
  given = answer;
  ok = answer !== null && isRight(answer);
  const heard = said && speech ? Object.assign(said, { followed: answer === said.says }) : null, was = E.part(m);
  const place = m.at;
  played = E.minute(m);
  outcome = E.answer(m, c, ok, heard, saved.mates, nearly(answer), c.kind === 'name' ? c.clues - clues : 0);
  outcome.part = was;
  duel(place);
  save();
  mood = ok ? 'good' : 'bad';
  const fooled = heard && heard.followed && !ok;
  speech = null;
  sayLine = fooled ? line(X.COACH.trusted, { who: mateName(said.who) }) : line(answer === null ? X.COACH.late : ok ? X.COACH.good : X.COACH.bad);
  step = 'shown';
  if (answer === null) Sound.timeUp(); else if (ok) Sound.lock(); else Sound.ooh();
  if (!ok && !calm()){ const el = $('em-board'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  if (!ok && navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* not allowed */ }
  const board = { killer: showKiller, track: showTrack, var: showVar, plan: showPlan, blind: showBlind }[c.kind];
  render(!!board);
  const end = () => { paintFoot(); if (outcome.goal) goal(); };
  if (board) board(end); else later(0.5, end);
}
/* Nero answers the same challenge, as well as somebody of his level does. */
function duel(i){
  outcome.foe = null;
  m.run = ok ? m.run + 1 : 0;
  if (i >= W.DUEL) return;
  outcome.foe = rnd() < IQ.chance([c.kind, c.d, 0, (c.options || []).length, 0], m.foeLevel);
  m.plays[i] = { ok, foe: outcome.foe };
}
const tally = who => m.plays.filter(p => p[who]).length;
const foeName = () => w(X.RIVAL);
/* The goal covers the board for a moment. */
function goal(){
  const us = outcome.goal === 'us', el = document.createElement('div');
  paintScore();
  el.className = 'em-goal ' + (us ? 'us' : 'them');
  el.innerHTML = `<span class="em-net" aria-hidden="true"></span><span class="em-goal-ball" aria-hidden="true">${BALL}</span><b>${esc(T('goal'))}</b><small>${esc(T('goalUs', { team: teamName(us ? 0 : 1) }))}</small>${us ? '' : `<em>${esc(w(X.RIVAL))}: “${esc(line(X.NERO.scored))}”</em>`}`;
  const board = $('em-board');
  if (!board) return;
  board.appendChild(el);
  Sound.goal(us); if (!us) Sound.hit(0, true);
  if (us) Confetti.burst({ count: 70, x: 0.5, y: 0.4, power: 11, life: 1.8 });
  sayLine = line(us ? X.COACH.goal : X.COACH.conceded); mood = us ? 'good' : 'bad';
  paintCoach();
  later(us ? 2.1 : 2.8, () => el.remove());
}
function finish(){
  const r = E.result(m, saved.past), before = saved.past.slice(1 - IQ.KEEP);
  saved.past = saved.past.concat([m.answers]).slice(-IQ.KEEP);
  newBest = saved.played > 0 && r.iq > saved.best;
  saved.played++; if (r.won) saved.won++; saved.best = Math.max(saved.best, r.iq); save();
  m.result = r;
  learn(m.answers, before);
  const you = tally('ok'), foe = tally('foe');
  m.ended = you > foe ? 'win' : you < foe ? 'loss' : 'level';
  if (m.ended === 'win') saved.beat++; else if (m.ended === 'loss') saved.lostTo++;
  const next = W.walk(saved.road, r.won);
  saved.road = next.road; m.champion = next.champion;
  if (m.champion){ saved.cups++; saved.fastest = saved.fastest ? Math.min(saved.fastest, m.champion) : m.champion; }
  save();
  try { window.scrollTo(0, 0); } catch (e) { /* not allowed */ }
  Sound.whistle('long');
  if (TB.count) TB.count.finish();
  go('over');
  mood = r.won ? 'good' : 'bad'; sayLine = line(r.won ? X.COACH.won : X.COACH.lost); m.nero = line(r.won ? X.NERO.lost : X.NERO.won);
  render();
  const el = $('em-iq');
  run(calm() ? 0.1 : 1.5, t => { const k = Math.min(1, t / (calm() ? 0.1 : 1.5)); el.textContent = Math.round(r.iq * (1 - Math.pow(1 - k, 3))); }, () => {
    el.textContent = r.iq;
    document.querySelector('.em-over').classList.add('done');
    if (m.champion) [0.6, 1.3, 2].forEach(t => setTimeout(() => { if (step === 'over') Confetti.burst({ count: 110, x: 0.2 + Math.random() * 0.6, y: 0.25, power: 14, life: 2.6 }); }, t * 1000));
    if (r.won){ Sound.win(); Confetti.burst({ count: 130, x: 0.5, y: 0.3, power: 13, life: 2.5 }); } else Sound.lock();
  });
}

/* ---------------- The pitch ---------------- */
const BALL = '<svg viewBox="-10 -10 20 20"><circle r="9" fill="#fff" stroke="#10231f" stroke-width="1.4"/><path d="M0-4.200 4-1.300 2.500 3.400H-2.500L-4-1.300Z" fill="#10231f"/><path d="M0-4.200V-8.600M4-1.300 8-2.600M2.500 3.400 5 7M-2.500 3.400-5 7M-4-1.300-8-2.600" stroke="#10231f" stroke-width="1.300"/></svg>';
const cv = document.createElement('canvas'), pitch = V.create(cv);          // one canvas for every match
cv.className = 'em-pitch'; cv.id = 'em-pitch'; cv.setAttribute('role', 'img');
let live = null;                                               // what the challenge on the pitch remembers: taps, and how to draw itself
const LIME = '#c6ff3a', RED = '#ff5f5f', BLUE = '#59c8ff', INK = '#231a00';
const mid = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
const ease = k => 1 - Math.pow(1 - k, 2.2), part01 = k => Math.max(0, Math.min(1, k));
/* metres run until t, for the legs */
function ran(path, t){
  let d = 0;
  for (let i = 1; i < path.p.length; i++){ const a = path.p[i - 1], b = path.p[i], k = part01((t - a[0]) / (b[0] - a[0])); d += Math.hypot(b[1] - a[1], b[2] - a[2]) * k; if (k < 1) break; }
  return d;
}
function man(path, t, kit, id, more){
  const p = P.at(path, t), v = P.speed(path, t), s = Math.hypot(v.x, v.y);
  return Object.assign({ x: p.x, y: p.y, kit, id, face: s > 0.6 ? [v.x / s, v.y / s] : [0, kit === 'us' ? -1 : 1], run: Math.min(1, s / 5.5), step: ran(path, t) + id }, more);
}
const still = (p, kit, id, more) => Object.assign({ x: p.x, y: p.y, kit, id, face: [0, kit === 'us' ? -1 : 1], run: 0, step: 0 }, more);
const feet = p => ({ x: p.x + 0.5, y: p.y - 1 });
const isRight = a => (c.kind === 'killer' ? a.ok : c.kind === 'track' ? c.mine.every(i => a.includes(i)) : c.kind === 'plan' ? a[a.length - 1] === c.goal && !live.cut : c.kind === 'blind' ? P.gap(a, P.at(c.mates[c.ask], c.T)) <= c.near : a === c.right);
/* what an answer is worth for the IQ when it is not all right: most of the men, or nearly the right place */
function nearly(a){
  if (a === null) return 0;
  if (c.kind === 'track') return c.mine.filter(i => a.includes(i)).length === c.mine.length - 1 ? 0.4 : 0;
  if (c.kind === 'blind') return P.gap(a, P.at(c.mates[c.ask], c.T)) <= c.near * 1.6 ? 0.4 : 0;
  return 0;
}
const show = s => pitch.draw(s);
/* plays parts one after the other: [seconds, k => ...] */
function film(list, done){ const next = i => (i === list.length ? done() : run(list[i][0], t => list[i][1](part01(t / list[i][0]), t), () => next(i + 1))); next(0); }

/* The killer pass */
function killerAt(t, more){
  const me = man(c.me, t, 'us', 1, { no: 8 });
  show(Object.assign({ cam: V.CAMS.behind, still: 'behind', ball: feet(me),
    men: [me].concat(c.mates.map((p, i) => man(p, t, 'us', i + 2, { no: SHIRTS[i] })), c.foes.map((p, i) => man(p, t, i === c.foes.length - 1 ? 'keeper' : 'them', i + 6))) }, more));
}
/* Time slows down while a teammate starts his run. Easy and normal also show who goes, and where offside begins. */
function playKiller(){
  const clock = P.clock(c), starts = P.goes(c), slow = P.KILLER.slow[c.d]; let was = false;
  const help = t => a => {
    if (c.d > 1) return;
    const y = P.lineOf(c.foes.map(f => P.at(f, t)));
    a.way({ x: 0, y }, { x: 68, y }, 'rgba(89,200,255,.6)', 2, [6, 6]);
    c.mates.forEach(q => { const go = q.run ? q.p[1][0] : 99; if (t >= go && t < go + P.SLOWED) a.ring(P.at(q, t), 1.5, LIME, 2.5, 'rgba(198,255,58,.25)'); });
  };
  Sound.whistle(); killerAt(0, { under: help(0) });
  ask(real => {
    const t = clock.play(real), now = starts.some(g => t >= g && t < g + P.SLOWED);
    if (now !== was){ was = now; const b = $('em-board'); if (b) b.classList.toggle('slow', now); if (now) Sound.pop(); }
    live = { t, slow: now ? slow : 1 }; killerAt(t, { under: help(t) });
  });
}
/* The pass r on its way, t seconds after the kick. */
function passAt(r, t, more){
  const k = part01(t / r.end), T = r.t0 + t, b = r.ball.where(Math.min(t, r.end)), winner = m => r.who && m.i === r.i && m.kind === r.who;
  const go = (m, id) => {
    const extra = m.kind === 'mate' ? { no: SHIRTS[m.i] } : null, kit = m.kind === 'mate' ? 'us' : m.kind === 'keeper' ? 'keeper' : 'them';
    if (!winner(m)) return man(m.path, T, kit, id, extra);
    const p = mid(m.start, r.spot, k), d = P.gap(m.start, r.spot), run1 = d > 0.5 ? 1 : 0;
    return Object.assign({ x: p.x, y: p.y, kit, id, face: d > 0.5 ? [(r.spot.x - m.start.x) / d, (r.spot.y - m.start.y) / d] : [0, kit === 'us' ? -1 : 1], run: run1, step: ran(m.path, r.t0) + id + d * k }, extra);
  };
  const men = [man(c.me, T, 'us', 1, { no: 8 })].concat(r.men.map(m => go(m, m.kind === 'mate' ? m.i + 2 : m.i + 6)));
  show(Object.assign({ cam: V.CAMS.behind, still: 'behind', men, ball: { x: b.x, y: b.y, spin: T * 9 }, under: a => {
    a.way(r.from, { x: b.x, y: b.y }, 'rgba(255,255,255,.55)', 3, [2, 7]);
    if (r.why === 'offside'){ a.way({ x: 0, y: r.line }, { x: 68, y: r.line }, BLUE, 2.5); a.ring(r.men.find(winner).start, 1.3, RED, 2.5); }
  } }, more));
  return men;
}
/* One on one with the goalkeeper: a goal when the score says so, otherwise he saves it. */
function shotAt(r, k){
  const keeper = r.men[r.men.length - 1], start = P.at(keeper.path, r.t0 + r.end), side = r.spot.x < 34 ? 1 : -1, scored = outcome.goal === 'us';
  const aim = { x: 34 + side * 4.6, y: -0.4 }, hands = { x: 34 + side * (scored ? 1.4 : 3.4), y: 2.2 }, e = ease(k), b = scored ? mid(r.spot, aim, e) : k < 0.6 ? mid(r.spot, hands, ease(k / 0.6)) : mid(hands, { x: 34 + side * 13, y: 5 }, (k - 0.6) / 0.4);
  const men = r.men.map(m => { const end = m === keeper ? mid(start, hands, e) : m.kind === r.who && m.i === r.i ? r.spot : P.at(m.path, r.t0 + r.end); return still(end, m.kind === 'mate' ? 'us' : m === keeper ? 'keeper' : 'them', m.kind === 'mate' ? m.i + 2 : m.i + 6, m.kind === 'mate' ? { no: SHIRTS[m.i] } : null); });
  show({ cam: V.CAMS.behind, still: 'behind', men: [man(c.me, c.T, 'us', 1, { no: 8 })].concat(men), ball: { x: b.x, y: b.y, z: Math.sin(Math.PI * Math.min(1, k)) * 1.6, spin: k * 20 } });
}
function showKiller(end){
  const r = given, best = P.pass(c, c.best.t, c.best), all = [];
  $('em-board').classList.remove('slow');
  if (r){ const held = r.t0 - live.t; if (held > 0.02) all.push([held, (k, t) => killerAt(live.t + t)]); all.push([0.07, () => Sound.hit(0)], [0.07, () => passAt(r, 0)], [r.end + 0.1, (k, t) => passAt(r, t)]); }
  if (ok) all.push([0.55, k => shotAt(r, k)], [0.3, () => shotAt(r, 1)]);
  else {
    /* then the pass that was there */
    const from = Math.max(0, c.best.t - 0.9), label = a => { a.ring(c.best, 2.2, LIME, 2.5, 'rgba(198,255,58,.22)'); };
    all.push([r ? 0.7 : 0.2, () => (r ? passAt(r, r.end) : killerAt(c.T))], [0.01, () => { sayLine = T('replay'); mood = 'idle'; paintCoach(); $('em-board').classList.add('replay'); }],
      [c.best.t - from, (k, t) => killerAt(from + t, { under: label })], [0.5, () => killerAt(c.best.t, { under: a => { label(a); a.way(best.from, c.best, LIME, 3.5, [], true); } })],
      [best.end * 1.25, (k, t) => passAt(best, t / 1.25, { under: label })], [0.25, () => {}]);
  }
  film(all, () => { const b = $('em-board'); if (b) b.classList.remove('replay'); end(); });
}

/* Man marking */
function trackAt(t, rings, over){
  show({ cam: V.CAMS.puzzle, still: 'puzzle', men: c.men.map((p, i) => man(p, t, 'them', i)), under: a => rings.forEach(([i, color]) => a.ring(P.at(c.men[i], t), 1.9, color, 3, color + '44')), over });
}
function playTrack(){
  const pulse = t => (Math.floor(t * 4) % 4 === 3 ? [] : c.mine.map(i => [i, LIME]));
  paintHint(T('follow', { n: c.mine.length }));
  let gone = false;
  run(c.T, t => { if (t > c.show && !gone){ gone = true; Sound.whistle(); paintHint(T('following')); } trackAt(t, t < c.show ? pulse(t) : []); }, () => { Sound.whistle(); live = { taps: [] }; trackAt(c.T, []); ask(); });
}
function tapTrack(x, y){
  const i = nearest(c.men.map(p => P.at(p, c.T)), x, y);
  if (i < 0) return;
  const k = live.taps.indexOf(i);
  if (k >= 0) live.taps.splice(k, 1); else live.taps.push(i);
  Sound.pop();
  trackAt(c.T, live.taps.map(j => [j, '#ffd34d'])); paintAsk();
  if (live.taps.length === c.mine.length) settle(live.taps.slice());
}
function showTrack(end){
  const taps = given || live.taps;
  trackAt(c.T, c.mine.map(i => [i, LIME]).concat(taps.filter(i => !c.mine.includes(i)).map(i => [i, RED])), a => c.mine.forEach(i => a.tag(P.at(c.men[i], c.T), taps.includes(i) ? '✓' : '!', taps.includes(i) ? LIME : '#ffd34d', INK)));
  later(0.9, end);
}

/* The VAR room */
const LINE_CAM = () => ({ eye: [-34, c.line + 3, 20], to: [32, c.line, 0], wide: 40 });
function varAt(t, more){
  const passer = P.at(c.passer, Math.min(t, c.kick)), s = part01((t - c.kick) / 1.1), to = { x: 34, y: c.line - 13 };
  show(Object.assign({ cam: V.CAMS.tv, still: 'tv', men: c.mates.map((p, i) => man(p, t, 'us', i, { no: SHIRTS[i] })).concat(man(c.passer, t, 'us', 4, { no: 8 }), c.foes.map((p, i) => man(p, t, i === c.foes.length - 1 ? 'keeper' : 'them', i + 5))),
    ball: t <= c.kick ? feet(passer) : Object.assign(mid(feet(passer), to, s), { z: Math.sin(Math.PI * s) * 3, spin: t * 10 }),
    over: step === 'play' && asking ? a => c.mates.forEach((p, i) => a.tag(P.at(p, t), String(SHIRTS[i]), '#ffd34d', INK)) : null }, more));
}
function playVar(){
  let kicked = false;
  paintHint(T('watchKick'));
  run(c.T, t => { varAt(t); if (!kicked && t >= c.kick){ kicked = true; Sound.hit(0); } }, () => { Sound.whistle(); $('em-board').classList.add('var'); ask(t => { if (t < 0.1) varAt(c.T); }); varAt(c.T); });
}
function showVar(end){
  const A = V.CAMS.tv, B = LINE_CAM(), tags = a => c.mates.forEach((p, i) => { const q = P.at(p, c.kick), bad = q.y < c.line; a.tag(q, String(SHIRTS[i]), bad ? RED : LIME, bad ? '#fff' : INK); });
  Sound.riser();
  film([[0.7, k => varAt(c.T - (c.T - c.kick) * k)], [0.9, k => varAt(c.kick, { cam: V.between(A, B, ease(k)), still: '' })],
    [0.6, k => varAt(c.kick, { cam: B, still: '', under: a => a.curtain(c.line, ease(k)) })], [0.02, () => varAt(c.kick, { cam: B, still: '', under: a => a.curtain(c.line, 1), over: tags })]], end);
}

/* The build-up */
function planAt(way, ball, more){
  show(Object.assign({ cam: V.CAMS.puzzle, still: 'puzzle', ball,
    men: c.nodes.map((p, i) => still(p, 'us', i, { no: i === c.goal ? 9 : PLANNED[i] })).concat(c.foes.map((p, i) => still(p, 'them', i + 3))),
    under: a => { c.foes.forEach(f => a.ring(f, P.PLAN.cut, 'rgba(255,110,110,.9)', 1.5, 'rgba(255,60,60,.28)')); a.ring(c.nodes[c.goal], 2.3, LIME, 2.5, 'rgba(198,255,58,.2)'); way.slice(1).forEach((n, i) => a.way(c.nodes[way[i]], c.nodes[n], 'rgba(255,255,255,.85)', 3)); } }, more));
}
function playPlan(){ live = { way: [0], cut: false, moving: false }; planAt([0], feet(c.nodes[0])); ask(); }
function tapPlan(x, y){
  const from = live.way[live.way.length - 1], i = nearest(c.nodes, x, y);
  if (live.moving || i < 0 || i === from) return;
  const foe = P.cutBy(c, from, i), before = live.way.slice(), stop = foe < 0 ? c.nodes[i] : c.foes[foe], mine = turn, t0 = performance.now(), long = Math.max(0.18, P.gap(c.nodes[from], stop) / 55);
  live.moving = true; live.way.push(i); live.cut = foe >= 0;
  Sound.hit(0); paintAsk();
  const fly = now => {
    if (mine !== turn) return;
    const k = part01((now - t0) / 1000 / long), b = mid(feet(c.nodes[from]), feet(stop), k);
    planAt(before, Object.assign(b, { spin: k * 12 }), { over: null });
    if (k < 1) return requestAnimationFrame(fly);
    live.moving = false;
    if (foe < 0) planAt(live.way, feet(stop));
    if (foe >= 0 || i === c.goal || live.way.length > c.steps) settle(live.way.slice());
  };
  requestAnimationFrame(fly);
}
function showPlan(end){
  const way = given || live.way, last = way[way.length - 1], foe = live.cut ? P.cutBy(c, way[way.length - 2], last) : -1, ball = foe >= 0 ? feet(c.foes[foe]) : feet(c.nodes[last]);
  if (ok){ planAt(way, ball); return later(0.5, end); }
  const good = n => a => { for (let i = 1; i <= n; i++) a.way(c.nodes[c.way[i - 1]], c.nodes[c.way[i]], LIME, 4, [], true); };
  const at1 = n => planAt([0], ball, { over: good(n) });
  planAt(way.slice(0, foe >= 0 ? -1 : undefined), ball);
  film([[0.9, () => {}]].concat(c.way.slice(1).map((x, i) => [0.35, () => at1(i + 1)])), end);
}

/* The blind pass */
function blindAt(t, dark, over, under){
  show({ cam: V.CAMS.blind, still: 'blind', under, men: dark ? [still(c.me, 'us', 1, { no: 8 })] : [still(c.me, 'us', 1, { no: 8 })].concat(c.mates.map((p, i) => man(p, t, 'us', i + 2, { no: SHIRTS[i] })), c.foes.map((p, i) => man(p, t, 'them', i + 6))), ball: feet(c.me), over });
}
/* The numbers he has to remember, as signs that can be read at a glance. */
const numbers = t => a => a.signs(c.mates.map((p, i) => [P.at(p, t), SHIRTS[i]]), '#ffd34d', INK, 21);
function playBlind(){
  let out = false;
  paintHint(T('scan'));
  run(c.T, t => {
    if (t >= c.look && !out){ out = true; Sound.swoosh(0); $('em-board').classList.add('blind'); paintHint(T('stillRunning')); }
    blindAt(t, out, out ? null : numbers(t));
  }, () => { Sound.whistle(); ask(); });
}
function showBlind(end){
  const p = P.at(c.mates[c.ask], c.T), spot = a => { a.ring(p, c.near, LIME, 2.5, 'rgba(198,255,58,.18)'); if (given) a.ring(given, 0.9, ok ? LIME : RED, 3, ok ? LIME : RED); };
  $('em-board').classList.remove('blind');
  blindAt(c.T, false, a => a.signs([[p, SHIRTS[c.ask]]], LIME, INK, 21), spot);
  later(1, end);
}
function nearest(list, x, y){ const n = list.map((p, i) => [pitch.near(p, x, y), i]).sort((a, b) => a[0] - b[0])[0]; return n[0] < 0.95 ? n[1] : -1; }
/* A line of text under the pitch while the play goes on. */
function paintHint(text){ const el = $('em-foot'); if (el) el.innerHTML = `<p class="em-ask">${esc(text)}</p>`; }

/* ---------------- The coach ---------------- */
const COACH = `<svg class="em-coach-art" viewBox="0 0 120 120" aria-hidden="true">
  <path d="M8 120c0-22 20-32 52-32s52 10 52 32z" fill="#13402f"/><path d="M42 90l18 16 18-16 6 4-24 26-24-26z" fill="#c6ff3a"/><path d="M60 106v14" stroke="#0b2a1f" stroke-width="2"/>
  <path d="M38 92c8 18 36 18 44 0" fill="none" stroke="#f2fff8" stroke-width="2"/><path d="M56 104h13a5 5 0 1 1-4 8h-9z" fill="#d6dde3"/>
  <g class="em-head"><circle cx="28" cy="58" r="7.500" fill="#b97a50"/><circle cx="92" cy="58" r="7.500" fill="#b97a50"/>
  <path d="M31 46c0-18 12-28 29-28s29 10 29 28v20c0 19-13 30-29 30S31 85 31 66z" fill="#cf9166"/>
  <path d="M31 62c5 8 11 11 18 10 6-5 16-5 22 0 7 1 13-2 18-10v8c0 18-13 29-29 29S31 88 31 70z" fill="#d9dde0"/>
  <path d="M29 52c-3-10 0-18 5-22 10 8 42 8 52 0 5 4 8 12 5 22-2-7-5-10-8-12-14 4-32 4-46 0-3 2-6 5-8 12z" fill="#c3c9cd"/>
  <path d="M25 33C27 14 44 6 63 7c20 1 32 11 33 25-4 4-10 5-16 4-16-3-32-2-46 2-5 1-9-1-9-5z" fill="#59636b"/><path d="M27 34c12-8 50-9 66-2 6 3 5 8-1 8-20-4-42-4-60 1-7 1-10-4-5-7z" fill="#3e474e"/><path d="M40 12c-4 6-6 12-6 18M62 8c1 8 1 14 0 20M82 13c3 6 4 11 4 17" stroke="#6f7a82" stroke-width="1.500" fill="none"/>
  <g class="em-eyes"><ellipse cx="48" cy="56" rx="6" ry="5" fill="#fff"/><ellipse cx="72" cy="56" rx="6" ry="5" fill="#fff"/><circle cx="48.500" cy="56.500" r="2.600" fill="#1b1206"/><circle cx="71.500" cy="56.500" r="2.600" fill="#1b1206"/></g>
  <g class="em-brows" stroke="#eef1f3" stroke-width="4.500" stroke-linecap="round"><path class="l" d="M40 48l14 0"/><path class="r" d="M80 48l-14 0"/></g>
  <path d="M60 56c4 6 5 10-1 11" fill="none" stroke="#a5683f" stroke-width="2.600" stroke-linecap="round"/>
  <ellipse class="em-mouth" cx="60" cy="81" rx="8" ry="2.500" fill="#6d1b25"/></g></svg>`;
const FACE = { sami: '#3d8bff', bako: '#ff8a3d', tito: '#b06bff' };
const faceHTML = id => `<span class="em-face" style="--c:${FACE[id]}" aria-hidden="true">${esc(Array.from(mateName(id))[0])}</span>`;
const recordOf = id => { const x = saved.mates.find(y => y.id === id); return x.said ? T('record', { r: x.right, n: x.said }) : ''; };
function coachHTML(){
  if (speech) return `<div class="em-talk shout">${faceHTML(speech.who)}<p class="em-bubble"><b>${esc(mateName(speech.who))}</b> ${recordOf(speech.who) ? `<small>${esc(recordOf(speech.who))}</small>` : ''}<br>${esc(speech.text)}</p></div>`;
  return `<div class="em-talk mood-${mood}"><span class="em-coach">${COACH}</span><p class="em-bubble">${esc(sayLine)}</p></div>`;
}

/* ---------------- Screens ---------------- */
const btn = (act, text, kind, extra) => `<button class="btn ${kind || 'btn-gold btn-xl'}" type="button" data-em="${act}" ${extra || ''}>${esc(text)}</button>`;
const teamName = side => w(X.ROUNDS[m.round].teams[side]);
/* The duel: twelve boxes each, filled as you go. */
function duelHTML(){
  const row = (who, name) => `<div class="em-row ${who}"><b>${esc(name)}</b><span aria-hidden="true">${Array.from({ length: W.DUEL }, (x, i) => { const p = m.plays[i]; return `<i class="${p && p.foe !== undefined ? (p[who] ? 'yes' : 'no') : ''}"></i>`; }).join('')}</span><em>${tally(who)}</em></div>`;
  return `<div class="em-duel" id="em-duel">${row('ok', T('you'))}${row('foe', foeName())}</div>`;
}
/* The score is only raised when the goal is shown. */
let shownScore = { us: 0, them: 0 };
function scoreHTML(){
  const lit = (n, kind) => `<span class="em-dots ${kind}" aria-hidden="true">${[0, 1].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const now = step === 'shown' ? played : E.minute(m);      // with the answer on screen the rules have already moved on
  return `<div class="em-team"><b>${esc(teamName(0))}</b>${lit(m.good, 'good')}</div>
    <div class="em-mid"><span class="em-nums"><b>${shownScore.us}</b><i>–</i><b>${shownScore.them}</b></span><small>${esc(T('min', { n: now }))}</small></div>
    <div class="em-team"><b>${esc(teamName(1))}</b>${lit(m.bad, 'bad')}</div>`;
}
function paintScore(){ shownScore = { us: m.us, them: m.them }; const el = $('em-score'); if (el) el.innerHTML = scoreHTML(); }
function paintCoach(){ const el = $('em-say'); if (el) el.innerHTML = coachHTML(); }
const team = i => w(G.NAMES[c.teams[i]]);
const surname = n => (getLang() === 'ar' ? G.ARABIC[n] : n);
/* the number has to stand out: on the band it lies on the second colour, everywhere else on the first */
const shirtHTML = x => { const [a, b] = G.COLOURS[x[1]], light = x[0] === 'band' ? b === '#ffffff' : a === '#f2c21a' || a === '#f07a1a'; return window.TB_ART.shirt([x[0], a, b, light ? '#16233a' : '#ffffff'], String(x[2])); };
function optionText(o){
  if (c.kind === 'coach') return L(c.moment).o[o];
  if (c.kind === 'law') return L(c.law).o[o];
  if (c.kind === 'var') return o < 0 ? T('allOn') : T('numberOff', { n: SHIRTS[o] });
  if (c.kind === 'shirts') return '';
  if (c.kind === 'order') return team(o);
  if (c.kind === 'table') return `${c.scores[o][0]} – ${c.scores[o][1]}`;
  if (c.kind === 'liars') return w(c.men[o]);
  if (c.kind === 'eleven' || c.kind === 'goal') return surname(o);
  if (c.kind === 'next') return clubOf(o);
  return nameOf(o);
}
function choicesHTML(){
  return `<div class="em-choices ${c.kind}">${c.options.map((o, i) => {
    const state = step !== 'shown' ? '' : o === c.right ? 'right' : o === given ? 'wrong' : 'dim';
    return `<button type="button" class="em-choice ${state}" data-o="${i}" ${step === 'shown' ? 'disabled' : ''}>${c.kind === 'shirts' ? shirtHTML(c.shirts[o]) : esc(optionText(o))}</button>`;
  }).join('')}</div>`;
}
function cluesHTML(n){
  let out = '';
  for (let i = 0; i < c.clues; i++){
    const on = i < n;
    out += i < c.clubs.length ? `<li class="${on ? 'on' : ''}">${on ? window.TB_CLUBS.shield(D.clubs[c.clubs[i]][0]) : '<span class="em-q">?</span>'}<span>${on ? esc(clubOf(c.clubs[i])) : ''}</span></li>` : '';
  }
  return out + (n === c.clues ? `<li class="on wide">${esc(T('country', { c: L(M.NATIONS[c.nat]) }))}</li>` : `<li class="wide">${esc(T('nextClue'))}</li>`);
}
function boardHTML(){
  const done = step === 'shown', card = (top, fact) => `<div class="em-card k-${c.kind}">${top}${choicesHTML()}${done && fact ? `<p class="em-fact">${esc(fact)}</p>` : ''}</div>`;
  if (onPitch()) return '<div id="em-slot"></div>';
  if (c.kind === 'shirts'){
    const why = [T(c.rules[1] === 'row' ? 'whyLook' : 'whyBoth'), T(c.rules[2] === 'sum' ? 'whySum' : 'whyStep')].join(' ');
    return card(`<p class="em-text">${esc(T('aShirts'))}</p><div class="em-grid" dir="ltr">${c.cells.map(x => `<span>${shirtHTML(x)}</span>`).join('')}<span class="gap">${done ? shirtHTML(c.shirts[c.right]) : '?'}</span></div>`, why);
  }
  if (c.kind === 'order') return card(`<ul class="em-facts">${c.clues.map(q => `<li>${esc(T('c_' + q.say, { a: team(q.a), b: q.b === null ? '' : team(q.b) }))}</li>`).join('')}</ul><p class="em-text">${esc(T('place' + (c.ask + 1)))}</p>`, null);
  if (c.kind === 'table') return card(`<table class="em-table"><tr><th></th>${['tW', 'tD', 'tL', 'tF', 'tA'].map(k => `<th>${esc(T(k))}</th>`).join('')}</tr>${c.table.map((t, i) => `<tr><th>${esc(team(i))}</th>${['w', 'd', 'l', 'f', 'a'].map(k => `<td>${t[k]}</td>`).join('')}</tr>`).join('')}</table>
    <p class="em-story">${esc(T('tableText'))}</p><p class="em-text">${esc(T('aTable', { a: team(0), b: team(1) }))}</p>`, null);
  if (c.kind === 'liars') return card(`<ul class="em-says">${c.says.map((q, i) => { const yes = G.TELLS[q.say](c.right, i, q.x); return `<li class="${done ? (yes ? 'yes' : 'no') : ''}"><b>${esc(w(c.men[i]))}</b><span>“${esc(T('s_' + q.say, { x: q.x === null ? '' : w(c.men[q.x]) }))}”</span>${done ? `<i>${yes ? '✓' : '✗'}</i>` : ''}</li>`; }).join('')}</ul><p class="em-text">${esc(T('aLiars' + c.truths))}</p>`, null);
  if (c.kind === 'eleven') return card(`<p class="em-match">${esc(w(c.team.match.title))}<br>${esc(w(c.team.match.teams[c.team.match.side]))}</p><div class="em-xi" dir="ltr">${c.team.lines.map(l => `<div>${l.map(n => (n === c.right && !done ? '<span class="gap"><i>?</i></span>' : `<span class="${n === c.right ? 'was' : ''}"><i></i>${esc(surname(n))}</span>`)).join('')}</div>`).join('')}</div><p class="em-text">${esc(T('aEleven'))}</p>`, null);
  if (c.kind === 'goal'){
    const { match: g, scored } = c.goal, side = w(g.teams[g.side]), names = scored.map(x => `${surname(x.who)} ${x.at.map(t => `\u2066${t}′\u2069`).join(getLang() === 'ar' ? '، ' : ', ')}`).join(' · ');
    return card(`<p class="em-match">${esc(w(g.title))}</p><div class="em-final"><b>${esc(w(g.teams[0]))}</b><i dir="${isRTL() ? 'rtl' : 'ltr'}"><span>${g.score[0]}</span> – <span>${g.score[1]}</span></i><b>${esc(w(g.teams[1]))}</b></div>${g.pens ? `<p class="em-small">${esc(T('noShootout'))}</p>` : ''}<p class="em-text">${esc(T('aGoal', { team: side }))}</p>`, T('goalsOf', { team: side, list: names }));
  }
  if (c.kind === 'both') return card(`<p class="em-text">${esc(T('aBoth'))}</p><div class="em-vs">${c.clubs.map(k => `<span>${window.TB_CLUBS.shield(D.clubs[k][0])}<b>${esc(clubOf(k))}</b></span>`).join('<i>+</i>')}</div>`, null);
  if (c.kind === 'next') return card(`<p class="em-match">${esc(nameOf(c.who))}</p><div class="em-vs"><span>${window.TB_CLUBS.shield(D.clubs[c.from][0])}<b>${esc(clubOf(c.from))}</b></span><i>${isRTL() ? '←' : '→'}</i><span>${done ? window.TB_CLUBS.shield(D.clubs[c.right][0]) + `<b>${esc(clubOf(c.right))}</b>` : '<em>?</em>'}</span></div><p class="em-text">${esc(T('aNext'))}</p>`, null);
  if (c.kind === 'law') return card(`<p class="em-story">${esc(L(c.law).s)}</p><p class="em-text">${esc(T('aLaw'))}</p>`, L(c.law).f);
  if (c.kind === 'coach'){
    const q = L(c.moment);
    return `<div class="em-card"><p class="em-match">${esc(q.m)}</p><p class="em-story">${esc(q.s)}</p><p class="em-text">${esc(q.q)}</p>${choicesHTML()}${step === 'shown' ? `<p class="em-fact">${esc(q.f)}</p>` : ''}</div>`;
  }
  if (c.kind === 'odd') return `<div class="em-card"><p class="em-text">${esc(T('aOdd'))}</p>${choicesHTML()}${step === 'shown' ? `<p class="em-fact em-club">${window.TB_CLUBS.shield(D.clubs[c.club][0])} ${esc(T('oddWas', { club: clubOf(c.club) }))}</p>` : ''}</div>`;
  return `<div class="em-card"><p class="em-text">${esc(T('aName'))}</p><ol class="em-clues" id="em-clues">${cluesHTML(step === 'shown' ? c.clues : clues)}</ol>${choicesHTML()}</div>`;
}
const KEY = { killer: 'Killer', track: 'Track', var: 'Var', plan: 'Plan', blind: 'Blind', shirts: 'Shirts', order: 'Order', table: 'Table', liars: 'Liars', eleven: 'Eleven', goal: 'Goal', both: 'Both', next: 'Next', law: 'Law', odd: 'Odd', name: 'Name', coach: 'Coach' };
const onPitch = () => ['killer', 'track', 'var', 'plan', 'blind'].includes(c.kind);
/* Under the board: what to do, then what happened. */
function paintAsk(){
  const el = $('em-foot');
  if (!el || !onPitch()) return;
  const k = c.kind, text = k === 'track' ? T('aTrack', { n: c.mine.length - live.taps.length }) : k === 'plan' ? T('aPlan', { n: Math.max(0, c.steps + 1 - live.way.length) }) : k === 'blind' ? T('aBlind', { n: SHIRTS[c.ask] }) : T('a' + KEY[k]);
  el.innerHTML = `<p class="em-ask">${esc(text)}</p>${k === 'var' ? choicesHTML() : ''}`;
}
function paintFoot(){
  const el = $('em-foot');
  if (!el) return;
  const truth = onPitch() && c.kind !== 'var' ? '' : optionText(c.right), why = c.kind === 'killer' ? T(given ? 'why_' + given.why : 'why_late') : c.kind === 'plan' && live.cut ? T('whyCut') : c.kind === 'plan' && !ok && given ? T('whyLong') : '';
  const near = outcome.goal || outcome.part === 'half' || m.at >= E.LAST ? '' : m.good === 1 ? T('one') : m.bad === 1 ? T('danger') : '';
  const log = m.log[m.log.length - 1];
  el.innerHTML = `<div class="em-verdict ${ok ? 'ok' : 'no'}" role="status"><b>${esc(given === null ? T('time') : T(ok ? 'right' : 'wrong'))}</b>${why ? ` <span>${esc(why)}</span>` : !ok && truth ? ` <span>${esc(T('was', { x: truth }))}</span>` : ''}
    ${outcome.foe === null ? '' : `<small class="em-foe">${esc(T(ok ? (outcome.foe ? 'foeToo' : 'foeMissed') : outcome.foe ? 'foeGot' : 'foeMissedToo', { who: foeName() }))}${m.run >= 3 ? ` <b>${esc(T('run', { n: m.run }))}</b>` : ''}</small>`}
    ${log.who ? `<small>${esc(T(log.truth ? 'mateRight' : 'mateWrong', { who: mateName(log.who) }))}</small>` : near ? `<small>${esc(near)}</small>` : ''}</div>${btn('next', T('next'), 'btn-gold em-next')}`;
  const low = el.getBoundingClientRect().bottom + 10 - window.innerHeight;             // a small phone: bring the button into view
  if (low > 0) try { window.scrollBy({ top: low, behavior: calm() ? 'auto' : 'smooth' }); } catch (e) { /* not allowed */ }
}
function playHTML(){
  return `<div class="em-play ${onPitch() ? 'on-pitch' : ''}"><div class="em-score" id="em-score">${scoreHTML()}</div>
     ${duelHTML()}
    <div class="em-time"><i id="em-time" style="transform:scaleX(${step === 'shown' ? left / total : 1})"></i></div>
    <div class="em-say" id="em-say" aria-live="polite">${coachHTML()}</div>
    ${onPitch() ? '' : `<p class="kicker em-kind">${esc(T('k' + KEY[c.kind]))}</p>`}
    <div class="em-board" id="em-board">${step === 'brief' ? `<div class="em-card em-brief"><h2>${esc(T('k' + KEY[c.kind]))}</h2><p>${esc(T('h' + KEY[c.kind]))}</p></div>` : boardHTML()}</div>
    <div class="em-foot" id="em-foot">${step === 'brief' ? btn('ready', T('ready')) : ''}</div></div>`;
}
const banner = (title, text, buttons) => `<div class="em-play"><div class="em-score" id="em-score">${scoreHTML()}</div>
  <div class="em-say" id="em-say">${coachHTML()}</div><div class="em-card em-banner"><h2>${esc(title)}</h2><p>${esc(text)}</p></div>${buttons}</div>`;
const CUP = '<svg class="em-cup" viewBox="0 0 100 110" aria-hidden="true"><defs><linearGradient id="em-g" x1="0" x2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset=".45" stop-color="#ffd34d"/><stop offset="1" stop-color="#b87a10"/></linearGradient></defs><path d="M26 20C2 12 2 56 34 58M74 20C98 12 98 56 66 58" fill="none" stroke="url(#em-g)" stroke-width="7" stroke-linecap="round"/><path d="M24 8H76C77 42 68 66 56 72V86H44V72C32 66 23 42 24 8Z" fill="url(#em-g)"/><path d="M30 90H70L74 104H26Z" fill="url(#em-g)"/><ellipse cx="50" cy="8" rx="26" ry="5" fill="#fff6cf"/><path d="M35 18C36 38 40 52 45 58" stroke="#fff" stroke-opacity=".6" stroke-width="4" fill="none" stroke-linecap="round"/></svg>';
/* The road: the final on top, your next match lit up. */
function roadHTML(at){
  return `<ol class="em-road">${X.ROUNDS.map((q, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}"><i>${i < at ? '✓' : i === X.ROUNDS.length - 1 ? CUP : i + 1}</i><span><b>${esc(w(q.name))}</b><small>${esc(w(q.teams[1]))} · ${esc(w(q.trick))}</small></span></li>`).reverse().join('')}</ol>`;
}
function introHTML(){
  const at = saved.road.round;
  return `<div class="em-intro">${saved.played ? '' : `<div class="em-hero"><span class="em-coach big">${COACH}</span></div>`}<p class="em-sub">${esc(T('sub'))}</p>
    ${saved.played ? '' : `<div class="panel"><p class="em-tale">${esc(T('story'))}</p><ul class="rule-list"><li>${esc(T('rule1'))}</li><li>${esc(T('rule2'))}</li><li>${esc(T('rule3'))}</li></ul></div>`}
    <div class="panel"><h3 class="panel-title">${esc(T('road'))}</h3>${roadHTML(at)}${saved.road.matches ? `<p class="lead">${esc(T('roadSoFar', { n: saved.road.matches }))}</p>` : ''}</div>
    ${saved.best ? `<p class="em-best">${esc(T('best', { n: saved.best }))}${saved.cups ? ` · ${esc(T('cups', { n: saved.cups, m: saved.fastest }))}` : ''}</p>` : ''}
    ${saved.beat + saved.lostTo ? `<p class="em-rivalsays">${esc(T('against', { a: saved.beat, b: saved.lostTo }))}</p>` : ''}
    <div class="ms-sticky">${btn('play', T('playRound', { x: w(X.ROUNDS[at].name) }))}</div></div>`;
}
function kickHTML(){
  const q = X.ROUNDS[m.round];
  const talk = `<div class="em-card em-banner"><h2>${esc(w(q.name))}</h2><p>${esc(w(q.text))}</p><p class="em-trick">${esc(m.rules.ahead ? T('solvedUp') : m.rules.solved ? T('solved') : w(q.trickText))}</p></div>
    <div class="em-talk rival"><p class="em-bubble"><b>${esc(w(X.RIVAL))}</b> <small>${esc(teamName(1))}</small><br>${esc(m.nero)}</p><span class="em-face" style="--c:#e0503f" aria-hidden="true">${esc(Array.from(w(X.RIVAL))[0])}</span></div>`;
  return `<div class="em-play"><div class="em-score" id="em-score">${scoreHTML()}</div><div class="em-say" id="em-say">${coachHTML()}</div>${talk}${btn('kick', T('kick'))}</div>`;
}
function overHTML(){
  const r = m.result, level = E.levelOf(r.iq);
  /* the bars go from 55 to 145, with a mark in the middle at 100 */
  const at = v => Math.max(2, Math.min(100, (v - 55) / 0.9)).toFixed(1), bar = k => `<div class="em-bar"><span>${esc(T(k))}</span><i><b style="width:${at(r[k])}%"></b></i><em>${r[k]}</em></div>`;
  return `<div class="em-over ${step === 'over' && m.seen ? 'done' : ''}"><div class="em-score" id="em-score">${scoreHTML()}</div>
    ${m.champion ? `<div class="em-champion">${CUP}<h2>${esc(T('champion'))}</h2><p>${esc(T('championText', { n: m.champion }))}</p></div>` : `<h2 class="em-result ${r.won ? 'won' : ''}">${esc(T(r.won ? 'wonAgain' : 'lost'))}</h2>`}
    <div class="panel em-vsbox ${m.ended}"><h3>${esc(T('duel_' + m.ended, { who: foeName(), a: tally('ok'), b: tally('foe') }))}</h3>${duelHTML()}</div>
    <div class="panel em-iqbox"><p class="kicker">${esc(T('iq'))}</p><div class="em-iq" id="em-iq">${r.iq}</div><p class="em-level">${esc(w(X.LEVELS[level]))}</p>
      <div class="em-scale" role="img" aria-label="${esc(T('between', { a: r.low, b: r.high }))}"><i style="inset-inline-start:${at(r.low)}%;width:${(at(r.high) - at(r.low)).toFixed(1)}%"></i><b style="inset-inline-start:${at(r.iq)}%"></b><u>100</u></div>
      <p class="em-sure"><b>${esc(T('between', { a: r.low, b: r.high }))}</b><br>${esc(r.matches > 1 ? T('sureMore', { n: r.n, m: r.matches, x: r.match }) : T('sureOne', { n: r.n }))}</p>${newBest ? `<p class="em-newbest">${esc(T('newBest'))}</p>` : ''}
      <div class="em-bars">${E.SKILLS.map(bar).join('')}</div></div>
    <div class="em-say" id="em-say">${coachHTML()}</div>
    <div class="em-note"><h3>${esc(T('scout'))}</h3><ul>${E.scout(m).map(n => `<li>${esc(fill(w(X.SCOUT[n.key]), { who: n.who ? mateName(n.who) : '' }))}</li>`).join('')}</ul></div>
    <div class="panel em-trust"><h3 class="panel-title">${esc(T('mates'))}</h3>${saved.mates.map(x => `<div class="em-mate">${faceHTML(x.id)}<b>${esc(mateName(x.id))}</b><span>${esc(recordOf(x.id) || T('silent'))}</span></div>`).join('')}<p class="lead">${esc(T('matesText'))}</p></div>
    <p class="em-rivalsays"><b>${esc(w(X.RIVAL))}:</b> ${esc(m.nero)}</p>
    ${m.champion ? btn('home', T('newRoad')) : `<div class="panel"><h3 class="panel-title">${esc(T('road'))}</h3>${roadHTML(saved.road.round)}</div>${btn('play', r.won ? T('playRound', { x: w(X.ROUNDS[saved.road.round].name) }) : T('tryAgain'))}`}${btn('share', T('share'), 'btn-ghost')}</div>`;
}
function render(keepBoard){
  $('em-title').textContent = T('title');
  if (keepBoard){                                              // the pitch stays as it is, for the replay
    paintCoach(); $('em-foot').innerHTML = ''; const s = $('em-score'); if (s) s.innerHTML = scoreHTML();
    $('em-duel').outerHTML = duelHTML();
    return;
  }
  root.innerHTML = step === 'intro' ? introHTML() : step === 'kick' ? kickHTML() : step === 'over' ? overHTML()
    : step === 'half' ? banner(T('half'), T('halfText', { n: E.RULES.BONUS }), btn('half', T('toHalf')))
    : step === 'second' ? banner(T('second'), m.bonus ? T('secondText', { n: m.bonus }) : T('secondNone'), btn('second', T('toSecond')))
    : step === 'last' ? banner(T('last'), T('lastText'), `<div class="em-two">${btn('risk', T('risk'), 'btn-gold')}${btn('keep', T(m.us > m.them ? 'keepWin' : m.us === m.them ? 'keepDraw' : 'keepLoss'), 'btn-ghost')}</div>`)
    : step === 'pens' ? banner(T('pens'), T('pensText'), btn('pens', T('shoot')))
    : playHTML();
  const slot = $('em-slot');
  if (slot && step !== 'brief') slot.appendChild(cv);
}

/* On a low screen the scoreboard goes to the top, so that the pitch and the buttons fit under it. */
function settleIn(){
  const y = root.getBoundingClientRect().top + window.scrollY - 8;
  try { window.scrollTo(0, document.documentElement.scrollHeight > window.innerHeight + 4 ? y : 0); } catch (e) { /* not allowed */ }
}

/* ---------------- Taps ---------------- */
function begin(){
  const round = saved.road.round;
  if (tuned) IQ.tune(tuned.shift);
  m = E.newMatch(rnd, saved.mates, saved.past, W.rules(saved.road));
  Object.assign(m, { round, plays: [], run: 0, nero: line(round ? X.NERO.again : X.NERO.before), foeLevel: IQ.ability([].concat(...saved.past)).at + W.ROUNDS[round].nero });
  shownScore = { us: m.us, them: m.them }; outcome = null;
  if (TB.count) TB.count.start('maestro');
  Sound.unlock(); Sound.pop(); go('kick');
  try { window.scrollTo(0, 0); } catch (e) { /* not allowed */ }
}
function share(){
  const r = m.result, text = T(m.champion ? 'shareCup' : 'shareText', { n: r.iq, level: w(X.LEVELS[E.levelOf(r.iq)]), a: tally('ok'), b: tally('foe'), m: m.champion, who: foeName() }) + (window.TB_MAESTRO_PREVIEW ? '' : '\n' + location.origin);
  const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(T('copied'))).catch(() => toast(T('noCopy')));
  if (navigator.share) navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') copy(); });
  else copy();
}
const ACTS = {
  play: begin, share,
  home(){ Sound.pop(); open(); },
  kick(){ Sound.whistle(); nextChallenge(); },
  ready(){ Sound.pop(); start(); },
  next(){ if (step !== 'shown') return; Sound.pop(); turn++; paintScore(); forward(); },
  half(){ Sound.pop(); nextChallenge(); },
  second(){ Sound.whistle(); nextChallenge(); },
  risk(){ Sound.riser(); nextChallenge(pick(['killer', 'var', 'plan'])); },
  keep(){ Sound.pop(); E.keep(m); forward(); },
  pens(){ Sound.whistle(); nextChallenge(pick(['killer', 'track', 'var'])); }
};
root.addEventListener('click', e => {
  const b = e.target.closest('[data-em]'), o = e.target.closest('[data-o]');
  if (b) return ACTS[b.dataset.em]();
  if (o && !o.disabled) return settle(c.options[+o.dataset.o]);
});
/* On the pitch the finger counts when it goes down: nobody waits for a tap to end when the clock runs. */
root.addEventListener('pointerdown', e => {
  if (e.target !== cv || !asking || c.kind === 'var') return;
  e.preventDefault();
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  if (c.kind === 'track') return tapTrack(x, y);
  if (c.kind === 'plan') return tapPlan(x, y);
  const p = pitch.ground(x, y);
  if (!p || p.x < 0 || p.x > 68 || p.y < 0) return;
  if (c.kind === 'blind') return settle(p);
  if (live && p.y < P.at(c.me, live.t).y - 3) settle(P.helped(c, Math.max(0.05, live.t), p));       // the killer pass goes forward
});
function open(){ turn++; step = 'intro'; m = null; TB.show('screen-maestro'); render(); }
function leave(){
  if (window.TB_MAESTRO_PREVIEW) return open();
  const home = () => { turn++; m = null; step = 'intro'; TB.show('screen-home'); paintHome(); };
  if (m && step !== 'over') TB.ask('g.quitConfirm', 'g.quit', home); else home();
}
$('btn-em-back').addEventListener('click', leave);
/* The card on the home page: the coach, and how far up the road you are. */
function paintHome(){
  if (!$('em-home-road')) return;
  $('em-home-coach').innerHTML = COACH;
  $('em-home-road').innerHTML = W.ROUNDS.map((x, i) => `<i class="${i < saved.road.round ? 'done' : i === saved.road.round ? 'now' : ''}">${i < saved.road.round ? '✓' : i === W.ROUNDS.length - 1 ? CUP : i + 1}</i>`).join('');
}
if ($('btn-em-play')) $('btn-em-play').addEventListener('click', () => { Sound.unlock(); Sound.pop(); open(); });
paintHome();
learn();

window.TB_MAESTRO_SCREEN = { open, COACH, rerender(){
  if (TB.screen() !== 'screen-maestro') return;
  /* during a challenge only the words around the pitch change, so that the play goes on */
  if (step === 'play' && onPitch()){ $('em-title').textContent = T('title'); sayLine = line(X.COACH.watch); paintCoach(); if (asking) paintAsk(); const s = $('em-score'); if (s) s.innerHTML = scoreHTML(); return; }
  if (step === 'shown' && onPitch()){ paintCoach(); paintFoot(); $('em-score').innerHTML = scoreHTML(); return; }
  if (m && m.result) m.seen = true;
  render();
  if (step === 'shown') paintFoot();
} };
})();
