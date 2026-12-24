/* MYSTERY STAR — local pass-and-play duel (2 players, one device, bilingual). */
(function(){
'use strict';
const { t } = window.TB_I18N;
const TB = window.TB;
const M = window.TB_MYSTERY;
const { $, $$, esc, toast, Sound, Confetti } = TB;
const { MYSTERY_PLAYERS, MYSTERY_QUESTIONS, MYSTERY_CATS, POSITIONS, NATIONS } = M;

const STORE_NAMES = 'topbins_ms_names_v1';
const POS_LIST = ['all', 'GK', 'DF', 'MF', 'FW'];
const CAT_LIST = ['all', 'pos', 'nat', 'honors', 'league', 'club', 'era'];
const KIT_C = [
  { c: '#ff5252', ci: '#ffffff' },
  { c: '#3d8bff', ci: '#ffffff' }
];

const game = {
  names: ['', ''],
  secrets: [null, null],
  used: {},
  order: [],
  turn: 0,
  turnNo: 0,
  phase: 'idle',      // idle | pick | handoff | turn | answer | guess | over
  picker: 0,
  handoff: null,
  pending: null,
  guessSel: null,
  winner: null,
  loser: null,
  guessId: null,
  reason: null,
  pickSel: null, pickPos: 'all', pickQuery: '',
  guessSelId: null, guessPos: 'all', guessQuery: '',
  turnCat: 'all',
  fxDone: false
};

function isAr(){ return window.TB_I18N.getLang() === 'ar'; }
function pName(pOrId){ const p = typeof pOrId === 'string' ? M.findPlayer(pOrId) : pOrId; return p ? M.playerName(p, window.TB_I18N.getLang()) : ''; }
function qText(qId){ const q = M.findQuestion(qId); return q ? M.questionText(q, window.TB_I18N.getLang()) : ''; }
function defaultNames(){ return [t('ms.p1'), t('ms.p2')]; }

/* ---------------- Setup ---------------- */
function loadNames(){
  let arr = TB.loadJSON(STORE_NAMES, null);
  if (!Array.isArray(arr) || arr.length < 2) arr = ['', ''];
  return [String(arr[0] || ''), String(arr[1] || '')];
}
function openSetup(){
  const arr = loadNames();
  $('ms-name1').value = arr[0];
  $('ms-name2').value = arr[1];
  game.phase = 'idle';
  TB.show('screen-ms-setup');
}
function startFromSetup(){
  const def = defaultNames();
  const n1 = ($('ms-name1').value || '').trim().slice(0, 14) || def[0];
  const n2 = ($('ms-name2').value || '').trim().slice(0, 14) || def[1];
  game.names = [n1, n2];
  TB.saveJSON(STORE_NAMES, [n1, n2]);
  Sound.unlock();
  resetDuel();
  game.picker = 0;
  game.phase = 'pick';
  showPick();
}
function resetDuel(){
  game.secrets = [null, null];
  game.used = {}; game.order = [];
  game.turn = 0; game.turnNo = 0;
  game.pending = null; game.guessSelId = null;
  game.winner = null; game.loser = null; game.guessId = null; game.reason = null;
  game.pickSel = null; game.pickPos = 'all'; game.pickQuery = '';
  game.guessPos = 'all'; game.guessQuery = '';
  game.turnCat = 'all';
  game.fxDone = false;
}

/* ---------------- Roster list (shared pick/guess widgets) ---------------- */
function renderPosPills(containerId, which){
  const cur = which === 'pick' ? game.pickPos : game.guessPos;
  const box = $(containerId);
  box.innerHTML = POS_LIST.map(pos => `<button type="button" class="pill${cur === pos ? ' active' : ''}" data-pos="${pos}">${esc(pos === 'all' ? t('ms.posAll') : (isAr() ? POSITIONS[pos].shortAr : POSITIONS[pos].shortEn))}</button>`).join('');
}
function filterRoster(which){
  const pos = which === 'pick' ? game.pickPos : game.guessPos;
  const q = (which === 'pick' ? game.pickQuery : game.guessQuery).trim().toLowerCase();
  return MYSTERY_PLAYERS.filter(p => {
    if (pos !== 'all' && p.pos !== pos) return false;
    if (!q) return true;
    return p.name.en.toLowerCase().includes(q) || p.name.ar.includes(q) || p.id.includes(q);
  });
}
function rosterHTML(which){
  const sel = which === 'pick' ? game.pickSel : game.guessSelId;
  const list = filterRoster(which);
  if (!list.length) return `<p class="ms-empty">${esc(t('ms.noResults'))}</p>`;
  return list.map(p => {
    const nat = NATIONS[p.nat];
    const posTxt = isAr() ? POSITIONS[p.pos].shortAr : POSITIONS[p.pos].shortEn;
    return `<button type="button" class="ms-pick${sel === p.id ? ' sel' : ''}" data-pid="${p.id}">
      <span class="mp-flag" aria-hidden="true">${nat ? nat.flag : ''}</span>
      <span class="mp-main">
        <span class="mp-name">${esc(pName(p))}</span>
        <span class="mp-pos">${esc(posTxt)} · ${esc(isAr() && nat ? nat.ar : (nat ? nat.en : p.nat))}</span>
      </span>
      <span class="mp-num">#${p.num}</span>
    </button>`;
  }).join('');
}

/* ---------------- Pick screen ---------------- */
function renderPick(){
  const picker = game.picker, other = 1 - picker;
  $('ms-pick-title').textContent = picker === 0 ? t('ms.pickTitle', { name: game.names[0] }) : t('ms.pickTitleP2', { name: game.names[1] });
  $('ms-pick-note').textContent = t('ms.pickNote', { other: game.names[other] });
  renderPosPills('ms-pick-pos', 'pick');
  $('ms-pick-roster').innerHTML = rosterHTML('pick');
  const btn = $('btn-ms-pick-confirm');
  const p = game.pickSel ? M.findPlayer(game.pickSel) : null;
  btn.disabled = !p;
  btn.textContent = p ? t('ms.pickConfirm', { name: pName(p) }) : t('ms.pickHint');
}
function showPick(){
  TB.show('screen-ms-pick');
  $('ms-pick-search').value = game.pickQuery;
  renderPick();
}
function lockPick(){
  if (game.phase !== 'pick') return;
  if (!game.pickSel){ toast(t('ms.pickNeedPick')); return; }
  game.secrets[game.picker] = game.pickSel;
  Sound.lock();
  if (game.picker === 0){
    game.picker = 1;
    game.pickSel = null; game.pickPos = 'all'; game.pickQuery = '';
    $('ms-pick-search').value = '';
    game.handoff = { mode: 'pick2', to: 1 };
    game.phase = 'handoff';
    showHandoff();
  } else {
    game.turn = 0; game.turnNo = 0; game.pending = null;
    game.handoff = { mode: 'turn', to: 0, first: true };
    game.phase = 'handoff';
    showHandoff();
  }
}

/* ---------------- Handoff screen ---------------- */
function renderHandoff(){
  const h = game.handoff;
  if (!h) return;
  const k = KIT_C[h.to];
  $('ms-handoff-kicker').textContent = t('ms.handoffKicker');
  $('ms-handoff-label').textContent = t('ms.handoffTo');
  const crest = $('ms-handoff-crest');
  crest.style.setProperty('--c', k.c); crest.style.setProperty('--ci', k.ci);
  crest.textContent = TB.initials(game.names[h.to]);
  $('ms-handoff-name').textContent = game.names[h.to];
  $('ms-handoff-note').textContent = h.mode === 'turn' && h.first
    ? t('ms.pickAllDone')
    : t('ms.handoffNote', { other: game.names[1 - h.to] });
  $('btn-ms-handoff-go').textContent = t('ms.handoffBtn', { name: game.names[h.to] });
}
function showHandoff(){ TB.show('screen-ms-handoff'); renderHandoff(); }
function handoffGo(){
  const h = game.handoff;
  if (!h) return;
  Sound.pop();
  if (h.mode === 'pick2'){
    game.handoff = null;
    game.phase = 'pick';
    showPick();
  } else {
    const first = !!h.first;
    game.handoff = null;
    if (!first) game.turnNo++;
    game.pending = null;
    game.phase = 'turn';
    showTurn();
  }
}

/* ---------------- Turn screen ---------------- */
function notesHTML(){
  if (!game.order.length) return `<p class="ms-notes-empty">${esc(t('ms.noQuestionsYet'))}</p>`;
  return game.order.map(item => `
    <div class="note-row">
      <span class="note-ans ${item.yes ? 'yes' : 'no'}">${esc(item.yes ? t('ms.answerYes') : t('ms.answerNo'))}</span>
      <span class="note-main">
        <span class="note-q">${esc(qText(item.qid))}</span>
        <span class="note-meta">${esc(game.names[item.by])}</span>
      </span>
    </div>`).join('');
}
function renderTurn(){
  const turn = game.turn, rival = 1 - turn;
  const answering = game.phase === 'answer' && game.pending;
  $('ms-turn-num').textContent = t('ms.turnLabel', { n: game.turnNo + 1 });
  $('ms-turn-who').textContent = t('ms.rivalLabel') + ': ' + game.names[rival];
  $('ms-turn-title').textContent = t('ms.askTitle');
  $('ms-turn-sub').textContent = t('ms.askSub', { name: game.names[rival] });
  $('ms-notes-count').textContent = String(game.order.length);
  $('ms-notes-list').innerHTML = notesHTML();

  const answerPanel = $('ms-answer-panel');
  const askPanel = $('ms-ask-panel');
  const earlyBtn = $('btn-ms-guess-early');
  if (answering){
    const qid = game.pending, ans = game.used[qid];
    const yes = !!(ans && ans.yes);
    answerPanel.hidden = false;
    askPanel.hidden = true;
    earlyBtn.hidden = true;
    $('ms-answer-q').textContent = qText(qid);
    const badge = $('ms-answer-badge');
    badge.textContent = yes ? t('ms.answerYes') : t('ms.answerNo');
    badge.className = 'ms-answer-badge ' + (yes ? 'yes' : 'no');
    $('ms-answer-about').textContent = t('ms.answerAbout', { name: game.names[rival] });
    $('btn-ms-guess-after').firstElementChild.textContent = t('ms.guessNow');
    $('btn-ms-endturn').textContent = t('ms.endTurn');
    return;
  }
  answerPanel.hidden = true;
  askPanel.hidden = false;
  earlyBtn.hidden = false;
  earlyBtn.textContent = t('ms.makeGuess');

  // category pills + question grid
  $('ms-q-cats').innerHTML = CAT_LIST.map(c => `<button type="button" class="pill${game.turnCat === c ? ' active' : ''}" data-cat="${c}">${esc(c === 'all' ? t('ms.posAll') : M.MYSTERY_CATS[c][window.TB_I18N.getLang()])}</button>`).join('');
  renderTurnGrid();
}
function showTurn(){ TB.show('screen-ms-turn'); renderTurn(); }

function askQuestion(qid){
  if (game.phase !== 'turn' || game.used[qid]) return;
  const rival = 1 - game.turn;
  const yes = M.answerQuestion(qid, game.secrets[rival]);
  game.used[qid] = { by: game.turn, yes };
  game.order.push({ qid, by: game.turn, yes });
  game.pending = qid;
  game.phase = 'answer';
  Sound.pop();
  renderTurn();
  try { $('ms-answer-panel').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
  try { $('ms-answer-panel').querySelector('.kicker').setAttribute('tabindex', '-1'); $('ms-answer-panel').querySelector('.kicker').focus({ preventScroll: true }); } catch (e) {}
}
function endTurn(){
  if (game.phase !== 'answer' && game.phase !== 'turn') return;
  Sound.pop();
  game.pending = null;
  game.turn = 1 - game.turn;
  game.handoff = { mode: 'turn', to: game.turn };
  game.phase = 'handoff';
  showHandoff();
}

/* ---------------- Guess screen ---------------- */
function renderGuess(){
  const turn = game.turn, rival = 1 - turn;
  $('ms-guess-title').textContent = t('ms.guessTitle', { name: game.names[turn], other: game.names[rival] });
  renderPosPills('ms-guess-pos', 'guess');
  $('ms-guess-roster').innerHTML = rosterHTML('guess');
  const btn = $('btn-ms-guess-confirm');
  const p = game.guessSelId ? M.findPlayer(game.guessSelId) : null;
  btn.disabled = !p;
  btn.textContent = p ? t('ms.guessConfirm', { name: pName(p) }) : t('ms.guessNeedPick');
  $('btn-ms-guess-back').textContent = t('g.back');
}
function showGuess(){
  TB.show('screen-ms-guess');
  $('ms-guess-search').value = game.guessQuery;
  renderGuess();
}
function openGuess(){
  if (game.phase !== 'answer' && game.phase !== 'turn') return;
  Sound.pop();
  game.phase = 'guess';
  game.guessSelId = null; game.guessPos = 'all'; game.guessQuery = '';
  showGuess();
}
function backFromGuess(){
  if (game.phase !== 'guess') return;
  Sound.pop();
  game.phase = game.pending ? 'answer' : 'turn';
  showTurn();
}
function makeGuess(){
  if (game.phase !== 'guess') return;
  if (!game.guessSelId){ toast(t('ms.guessNeedPick')); return; }
  const turn = game.turn, rival = 1 - turn;
  game.guessId = game.guessSelId;
  if (game.guessId === game.secrets[rival]){
    game.winner = turn; game.loser = rival; game.reason = 'correct';
  } else {
    game.winner = rival; game.loser = turn; game.reason = 'wrong';
  }
  game.phase = 'over';
  Sound.lock();
  TB.recordMatchResult(
    [{ id: 'ms0', name: game.names[0] }, { id: 'ms1', name: game.names[1] }],
    [game.winner === 0 ? 'ms0' : 'ms1']
  );
  showOver();
}

/* ---------------- Game over ---------------- */
function renderOver(){
  const w = game.winner, l = game.loser;
  $('ms-over-kicker').textContent = t('home.msTitle');
  const k = KIT_C[w];
  const crest = $('ms-over-crest');
  crest.style.setProperty('--c', k.c); crest.style.setProperty('--ci', k.ci);
  crest.textContent = TB.initials(game.names[w]);
  crest.style.animation = 'none'; void crest.offsetWidth; crest.style.animation = '';
  $('ms-over-name').textContent = t('ms.overWin', { name: game.names[w] });
  $('ms-over-reason').textContent = game.reason === 'correct'
    ? t('ms.overCorrect', { winner: game.names[w], star: pName(game.secrets[l]) })
    : t('ms.overWrong', { winner: game.names[w], loser: game.names[l], guess: pName(game.guessId), secret: pName(game.secrets[w]) });
  $('ms-over-stars').innerHTML = [0, 1].map(i => {
    const p = M.findPlayer(game.secrets[i]);
    const nat = p ? NATIONS[p.nat] : null;
    const posTxt = p ? (isAr() ? POSITIONS[p.pos].ar : POSITIONS[p.pos].en) : '';
    return `<div class="ms-secret-card${i === w ? ' win' : ''}">
      <span class="msc-label">${esc(t('ms.secretOf', { name: game.names[i] }))}</span>
      <span class="msc-flag" aria-hidden="true">${nat ? nat.flag : ''}</span>
      <span class="msc-name">${esc(p ? pName(p) : '—')}</span>
      <span class="msc-sub">${esc(posTxt)}${p ? ` · ${esc(isAr() ? nat.ar : nat.en)}` : ''}</span>
    </div>`;
  }).join('');
  $('ms-over-notes').innerHTML = game.order.length ? game.order.map(item => `
    <div class="note-row">
      <span class="note-ans ${item.yes ? 'yes' : 'no'}">${esc(item.yes ? t('ms.answerYes') : t('ms.answerNo'))}</span>
      <span class="note-main">
        <span class="note-q">${esc(qText(item.qid))}</span>
        <span class="note-meta">${esc(game.names[item.by])}</span>
      </span>
    </div>`).join('') : `<p class="ms-notes-empty">${esc(t('ms.noQuestionsYet'))}</p>`;
  $('btn-ms-rematch').textContent = t('ms.overRematch');
  $('btn-ms-change').textContent = t('ms.overChange');
}
function showOver(){
  TB.show('screen-ms-over');
  renderOver();
  setTimeout(() => {
    if (TB.screen() !== 'screen-ms-over') return;
    Sound.win();
    Confetti.burst({ count: 110, x: 0.5, y: 0.34, power: 13, life: 2.5 });
  }, 200);
  setTimeout(() => { if (TB.screen() === 'screen-ms-over') Confetti.burst({ count: 55, x: 0.08, y: 0.5, dir: -Math.PI / 3.1, cone: 0.9, power: 14, life: 2.2 }); }, 430);
  setTimeout(() => { if (TB.screen() === 'screen-ms-over') Confetti.burst({ count: 55, x: 0.92, y: 0.5, dir: -Math.PI + Math.PI / 3.1, cone: 0.9, power: 14, life: 2.2 }); }, 600);
}

/* ---------------- Language re-render ---------------- */
function rerender(){
  const cur = TB.screen ? TB.screen() : '';
  if (cur === 'screen-ms-pick') renderPick();
  else if (cur === 'screen-ms-handoff') renderHandoff();
  else if (cur === 'screen-ms-turn') renderTurn();
  else if (cur === 'screen-ms-guess') renderGuess();
  else if (cur === 'screen-ms-over') renderOver();
}

/* ---------------- Events ---------------- */
function bind(){
  $('btn-mss-back').addEventListener('click', () => TB.show('screen-home'));
  $('btn-ms-start').addEventListener('click', startFromSetup);
  [$('ms-name1'), $('ms-name2')].forEach((inp, i) => {
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter'){ e.preventDefault(); startFromSetup(); } });
    inp.addEventListener('input', () => {
      const names = loadNames(); names[i] = inp.value.slice(0, 14); TB.saveJSON(STORE_NAMES, names);
    });
  });

  /* pick screen */
  $('btn-ms-pick-confirm').addEventListener('click', lockPick);
  $('ms-pick-search').addEventListener('input', (e) => { game.pickQuery = e.target.value; $('ms-pick-roster').innerHTML = rosterHTML('pick'); });
  $('ms-pick-pos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pos]'); if (!b) return;
    game.pickPos = b.dataset.pos; renderPosPills('ms-pick-pos', 'pick'); $('ms-pick-roster').innerHTML = rosterHTML('pick'); Sound.key();
  });
  $('ms-pick-roster').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pid]'); if (!b || game.phase !== 'pick') return;
    game.pickSel = b.dataset.pid; renderPick(); Sound.pop();
  });

  /* handoff */
  $('btn-ms-handoff-go').addEventListener('click', handoffGo);

  /* turn screen */
  $('ms-q-cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    game.turnCat = b.dataset.cat; Sound.key();
    $$('#ms-q-cats .pill').forEach(x => x.classList.toggle('active', x.dataset.cat === game.turnCat));
    // re-render grid with category dimming/highlighting: show that category first
    renderTurnGrid();
  });
  $('ms-q-grid').addEventListener('click', (e) => {
    const b = e.target.closest('.qopt[data-qid]'); if (!b || b.disabled) return;
    askQuestion(b.dataset.qid);
  });
  $('btn-ms-guess-after').addEventListener('click', openGuess);
  $('btn-ms-guess-early').addEventListener('click', openGuess);
  $('btn-ms-endturn').addEventListener('click', endTurn);

  /* guess screen */
  $('btn-ms-guess-back').addEventListener('click', backFromGuess);
  $('btn-ms-guess-confirm').addEventListener('click', makeGuess);
  $('ms-guess-search').addEventListener('input', (e) => { game.guessQuery = e.target.value; $('ms-guess-roster').innerHTML = rosterHTML('guess'); });
  $('ms-guess-pos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pos]'); if (!b) return;
    game.guessPos = b.dataset.pos; renderPosPills('ms-guess-pos', 'guess'); $('ms-guess-roster').innerHTML = rosterHTML('guess'); Sound.key();
  });
  $('ms-guess-roster').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pid]'); if (!b || game.phase !== 'guess') return;
    game.guessSelId = b.dataset.pid; renderGuess(); Sound.pop();
  });

  /* game over */
  $('btn-ms-rematch').addEventListener('click', () => {
    Sound.unlock();
    resetDuel();
    game.picker = 0; game.phase = 'pick';
    showPick();
  });
  $('btn-ms-change').addEventListener('click', openSetup);
}

/* Turn grid honours the category filter chips: show chosen category only (or all). */
function renderTurnGrid(){
  const grid = $('ms-q-grid');
  if (!grid) return;
  grid.innerHTML = MYSTERY_QUESTIONS.filter(q => game.turnCat === 'all' || q.cat === game.turnCat).map(q => {
    const used = game.used[q.id];
    const catName = M.MYSTERY_CATS[q.cat][window.TB_I18N.getLang()];
    return `<button type="button" class="qopt${used ? ' used' : ''}" data-qid="${q.id}" data-cat="${q.cat}" ${used ? 'disabled' : ''}>
      <span>${esc(M.questionText(q, window.TB_I18N.getLang()))}</span>
      ${used ? `<span class="qopt-ans ${used.yes ? 'yes' : 'no'}">${esc(used.yes ? t('ms.answerYes') : t('ms.answerNo'))}</span>` : `<span class="mp-num" aria-hidden="true">${esc(catName)}</span>`}
    </button>`;
  }).join('');
}

function init(){ bind(); }

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

window.TB_MYSTERY_LOCAL = { openSetup, rerender };
})();
