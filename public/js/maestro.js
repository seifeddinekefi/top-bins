/* EL MAESTRO, the screen: one match of twelve challenges on one phone, no server.
   The rules are in maestro-engine.js, the words in maestro-text.js, the famous moments in maestro-coach.js. */
(function(){
'use strict';
const { L, getLang, isRTL } = window.TB_I18N;
const TB = window.TB, M = window.TB_MYSTERY, E = window.TB_MAESTRO, X = window.TB_MAESTRO_TEXT, D = window.TB_MAESTRO_DATA, MOMENTS = window.TB_MAESTRO_COACH;
const { $, esc, toast, loadJSON, saveJSON, pick, Sound, Confetti } = TB;

const STORE = 'rakcha_maestro_v1';                             // { mates, best, played, won, known: { kind: 1 } }
const RUN = 2.2;                                               // see the pass: seconds of running before play freezes
const SHIRTS = [7, 9, 10, 11, 8, 6, 4, 5, 3];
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
let saved = Object.assign({ mates: null, best: 0, played: 0, won: 0, known: {} }, loadJSON(STORE, null));
if (!Array.isArray(saved.mates) || saved.mates.length !== 3) saved.mates = E.newMates(rnd);
const save = () => saveJSON(STORE, saved);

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
const order = (kind, items) => TB.seen.order(kind, items);
function make(kind, d){
  const people = d < 2 ? D.famous : Object.keys(D.people), seen = new Set(TB.seen.all().emstar || []);
  if (kind === 'pass') return E.makePass(rnd, d);
  if (kind === 'offside') return E.makeOffside(rnd, d);
  if (kind === 'memory') return E.makeMemory(rnd, d);
  if (kind === 'quick'){
    const level = ['easy', 'normal', 'hard'][d], q = order('quiz', window.QUESTIONS.filter(x => x.level === level))[0];
    TB.seen.add('quiz', q.id);
    return E.makeQuick(rnd, d, q);
  }
  if (kind === 'coach'){
    const all = order('emcoach', MOMENTS), seenOnes = TB.seen.all().emcoach || [], fresh = all.filter(x => !seenOnes.includes(x.id));
    const q = fresh.find(x => x.d === d) || fresh.sort((a, b) => Math.abs(a.d - d) - Math.abs(b.d - d))[0] || all[0];
    TB.seen.add('emcoach', q.id);
    return E.makeCoach(rnd, d, q);
  }
  const x = kind === 'odd' ? E.makeOdd(rnd, d, D.people, people, seen) : E.makeName(rnd, d, D.people, people, id => M.findPlayer(id), seen);
  (kind === 'odd' ? x.options : [x.right]).forEach(id => TB.seen.add('emstar', id));
  return x;
}
function nextChallenge(kind){
  c = make(kind || m.plan[m.at], E.difficulty(m));
  said = E.shout(rnd, m, c, saved.mates);
  given = undefined; outcome = null; asking = false; speech = null; clues = 1;
  if (!onPitch() || saved.known[c.kind]) start(); else go('brief');      // the questions explain themselves
}
/* After every answer: what comes next in the match. */
function forward(){
  if (m.over) return finish();
  if (m.pens) return go('pens');
  if (m.at === 5) return go('half');
  if (m.at === 8) return go('second');
  if (m.at === 11) return go('last');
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
  total = E.seconds(m, c); left = total;
  sayLine = line(['quick', 'odd', 'name', 'coach'].includes(c.kind) ? X.COACH.ask : X.COACH.watch);
  mood = 'idle';
  render(); settleIn();
  ({ pass: playPass, offside: playOffside, memory: playMemory }[c.kind] || ask)();
}
/* The clock starts here. */
function ask(){
  asking = true;
  paintAsk();
  let lastTick = Math.ceil(left);
  shoutAt = !said ? 0 : c.kind === 'name' ? 5 : 0.9;
  run(total, t => {
    left = total - t;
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
  const s = said.says, bank = c.kind === 'pass' ? X.SHOUTS.pass : c.kind === 'offside' ? X.SHOUTS[s] : X.SHOUTS[c.kind === 'coach' ? 'call' : 'say'];
  return { who: said.who, text: fill(w(pick(bank)), { x: c.kind === 'pass' ? SHIRTS[s] : optionText(s) }) };
}
function settle(answer){
  if (step !== 'play' || !asking) return;
  turn++; asking = false; shoutAt = 0;
  given = answer;
  ok = answer !== null && E.isRight(c, answer);
  const heard = said && speech ? Object.assign(said, { followed: answer === said.says }) : null, was = E.part(m);
  played = E.minute(m);
  outcome = E.answer(m, c, ok, left / total, heard, saved.mates);
  outcome.part = was;
  save();
  mood = ok ? 'good' : 'bad';
  const fooled = heard && heard.followed && !ok;
  speech = null;
  sayLine = fooled ? line(X.COACH.trusted, { who: mateName(said.who) }) : line(answer === null ? X.COACH.late : ok ? X.COACH.good : X.COACH.bad);
  step = 'shown';
  if (answer === null) Sound.timeUp(); else if (ok) Sound.lock(); else Sound.ooh();
  if (!ok && navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* not allowed */ }
  const board = { pass: showPass, offside: showOffside, memory: showMemory }[c.kind];
  render(!!board);
  const wait = board ? board() : 0.5;
  later(wait, () => { paintFoot(); if (outcome.goal) goal(); });
}
/* The goal covers the board for a moment. */
function goal(){
  const us = outcome.goal === 'us', el = document.createElement('div');
  paintScore();
  el.className = 'em-goal ' + (us ? 'us' : 'them');
  el.innerHTML = `<span class="em-net" aria-hidden="true"></span><span class="em-goal-ball" aria-hidden="true">${BALL}</span><b>${esc(T('goal'))}</b><small>${esc(T('goalUs', { team: T(us ? 'home' : 'away') }))}</small>${us ? '' : `<em>${esc(w(X.RIVAL))}: “${esc(line(X.NERO.scored))}”</em>`}`;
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
  const r = E.result(m);
  newBest = saved.played > 0 && r.iq > saved.best;
  saved.played++; if (r.won) saved.won++; saved.best = Math.max(saved.best, r.iq); save();
  m.result = r;
  try { window.scrollTo(0, 0); } catch (e) { /* not allowed */ }
  Sound.whistle('long');
  go('over');
  mood = r.won ? 'good' : 'bad'; sayLine = line(r.won ? X.COACH.won : X.COACH.lost); m.nero = line(r.won ? X.NERO.lost : X.NERO.won);
  render();
  const el = $('em-iq');
  run(calm() ? 0.1 : 1.5, t => { const k = Math.min(1, t / (calm() ? 0.1 : 1.5)); el.textContent = Math.round(r.iq * (1 - Math.pow(1 - k, 3))); }, () => {
    el.textContent = r.iq;
    document.querySelector('.em-over').classList.add('done');
    if (r.won){ Sound.win(); Confetti.burst({ count: 130, x: 0.5, y: 0.3, power: 13, life: 2.5 }); } else Sound.lock();
  });
}

/* ---------------- The pitch ---------------- */
const BALL = '<svg viewBox="-10 -10 20 20"><circle r="9" fill="#fff" stroke="#10231f" stroke-width="1.4"/><path d="M0-4.200 4-1.300 2.500 3.400H-2.500L-4-1.300Z" fill="#10231f"/><path d="M0-4.200V-8.600M4-1.300 8-2.600M2.500 3.400 5 7M-2.500 3.400-5 7M-4-1.300-8-2.600" stroke="#10231f" stroke-width="1.300"/></svg>';
const at = p => `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`;
const token = (id, kind, label, p, extra) => `<g id="${id}" class="em-p ${kind}" transform="${at(p)}" ${extra || ''}>${kind.startsWith('foe') || kind === 'keeper'
  ? `<rect x="-4.300" y="-4.300" width="8.600" height="8.600" rx="2"/>` : '<circle r="4.900"/>'}${label ? `<text y="1.900">${label}</text>` : ''}</g>`;
const pitchHTML = inside => `<svg class="em-pitch" id="em-pitch" viewBox="0 0 100 120" role="group" aria-label="${esc(T('pitch'))}" direction="ltr">
  <defs><pattern id="em-grass" width="100" height="24" patternUnits="userSpaceOnUse"><rect width="100" height="24" fill="#16804a"/><rect width="100" height="12" fill="#1a8d53"/></pattern></defs>
  <rect width="100" height="120" fill="url(#em-grass)"/>
  <g class="em-lines"><path d="M3 0V120M97 0V120M3 2H97M22 2V23H78V2M37 2V10H63V2M41 23A10 10 0 0 0 59 23M3 117H97M38 117A12 12 0 0 1 62 117"/></g>
  <g id="em-under"></g>${inside}<g id="em-ball" class="em-ball"><circle r="2.300"/></g></svg>`;
const move = (id, p) => { const el = $(id); if (el) el.setAttribute('transform', at(p)); };
const mid = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
const ease = k => 1 - Math.pow(1 - k, 2.2);
const feet = p => ({ x: p.x, y: p.y - 6.6 });
const under = html => { const el = $('em-under'); if (el) el.innerHTML = html; };
const lineHTML = (a, b, cls) => `<path class="em-way ${cls}" d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}"/>`;

/* See the pass */
function passHTML(){
  return pitchHTML(c.foes.map((f, i) => token('em-f' + i, i === c.foes.length - 1 ? 'keeper' : 'foe', '', f)).join('') + token('em-me', 'me', '', c.me)
    + c.mates.map((p, i) => token('em-m' + i, 'mate', SHIRTS[i], p, `data-i="${i}" role="button" aria-label="${esc(T('matePlayer', { n: SHIRTS[i] }))}"`)).join(''));
}
function placePass(k){
  const s = c.start, e = ease(k), me = mid(s.me, c.me, e);
  move('em-me', me); move('em-ball', feet(me));
  c.mates.forEach((p, i) => move('em-m' + i, mid(s.mates[i], p, e)));
  c.foes.forEach((p, i) => move('em-f' + i, mid(s.foes[i], p, e)));
}
function playPass(){
  placePass(0);
  run(RUN, t => placePass(t / RUN), () => {
    Sound.whistle(); $('em-pitch').classList.add('frozen');
    c.mates.forEach((p, i) => $('em-m' + i).setAttribute('tabindex', '0'));
    ask();
  });
}
function showPass(){
  placePass(1);
  const to = given === null ? null : c.mates[given], cut = to ? E.cutter(c, given) : -1;
  under(lineHTML(c.me, c.mates[c.right], 'good') + (to && !ok ? lineHTML(c.me, to, 'bad') : ''));
  $('em-m' + c.right).classList.add('right');
  const end = !to ? null : cut < 0 ? to : c.foes[cut];
  if (end) run(0.6, t => { const k = t / 0.6; move('em-ball', mid(feet(c.me), end, k)); }, null);
  return to ? 1.1 : 0.9;
}

/* Offside eye: everyone moves in straight lines and passes through the saved spots at the kick. */
const KICK = E.RULES.KICK, FLIGHT = 0.95;
function placeOffside(t){
  const s = t - KICK, go2 = (p, v) => ({ x: p.x + v.x * s, y: p.y + v.y * s });
  const passer = go2(c.passer, c.speed.passer);
  move('em-me', passer);
  move('em-r', go2(c.runner, c.speed.runner));
  c.mates.forEach((p, i) => move('em-m' + i, go2(p, c.speed.mates[i])));
  c.foes.forEach((p, i) => move('em-f' + i, go2(p, c.speed.foes[i])));
  move('em-ball', s <= 0 ? feet(passer) : mid(feet(c.passer), { x: c.runner.x, y: c.runner.y - 16 }, s / FLIGHT));
}
function offsideHTML(){
  return pitchHTML(c.foes.map((f, i) => token('em-f' + i, i === c.foes.length - 1 ? 'keeper' : 'foe', '', f)).join('') + c.mates.map((p, i) => token('em-m' + i, 'mate', '', p)).join('')
    + token('em-me', 'mate', '', c.passer) + `<g id="em-r" class="em-p mate runner" transform="${at(c.runner)}"><circle class="ring" r="7.600"/><circle r="4.900"/></g>`);
}
function playOffside(){
  let kicked = false;
  placeOffside(0);
  run(KICK + c.after, t => {
    placeOffside(t);
    if (!kicked && t >= KICK){ kicked = true; Sound.hit(0); $('em-pitch').classList.add('kicked'); }
  }, () => { $('em-pitch').classList.add('frozen'); ask(); });
}
function showOffside(){
  const from = KICK + c.after;
  placeOffside(from);
  run(0.5, t => placeOffside(from - c.after * (t / 0.5)), () => {
    under(`<rect class="em-zone" x="3" y="2" width="94" height="${(c.line - 2).toFixed(1)}"/><path class="em-offline" d="M3 ${c.line.toFixed(1)}H97"/>`);
    $('em-r').classList.add(c.right === 'off' ? 'isoff' : 'right');
  });
  return 1.1;
}

/* Memory */
function memoryHTML(){ return pitchHTML(c.team.map((p, i) => token('em-m' + i, 'mate', SHIRTS[i], p)).join('')); }
function playMemory(){
  const board = $('em-board'), ball = $('em-ball');
  ball.style.display = 'none';
  board.insertAdjacentHTML('beforeend', `<div class="em-look" id="em-look">${esc(T('look'))} <b></b></div>`);
  const n = document.querySelector('#em-look b');
  run(c.look, t => { n.textContent = Math.ceil(c.look - t); }, () => {
    $('em-look').remove();
    board.insertAdjacentHTML('beforeend', '<div class="em-dark" id="em-dark"></div>');
    Sound.swoosh(0);
    $('em-m' + c.missing).style.display = 'none';
    later(0.8, () => { $('em-dark').remove(); $('em-pitch').classList.add('frozen', 'free'); ask(); });
  });
}
function showMemory(){
  const p = c.team[c.missing], el = $('em-m' + c.missing);
  $('em-ball').style.display = 'none';
  el.style.display = ''; el.classList.add('right');
  under(`<circle class="em-near" cx="${p.x}" cy="${p.y}" r="${c.near}"/>` + (given ? `<path class="em-x ${ok ? 'good' : 'bad'}" d="M${given.x - 3} ${given.y - 3}l6 6m0-6l-6 6"/>` : ''));
  return 0.8;
}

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
/* The score is only raised when the goal is shown. */
let shownScore = { us: 0, them: 0 };
function scoreHTML(){
  const lit = (n, kind) => `<span class="em-dots ${kind}" aria-hidden="true">${[0, 1].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const now = step === 'shown' ? played : E.minute(m);      // with the answer on screen the rules have already moved on
  return `<div class="em-team"><b>${esc(T('home'))}</b>${lit(m.good, 'good')}</div>
    <div class="em-mid"><span class="em-nums"><b>${shownScore.us}</b><i>–</i><b>${shownScore.them}</b></span><small>${esc(T('min', { n: now }))}</small></div>
    <div class="em-team"><b>${esc(T('away'))}</b>${lit(m.bad, 'bad')}</div>`;
}
function paintScore(){ shownScore = { us: m.us, them: m.them }; const el = $('em-score'); if (el) el.innerHTML = scoreHTML(); }
function paintCoach(){ const el = $('em-say'); if (el) el.innerHTML = coachHTML(); }
function optionText(o){
  if (c.kind === 'quick') return Number(o).toLocaleString('en-US', { useGrouping: o > 9999 });
  if (c.kind === 'coach') return L(c.moment).o[o];
  if (c.kind === 'offside') return T(o);
  return nameOf(o);
}
function choicesHTML(){
  return `<div class="em-choices ${c.kind}">${c.options.map((o, i) => {
    const state = step !== 'shown' ? '' : o === c.right ? 'right' : o === given ? 'wrong' : 'dim';
    return `<button type="button" class="em-choice ${state}" data-o="${i}" ${step === 'shown' ? 'disabled' : ''}>${esc(optionText(o))}</button>`;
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
  if (c.kind === 'pass') return passHTML();
  if (c.kind === 'offside') return offsideHTML();
  if (c.kind === 'memory') return memoryHTML();
  if (c.kind === 'quick'){
    const q = getLang() === 'ar' && c.q.ar ? c.q.ar : c.q;
    return `<div class="em-card"><p class="em-text">${esc(q.q)}</p>${choicesHTML()}${step === 'shown' ? `<p class="em-fact">${esc(q.fact)}</p>` : ''}</div>`;
  }
  if (c.kind === 'coach'){
    const q = L(c.moment);
    return `<div class="em-card"><p class="em-match">${esc(q.m)}</p><p class="em-story">${esc(q.s)}</p><p class="em-text">${esc(q.q)}</p>${choicesHTML()}${step === 'shown' ? `<p class="em-fact">${esc(q.f)}</p>` : ''}</div>`;
  }
  if (c.kind === 'odd') return `<div class="em-card"><p class="em-text">${esc(T('aOdd'))}</p>${choicesHTML()}${step === 'shown' ? `<p class="em-fact em-club">${window.TB_CLUBS.shield(D.clubs[c.club][0])} ${esc(T('oddWas', { club: clubOf(c.club) }))}</p>` : ''}</div>`;
  return `<div class="em-card"><p class="em-text">${esc(T('aName'))}</p><ol class="em-clues" id="em-clues">${cluesHTML(step === 'shown' ? c.clues : clues)}</ol>${choicesHTML()}</div>`;
}
const KEY = { pass: 'Pass', offside: 'Offside', memory: 'Memory', quick: 'Quick', odd: 'Odd', name: 'Name', coach: 'Coach' };
const onPitch = () => ['pass', 'offside', 'memory'].includes(c.kind);
/* Under the board: what to do, then what happened. */
function paintAsk(){
  const el = $('em-foot');
  if (!el || !onPitch()) return;
  el.innerHTML = `<p class="em-ask">${esc(c.kind === 'memory' ? T('aMemory', { n: SHIRTS[c.missing] }) : T('a' + KEY[c.kind]))}</p>${c.kind === 'offside' ? choicesHTML() : ''}`;
}
function paintFoot(){
  const el = $('em-foot');
  if (!el) return;
  const truth = c.kind === 'pass' ? T('passWas', { n: SHIRTS[c.right] }) : c.kind === 'memory' ? '' : optionText(c.right);
  const near = outcome.goal || outcome.part === 'half' || m.at >= 11 ? '' : m.good === 1 ? T('one') : m.bad === 1 ? T('danger') : '';
  const log = m.log[m.log.length - 1];
  el.innerHTML = `<div class="em-verdict ${ok ? 'ok' : 'no'}" role="status"><b>${esc(given === null ? T('time') : T(ok ? 'right' : 'wrong'))}</b>${!ok && truth ? ` <span>${esc(c.kind === 'pass' ? truth : T('was', { x: truth }))}</span>` : ''}
    ${log.who ? `<small>${esc(T(log.truth ? 'mateRight' : 'mateWrong', { who: mateName(log.who) }))}</small>` : near ? `<small>${esc(near)}</small>` : ''}</div>${btn('next', T('next'), 'btn-gold em-next')}`;
}
function playHTML(){
  return `<div class="em-play ${onPitch() ? 'on-pitch' : ''}"><div class="em-score" id="em-score">${scoreHTML()}</div>
    <div class="em-time"><i id="em-time" style="transform:scaleX(${step === 'shown' ? left / total : 1})"></i></div>
    <div class="em-say" id="em-say" aria-live="polite">${coachHTML()}</div>
    ${onPitch() ? '' : `<p class="kicker em-kind">${esc(T('k' + KEY[c.kind]))}</p>`}
    <div class="em-board" id="em-board">${step === 'brief' ? `<div class="em-card em-brief"><h2>${esc(T('k' + KEY[c.kind]))}</h2><p>${esc(T('h' + KEY[c.kind]))}</p></div>` : boardHTML()}</div>
    <div class="em-foot" id="em-foot">${step === 'brief' ? btn('ready', T('ready')) : ''}</div></div>`;
}
const banner = (title, text, buttons) => `<div class="em-play"><div class="em-score" id="em-score">${scoreHTML()}</div>
  <div class="em-say" id="em-say">${coachHTML()}</div><div class="em-card em-banner"><h2>${esc(title)}</h2><p>${esc(text)}</p></div>${buttons}</div>`;
function introHTML(){
  return `<div class="em-intro"><div class="em-hero"><span class="em-coach big">${COACH}</span></div><p class="em-sub">${esc(T('sub'))}</p>
    <div class="panel"><p class="em-tale">${esc(T('story'))}</p><ul class="rule-list"><li>${esc(T('rule1'))}</li><li>${esc(T('rule2'))}</li><li>${esc(T('rule3'))}</li></ul></div>
    ${btn('play', T('play'))}${saved.best ? `<p class="em-best">${esc(T('best', { n: saved.best }))}</p>` : ''}</div>`;
}
function kickHTML(){
  return `<div class="em-play"><div class="em-score" id="em-score">${scoreHTML()}</div><div class="em-say" id="em-say">${coachHTML()}</div>
    <div class="em-talk rival"><p class="em-bubble"><b>${esc(w(X.RIVAL))}</b> <small>${esc(T('away'))}</small><br>${esc(m.nero)}</p><span class="em-face" style="--c:#e0503f" aria-hidden="true">${esc(Array.from(w(X.RIVAL))[0])}</span></div>${btn('kick', T('kick'))}</div>`;
}
function overHTML(){
  const r = m.result, level = E.levelOf(r.iq);
  const bar = k => `<div class="em-bar"><span>${esc(T(k))}</span><i><b style="width:${Math.max(2, r[k])}%"></b></i><em>${r[k]}</em></div>`;
  return `<div class="em-over ${step === 'over' && m.seen ? 'done' : ''}"><div class="em-score" id="em-score">${scoreHTML()}</div>
    <h2 class="em-result ${r.won ? 'won' : ''}">${esc(T(r.won ? (saved.won === 1 ? 'won' : 'wonAgain') : 'lost'))}</h2>
    <div class="panel em-iqbox"><p class="kicker">${esc(T('iq'))}</p><div class="em-iq" id="em-iq">${r.iq}</div><p class="em-level">${esc(w(X.LEVELS[level]))}</p>${newBest ? `<p class="em-newbest">${esc(T('newBest'))}</p>` : ''}
      <div class="em-bars">${bar('eyes')}${bar('knowledge')}${bar('decisions')}</div></div>
    <div class="em-say" id="em-say">${coachHTML()}</div>
    <div class="em-note"><h3>${esc(T('scout'))}</h3><ul>${E.scout(m).map(n => `<li>${esc(fill(w(X.SCOUT[n.key]), { who: n.who ? mateName(n.who) : '' }))}</li>`).join('')}</ul></div>
    <div class="panel em-trust"><h3 class="panel-title">${esc(T('mates'))}</h3>${saved.mates.map(x => `<div class="em-mate">${faceHTML(x.id)}<b>${esc(mateName(x.id))}</b><span>${esc(recordOf(x.id) || T('silent'))}</span></div>`).join('')}<p class="lead">${esc(T('matesText'))}</p></div>
    <p class="em-rivalsays"><b>${esc(w(X.RIVAL))}:</b> ${esc(m.nero)}</p>
    <div class="em-two">${btn('play', T('again'), 'btn-gold')}${btn('share', T('share'), 'btn-ghost')}</div></div>`;
}
function render(keepBoard){
  $('em-title').textContent = T('title');
  if (keepBoard){                                              // the pitch stays as it is, for the replay
    paintCoach(); $('em-foot').innerHTML = ''; const s = $('em-score'); if (s) s.innerHTML = scoreHTML();
    return;
  }
  root.innerHTML = step === 'intro' ? introHTML() : step === 'kick' ? kickHTML() : step === 'over' ? overHTML()
    : step === 'half' ? banner(T('half'), T('halfText', { n: E.RULES.BONUS }), btn('half', T('toHalf')))
    : step === 'second' ? banner(T('second'), m.bonus ? T('secondText', { n: m.bonus }) : T('secondNone'), btn('second', T('toSecond')))
    : step === 'last' ? banner(T('last'), T('lastText'), `<div class="em-two">${btn('risk', T('risk'), 'btn-gold')}${btn('keep', T(m.us > m.them ? 'keepWin' : m.us === m.them ? 'keepDraw' : 'keepLoss'), 'btn-ghost')}</div>`)
    : step === 'pens' ? banner(T('pens'), T('pensText'), btn('pens', T('shoot')))
    : playHTML();
}

/* On a low screen the scoreboard goes to the top, so that the pitch and the buttons fit under it. */
function settleIn(){
  const y = root.getBoundingClientRect().top + window.scrollY - 8;
  try { window.scrollTo(0, document.documentElement.scrollHeight > window.innerHeight + 4 ? y : 0); } catch (e) { /* not allowed */ }
}

/* ---------------- Taps ---------------- */
function begin(){
  m = E.newMatch(rnd, saved.mates); shownScore = { us: 0, them: 0 }; outcome = null; m.nero = line(X.NERO.before);
  Sound.unlock(); Sound.pop(); go('kick');
  try { window.scrollTo(0, 0); } catch (e) { /* not allowed */ }
}
function share(){
  const r = m.result, text = T('shareText', { n: r.iq, level: w(X.LEVELS[E.levelOf(r.iq)]), us: m.us, them: m.them }) + (window.TB_MAESTRO_PREVIEW ? '' : '\n' + location.origin);
  const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(T('copied'))).catch(() => toast(T('noCopy')));
  if (navigator.share) navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') copy(); });
  else copy();
}
const ACTS = {
  play: begin, share,
  kick(){ Sound.whistle(); nextChallenge(); },
  ready(){ Sound.pop(); start(); },
  next(){ if (step !== 'shown') return; Sound.pop(); turn++; paintScore(); forward(); },
  half(){ Sound.pop(); nextChallenge(); },
  second(){ Sound.whistle(); nextChallenge(); },
  risk(){ Sound.riser(); nextChallenge(pick(['pass', 'offside', 'odd', 'coach'])); },
  keep(){ Sound.pop(); E.keep(m); forward(); },
  pens(){ Sound.whistle(); nextChallenge(pick(['pass', 'offside', 'quick'])); }
};
root.addEventListener('click', e => {
  const b = e.target.closest('[data-em]'), o = e.target.closest('[data-o]');
  if (b) return ACTS[b.dataset.em]();
  if (o && !o.disabled) return settle(c.options[+o.dataset.o]);
});
/* On the pitch the finger counts when it goes down: nobody waits for a tap to end when the clock runs. */
root.addEventListener('pointerdown', e => {
  const svg = e.target.closest('#em-pitch');
  if (!svg || !asking || !onPitch() || c.kind === 'offside') return;
  e.preventDefault();
  const r = svg.getBoundingClientRect(), p = { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 120 };
  if (c.kind === 'memory') return settle(p);
  const near = c.mates.map((q, i) => [E.gap(p, q), i]).sort((a, b) => a[0] - b[0])[0];
  if (near[0] < 11) settle(near[1]);
});
root.addEventListener('keydown', e => {
  const g = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.em-p[data-i]');
  if (g && asking && c.kind === 'pass'){ e.preventDefault(); settle(+g.dataset.i); }
});
function open(){ turn++; step = 'intro'; m = null; TB.show('screen-maestro'); render(); }
function leave(){
  if (window.TB_MAESTRO_PREVIEW) return open();
  if (m && step !== 'over' && !window.confirm(T('quit'))) return;
  turn++; m = null; step = 'intro'; TB.show('screen-home');
}
$('btn-em-back').addEventListener('click', leave);

window.TB_MAESTRO_SCREEN = { open, rerender(){
  if (TB.screen() !== 'screen-maestro') return;
  /* during a challenge only the words around the pitch change, so that the play goes on */
  if (step === 'play' && onPitch()){ $('em-title').textContent = T('title'); sayLine = line(X.COACH.watch); paintCoach(); if (asking) paintAsk(); const s = $('em-score'); if (s) s.innerHTML = scoreHTML(); return; }
  if (step === 'shown' && onPitch()){ paintCoach(); paintFoot(); $('em-score').innerHTML = scoreHTML(); return; }
  if (m && m.result) m.seen = true;
  render();
  if (step === 'shown') paintFoot();
} };
})();
