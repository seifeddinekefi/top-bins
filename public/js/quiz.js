/* RAKCHA KOURAA — local pass-and-play quiz (bilingual EN/AR).
   Setup, round flow, shot clock, captain, Derby Day, extra time, awards. */
(function(){
'use strict';
const { t, L } = window.TB_I18N;
const TB = window.TB;
const { $, $$, esc, shuffle, pick, randInt, kitOf, initials, crestHTML, loadJSON, saveJSON, toast, Sound, Confetti } = TB;

const MAX_PLAYERS = 8;
const STORE_SETUP = 'rakcha_setup_v1';

/* ---------------- Bilingual commentary ---------------- */
const LINES = {
  exact: {
    en: ['TOP CORNER! Placed like a postage stamp.', 'Unstoppable! It nearly rips the net off the frame.', 'Puskás-worthy. The keeper didn’t even move.', 'BANG! Right in the top corner — the crowd goes wild!', 'Surgical. You could thread a needle with that guess.'],
    ar: ['في المقص! في الزاوية العلوية تمامًا كطابع بريد.', 'لا يمكن إيقافها! كادت تمزّق الشباك.', 'تستحق جائزة بوشكاش. الحارس لم يتحرك أصلًا.', 'بانغ! في الزاوية العلوية مباشرة — الجماهير تشتعل!', 'دقة جراحية. تخمين يمرّ من ثقب الإبرة.']
  },
  winner: {
    en: ['Clinical! Right place, right time.', 'Tap-in! Cool as you like.', 'Buried it! Low and hard into the bottom corner.', 'Scruffy… but they all count! It’s a goal.', 'Nerves of steel — rolled into the corner.', 'First to the ball! A striker’s finish.'],
    ar: ['حاسم! في المكان والوقت المناسبين.', 'هدف سهّل! ببرود تام.', 'دفنها! قوية ومنخفضة في الزاوية السفلية.', 'غير مرتبة… لكنها كلها تُحتسب! إنه هدف.', 'أعصاب من فولاذ — دحرجها داخل الزاوية.', 'أول من وصل للكرة! لمسة مهاجم حقيقية.']
  },
  woodwork: {
    en: ['So close! Off the woodwork.', 'Inches away — the keeper just got a fingertip to it.', 'Ooooh! That shaved the post.', 'Unlucky! The crowd thought that was in.'],
    ar: ['قريب جدًا! في العارضة أو القائم.', 'سنتمترات فقط — الحارس لمسها بأطراف أصابعه.', 'أوووه! مرّت بجانب القائم.', 'يا للحظ! الجماهير ظنّتها داخلًا.']
  },
  save: {
    en: ['Good effort — forced a smart save.', 'On target, but the keeper was equal to it.', 'Decent strike — just not enough.'],
    ar: ['محاولة جيدة — أجبرت الحارس على تصدٍّ ذكي.', 'على المرمى، لكن الحارس كان لها بالمرصاد.', 'تسديدة لا بأس بها — لكنها لم تكن كافية.']
  },
  wide: {
    en: ['Wide! Dragged it past the post.', 'Skied it! That’s still rising.', 'Not quite — the keeper barely had to move.'],
    ar: ['بعيدة! سحبها بجانب القائم.', 'عالية جدًا! الكرة لا تزال تصعد.', 'ليست قريبة — الحارس بالكاد تحرك.']
  },
  rowz: {
    en: ['Row Z! That one’s in the car park.', 'Fresh air! Swung and missed completely.', 'That’s gone out of the stadium. Blame the wind.', 'Oof. Even the corner flag ducked.', 'Miles off! Did you guess with your eyes closed?'],
    ar: ['الصف الأخير! هذه وصلت إلى موقف السيارات.', 'هواء صافٍ! ضربة وابتعدت تمامًا.', 'خرجت من الملعب. ألقِ اللوم على الرياح.', 'أوف. حتى راية الزاوية انحنت لتتفاداها.', 'بعيدة جدًا! هل خمّنت وعيناك مغمضتان؟']
  },
  noguess: {
    en: ['No guess! The shot clock ran down.', 'Frozen! Never got a shot away.'],
    ar: ['لا تخمين! نفد مؤقّت التسديد.', 'تجمّد تمامًا! لم يسدد أي كرة.']
  }
};
const QUIPS = {
  en: ['Nerves of steel. Ice in the veins.', 'The crowd is on their feet. What a performance.', 'A masterclass in guessing. Take a bow.', 'Football heritage. Pure football heritage.', 'They came, they guessed, they conquered.', 'Put that on the mantelpiece.'],
  ar: ['أعصاب من فولاذ. ثلج في العروق.', 'الجماهير واقفة على أقدامها. يا له من أداء!', 'درس احترافي في التخمين. انحنِ للجمهور.', 'تراث كروي. تراث كروي خالص.', 'جاؤوا، خمّنوا، انتصروا.', 'ضع هذا على رفّ الأوسمة.']
};

function line(kind){
  const row = LINES[kind];
  const arr = (window.TB_I18N.getLang() === 'ar' ? row.ar : row.en) || row.en;
  return arr[Math.floor(Math.random() * arr.length)];
}
/* Works for local entries and online entries: {value, top, win, dist, ans?} */
function commentFor(e, ans){
  if (e.value === null || e.value === undefined) return line('noguess');
  if (e.top) return line('exact');
  if (e.win) return line('winner');
  const dist = e.dist != null ? e.dist : Math.abs(e.value - ans);
  const a = ans != null ? ans : (e.ans != null ? e.ans : 100);
  const pct = dist / Math.max(10, Math.abs(a));
  if (pct <= 0.12) return line('woodwork');
  if (pct <= 0.3) return line('save');
  if (pct <= 0.75) return line('wide');
  return line('rowz');
}
function pickQuip(){
  const arr = (window.TB_I18N.getLang() === 'ar' ? QUIPS.ar : QUIPS.en);
  return arr[Math.floor(Math.random() * arr.length)];
}

/* ---------------- Bilingual question accessors ---------------- */
function qText(q){ return getAr(q) ? q.ar.q : q.q; }
function qUnit(q){ return getAr(q) ? q.ar.unit : q.unit; }
function answerUnit(q){ return getAr(q) ? window.TB_AR_WORD(q.a, q.ar.unit) : q.unit; }   // the unit beside the answer
function qFact(q){ return getAr(q) ? q.ar.fact : q.fact; }
function getAr(q){ return window.TB_I18N.getLang() === 'ar' && q.ar; }
function catLabel(cat){ const c = CATEGORIES[cat]; return c.emoji + ' ' + L(c.name); }
function goalWord(n){ return getLangAr() ? window.TB_AR_WORD(n, 'هدف') : (n === 1 ? 'goal' : 'goals'); }
function getLangAr(){ return window.TB_I18N.getLang() === 'ar'; }
function joinNames(names){
  if (getLangAr()) return names.join(' و ');
  return names.join(' & ');
}
function goalCount(n){
  if (getLangAr()) return n + ' ' + goalWord(n);
  return n === 1 ? '1 goal' : n + ' goals';
}

/* ---------------- State ---------------- */
function newStats(){ return { exact: 0, valid: 0, totalDist: 0, runnerUps: 0, capPts: 0, exactWins: 0 }; }
function makePlayer(name, color, id){
  return { id: id || ('p' + Math.random().toString(36).slice(2, 8)), name, color, score: 0, captainUsed: false, stats: newStats() };
}
const state = {
  players: [], rounds: 7, clock: 20, level: 'normal',
  roundIndex: 0, phase: 'main', etCount: 0, twistRound: -1,
  deck: [], round: null, turn: 0, input: '', captainArmed: false,
  timer: null, active: false
};

function inMatch(){
  return document.body.classList.contains('in-match') && !document.body.classList.contains('q-active');
}

/* ---------------- Setup ---------------- */
function defaultName(n){ return getLangAr() ? ('اللاعب ' + n) : ('Player ' + n); }
function loadSetup(){
  const saved = loadJSON(STORE_SETUP, null);
  state.players = [];
  if (saved && Array.isArray(saved.players) && saved.players.length){
    /* "Player 1" and "Player 2" used to be filled in by themselves. */
    saved.players.filter(p => !/^(Player|اللاعب) \d+$/.test(p.name)).slice(0, MAX_PLAYERS).forEach((p, i) => {
      state.players.push(makePlayer(String(p.name || defaultName(i + 1)).slice(0, 14), Number.isInteger(p.color) ? p.color : i, 'p' + (i + 1)));
    });
    state.rounds = [5, 7, 10].includes(saved.rounds) ? saved.rounds : 7;
    state.clock = [0, 20, 45].includes(saved.clock) ? saved.clock : 20;
    state.level = ['easy', 'normal', 'hard'].includes(saved.level) ? saved.level : 'normal';
  } else {
    state.rounds = 7;
    state.clock = 20;
  }
}
function saveSetup(){
  saveJSON(STORE_SETUP, {
    players: state.players.map(p => ({ name: p.name, color: p.color })),
    rounds: state.rounds, clock: state.clock, level: state.level
  });
}
function nextFreeColor(current, self){
  for (let step = 1; step <= TB.KITS.length; step++){
    const idx = (current + step) % TB.KITS.length;
    if (!state.players.some(p => p !== self && p.color === idx)) return idx;
  }
  return (current + 1) % TB.KITS.length;
}
function uniqueDefaultName(){
  let n = state.players.length + 1;
  const taken = (cand) => state.players.some(p => p.name.trim().toLowerCase() === cand.toLowerCase());
  while (taken(defaultName(n)) && n < 99) n++;
  return defaultName(n);
}
function makeUniqueName(raw, self){
  let name = String(raw || '').trim().slice(0, 14);
  const taken = (candidate) => state.players.some(p => p !== self && p.name.trim().toLowerCase() === candidate.toLowerCase());
  if (!name){
    const idx = self ? state.players.indexOf(self) : state.players.length;
    let n = idx + 1;
    while (taken(defaultName(n)) && n < 99) n++;
    name = defaultName(n);
  }
  if (!taken(name)) return name;
  const base = name.slice(0, 11);
  let i = 2;
  while (taken(base + ' ' + i) && i < 99) i++;
  return base + ' ' + i;
}

function renderSetup(){
  const list = $('player-list');
  if (!list) return;
  const n = state.players.length;
  list.innerHTML = state.players.map((p, i) => {
    const k = kitOf(p);
    return `
    <div class="player-row" data-id="${p.id}">
      <button type="button" class="crest" data-action="color" style="--c:${k.c};--ci:${k.ci}" title="${esc(t('g.kitColour'))} (${esc(TB.kitName(k))})" aria-label="${esc(t('g.kitColour'))}: ${esc(p.name)} — ${esc(TB.kitName(k))}">${esc(initials(p.name))}</button>
      <input type="text" value="${esc(p.name)}" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="${esc(t('ms.namePlaceholder'))} ${i + 1}" data-action="name">
      <button type="button" class="remove" data-action="remove" aria-label="${esc(t('g.remove'))} ${esc(p.name)}">✕</button>
    </div>`;
  }).join('') || `<p class="lobby-options-note">${esc(t('quiz.empty'))}</p>`;

  $$('#seg-rounds button').forEach(b => b.classList.toggle('active', Number(b.dataset.rounds) === state.rounds));
  $$('#seg-clock button').forEach(b => b.classList.toggle('active', Number(b.dataset.clock) === state.clock));
  $$('#seg-level button').forEach(b => b.classList.toggle('active', b.dataset.level === state.level));

  const addBtn = $('btn-add-player');
  addBtn.disabled = n >= MAX_PLAYERS;
  addBtn.textContent = n >= MAX_PLAYERS ? t('quiz.full') : t('quiz.add');
  $('new-player-name').disabled = n >= MAX_PLAYERS;
  const startBtn = $('btn-qs-start');
  startBtn.disabled = n < 2;
  startBtn.textContent = n < 2 ? t('quiz.needTwo') : t('quiz.start');
}

function setupAddPlayer(){
  if (state.players.length >= MAX_PLAYERS){ toast(t('quiz.squadFull')); return; }
  const input = $('new-player-name');
  const raw = input.value.trim();
  if (raw && state.players.some(p => p.name.trim().toLowerCase() === raw.toLowerCase())){ toast(t('quiz.dupName')); return; }
  const name = raw ? raw.slice(0, 14) : uniqueDefaultName();
  const used = new Set(state.players.map(p => p.color));
  let color = 0;
  while (used.has(color) && color < TB.KITS.length) color++;
  color = color % TB.KITS.length;
  seq++;
  state.players.push(makePlayer(name, color, 'p' + Date.now().toString(36) + seq));
  input.value = '';
  saveSetup(); renderSetup(); Sound.pop();
  input.focus();
}
let seq = 0;

/* ---------------- Match bar ---------------- */
function renderMatchbar(){
  if (!$('mb-players')) return;
  const rlabel = $('mb-round');
  if (state.phase === 'et') rlabel.textContent = 'ET' + (state.etCount > 1 ? ' ' + state.etCount : '');
  else rlabel.textContent = 'R' + Math.min(state.roundIndex + 1, state.rounds) + '/' + state.rounds;
  const maxScore = state.players.length ? Math.max(...state.players.map(p => p.score)) : 0;
  const cur = TB.screen ? TB.screen() : '';
  const turnId = (cur === 'screen-quiz-question' && state.players[state.turn]) ? state.players[state.turn].id : null;
  $('mb-players').innerHTML = state.players.map(p => {
    const k = kitOf(p);
    return `<div class="mb-player${p.id === turnId ? ' turn' : ''}${(maxScore > 0 && p.score === maxScore) ? ' lead' : ''}">
      <span class="crest" style="--c:${k.c};--ci:${k.ci}">${esc(initials(p.name))}</span>
      <span class="mb-pname${TB.longName(p.name)}" dir="auto">${esc(p.name)}</span>
      <span class="mb-pscore">${p.score}</span>
    </div>`;
  }).join('');
}
TB.onShow = TB.onShow || function(){};

/* ---------------- Match flow ---------------- */
function setInMatch(v){ document.body.classList.toggle('in-match', !!v); }

function startMatch(){
  saveSetup();
  state.players.forEach(p => { p.score = 0; p.captainUsed = false; p.stats = newStats(); });
  state.roundIndex = 0; state.phase = 'main'; state.etCount = 0; state.turn = 0;
  state.deck = TB.seen.order('quiz', QUESTIONS.filter(q => state.level === 'normal' || q.level === state.level));
  state.twistRound = state.rounds >= 5 ? randInt(2, state.rounds - 2) : -1;
  state.round = null; state.input = ''; state.captainArmed = false;
  state.active = true;
  state.recorded = false; state.wentET = false;
  setInMatch(true);
  Sound.unlock(); Sound.whistle('double');
  startRound();
}
function drawQuestion(){
  if (!state.deck.length) state.deck = TB.seen.order('quiz', QUESTIONS.filter(q => state.level === 'normal' || q.level === state.level));
  const q = state.deck.shift();
  TB.seen.add('quiz', q.id);
  return q;
}
function clearTimer(){ if (state.timer){ clearInterval(state.timer); state.timer = null; } }
function roundLabel(){
  if (state.round && state.round.isET) return getLangAr() ? ('الوقت الإضافي' + (state.etCount > 1 ? ' · الموت المفاجئ ' + state.etCount : ' · الموت المفاجئ')) : ('Extra Time' + (state.etCount > 1 ? ' · Sudden Death ' + state.etCount : ' · Sudden Death'));
  return t('quiz.roundOf', { n: state.roundIndex + 1, total: state.rounds });
}
function startRound(){
  clearTimer();
  const isET = state.phase === 'et';
  if (isET) state.etCount++;
  const q = drawQuestion();
  state.round = { q, double: !isET && state.roundIndex === state.twistRound, isET, guesses: {} };
  state.turn = 0; state.input = ''; state.captainArmed = false;
  showHandoff();
}

/* ---------- Handoff ---------- */
function showHandoff(){
  const p = state.players[state.turn];
  const k = kitOf(p);
  TB.show('screen-quiz-handoff');
  $('hz-kicker').textContent = roundLabel() + ' · ' + catLabel(state.round.q.cat);
  $('hz-twist').hidden = !state.round.double;
  const crest = $('hz-crest');
  crest.style.setProperty('--c', k.c); crest.style.setProperty('--ci', k.ci);
  crest.textContent = initials(p.name);
  crest.style.animation = 'none'; void crest.offsetWidth; crest.style.animation = '';
  $('hz-name').textContent = p.name;
  $('hz-note').textContent = state.round.isET
    ? t('quiz.suddenNote')
    : (state.turn === 0 ? t('quiz.freshQuestion') : t('quiz.noPeeking'));
  renderMatchbar();
}

/* ---------- Question screen ---------- */
function showQuestion(){
  const p = state.players[state.turn];
  const k = kitOf(p);
  const r = state.round;
  state.input = ''; state.captainArmed = false;
  TB.show('screen-quiz-question');
  $('qq-round').textContent = roundLabel();
  $('qq-cat').textContent = catLabel(r.q.cat);
  $('qq-twist').hidden = !r.double;
  const crest = $('qq-crest');
  crest.style.setProperty('--c', k.c); crest.style.setProperty('--ci', k.ci);
  crest.textContent = initials(p.name);
  $('qq-guesser').textContent = p.name;
  $('qq-text').textContent = qText(r.q);
  $('qq-unit').textContent = t('quiz.yourGuess', { unit: qUnit(r.q) });
  updateAnswerDisplay(false);

  const cap = $('qq-captain');
  cap.disabled = p.captainUsed;
  cap.classList.toggle('used', p.captainUsed);
  cap.setAttribute('aria-pressed', 'false');
  $('qq-cap-state').textContent = p.captainUsed ? t('quiz.captainUsedTag') : t('quiz.captainOff');
  $('qq-cap-sub').textContent = p.captainUsed ? t('quiz.captainUsed') : t('quiz.captainSub');
  $('btn-qq-lockin').textContent = t('quiz.lockIn');
  renderMatchbar();
  startClock();
}
function updateAnswerDisplay(bump){
  const el = $('qq-answer');
  el.textContent = state.input === '' ? '?' : state.input;
  el.classList.toggle('empty', state.input === '');
  el.classList.toggle('filled', state.input !== '');
  if (bump){ el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}
function startClock(){
  clearTimer();
  const total = state.clock;
  const wrap = $('qq-clock'), fill = $('qq-clock-fill'), num = $('qq-clock-num');
  if (!total){ wrap.hidden = true; return; }
  wrap.hidden = false;
  wrap.classList.remove('low');
  const started = performance.now();
  let lastWhole = total;
  fill.style.width = '100%';
  num.textContent = TB.secs(total);
  state.timer = setInterval(() => {
    const left = Math.max(0, total - (performance.now() - started) / 1000);
    fill.style.width = (left / total * 100).toFixed(2) + '%';
    const whole = Math.ceil(left);
    if (whole !== lastWhole){
      lastWhole = whole;
      num.textContent = TB.secs(whole);
      if (whole <= 5 && whole > 0) Sound.tick();
    }
    wrap.classList.toggle('low', left <= Math.min(6, total * 0.3));
    if (left <= 0){ clearTimer(); onTimeUp(); }
  }, 50);
}
function onTimeUp(){
  if (TB.screen() !== 'screen-quiz-question' || !state.round) return;
  Sound.timeUp();
  toast(state.input === '' ? t('quiz.timeUpNoShot') : t('quiz.timeUpShot'));
  lockIn(true);
}
function pressKey(key){
  if (TB.screen() !== 'screen-quiz-question') return;
  if (key === 'back') state.input = state.input.slice(0, -1);
  else if (key === 'clear') state.input = '';
  else if (/^[0-9]$/.test(key)){
    if (state.input.length >= 5) return;
    if (state.input === '0') state.input = '';
    state.input += key;
  } else return;
  Sound.key();
  updateAnswerDisplay(true);
}
function toggleCaptain(){
  const p = state.players[state.turn];
  if (!p || p.captainUsed || TB.screen() !== 'screen-quiz-question') return;
  state.captainArmed = !state.captainArmed;
  $('qq-captain').setAttribute('aria-pressed', state.captainArmed ? 'true' : 'false');
  $('qq-cap-state').textContent = state.captainArmed ? t('quiz.captainOn') : t('quiz.captainOff');
  Sound.pop();
}
function lockIn(auto){
  if (TB.screen() !== 'screen-quiz-question' || !state.round) return;
  const p = state.players[state.turn];
  const value = state.input === '' ? null : parseInt(state.input, 10);
  const captain = state.captainArmed && !p.captainUsed && value !== null;
  state.round.guesses[p.id] = { value, captain };
  if (captain) p.captainUsed = true;
  clearTimer();
  if (!auto) Sound.lock();
  state.input = ''; state.captainArmed = false;
  state.turn++;
  if (state.turn < state.players.length) showHandoff();
  else showReady();
}

/* ---------- Ready ---------- */
function showReady(){
  const r = state.round;
  TB.show('screen-quiz-ready');
  $('qz-ready-kicker').textContent = roundLabel() + (r.isET ? '' : ' · ' + catLabel(r.q.cat));
  $('qz-ready-twist').hidden = !r.double;
  $('qz-ready-list').innerHTML = state.players.map((p, i) => `
    <span class="ready-pill" style="animation-delay:${(i * 0.06).toFixed(2)}s">
      ${crestHTML(p, 'crest-sm')}${esc(p.name)} <i>${esc(t('quiz.lockedIn'))}</i>
    </span>`).join('');
  $('btn-qz-reveal').textContent = r.isET ? t('quiz.revealWhoWins') : t('quiz.revealAnswer');
  renderMatchbar();
}

/* ---------------- Scoring + reveal ---------------- */
function computeResults(){
  const r = state.round, ans = r.q.a;
  const entries = state.players.map(p => {
    const g = r.guesses[p.id] || { value: null, captain: false };
    return {
      p, id: p.id, name: p.name, color: p.color,
      value: g.value, captain: !!g.captain,
      dist: g.value === null ? null : Math.abs(g.value - ans),
      base: 0, pts: 0, win: false, top: false
    };
  });
  let minDist = Infinity;
  entries.forEach(e => { if (e.value !== null && e.dist < minDist) minDist = e.dist; });
  entries.forEach(e => {
    if (e.value !== null && e.dist === minDist){
      e.win = true; e.base = e.dist === 0 ? 2 : 1; e.top = e.dist === 0;
    }
    e.pts = e.base * (r.double ? 2 : 1) * (e.captain ? 2 : 1);
  });
  return entries;
}
function applyResults(entries){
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
}

function renderResults(entries){
  const r = state.round;
  const sorted = entries.slice().sort((a, b) => {
    if ((a.value === null) !== (b.value === null)) return a.value === null ? 1 : -1;
    return (b.pts - a.pts) || (a.dist - b.dist);
  });
  $('qz-reveal-results').innerHTML = sorted.map((e, i) => {
    const tags = [];
    if (e.top) tags.push(`<span class="res-tag tag-top">${esc(t('quiz.exactTag'))}</span>`);
    else if (e.win) tags.push(`<span class="res-tag tag-win">${esc(t('quiz.closest'))}</span>`);
    if (e.captain) tags.push(`<span class="res-tag tag-cap">${e.win ? esc(t('quiz.captainTagWin')) : esc(t('quiz.captainTagUsed'))}</span>`);
    if (r.double && e.win) tags.push(`<span class="res-tag tag-dbl">${esc(t('quiz.doubleTag'))}</span>`);
    const sub = e.value === null
      ? esc(t('quiz.noGuessShort'))
      : (e.top ? t('quiz.guessedExact', { v: e.value }) : t('quiz.guessedOff', { v: e.value, d: e.dist }));
    const pts = e.win ? `<bdi dir="ltr">+${e.pts}</bdi><small>${esc(goalWord(e.pts))}</small>` : '0';
    return `<div class="res-row${e.win ? ' win' : ''}${e.top ? ' exact' : ''}" style="--d:${(0.1 + i * 0.07).toFixed(2)}s">
      ${crestHTML(e.p, 'crest-sm')}
      <div class="res-main">
        <div class="res-line"><b>${esc(e.p.name)}</b>${tags.join('')}</div>
        <div class="res-sub">${sub}</div>
        <div class="res-comment">“${esc(commentFor(e, r.q.a))}”</div>
      </div>
      <div class="res-pts">${pts}</div>
    </div>`;
  }).join('');
}

function leaderScore(){ return state.players.length ? Math.max(...state.players.map(p => p.score)) : 0; }
function leaders(){ const m = leaderScore(); return state.players.filter(p => p.score === m); }
function nextAction(){
  const tied = leaders().length > 1;
  if (state.phase === 'main' && state.roundIndex < state.rounds - 1) return 'round';
  return tied ? 'et' : 'final';
}
function nextLabel(){
  const a = nextAction();
  return a === 'round' ? t('quiz.nextRound') : (a === 'et' ? t('quiz.extraTimeBtn') : t('quiz.fullTimeBtn'));
}

function revealRound(){
  if (TB.screen() !== 'screen-quiz-ready' || !state.round) return;
  const entries = computeResults();
  applyResults(entries);
  const r = state.round, ans = r.q.a;

  TB.show('screen-quiz-reveal');
  $('qz-reveal-kicker').textContent = roundLabel() + ' · ' + catLabel(r.q.cat) + (r.double ? ' · ' + t('quiz.doubleGoals') : '');
  $('qz-reveal-q').textContent = qText(r.q);
  $('qz-reveal-num').textContent = ans;
  $('qz-reveal-unit').textContent = answerUnit(r.q);
  $('qz-reveal-fact').textContent = qFact(r.q);
  const num = $('qz-reveal-num');
  num.style.animation = 'none'; void num.offsetWidth; num.style.animation = '';
  TB.renderGoalLine($('goalline-qz'), ans, entries, true);
  const scr = $('screen-quiz-reveal'); scr.classList.remove('line-first'); void scr.offsetWidth; scr.classList.add('line-first');
  renderResults(entries);
  $('btn-qz-next').textContent = nextLabel();
  renderMatchbar();

  Sound.riser();
  const anyWin = entries.some(e => e.win);
  const anyTop = entries.some(e => e.top);
  setTimeout(() => {
    if (TB.screen() !== 'screen-quiz-reveal') return;
    if (anyWin){
      Sound.goal(anyTop);
      Confetti.burst({ count: anyTop ? 120 : 55, y: anyTop ? 0.32 : 0.42, power: anyTop ? 13 : 9.5, life: anyTop ? 2.2 : 1.4 });
    } else Sound.ooh();
  }, TB.LINE_SECONDS * 1000);
}

function nextStep(){
  if (TB.screen() !== 'screen-quiz-reveal') return;
  Sound.pop();
  const a = nextAction();
  if (a === 'round'){ state.roundIndex++; startRound(); return; }
  if (a === 'et'){
    if (state.phase === 'main'){
      state.phase = 'et'; state.etCount = 0;
      toast(t('quiz.etToast'));
    }
    startRound();
    return;
  }
  finishMatch();
}

/* ---------------- Full time ---------------- */
function avgMiss(p){ return p.stats.valid ? p.stats.totalDist / p.stats.valid : null; }
function awardCard(icon, label, value, sub){
  return `<div class="award-card"><span class="award-ico" aria-hidden="true">${icon}</span><div>
    <div class="award-label">${label}</div>
    <div class="award-value">${value}${sub ? `<small>${sub}</small>` : ''}</div>
  </div></div>`;
}
function buildAwards(){
  const ps = state.players;
  const cards = [];
  const bestExact = Math.max(0, ...ps.map(p => p.stats.exact));
  if (bestExact > 0){
    const names = ps.filter(p => p.stats.exact === bestExact).map(p => p.name);
    cards.push(awardCard('🎯', esc(t('quiz.awardSniper')), esc(joinNames(names)), esc(t('quiz.awardSniperSub', { n: bestExact }))));
  }
  const bestCap = Math.max(0, ...ps.map(p => p.stats.capPts));
  if (bestCap > 0){
    const names = ps.filter(p => p.stats.capPts === bestCap).map(p => p.name);
    cards.push(awardCard('🎖️', esc(t('quiz.awardCaptain')), esc(joinNames(names)), esc(t('quiz.awardCaptainSub', { n: bestCap }))));
  }
  const bestRU = Math.max(0, ...ps.map(p => p.stats.runnerUps));
  if (bestRU > 0){
    const names = ps.filter(p => p.stats.runnerUps === bestRU).map(p => p.name);
    cards.push(awardCard('🥅', esc(t('quiz.awardWoodwork')), esc(joinNames(names)), esc(t('quiz.awardWoodworkSub', { n: bestRU }))));
  }
  const withValid = ps.filter(p => p.stats.valid > 0);
  if (withValid.length >= 2){
    const worst = Math.max(...withValid.map(p => avgMiss(p)));
    if (worst > 0){
      const names = withValid.filter(p => avgMiss(p) === worst).map(p => p.name);
      cards.push(awardCard('💨', esc(t('quiz.awardSpray')), esc(joinNames(names)), esc(t('quiz.awardSpraySub', { n: Math.round(worst) }))));
    }
  }
  return cards.join('');
}

function finishMatch(){
  clearTimer();
  const wentET = state.phase === 'et' || state.wentET;
  state.wentET = wentET;
  state.phase = 'done';
  state.active = false;
  const winners = leaders();
  const winner = winners[0];
  const sorted = state.players.slice().sort((a, b) =>
    (b.score - a.score) ||
    (b.stats.exact - a.stats.exact) ||
    ((avgMiss(a) == null ? Infinity : avgMiss(a)) - (avgMiss(b) == null ? Infinity : avgMiss(b))) ||
    a.name.localeCompare(b.name)
  );
  const secondScore = sorted[1] ? sorted[1].score : 0;
  const margin = winner.score - secondScore;

  if (!state.recorded){
    state.recorded = true;
    TB.recordMatchResult(state.players, winners.map(p => p.id));
  }
  setInMatch(false);
  TB.show('screen-quiz-final');

  $('qz-final-kicker').textContent = wentET ? t('quiz.afterET') : t('quiz.fullTime');
  const k = kitOf(winner);
  const crest = $('qz-final-crest');
  crest.style.setProperty('--c', k.c); crest.style.setProperty('--ci', k.ci);
  crest.textContent = initials(winner.name);
  crest.style.animation = 'none'; void crest.offsetWidth; crest.style.animation = '';
  $('qz-final-name').textContent = winner.name;
  $('qz-final-score').textContent = goalCount(winner.score);

  let quip;
  if (winner.score === 0) quip = getLangAr() ? 'كلاسيكية 0–0. لم يجد أحد المرمى — لكن أحدهم كان عليه رفع الكأس.' : 'A 0–0 classic. Nobody could hit the target — but somebody had to lift the trophy.';
  else if (margin >= 5) quip = getLangAr() ? 'فوز ساحق! البقية كانوا يجرون خلف الظلال طوال الليل.' : 'An absolute landslide. The rest were chasing shadows all night.';
  else if (margin === 1) quip = getLangAr() ? 'حُسمت بهدف واحد! مشاهد جنونية عند صافرة النهاية!' : 'Decided by a single goal. Absolute scenes at the final whistle!';
  else quip = pickQuip();
  $('qz-final-quip').textContent = quip;

  $('qz-final-table').innerHTML = sorted.map((p, i) => {
    const avg = avgMiss(p);
    const shots = p.stats.valid + ' ' + (p.stats.valid === 1 ? t('quiz.shot') : t('quiz.shots'));
    const sub = esc(t('quiz.tableStats', { exact: p.stats.exact, shots, avg: avg == null ? '—' : Math.round(avg) }));
    return `<div class="ft-row${i === 0 ? ' first' : ''}">
      <span class="ft-rank">${i + 1}</span>
      ${crestHTML(p, 'crest-sm')}
      <div class="ft-main">
        <div class="ft-name">${esc(p.name)}</div>
        <div class="ft-stats">${sub}</div>
      </div>
      <div class="ft-goals">${p.score}<small>${esc(goalWord(p.score))}</small></div>
    </div>`;
  }).join('');

  $('qz-final-awards').innerHTML = buildAwards();

  setTimeout(() => {
    if (TB.screen() !== 'screen-quiz-final') return;
    Sound.win();
    Confetti.burst({ count: 130, x: 0.5, y: 0.36, power: 14, life: 2.7 });
  }, 200);
  setTimeout(() => { if (TB.screen() === 'screen-quiz-final') Confetti.burst({ count: 70, x: 0.06, y: 0.5, dir: -Math.PI / 3.1, cone: 0.9, power: 15, life: 2.4 }); }, 480);
  setTimeout(() => { if (TB.screen() === 'screen-quiz-final') Confetti.burst({ count: 70, x: 0.94, y: 0.5, dir: -Math.PI + Math.PI / 3.1, cone: 0.9, power: 15, life: 2.4 }); }, 660);
}

/* ---------------- Language re-render ---------------- */
function rerender(){
  const cur = TB.screen ? TB.screen() : '';
  if (cur === 'screen-quiz-setup'){ renderSetup(); return; }
  if (!state.round) return;
  if (cur === 'screen-quiz-handoff') showHandoff();
  else if (cur === 'screen-quiz-question'){
    // keep typed input + timer running: just refresh static texts
    const r = state.round, p = state.players[state.turn];
    $('qq-round').textContent = roundLabel();
    $('qq-cat').textContent = catLabel(r.q.cat);
    $('qq-text').textContent = qText(r.q);
    $('qq-unit').textContent = t('quiz.yourGuess', { unit: qUnit(r.q) });
    $('qq-cap-sub').textContent = p && p.captainUsed ? t('quiz.captainUsed') : t('quiz.captainSub');
    $('qq-cap-state').textContent = p && p.captainUsed ? t('quiz.captainUsedTag') : (state.captainArmed ? t('quiz.captainOn') : t('quiz.captainOff'));
  }
  else if (cur === 'screen-quiz-ready') showReady();
  else if (cur === 'screen-quiz-reveal'){
    const r = state.round;
    $('qz-reveal-kicker').textContent = roundLabel() + ' · ' + catLabel(r.q.cat) + (r.double ? ' · ' + t('quiz.doubleGoals') : '');
    $('qz-reveal-q').textContent = qText(r.q);
    $('qz-reveal-unit').textContent = answerUnit(r.q);
    $('qz-reveal-fact').textContent = qFact(r.q);
    renderResults(computeResults());
    $('btn-qz-next').textContent = nextLabel();
    renderMatchbar();
  }
  else if (cur === 'screen-quiz-final'){ finishMatch(); }
}

/* ---------------- Events ---------------- */
function flashKey(key){
  const b = $('qq-keypad').querySelector(`button[data-key="${key}"]`);
  if (!b) return;
  b.classList.add('pressed');
  setTimeout(() => b.classList.remove('pressed'), 110);
}

function bind(){
  $('btn-qs-back').addEventListener('click', () => { saveSetup(); TB.show('screen-home'); });
  $('btn-add-player').addEventListener('click', setupAddPlayer);
  $('new-player-name').addEventListener('keydown', (e) => { if (e.key === 'Enter'){ e.preventDefault(); setupAddPlayer(); } });
  $('player-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const row = btn.closest('.player-row');
    if (!row) return;
    const p = state.players.find(x => x.id === row.dataset.id);
    if (!p) return;
    if (btn.dataset.action === 'color'){ p.color = nextFreeColor(p.color, p); saveSetup(); renderSetup(); Sound.pop(); }
    else if (btn.dataset.action === 'remove'){
      if (state.players.length <= 1) return;
      state.players = state.players.filter(x => x !== p);
      saveSetup(); renderSetup(); Sound.pop();
    }
  });
  $('player-list').addEventListener('input', (e) => {
    const inp = e.target.closest('input[data-action="name"]');
    if (!inp) return;
    const row = inp.closest('.player-row');
    const p = state.players.find(x => x.id === row.dataset.id);
    if (!p) return;
    p.name = inp.value.slice(0, 14);
    const crest = row.querySelector('.crest');
    if (crest) crest.textContent = initials(p.name);
    saveSetup();
  });
  $('player-list').addEventListener('focusout', (e) => {
    const inp = e.target.closest('input[data-action="name"]');
    if (!inp) return;
    const row = inp.closest('.player-row');
    if (!row) return;
    const p = state.players.find(x => x.id === row.dataset.id);
    if (!p) return;
    const clean = makeUniqueName(inp.value, p);
    if (clean !== p.name){ p.name = clean; saveSetup(); renderSetup(); }
    else if (inp.value !== clean) inp.value = clean;
  });
  $$('#seg-rounds button').forEach(b => b.addEventListener('click', () => {
    state.rounds = Number(b.dataset.rounds); saveSetup(); renderSetup(); Sound.pop();
  }));
  $$('#seg-level button').forEach(b => b.addEventListener('click', () => {
    state.level = b.dataset.level; saveSetup(); renderSetup(); Sound.pop();
  }));
  $$('#seg-clock button').forEach(b => b.addEventListener('click', () => {
    state.clock = Number(b.dataset.clock); saveSetup(); renderSetup(); Sound.pop();
  }));
  $('btn-qs-start').addEventListener('click', () => {
    if (state.players.length < 2){ toast(t('quiz.needTwoToast')); return; }
    startMatch();
  });

  $('btn-hz-ready').addEventListener('click', () => {
    if (TB.screen() !== 'screen-quiz-handoff') return;
    Sound.pop(); showQuestion();
  });
  $('qq-keypad').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-key]');
    if (b) pressKey(b.dataset.key);
  });
  $('qq-captain').addEventListener('click', toggleCaptain);
  $('btn-qq-lockin').addEventListener('click', () => lockIn(false));
  $('btn-qz-reveal').addEventListener('click', revealRound);
  $('btn-qz-next').addEventListener('click', nextStep);
  $('btn-qz-rematch').addEventListener('click', () => { Sound.unlock(); startMatch(); });
  $('btn-qz-newmatch').addEventListener('click', () => { setInMatch(false); state.active = false; renderSetup(); TB.show('screen-quiz-setup'); });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || TB.sheetOpen()) return;
    const cur = TB.screen ? TB.screen() : '';
    if (cur === 'screen-quiz-question'){
      if (/^[0-9]$/.test(e.key)){ e.preventDefault(); pressKey(e.key); flashKey(e.key); }
      else if (e.key === 'Backspace'){ e.preventDefault(); pressKey('back'); flashKey('back'); }
      else if (e.key === 'Delete' || e.key === 'Escape'){ pressKey('clear'); flashKey('clear'); }
      else if (e.key === 'Enter'){ e.preventDefault(); $('btn-qq-lockin').click(); }
    } else if (cur === 'screen-quiz-handoff' && e.key === 'Enter'){ e.preventDefault(); $('btn-hz-ready').click(); }
    else if (cur === 'screen-quiz-ready' && e.key === 'Enter'){ e.preventDefault(); $('btn-qz-reveal').click(); }
  });
}

function openSetup(){
  clearTimer();
  state.active = false;
  setInMatch(false);
  loadSetup();
  renderSetup();
  TB.show('screen-quiz-setup');
}

function init(){
  loadSetup();
  bind();
  renderSetup();
  renderMatchbar();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

TB.quizHideMatchbar = function(){ setInMatch(false); clearTimer(); state.active = false; };
TB.commentFor = commentFor;

window.TB_QUIZ = { openSetup, rerender, startMatch };
})();
